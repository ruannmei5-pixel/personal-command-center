import {useState} from 'react';
import {Download,Activity} from 'lucide-react';
import {trafficSummary,trafficCsv,icmpCsv} from './trafficHistory.mjs';
import './traffic-history.css'; // CCFS_MOTION_V33
const fmt=v=>v===null?'—':v.toFixed(3)+' Mbps';
function save(name,data){const url=URL.createObjectURL(new Blob(['\uFEFF',data],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}}
function Graph({rows}){
 const start=Date.parse(rows[0].at),end=Date.parse(rows.at(-1).at),max=Math.max(.001,...rows.flatMap(r=>[r.rx,r.tx]));
 const x=r=>48+(Date.parse(r.at)-start)/Math.max(1,end-start)*512,y=v=>126-v/max*100;
 function segments(k){const out=[];let part=[];rows.forEach((r,i)=>{if(i&&Date.parse(r.at)-Date.parse(rows[i-1].at)>12000){out.push(part);part=[];}part.push(`${x(r)},${y(r[k])}`);});if(part.length)out.push(part);return out;}
 return <svg viewBox="0 0 580 155" role="img" aria-label="Measured host RX and TX Mbps over time">
 {[0,.5,1].map(t=><g key={t}><line x1="48" x2="560" y1={y(t*max)} y2={y(t*max)} stroke="currentColor" opacity=".15"/><text x="42" y={y(t*max)+3} textAnchor="end" fill="currentColor" fontSize="10">{(t*max).toFixed(3)}</text></g>)}
 {['rx','tx'].map(k=><g key={k} stroke={k==='rx'?'#27c9dc':'var(--accent)'}>{segments(k).map((p,i)=><polyline className="m33-measured-line" key={i} points={p.join(' ')} fill="none" strokeWidth="2"/>)}{rows.map(r=><circle className={r===rows.at(-1)?"m33-latest-point":undefined} key={r.at} cx={x(r)} cy={y(r[k])} r="2" fill={k==='rx'?'#27c9dc':'var(--accent)'}><title>{new Date(r.at).toLocaleString()} · {k.toUpperCase()} {r[k]} Mbps</title></circle>)}</g>)}
 <text x="48" y="148" fill="currentColor" fontSize="10">{new Date(start).toLocaleTimeString()}</text><text x="560" y="148" textAnchor="end" fill="currentColor" fontSize="10">{new Date(end).toLocaleTimeString()}</text></svg>;
}
export default function TrafficHistory({rows,adapter,connected,devices,onClear}){
 const [range,setRange]=useState(15),[choice,setChoice]=useState('');
 const names=[...new Set(rows.map(r=>r.name))];const name=names.includes(choice)?choice:adapter||names[0]||'';
 const all=rows.filter(r=>r.name===name),end=Date.parse(all.at(-1)?.at),visible=all.filter(r=>Date.parse(r.at)>=end-range*60000),s=trafficSummary(visible);
 return <section className="noc-traffic"><header><div><h2><Activity size={18}/> Traffic History</h2><p>Host adapter · {connected?'Session data':'Historical · agent offline'}</p></div><div className="noc-traffic-controls"><label>Adapter <select value={name} onChange={e=>setChoice(e.target.value)}>{[...new Set([name,...names])].map(n=><option key={n}>{n}</option>)}</select></label><label>Range <select value={range} onChange={e=>setRange(Number(e.target.value))}>{[5,15,60].map(n=><option key={n} value={n}>{n} min</option>)}</select></label></div></header>
 <div className="noc-traffic-metrics">{[['Avg RX',s.avgRx],['Avg TX',s.avgTx],['Peak RX',s.peakRx],['Peak TX',s.peakTx]].map(([k,v])=><div key={k}><small>{k}</small><strong>{fmt(v)}</strong></div>)}</div>
 <div className="noc-traffic-chart"><p><span style={{color:'#27c9dc'}}>● RX</span> · <span style={{color:'var(--accent)'}}>● TX</span> · {s.count} samples</p>{visible.length?<Graph rows={visible}/>:<p>Menunggu dua sampel counter adapter yang valid.</p>}</div>
 <div className="noc-traffic-actions"><button type="button" className="secondary-button" disabled={!visible.length} onClick={()=>save('ccfs-host-traffic.csv',trafficCsv(visible))}><Download size={15}/> Traffic CSV</button><button type="button" className="secondary-button" disabled={!devices.some(d=>d.history?.length)} onClick={()=>save('ccfs-icmp-report.csv',icmpCsv(devices))}><Download size={15}/> ICMP CSV</button><button type="button" className="secondary-button" disabled={!rows.length} onClick={()=>{if(window.confirm('Hapus histori trafik sesi ini?'))onClear();}}>Clear history</button></div>
 <details><summary>Info data</summary><p>Range berakhir pada sampel terakhir adapter. Rata-rata per sampel, bukan rata-rata berbobot waktu. Maksimal 1.200 sampel gabungan dalam memori halaman. Jeda pengukuran tidak dianggap nol. Trafik adapter laptop bukan bandwidth internet atau trafik AP. CSV ICMP berisi nama perangkat dan histori tersimpan, tanpa alamat IP. Tidak ada unggahan otomatis.</p></details></section>;
}
