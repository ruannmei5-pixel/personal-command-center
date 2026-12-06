// Requires running API and migrated local PostgreSQL. Run explicitly: npm run test:api.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDb} from '../src/db.js';
const BASE=`http://127.0.0.1:${process.env.CCFS_PORT||4320}/api/sync`;
const origin=process.env.CCFS_ALLOWED_ORIGIN||'http://localhost:5173';
const db=createDb(process.env.DATABASE_URL);
async function request(path,method='GET',body,cookie){
 const r=await fetch(BASE+path,{method,headers:{Origin:origin,'X-CCFS-Client':'1',...(body?{'Content-Type':'application/json'}:{}),...(cookie?{'Cookie':cookie}:{})},body:body?JSON.stringify(body):undefined});
 return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
test('auth, per-user isolation, idempotent writes, conflicts and remote backup (running server)',async()=>{
 const emailA=`phase4-a-${randomUUID()}@example.invalid`,emailB=`phase4-b-${randomUUID()}@example.invalid`;
 const password='test-only-long-password-2026',uid=[];
 try{
  for(const email of [emailA,emailB])assert.equal((await request('/register','POST',{email,password})).status,201);
  const a=await request('/login','POST',{email:emailA,password}),b=await request('/login','POST',{email:emailB,password});
  assert.equal(a.status,200);assert.equal(b.status,200);uid.push(a.data.id,b.data.id);
  assert.ok(a.cookie?.startsWith('ccfs_session='));assert.ok(b.cookie?.startsWith('ccfs_session='));
  const id=randomUUID(),opId=randomUUID(),op={opId,action:'put',collection:'tasks',recordId:id,baseVersion:0,payload:{id,title:'Network lab',priority:'Medium',done:false}};
  const first=await request('/push','POST',{operations:[op]},a.cookie);assert.equal(first.status,200);assert.equal(first.data.results[0].version,1);
  const replay=await request('/push','POST',{operations:[op]},a.cookie);assert.equal(replay.data.results[0].seq,first.data.results[0].seq);
  const stale=await request('/push','POST',{operations:[{...op,opId:randomUUID(),payload:{...op.payload,title:'Conflicting edit'}}]},a.cookie);
  assert.equal(stale.data.results[0].status,'conflict');
  const conflictId=stale.data.results[0].conflictId;
  const conflicts=await request('/conflicts','GET',null,a.cookie);assert.ok(conflicts.data.conflicts.some(x=>x.conflict_id===conflictId));
  const resolved=await request(`/conflicts/${conflictId}/resolve`,'POST',{choice:'keep_remote'},a.cookie);assert.equal(resolved.status,200);
  const aBackup=await request('/backup','GET',null,a.cookie);assert.equal(aBackup.data.records.length,1);
  const bBackup=await request('/backup','GET',null,b.cookie);assert.equal(bBackup.data.records.length,0);
  const bPull=await request('/pull?cursor=0','GET',null,b.cookie);assert.deepEqual(bPull.data.changes,[]);
  const bad=await request('/push','POST',{operations:[{...op,opId:randomUUID(),baseVersion:1,payload:{...op.payload,id:'not-matching'}}]},a.cookie);assert.equal(bad.status,400);
  const forbidden=await fetch(BASE+'/logout',{method:'POST',headers:{Origin:'https://other.example','X-CCFS-Client':'1',Cookie:a.cookie}});assert.equal(forbidden.status,403);
 }finally{
  if(uid.length)await db.pool.query('DELETE FROM ccfs_users WHERE id=ANY($1::uuid[])',[uid]);
  await db.pool.end();
 }
});
