// Rates represent host adapter counters (not a remote AP, WAN speed, or speed test).
const finiteInt=x=>Number.isSafeInteger(x)&&x>=0;
export function calculateHostRates(previous,current) {
  if(!previous||!current||!Number.isFinite(Date.parse(previous.observedAt))||!Number.isFinite(Date.parse(current.observedAt)))return {};
  const seconds=(Date.parse(current.observedAt)-Date.parse(previous.observedAt))/1000;
  if(seconds<=0||seconds>60)return {};
  const old=new Map((previous.interfaces||[]).map(v=>[v.name,v]));
  const results={};
  for(const entry of current.interfaces||[]) {
    const before=old.get(entry.name);
    if(!before||![before.rxBytes,before.txBytes,entry.rxBytes,entry.txBytes].every(finiteInt))continue;
    const rxDelta=entry.rxBytes-before.rxBytes,txDelta=entry.txBytes-before.txBytes;
    if(rxDelta<0||txDelta<0)continue; // Interface reset: no negative or fabricated speed.
    results[entry.name]={rxMbps:Number((rxDelta*8/seconds/1e6).toFixed(3)),txMbps:Number((txDelta*8/seconds/1e6).toFixed(3))};
  }
  return results;
}
