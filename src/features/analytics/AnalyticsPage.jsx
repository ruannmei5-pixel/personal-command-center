import { useMemo, useState } from 'react';
import { Activity, CalendarDays, CheckCircle2, Clock3, Download, Layers3, ListTodo, RefreshCw, ShieldCheck, TrendingUp } from 'lucide-react';
import { FILTERS, PERIODS, analyticsCsv, calculateAnalytics, localDate } from './analyticsModel.mjs';
import './analytics.css';
import IntelligentInsightsPanel from './IntelligentInsightsPanel.jsx'; // CCFS_PHASE_7_4_INSIGHTS

function MeterGroup({ title, data, icon: Icon }) {
  const rows = Object.entries(data || {});
  const max = Math.max(1,...rows.map(([,value])=>typeof value==='number'?value:value.total));
  return <section className="panel ccfs-an-panel"><h2><Icon size={18}/>{title}</h2>
    {rows.every(([,v])=>(typeof v==='number'?v:v.total)===0) ? <p className="ccfs-an-empty">Belum ada data untuk ditampilkan.</p> : <div className="ccfs-an-bars">{rows.map(([name, item])=>{
      const value = typeof item==='number' ? item : item.total;
      return <div className="ccfs-an-bar" key={name}><div className="ccfs-an-bar-top"><span>{name}</span><strong>{value}</strong></div><div className="ccfs-an-track" role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}><div style={{width:`${value/max*100}%`}}/></div></div>;
    })}</div>}
  </section>;
}
function download(report) {
  const csv=analyticsCsv(report); if (!csv)return;
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download=`ccfs-analytics-${report.today}.csv`;
  document.body.appendChild(anchor);
  try{anchor.click();}finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
/** Derived from existing Tasks and Calendar records. No fabricated activity, AI requests or mutations. */
export default function AnalyticsPage({tasks=[],events=[],dataStatus='loading'}) {
  const [period,setPeriod]=useState(7);
  const [filter,setFilter]=useState('all');
  const [today,setToday]=useState(localDate);
  const [notice,setNotice]=useState('');
  const ready=dataStatus==='ready' && Array.isArray(tasks) && Array.isArray(events);
  const report=useMemo(()=>ready?calculateAnalytics(tasks,events,{today,period,filter}):null,[ready,tasks,events,today,period,filter]);
  return <main className="page-content ccfs-an-page">
    <header className="page-title ccfs-an-head"><div><span className="eyebrow">PHASE 6 · WORKSPACE INSIGHTS</span><h1>Analytics</h1><p>Statistik nyata dari Tasks dan Calendar yang sedang dimuat. Tidak menggunakan data buatan.</p></div><span className="ccfs-an-local"><ShieldCheck size={15}/> Data lokal</span></header>
    <div className="ccfs-an-controls panel">
      <label>Periode deadline <select value={period} onChange={e=>setPeriod(Number(e.target.value))}>{PERIODS.map(n=><option value={n} key={n}>{n} hari</option>)}</select></label>
      <label>Status tugas <select value={filter} onChange={e=>setFilter(e.target.value)}>{FILTERS.map((v,i)=><option value={v} key={v}>{['Semua tugas','Belum selesai','Selesai'][i]}</option>)}</select></label>
      <button type="button" className="secondary-button" onClick={()=>{setToday(localDate());setNotice('Periode dan tanggal evaluasi diperbarui.')}}><RefreshCw size={15}/> Refresh</button>
      <button type="button" className="secondary-button" disabled={!report} onClick={()=>{download(report);setNotice('CSV dibuat dari tugas yang sesuai filter. Simpan file dengan aman.')}}><Download size={15}/> Export CSV</button>
    </div>
    {dataStatus==='error'?<p role="alert" className="panel ccfs-an-alert">Data workspace gagal dimuat. Analytics tidak akan menampilkan angka sementara yang menyesatkan.</p>:!report?<p role="status" className="panel ccfs-an-alert">Memuat statistik workspace…</p>:<>
      <IntelligentInsightsPanel report={report} tasks={tasks} events={events}/>
      <div className="ccfs-an-hero"><div><span className="ccfs-an-eyebrow">WORKSPACE PULSE</span><h2>{report.summary.completion}%</h2><p>Progress penyelesaian dari {report.summary.total} tugas sesuai filter</p></div><div className="ccfs-an-orbit" aria-hidden="true"><div/><div/><div/></div></div>
      <div className="ccfs-an-metrics">
        {[[ListTodo,'Total tugas',report.summary.total],[CheckCircle2,'Selesai',report.summary.complete],[Clock3,'Aktif',report.summary.open],[Activity,'Terlambat',report.summary.overdue],[TrendingUp,`Deadline ${period} hari`,report.summary.dueSoon],[CalendarDays,'Event terjadwal',report.summary.events]].map(([Icon,title,value])=><article key={title} className="panel ccfs-an-metric"><span><Icon size={18}/>{title}</span><strong>{value}</strong></article>)}
      </div>
      <div className="ccfs-an-grid">
        <MeterGroup title="Distribusi Prioritas" icon={Layers3} data={report.priorities}/>
        <MeterGroup title="Status Tugas" icon={CheckCircle2} data={report.status}/>
        <MeterGroup title="Sebaran Deadline" icon={Clock3} data={report.buckets}/>
        <MeterGroup title="Tugas per Project" icon={ListTodo} data={Object.fromEntries(report.projects.map(p=>[p.name,p.total]))}/>
      </div>
      {report.truncated&&<p role="status" className="ccfs-an-foot">Statistik dibatasi pada 20.000 item pertama per koleksi agar UI tetap responsif.</p>}
      <p className="ccfs-an-foot">Dihitung {report.today} berdasarkan data saat ini. Angka bukan bukti sinkronisasi server atau laporan aktivitas historis. Event dihitung dalam {period} hari ke depan. File CSV mencakup judul dan project tugas.</p>
    </>}
    {notice&&<p role="status" className="ccfs-an-foot">{notice}</p>}
  </main>;
}
