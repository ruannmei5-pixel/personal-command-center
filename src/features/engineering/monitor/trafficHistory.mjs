import {observations} from './nocHealth.mjs';
export const LIMIT=1200;
const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
export function appendTraffic(old,report,rates){
 if(report?.source!=='windows-host-adapter-counters'||report.available!==true||!Number.isFinite(Date.parse(report.observedAt)))return old;
 const at=new Date(report.observedAt).toISOString();
 const fresh=Object.entries(rates||{}).filter(([name,v])=>name&&valid(v?.rxMbps)&&valid(v?.txMbps)).map(([name,v])=>({at,name,rx:v.rxMbps,tx:v.txMbps}));
 const map=new Map([...old,...fresh].map(r=>[JSON.stringify([r.name,r.at]),r]));
 return [...map.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-LIMIT);
}
export function trafficSummary(rows){
 const avg=k=>rows.length?rows.reduce((s,r)=>s+r[k],0)/rows.length:null;
 const peak=k=>rows.length?Math.max(...rows.map(r=>r[k])):null;
 return {count:rows.length,avgRx:avg('rx'),avgTx:avg('tx'),peakRx:peak('rx'),peakTx:peak('tx')};
}
export function cell(v){let s=String(v??'');if(/^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
const csv=rows=>rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
export function trafficCsv(rows){return csv([['observed_at_utc','adapter','rx_mbps','tx_mbps','source'],...rows.map(r=>[r.at,r.name,r.rx,r.tx,'windows-host-adapter-counters'])]);}
export function icmpCsv(devices,now=Date.now()){return csv([['observed_at_utc','device','status','sent','replies','packet_loss_pct','rtt_ms','source'],...devices.flatMap(d=>observations(d,now).map(r=>[r.at,d.name,r.status,r.sent,r.replies,r.loss,r.rtt,'local-agent']))]);}
