import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {createDb} from './db.js';
import {requiredConfig} from './config.js';
const cfg = requiredConfig();
const { pool } = createDb(
  process.env.MIGRATION_DATABASE_URL || cfg.db
);
const root=join(dirname(fileURLToPath(import.meta.url)),'../migrations');
try{
 await pool.query('CREATE TABLE IF NOT EXISTS ccfs_schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
 for(const name of (await readdir(root)).filter(x=>/^\d+.*\.sql$/.test(x)).sort()){
  const client=await pool.connect();try{await client.query('BEGIN');
   const exists=await client.query('SELECT 1 FROM ccfs_schema_migrations WHERE name=$1',[name]);
   if(!exists.rowCount){await client.query(await readFile(join(root,name),'utf8'));await client.query('INSERT INTO ccfs_schema_migrations(name) VALUES($1)',[name]);console.log('Applied:',name)}
   await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release()}
 }
}finally{await pool.end()}
