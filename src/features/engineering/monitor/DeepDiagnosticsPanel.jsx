import {Activity,CheckCircle2,Clock3,Play,ShieldCheck,Square,Terminal} from 'lucide-react';
export default function DeepDiagnosticsPanel({device,agent,running,onStart,onCancel,session}) {
  const allowed=Boolean(device&&agent?.connected&&agent.allowedIPv4?.includes(device.address));
  const result=session?.result;
  const percent=running?Math.min(99,session?.percent??0):session?.status==='completed'?100:0;
  return <section className="panel nm-cyber-deep" aria-label="15 second local ICMP diagnostics">
    <header className="nm-cyber-section-head"><div><span className="nm-cyber-kicker">ACTIVE DIAGNOSTICS / APPROVED TARGET</span><h2><Terminal size={18}/> Deep Test Console</h2><p>Jendela 15 detik • maksimal 3 probe ICMP berurutan • hanya IP yang disetujui agent.</p></div><span className="nm-cyber-safe"><ShieldCheck size={14}/> No scanning</span></header>
    <div className="nm-cyber-test-line">
      <div className="nm-cyber-target"><small>Selected endpoint</small><strong>{device?.name||'Tidak ada perangkat'}</strong><span>{allowed?'Agent connected • allowlisted':agent?.connected?'IP belum diizinkan':'Agent offline / pilih target'}</span></div>
      {running?<button className="secondary-button" type="button" onClick={onCancel}><Square size={15}/> Cancel test</button>:<button className="primary-button" type="button" disabled={!allowed} onClick={()=>onStart(device)}><Play size={15}/> Deep Test • 15s</button>}
    </div>
    <div className="nm-cyber-progress-wrap"><div className="nm-cyber-progress-top"><span><Activity size={14}/> {running?`Probe ${session.attempt||0}/3 · ${session.phase||'Preparing'}`:session?.status==='completed'?'Test completed':session?.status==='cancelled'?'Test cancelled':'Standby'}</span><span>{running?`${Math.ceil((session.elapsedMs||0)/1000)}s elapsed`:result?`${(result.durationMs/1000).toFixed(1)}s measured window`:'15s target window'}</span></div><div className="nm-cyber-track" role="progressbar" aria-label="Deep test elapsed window" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><div style={{width:`${percent}%`}} /></div></div>
    <div className="nm-cyber-test-events" aria-live="polite">{(session?.events?.length?session.events:[{kind:'info',text:'Ready. Semua hasil akan berasal dari agent ICMP lokal.'}]).slice(-5).map((event,i)=><div key={`${event.text}:${i}`} className={`nm-cyber-test-event ${event.kind}`}><Clock3 size={13}/><span>{event.text}</span></div>)}</div>
    {result&&<div className="nm-cyber-test-results" aria-label="Deep test results">
      <div><small>Valid rounds</small><strong>{result.measured}/{result.attempts}</strong></div>
      <div><small>Mean RTT</small><strong>{result.avgRttMs===null?'—':`${result.avgRttMs} ms`}</strong></div>
      <div><small>Peak RTT</small><strong>{result.peakRttMs===null?'—':`${result.peakRttMs} ms`}</strong></div>
      <div><small>Mean packet loss</small><strong>{result.avgLossPct===null?'—':`${result.avgLossPct}%`}</strong></div>
    </div>}
    <p className="nm-cyber-disclaimer"><CheckCircle2 size={13}/> Hasil “No ICMP reply” tidak membuktikan perangkat mati. Progress menunjukkan waktu uji, bukan kecepatan unduh.</p>
  </section>;
}
