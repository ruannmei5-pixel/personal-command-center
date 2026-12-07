// Phase 7.3.1 — HOST PC network adapter byte counters only.
// Never reports these counters as remote router traffic, internet speed, or threat detection.
// Fixed PowerShell command; no arguments from browser or user are interpolated into it.
import { spawn } from 'node:child_process';
const SCRIPT = "$ErrorActionPreference='Stop'; Get-NetAdapter | Where-Object {$_.Status -eq 'Up'} | Get-NetAdapterStatistics | Select-Object Name,ReceivedBytes,SentBytes | ConvertTo-Json -Compress";
export function normalizeWindowsAdapters(raw) {
  let parsed;
  try { parsed=typeof raw==='string'?JSON.parse(raw):raw; } catch { return []; }
  const rows=Array.isArray(parsed)?parsed:[parsed];
  const used=new Set();const result=[];
  for(const entry of rows) {
    if(!entry||typeof entry.Name!=='string')continue;
    const name=entry.Name.trim().slice(0,90);
    if(!name||used.has(name))continue;
    if(![entry.ReceivedBytes,entry.SentBytes].every(v=>typeof v==='number'||(typeof v==='string'&&/^\d+$/.test(v))))continue;
    const rx=Number(entry.ReceivedBytes),tx=Number(entry.SentBytes);
    if(!Number.isSafeInteger(rx)||rx<0||!Number.isSafeInteger(tx)||tx<0)continue;
    used.add(name);result.push({name,rxBytes:rx,txBytes:tx});
    if(result.length===16)break;
  }
  return result;
}
export function readWindowsHostTelemetry({spawnFn=spawn, timeoutMs=6000}={}) {
  return new Promise(resolve=>{
    let output='',settled=false,timer;
    const done=value=>{if(settled)return;settled=true;clearTimeout(timer);resolve(value);};
    let child;
    try {child=spawnFn('powershell.exe',['-NoProfile','-NonInteractive','-Command',SCRIPT],{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});}
    catch {done({available:false,reason:'Host telemetry process unavailable'});return;}
    timer=setTimeout(()=>{child.kill();done({available:false,reason:'Host adapter query timed out'});},timeoutMs);
    child.stdout?.on('data',part=>{output=(output+part).slice(-32000);});
    child.stderr?.on('data',()=>{});
    child.once('error',()=>done({available:false,reason:'PowerShell or adapter counters unavailable'}));
    child.once('close',code=>{
      if(code!==0){done({available:false,reason:'Windows adapter counters unavailable'});return;}
      const interfaces=normalizeWindowsAdapters(output);
      done(interfaces.length?{available:true,source:'windows-host-adapter-counters',observedAt:new Date().toISOString(),interfaces}:
        {available:false,reason:'No active network adapters with valid counters'});
    });
  });
}
export async function readHostTelemetry(options={}) {
  if((options.platform??process.platform)!=='win32')return {available:false,reason:'Host RX/TX telemetry is supported on Windows only in this release'};
  return readWindowsHostTelemetry(options);
}
