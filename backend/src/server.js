import { registerAiHistoryRoutes } from './ai/historyRoutes.js';
import { registerAiRoutes } from './ai/routes.js';
import { registerAiRetrievalRoutes } from './ai/retrievalRoutes.js';
import { registerAiPermissionRoutes } from './ai/permissionRoutes.js';
import express from 'express';
import {applyApiSecurityHeaders} from './securityHeaders.mjs'; // CCFS_PHASE_7_6_SECURITY_HEADERS
import {randomBytes,createHash,scrypt as rawScrypt,timingSafeEqual,randomUUID} from 'node:crypto';
import {promisify} from 'node:util';
import {z} from 'zod';
import {createDb} from './db.js';import {COLLECTIONS,requiredConfig} from './config.js';
import {compareVersions,safeOp,MAX_BATCH,resolveChoice} from './logic.js';
import {validateRecordPayload} from './validate.js';
const scrypt=promisify(rawScrypt), cfg=requiredConfig(), db=createDb(cfg.db), app=express();
app.disable('x-powered-by');app.use(express.json({limit:'1mb',strict:true}));
app.use((_req,res,next)=>{applyApiSecurityHeaders(res);next()});
const emailSchema=z.email().max(254), passwordSchema=z.string().min(6).max(200);
const creds=z.object({email:emailSchema,password:passwordSchema}).strict();
const opSchema=z.object({opId:z.uuid(),action:z.enum(['put','delete']),collection:z.enum(COLLECTIONS),recordId:z.string().min(1).max(120),baseVersion:z.number().int().min(0),payload:z.record(z.string(),z.unknown()).nullable().optional()}).strict();
const batchSchema=z.object({operations:z.array(opSchema).min(1).max(MAX_BATCH)}).strict();
const resolutionSchema=z.object({choice:z.enum(['keep_local','keep_remote','delete'])}).strict();
const hexHash=v=>createHash('sha256').update(v).digest('hex');
async function hashPass(password,salt){return (await scrypt(`${password}${cfg.pepper}`,salt,64)).toString('hex')}
const cookieOpts={httpOnly:true,sameSite:'strict',secure:cfg.secure,path:'/api/sync',maxAge:7*24*3600*1000};
const readCookie=req=>{const raw=req.headers.cookie||'';const s=raw.split(';').map(v=>v.trim()).find(v=>v.startsWith('ccfs_session='));return s?.slice(13)||null};
const rate=new Map();
function limitAuth(req,res,next){const key=req.ip||'local',now=Date.now(),v=rate.get(key)||{count:0,until:now+60000};if(v.until<now){v.count=0;v.until=now+60000}v.count++;rate.set(key,v);if(v.count>15)return res.status(429).json({error:'Too many attempts'});next()}
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const auth=asyncRoute(async(req,res,next)=>{
 const token=readCookie(req);if(!token||! /^[a-f0-9]{64}$/.test(token))return res.status(401).json({error:'Not authenticated'});
 const r=await db.pool.query('SELECT u.id,u.email FROM ccfs_sessions s JOIN ccfs_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()',[hexHash(token)]);
 if(!r.rowCount)return res.status(401).json({error:'Session expired'});req.user=r.rows[0];next();
});
function csrfGuard(req,res,next){if(['GET','HEAD','OPTIONS'].includes(req.method))return next();if(req.headers.origin!==cfg.origin||req.headers['x-ccfs-client']!=='1')return res.status(403).json({error:'Origin or CSRF header not authorized'});next()}
app.use('/api/sync',csrfGuard);
app.get('/api/sync/health',(_req,res)=>res.json({ok:true,service:'ccfs-sync',version:1}));
app.post('/api/sync/register',limitAuth,asyncRoute(async(req,res)=>{
 const parsed=creds.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid email/password; password must be >=6 characters'});
 const email=parsed.data.email.toLowerCase(),salt=randomBytes(16).toString('hex'),passwordHash=await hashPass(parsed.data.password,salt);
 try{await db.pool.query('INSERT INTO ccfs_users(email,password_salt,password_hash) VALUES($1,$2,$3)',[email,salt,passwordHash]);}
 catch(e){if(e.code==='23505')return res.status(409).json({error:'Account already exists'});throw e}
 return res.status(201).json({created:true});
}));
app.post('/api/sync/login',limitAuth,asyncRoute(async(req,res)=>{
 const parsed=creds.safeParse(req.body);if(!parsed.success)return res.status(401).json({error:'Invalid credentials'});
 const email=parsed.data.email.toLowerCase();const r=await db.pool.query('SELECT id,password_salt,password_hash FROM ccfs_users WHERE email=$1',[email]);
 const salt=r.rows[0]?.password_salt||'0'.repeat(32),hash=await hashPass(parsed.data.password,salt);
 if(!r.rowCount||!timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(r.rows[0].password_hash,'hex')))return res.status(401).json({error:'Invalid credentials'});
 const token=randomBytes(32).toString('hex');await db.pool.query("INSERT INTO ccfs_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')",[hexHash(token),r.rows[0].id]);
 res.cookie('ccfs_session',token,cookieOpts);return res.json({id:r.rows[0].id,email});
}));
app.get('/api/sync/me',auth,(req,res)=>res.json(req.user));
app.post('/api/sync/logout',auth,asyncRoute(async(req,res)=>{await db.pool.query('DELETE FROM ccfs_sessions WHERE token_hash=$1 AND user_id=$2',[hexHash(readCookie(req)),req.user.id]);res.clearCookie('ccfs_session',{...cookieOpts,maxAge:undefined});res.json({ok:true})}));
async function lockRecord(c,userId,collection,recordId){await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`${userId}:${collection}:${recordId}`]);}
async function applyOperation(c,userId,op){
 await lockRecord(c,userId,op.collection,op.recordId);
 const old=await c.query('SELECT response FROM ccfs_operations WHERE user_id=$1 AND op_id=$2',[userId,op.opId]);
 if(old.rowCount)return old.rows[0].response;
 const cur=await c.query('SELECT * FROM ccfs_records WHERE user_id=$1 AND collection=$2 AND record_id=$3 FOR UPDATE',[userId,op.collection,op.recordId]);
 const remote=cur.rows[0]||null,current=remote?Number(remote.version):0;
 let result;
 if(compareVersions(op.baseVersion,current)==='conflict'){
  const row=await c.query('INSERT INTO ccfs_conflicts(user_id,collection,record_id,base_version,remote_version,local_payload,remote_payload,local_deleted,remote_deleted) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING conflict_id',[userId,op.collection,op.recordId,op.baseVersion,current,op.action==='delete'?null:op.payload,remote?.payload||null,op.action==='delete',Boolean(remote?.deleted_at)]);
  result={opId:op.opId,status:'conflict',conflictId:row.rows[0].conflict_id,remoteVersion:current};
 }else{
  const deleted=op.action==='delete',version=current+1;
  await c.query(`INSERT INTO ccfs_records(user_id,collection,record_id,payload,version,created_at,updated_at,deleted_at)
   VALUES($1,$2,$3,$4,$5,now(),now(),CASE WHEN $6 THEN now() ELSE NULL END)
   ON CONFLICT(user_id,collection,record_id) DO UPDATE SET payload=excluded.payload,version=excluded.version,updated_at=now(),deleted_at=excluded.deleted_at`,
   [userId,op.collection,op.recordId,deleted?null:op.payload,version,deleted]);
  const ch=await c.query('INSERT INTO ccfs_changes(user_id,collection,record_id,version) VALUES($1,$2,$3,$4) RETURNING seq',[userId,op.collection,op.recordId,version]);
  result={opId:op.opId,status:'applied',version,seq:String(ch.rows[0].seq)};
 }
 await c.query('INSERT INTO ccfs_operations(user_id,op_id,response) VALUES($1,$2,$3)',[userId,op.opId,result]);
 return result;
}
app.post('/api/sync/push',auth,asyncRoute(async(req,res)=>{
 const parsed=batchSchema.safeParse(req.body);if(!parsed.success||!parsed.data.operations.every(op=>safeOp(op)&&(op.action==='delete'||validateRecordPayload(op.collection,op.payload))))return res.status(400).json({error:'Invalid operations'});
 const results=[];
 // Each operation commits independently so a rejected item cannot block other queued work.
 for(const op of parsed.data.operations){try{results.push(await db.withUser(req.user.id,c=>applyOperation(c,req.user.id,op)))}catch(e){if(e.code==='23505'){const saved=await db.withUser(req.user.id,c=>c.query('SELECT response FROM ccfs_operations WHERE user_id=$1 AND op_id=$2',[req.user.id,op.opId]));if(saved.rowCount){results.push(saved.rows[0].response);continue}}throw e}}
 res.json({results});
}));
app.get('/api/sync/pull',auth,asyncRoute(async(req,res)=>{
 const cursor=Number(req.query.cursor||0);if(!Number.isSafeInteger(cursor)||cursor<0)return res.status(400).json({error:'Invalid cursor'});
 const out=await db.withUser(req.user.id,async c=>{
  const ch=await c.query('SELECT seq,collection,record_id,version FROM ccfs_changes WHERE user_id=$1 AND seq>$2 ORDER BY seq LIMIT 501',[req.user.id,cursor]);
  const items=[];
  for(const row of ch.rows.slice(0,500)){
   const record=await c.query('SELECT collection,record_id,payload,version,created_at,updated_at,deleted_at FROM ccfs_records WHERE user_id=$1 AND collection=$2 AND record_id=$3',[req.user.id,row.collection,row.record_id]);
   if(record.rowCount)items.push({seq:String(row.seq),...record.rows[0],version:Number(record.rows[0].version)});
  }
  return {changes:items,cursor:items.at(-1)?.seq||String(cursor),hasMore:ch.rows.length>500};
 });res.json(out);
}));
app.get('/api/sync/conflicts',auth,asyncRoute(async(req,res)=>{
 const out=await db.withUser(req.user.id,c=>c.query('SELECT conflict_id,collection,record_id,base_version,remote_version,local_payload,remote_payload,local_deleted,remote_deleted,created_at FROM ccfs_conflicts WHERE user_id=$1 AND status=$2 ORDER BY created_at LIMIT 100',[req.user.id,'open']));res.json({conflicts:out.rows});
}));
app.post('/api/sync/conflicts/:id/resolve',auth,asyncRoute(async(req,res)=>{
 const parsed=resolutionSchema.safeParse(req.body);if(!parsed.success||!z.uuid().safeParse(req.params.id).success)return res.status(400).json({error:'Invalid conflict decision'});
 const result=await db.withUser(req.user.id,async c=>{
  const q=await c.query("SELECT * FROM ccfs_conflicts WHERE conflict_id=$1 AND user_id=$2 AND status='open' FOR UPDATE",[req.params.id,req.user.id]);
  if(!q.rowCount)return {status:404,error:'Conflict missing or already resolved'};
  const f=q.rows[0];await lockRecord(c,req.user.id,f.collection,f.record_id);const r=await c.query('SELECT version,payload,deleted_at FROM ccfs_records WHERE user_id=$1 AND collection=$2 AND record_id=$3 FOR UPDATE',[req.user.id,f.collection,f.record_id]);
  const version=r.rowCount?Number(r.rows[0].version):0;
  if(version!==Number(f.remote_version)){await c.query('UPDATE ccfs_conflicts SET remote_version=$1,remote_payload=$2,remote_deleted=$3 WHERE conflict_id=$4 AND user_id=$5',[version,r.rows[0]?.payload||null,Boolean(r.rows[0]?.deleted_at),f.conflict_id,req.user.id]);return {status:409,error:'Remote changed again; conflict updated. Refresh to inspect the latest remote version'};}
  const decision=parsed.data.choice==='keep_local'&&f.local_deleted?{action:'delete',payload:null}:resolveChoice(parsed.data.choice,f.local_payload,f.remote_payload);
  let applied=null;
  if(decision.action!=='noop')applied=await applyOperation(c,req.user.id,{opId:randomUUID(),collection:f.collection,recordId:f.record_id,baseVersion:version,action:decision.action,payload:decision.payload});
  await c.query("UPDATE ccfs_conflicts SET status='resolved',resolved_at=now() WHERE conflict_id=$1 AND user_id=$2",[f.conflict_id,req.user.id]);
  return {status:200,result:applied||{status:'kept_remote'}};
 });res.status(result.status).json(result.status===200?result.result:{error:result.error});
}));
app.get('/api/sync/backup',auth,asyncRoute(async(req,res)=>{
 const rows=await db.withUser(req.user.id,c=>c.query('SELECT collection,record_id,payload,version,created_at,updated_at,deleted_at FROM ccfs_records WHERE user_id=$1 ORDER BY collection,record_id LIMIT 10001',[req.user.id]));
 if(rows.rowCount>10000)return res.status(413).json({error:'Backup limit exceeded; export in batches using /pull'});
 res.json({format:'ccfs-account-backup-v1',exportedAt:new Date().toISOString(),records:rows.rows.map(r=>({...r,version:Number(r.version)}))});
}));
const restoreSchema=z.object({format:z.literal('ccfs-account-backup-v1'),records:z.array(z.object({collection:z.enum(COLLECTIONS),record_id:z.string().min(1).max(120),payload:z.record(z.string(),z.unknown()).nullable(),deleted_at:z.string().nullable().optional()}).passthrough()).max(500)}).strict();
app.post('/api/sync/backup/restore',auth,asyncRoute(async(req,res)=>{
 const parsed=restoreSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid backup format or too many records (max 500 per request)'});
 let created=0,unchanged=0,conflicted=0;
 for(const item of parsed.data.records){
  if(!item.deleted_at&&(!item.payload||item.payload.id!==item.record_id||!validateRecordPayload(item.collection,item.payload)))return res.status(400).json({error:'Invalid backup record'});
  if(item.payload&&Buffer.byteLength(JSON.stringify(item.payload))>128*1024)return res.status(400).json({error:'Backup record too large'});
 }
 for(const item of parsed.data.records){
  const out=await db.withUser(req.user.id,async c=>{
   await lockRecord(c,req.user.id,item.collection,item.record_id);const old=await c.query('SELECT payload,deleted_at,version FROM ccfs_records WHERE user_id=$1 AND collection=$2 AND record_id=$3 FOR UPDATE',[req.user.id,item.collection,item.record_id]);
   if(old.rowCount){if(JSON.stringify(old.rows[0].payload)===JSON.stringify(item.payload)&&Boolean(old.rows[0].deleted_at)===Boolean(item.deleted_at))return 'unchanged';
    await c.query('INSERT INTO ccfs_conflicts(user_id,collection,record_id,base_version,remote_version,local_payload,remote_payload,local_deleted,remote_deleted) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[req.user.id,item.collection,item.record_id,0,Number(old.rows[0].version),item.payload,old.rows[0].payload,Boolean(item.deleted_at),Boolean(old.rows[0].deleted_at)]);return 'conflict';}
   await applyOperation(c,req.user.id,{opId:randomUUID(),action:item.deleted_at?'delete':'put',collection:item.collection,recordId:item.record_id,baseVersion:0,payload:item.payload});return 'created';
  });if(out==='created')created++;else if(out==='unchanged')unchanged++;else conflicted++;
 }
 res.json({created,unchanged,conflicted,note:'Existing differing records were retained and require explicit conflict resolution'});
}));
registerAiRoutes(app, auth, asyncRoute, db);
registerAiRetrievalRoutes(app, auth, asyncRoute, db);
registerAiPermissionRoutes(app, auth, asyncRoute, db);
registerAiHistoryRoutes(app, auth, asyncRoute, db);
app.use((err,_req,res,_next)=>{if(err?.type==='entity.too.large')return res.status(413).json({error:'Body too large'});
 if(err instanceof SyntaxError&&'body'in err)return res.status(400).json({error:'Invalid JSON'});
 // Never expose SQL, credentials or internal error details to clients or logs.
 console.error('CCFS API internal failure',err?.code||err?.name||'unknown');res.status(500).json({error:'Internal server error'});
});
const server=app.listen(cfg.port,cfg.host,()=>console.log(`CCFS sync API listening on ${cfg.host}:${cfg.port}`));
process.on('SIGTERM',()=>server.close(()=>db.pool.end()));

