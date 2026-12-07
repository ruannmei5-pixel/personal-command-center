// CCFS opt-in local monitoring agent. Runs only on loopback. Never scans networks.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { isPrivateOrLoopbackIPv4, normalizeAllowlist, runPing } from './agentUtils.mjs';
import { readHostTelemetry } from './hostTelemetry.mjs'; // CCFS_PHASE_7_3_1_HOST_COUNTERS
const ROOT = dirname(fileURLToPath(import.meta.url));
const HOST='127.0.0.1', PORT=4318;
let active=0;
const lastCheck=new Map();
async function allowed(){const data=JSON.parse(await readFile(join(ROOT,'targets.json'),'utf8'));return normalizeAllowlist(data);}
function json(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));}
function safeOrigin(req){const origin=req.headers.origin;if(!origin)return true;return origin==='http://localhost:5173'||origin==='http://127.0.0.1:5173';}
const server=http.createServer(async(req,res)=>{
  if(!safeOrigin(req)||req.headers['x-ccfs-agent']!=='1'){json(res,403,{error:'Local CCFS client only'});return;}
  try{
    const list=await allowed();
    if(req.method==='GET' && req.url==='/api/monitor/health'){
      json(res,200,{connected:true,mode:'real',source:'local-agent',allowedIPv4:list});return;
    }
    if(req.method==='GET' && req.url==='/api/monitor/telemetry'){
      // Windows PC adapters only. This does not read counters from the approved remote device.
      json(res,200,await readHostTelemetry());return;
    }
    if(req.method==='POST' && req.url==='/api/monitor/probe'){
      if(req.headers['content-type']?.split(';')[0]!=='application/json'){json(res,415,{error:'JSON required'});return;}
      let text='';for await(const chunk of req){text+=chunk.toString('utf8');if(text.length>2048){json(res,413,{error:'Request too large'});return;}}
      let data;try{data=JSON.parse(text);}catch{json(res,400,{error:'Malformed JSON'});return;}
      const address=data?.address;
      if(typeof address!=='string'||!isPrivateOrLoopbackIPv4(address)||!list.includes(address)){
        json(res,403,{error:'Address not in explicit local-agent allowlist'});return;
      }
      if(active>=2){json(res,429,{error:'Too many simultaneous checks'});return;}
      const last=lastCheck.get(address)||0;
      if(Date.now()-last<4000){json(res,429,{error:'Wait 4 seconds before checking this device again'});return;}
      active++;lastCheck.set(address,Date.now());
      try{const result=await runPing(address);json(res,200,result);}finally{active--;}
      return;
    }
    json(res,404,{error:'Not found'});
  }catch(e){json(res,503,{error:e.message||'Local agent error'});}
});
server.listen(PORT,HOST,()=>console.log(`CCFS local monitor agent listening at http://${HOST}:${PORT}. Only addresses in agent/targets.json are permitted.`));
