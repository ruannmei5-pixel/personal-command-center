import { Activity, AlertCircle, CheckCircle2, Clock3, Layers3 } from 'lucide-react';
import { deviceHealth, fleetHealth } from './nocHealth.mjs';
import './noc-health.css';

const fmt=(v,unit='')=>v===null||v===undefined?'—':`${v}${unit}`;
const time=at=>new Date(at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const date=at=>new Date(at).toLocaleString('id-ID');
function Metric({label,value,icon:Icon}) {
  return <div className="noc-metric"><span>{Icon&&<Icon size={16}/>} {label}</span><strong>{value}</strong></div>;
}
export function NocFleet({devices,agent,now}) {
  const {counts,alerts}=fleetHealth(devices,agent,now);
  return <section className="panel noc-fleet" aria-label="Network health overview">
    <div className="noc-head"><div><h2><Activity size={19}/> Network Health</h2><p>ICMP · data agent lokal</p></div><span className="noc-source">{agent.connected?'Agent connected':'Agent offline'}</span></div>
    <div className="noc-metrics">
      <Metric label="Devices" value={counts.total} icon={Layers3}/>
      <Metric label="Responding" value={counts.up} icon={CheckCircle2}/>
      <Metric label="No reply" value={counts.down} icon={AlertCircle}/>
      <Metric label="Unknown" value={counts.unknown} icon={Clock3}/>
    </div>
    {alerts.length>0?<details className="noc-alerts" open><summary><AlertCircle size={16}/> {alerts.length} perangkat tanpa respons ICMP</summary><ul>{alerts.map(a=><li key={a.id}><strong>{a.name}</strong><span>{a.kind==='repeated'?'2 pengukuran tanpa balasan berurutan':'Pengukuran terakhir tanpa balasan'} · {date(a.at)}</span></li>)}</ul></details>:<p className="noc-note">{counts.up>0?'Tidak ada alert dari sampel terkini.':'Belum ada respons ICMP terkini.'} {counts.unknown>0?`${counts.unknown} status belum diketahui.`:''}</p>}
    <details className="noc-info"><summary>Info status</summary><p>Data terkini berlaku 2 menit ketika agent aktif dan IP disetujui. Tidak ada respons ICMP tidak membuktikan perangkat mati. Alert mengikuti pengukuran yang tersedia, bukan pemantauan terus-menerus.</p></details>
  </section>;
}
function Series({rows,field,label,unit,maxFixed}) {
  const valid=rows.filter(s=>s[field]!==null);
  const top=maxFixed??Math.max(1,...valid.map(s=>s[field]));
  const x=i=>40+i*480/Math.max(1,rows.length-1);
  const y=v=>130-v/top*100;
  const segments=[]; let part=[];
  rows.forEach((s,i)=>{if(s[field]===null){if(part.length)segments.push(part);part=[];}else part.push(`${x(i)},${y(s[field])}`);}); if(part.length)segments.push(part);
  return <div className="noc-series"><div className="noc-series-head"><h3>{label}</h3><span>{valid.length} sampel</span></div>
    {!valid.length?<div className="noc-empty">Belum ada data</div>:<><svg viewBox="0 0 540 160" role="img" aria-label={`${label}, ${valid.length} sampel, urutan waktu`}>
      {[0,.5,1].map(t=><g key={t}><line x1="40" x2="520" y1={y(top*t)} y2={y(top*t)} stroke="currentColor" opacity=".15"/><text x="34" y={y(top*t)+3} textAnchor="end" fontSize="10" fill="currentColor">{Math.round(top*t*10)/10}</text></g>)}
      {segments.map((p,i)=><polyline key={i} points={p.join(' ')} fill="none" stroke={field==='loss'?'#eaa077':'var(--accent)'} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>)}
      {rows.map((s,i)=>s[field]===null?null:<circle key={`${s.at}:${i}`} cx={x(i)} cy={y(s[field])} r="3" fill={field==='loss'?'#eaa077':'var(--accent)'}><title>{date(s.at)} · {s[field]} {unit}</title></circle>)}
      <text x="40" y="151" fontSize="10" fill="currentColor">{time(rows[0].at)}</text><text x="520" y="151" fontSize="10" fill="currentColor" textAnchor="end">{time(rows.at(-1).at)}</text>
    </svg><p className="noc-note">Urutan sampel · {unit} · interval bisa berbeda</p></>}
  </div>;
}
export function NocDeviceHistory({device,agent,now}) {
  const h=deviceHealth(device,agent,now);
  return <section className="noc-history" aria-label="Historical device health">
    <div className="noc-head"><div><h2>Connection History</h2><p>{h.count} pengukuran tersimpan</p></div><span className="noc-source">{h.fresh?'Recent':'Historical'}</span></div>
    <div className="noc-metrics noc-history-metrics">
      <Metric label="Response rate" value={fmt(h.responsePct,'%')}/><Metric label="Packet loss" value={fmt(h.lossPct,'%')}/><Metric label="Mean RTT" value={fmt(h.meanRtt,' ms')}/><Metric label="Peak RTT" value={fmt(h.peakRtt,' ms')}/>
    </div>
    <Series rows={h.rows} field="rtt" label="Latency" unit="ms"/>
    <Series rows={h.rows} field="loss" label="Packet loss" unit="%" maxFixed={100}/>
    <details className="noc-info"><summary>Info statistik</summary><p>Response rate: {h.responseCount}/{h.count} pengukuran mendapat balasan. Ini bukan uptime waktu nyata. Packet loss dihitung dari seluruh paket pada sampel tersimpan. RTT kosong tidak dianggap nol. Maksimal 60 sampel; tidak ada data buatan.</p></details>
  </section>;
}
