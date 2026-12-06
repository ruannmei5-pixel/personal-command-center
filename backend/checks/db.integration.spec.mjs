// Run separately: npm run test:db (requires backend/.env and PostgreSQL migrations).
import test from 'node:test';import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';import {createDb} from '../src/db.js';
const db=process.env.DATABASE_URL?createDb(process.env.DATABASE_URL):null;
test('PostgreSQL RLS isolates records between users (requires DB)',{skip:!db},async()=>{
 const a=randomUUID(),b=randomUUID(),tag=randomUUID();
 try{
  for(const [id,email] of [[a,`${a}@example.invalid`],[b,`${b}@example.invalid`]])await db.pool.query('INSERT INTO ccfs_users(id,email,password_salt,password_hash) VALUES($1,$2,$3,$4)',[id,email,'test','test']);
  await db.withUser(a,c=>c.query('INSERT INTO ccfs_records(user_id,collection,record_id,payload,version,created_at,updated_at) VALUES($1,$2,$3,$4,1,now(),now())',[a,'tasks',tag,{id:tag}]));
  const own=await db.withUser(a,c=>c.query('SELECT * FROM ccfs_records WHERE collection=$1 AND record_id=$2',['tasks',tag]));
  const other=await db.withUser(b,c=>c.query('SELECT * FROM ccfs_records WHERE collection=$1 AND record_id=$2',['tasks',tag]));
  assert.equal(own.rowCount,1);assert.equal(other.rowCount,0);
  const forbidden=await db.withUser(b,c=>c.query('UPDATE ccfs_records SET version=2 WHERE user_id=$1 AND record_id=$2 RETURNING *',[a,tag]));assert.equal(forbidden.rowCount,0);
 }finally{await db.pool.query('DELETE FROM ccfs_users WHERE id=ANY($1::uuid[])',[[a,b]]);await db.pool.end()}
});
