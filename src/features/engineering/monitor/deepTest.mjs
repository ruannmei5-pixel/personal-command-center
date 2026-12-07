// Phase 7.3.1: bounded, opt-in deep ICMP session. Measurements always come from caller's agent.
export const DEEP_TEST_WINDOW_MS = 15000;
export const DEEP_TEST_ATTEMPTS = 3;
const INTERVAL_MS = 5000; // Local monitoring agent enforces >=4s cooldown per address.

function aborted() { const e = new Error('Pengujian dibatalkan'); e.name = 'AbortError'; return e; }
export function abortableWait(ms, signal) {
  if (signal?.aborted) return Promise.reject(aborted());
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); resolve(); }, ms);
    function stop() { clearTimeout(timer); signal?.removeEventListener('abort', stop); reject(aborted()); }
    signal?.addEventListener('abort', stop, {once:true});
  });
}
export function summarizeDeepRun(samples, attempts, durationMs) {
  const valid=Array.isArray(samples)?samples.filter(x=>x&&x.source==='local-agent'&&x.sent===3&&Number.isInteger(x.replies)&&x.replies>=0&&x.replies<=3&&typeof x.packetLossPct==='number'&&Number.isFinite(x.packetLossPct)&&x.packetLossPct>=0&&x.packetLossPct<=100):[];
  const rtts=valid.filter(s=>typeof s.latencyMs==='number'&&Number.isFinite(s.latencyMs)&&s.latencyMs>=0).map(s=>s.latencyMs);
  const avg=xs=>xs.length?Number((xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(2)):null;
  return {attempts,measured:valid.length,failures:attempts-valid.length,durationMs,
    avgLossPct:avg(valid.map(s=>s.packetLossPct)),avgRttMs:avg(rtts),peakRttMs:rtts.length?Math.max(...rtts):null,
    noReply:valid.filter(s=>s.replies===0).length,
    status:valid.length===0?'unavailable':valid.length<attempts?'partial':'completed'};
}
export async function runDeepTest({address, probe, signal, onAttempt=()=>{},onSample=()=>{},onFailure=()=>{},now=()=>Date.now(),wait=abortableWait}) {
  if(typeof address!=='string'||typeof probe!=='function')throw new TypeError('Deep test requires approved address and probe');
  const began=now(), samples=[];
  let lastProbeStarted = -Infinity;
  for(let i=0;i<DEEP_TEST_ATTEMPTS;i++) {
    if(signal?.aborted)throw aborted();
    await wait(Math.max(0,Math.max(began+i*INTERVAL_MS,lastProbeStarted+INTERVAL_MS)-now()),signal);
    if(signal?.aborted)throw aborted();
    lastProbeStarted=now();
    onAttempt(i+1);
    try {
      const sample=await probe(address,signal);
      if(signal?.aborted)throw aborted();
      // Do not invent results when the agent did not return a valid local observation.
      if(!sample||sample.source!=='local-agent'||sample.sent!==3||!['up','down'].includes(sample.status)||typeof sample.packetLossPct!=='number'||!Number.isFinite(sample.packetLossPct))throw new Error('Pengukuran ICMP tidak valid');
      samples.push(sample);onSample(sample,i+1);
    } catch(err) {
      if(signal?.aborted||err?.name==='AbortError')throw aborted();
      onFailure(String(err?.message||'Probe failed').slice(0,160),i+1);
    }
  }
  await wait(Math.max(0,began+DEEP_TEST_WINDOW_MS-now()),signal);
  if(signal?.aborted)throw aborted();
  return summarizeDeepRun(samples,DEEP_TEST_ATTEMPTS,Math.max(0,now()-began));
}
