import {useMemo,useState} from 'react';
import {BrainCircuit,ClipboardCopy,RefreshCw,ShieldCheck} from 'lucide-react';
import {generateReviewPrompt,summarizeDevice} from './networkInsights.mjs';
import './network-insights.css';

/** Opt-in AI handoff: nothing is sent over network by this panel. */
export default function NetworkInsightsPanel({devices=[],agent,now}){
  const [id,setId]=useState('');
  const [notice,setNotice]=useState('');
  const selected=devices.find(d=>d.id===id)??devices[0];
  const report=useMemo(()=>selected?summarizeDevice(selected,agent,now):null,[selected,agent,now]);
  const prompt=report?generateReviewPrompt(report):'';
  async function copy(){
    if(!prompt)return;
    try{await navigator.clipboard.writeText(prompt);setNotice('Ringkasan tanpa nama/IP disalin. Tinjau kembali sebelum menempelkannya ke AI Assistant.');}
    catch{setNotice('Clipboard tidak tersedia. Pilih teks ringkasan secara manual.');}
  }
  return <section className="panel nm-insights" aria-label="Network Insights Phase 7.3">
    <header className="nm-insights-head"><div><span className="eyebrow">PHASE 7.3 · NETWORK INSIGHTS</span><h2><BrainCircuit size={20}/> Historical Network Insights</h2><p>Analisis lokal berbasis aturan, bukan hasil diagnosis model AI. Tidak memicu ping atau mengubah konfigurasi.</p></div><span className="nm-insights-safe"><ShieldCheck size={14}/> Read-only</span></header>
    {!devices.length?<p role="status">Tambahkan perangkat dan ukur melalui agent untuk melihat insight.</p>:<>
      <label className="nm-insights-choice">Pilih perangkat <select value={selected?.id||''} onChange={e=>{setId(e.target.value);setNotice('')}}>{devices.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
      <div className="nm-insights-metrics">{[['Sampel',report.count],['No ICMP reply',report.downCount],['Rata-rata packet loss',report.avgLoss===null?'—':`${report.avgLoss}%`],['Median RTT',report.medianRtt===null?'—':`${report.medianRtt.toFixed(1)} ms`]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
      <p className="nm-insights-status">{report.fresh?'Pengukuran terbaru (≤ 2 menit), agent aktif dan IP diizinkan.':'Status saat ini tidak dapat disimpulkan dari riwayat yang tersedia.'}</p>
      <ul className="nm-insights-findings">{report.findings.map((f,i)=><li className={`nm-insights-${f.severity}`} key={`${f.title}:${i}`}><strong>{f.title}</strong><span>{f.detail}</span></li>)}</ul>
      <div className="nm-insights-handoff"><div><h3>Review bersama AI (opsional)</h3><p>Hanya membuat draft ringkasan. Tidak ada pengiriman otomatis dan tidak mencantumkan alamat IP, nama perangkat, atau catatan inventaris.</p></div><button type="button" className="secondary-button" disabled={!prompt} onClick={copy}><ClipboardCopy size={15}/> Copy AI prompt</button><a href="#/ai-assistant">Buka AI Assistant</a></div>
      {prompt&&<details className="nm-insights-draft"><summary>Pratinjau data yang akan disalin</summary><pre>{prompt}</pre></details>}
      {notice&&<p role="status" className="nm-insights-status">{notice}</p>}
    </>}
  </section>;
}
