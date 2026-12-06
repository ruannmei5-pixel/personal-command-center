// Agent utilities: no scanning or arbitrary OS command execution.
import { spawn } from 'node:child_process';
export function parseIPv4(value) {
  if(typeof value!=='string') return null;
  const p=value.trim().split('.');
  if(p.length!==4||p.some(s=>!/^(0|[1-9]\d{0,2})$/.test(s)||Number(s)>255))return null;
  return p.map(Number);
}
export function isPrivateOrLoopbackIPv4(value){
  const p=parseIPv4(value);if(!p)return false;
  return p[0]===10||p[0]===127||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168);
}
export function normalizeAllowlist(raw){
  const values=Array.isArray(raw?.allowedIPv4)?raw.allowedIPv4:[];
  return [...new Set(values.filter(isPrivateOrLoopbackIPv4))].slice(0,30);
}
export function parsePingOutput({stdout='',stderr='',exitCode=1,timedOut=false,sent=3}={}){
  if(/not found|not recognized|permission denied|operation not permitted|socket:/.test(stderr.toLowerCase()))
    return {error:'Ping executable is unavailable or blocked.'};
  if(timedOut)return {error:'Local ping process timed out.'};
  const matches=[...stdout.matchAll(/\btime\s*(=|<)\s*(\d+(?:[.,]\d+)?)\s*ms\b/gi)];
  const replies=Math.min(sent,matches.length);
  const durations=matches.filter(m=>m[1]==='=').map(m=>Number(m[2].replace(',','.'))).filter(Number.isFinite);
  const underOneMs=replies>0&&durations.length===0&&matches.some(m=>m[1]==='<');
  if(exitCode===0 && replies===0)return {error:'Ping output could not be parsed; no status inferred.'};
  // Only recognized no-reply ICMP outcomes count as a down observation.
  if(!replies && !/(request timed out|destination (host|net|network) unreachable|general failure|100% (packet )?loss|100% loss|received = 0|0 received|0 packets received)/i.test(stdout))
    return {error:'Ping output could not be parsed; no status inferred.'};
  
  if(!replies && exitCode===null && !stdout.trim())return {error:'Ping process could not complete.'};
  return {status:replies?'up':'down',replies,sent,latencyMs:durations.length?Number((durations.reduce((a,b)=>a+b,0)/durations.length).toFixed(2)):null,
    underOneMs,packetLossPct:Number(((sent-replies)*100/sent).toFixed(1))};
}
export function runPing(address,{platform=process.platform,spawnFn=spawn,timeoutMs=9000}={}){
  if(!isPrivateOrLoopbackIPv4(address))return Promise.reject(new Error('Only private or loopback IPv4 addresses are permitted.'));
  const args=platform==='win32'?['-n','3','-w','1500',address]:['-n','-c','3','-W','2',address];
  return new Promise((resolve,reject)=>{
    let stdout='',stderr='',timedOut=false,done=false;
    const proc=spawnFn('ping',args,{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
    const timer=setTimeout(()=>{timedOut=true;proc.kill();},timeoutMs);
    proc.stdout?.on('data',chunk=>{stdout=(stdout+chunk).slice(-12000)});
    proc.stderr?.on('data',chunk=>{stderr=(stderr+chunk).slice(-4000)});
    const finish=(err,code)=>{if(done)return;done=true;clearTimeout(timer);if(err){reject(err);return;}const value=parsePingOutput({stdout,stderr,exitCode:code,timedOut});if(value.error)reject(new Error(value.error));else resolve({...value,address,at:new Date().toISOString(),source:'local-agent'});};
    proc.once('error',e=>finish(e,null));proc.once('close',code=>finish(null,code));
  });
}
