import { useMemo } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { buildIntelligentInsights } from './intelligentInsights.mjs';
import './intelligent-insights.css';
const icons={warning:AlertTriangle,success:CheckCircle2,info:Activity};
export default function IntelligentInsightsPanel({report,tasks=[],events=[]}){
 const data=useMemo(()=>buildIntelligentInsights(report,tasks,events),[report,tasks,events]);
 if(!data)return null;
 const max=Math.max(1,...data.trend.points.map(p=>p.count));
 return <section className="panel ccfs-insights" aria-label="Intelligent Analytics insights">
   <header className="ccfs-insights-head"><div><span className="eyebrow">PHASE 7.4 · INTELLIGENT ANALYTICS</span><h2><Sparkles size={18} aria-hidden="true"/> Smart Insights</h2><p>Rekomendasi lokal berdasarkan data nyata, bukan jawaban model AI atau tindakan otomatis.</p></div><span className="ccfs-insights-pill"><ShieldCheck size={14}/> Read only</span></header>
   <div className="ccfs-insights-cards">{data.notices.map((n,i)=>{const Icon=icons[n.kind]||Activity;return <article key={i} className={'ccfs-insights-card ccfs-insights-'+n.kind}><Icon size={18} aria-hidden="true"/><div><strong>{n.title}</strong><p>{n.detail}</p></div></article>;})}</div>
   <div className="ccfs-insights-timeline"><div><h3>Event perubahan Tasks yang masih tersimpan</h3><p>{data.trend.total} event tercatat dalam data yang dipilih, mencakup {data.trend.coverage} tanggal yang masih tersedia.</p></div>
     {!data.trend.points.length ? <p className="ccfs-insights-empty">Tidak ada riwayat perubahan yang tersedia. Tidak ada grafik fiktif yang ditampilkan.</p> :
     <div className="ccfs-insights-chart" role="img" aria-label="Jumlah event historis per tanggal UTC">
       {data.trend.points.map(p=><div className="ccfs-insights-day" key={p.date} title={`${p.date}: ${p.count} event`}><span>{p.count}</span><div className="ccfs-insights-bar" style={{height:`${Math.max(8,p.count/max*100)}%`}}/><small>{p.date.slice(5)}</small></div>)}
     </div>}
     <p className="ccfs-insights-note">{data.trend.disclaimer} {data.scope}</p>
   </div>
 </section>;
}
