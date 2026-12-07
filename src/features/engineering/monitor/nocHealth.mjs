// Phase 8.1.1: read-only summaries of retained local-agent observations.
export const FRESH_MS=120000;
const round=n=>Math.round(n*10)/10;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function observations(device,now=Date.now()) {
  const rows=Array.isArray(device?.history)?device.history:[];
  return rows.filter(s=>s&&s.source==='local-agent'&&typeof s.at==='string'&&Number.isFinite(Date.parse(s.at))&&Date.parse(s.at)<=now&&s.sent===3&&Number.isInteger(s.replies)&&s.replies>=0&&s.replies<=3&&s.status===(s.replies?'up':'down'))
    .map(s=>({at:s.at,status:s.status,sent:s.sent,replies:s.replies,loss:round((s.sent-s.replies)/s.sent*100),rtt:s.replies>0&&finite(s.latencyMs)&&s.latencyMs>=0&&s.latencyMs<=60000?s.latencyMs:null}))
    .sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-60);
}
export function deviceHealth(device,agent,now=Date.now()) {
  const rows=observations(device,now),last=rows.at(-1),prev=rows.at(-2);
  const approved=Boolean(agent?.connected&&Array.isArray(agent.allowedIPv4)&&agent.allowedIPv4.includes(device?.address));
  const fresh=Boolean(approved&&last&&now-Date.parse(last.at)<=FRESH_MS);
  const sent=rows.reduce((n,s)=>n+s.sent,0),replies=rows.reduce((n,s)=>n+s.replies,0);
  const rtt=rows.map(s=>s.rtt).filter(finite);
  const responseCount=rows.filter(s=>s.status==='up').length;
  const alert=fresh&&last.status==='down'?(prev?.status==='down'&&Date.parse(last.at)>Date.parse(prev.at)&&Date.parse(last.at)-Date.parse(prev.at)<=FRESH_MS?'repeated':'single'):null;
  return {rows,last,approved,fresh,alert, count:rows.length,responseCount,responsePct:rows.length?round(responseCount/rows.length*100):null,lossPct:sent?round((sent-replies)/sent*100):null,meanRtt:rtt.length?round(rtt.reduce((a,b)=>a+b,0)/rtt.length):null,peakRtt:rtt.length?Math.max(...rtt):null};
}
export function fleetHealth(devices,agent,now=Date.now()) {
  const counts={total:0,up:0,down:0,unknown:0},alerts=[];
  for(const device of Array.isArray(devices)?devices:[]) {
    if(!device)continue;
    counts.total++;
    const h=deviceHealth(device,agent,now);
    if(!h.fresh)counts.unknown++;
    else if(h.last.status==='up')counts.up++;
    else counts.down++;
    if(h.alert)alerts.push({id:device.id,name:device.name,at:h.last.at,kind:h.alert});
  }
  alerts.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  return {counts,alerts};
}
