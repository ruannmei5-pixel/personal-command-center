import { Activity, CheckCircle2, Clock3, Play, Square, Wifi } from 'lucide-react';

import {TestRadar} from '../visual/EngineeringMotion.jsx'; // CCFS_MOTION_V33
// Presentation only: the existing allowlisted ICMP runner supplies all results.
export default function DeepDiagnosticsPanel({device,agent,running,busy=false,onStart,onCancel,session}) {
  const allowed=Boolean(device&&agent?.connected&&agent.allowedIPv4?.includes(device.address));
  const result=session?.status==='completed'?session.result:null;
  const percent=running?Math.min(99,session?.percent??0):result?100:0;
  const seconds=Math.max(0,Math.ceil(15-(session?.elapsedMs??0)/1000));
  const status=result?.status==='unavailable'?'No valid readings':result?.status==='partial'?'Partial results':result?.noReply===result?.measured&&result?'No ICMP reply':result?'Test complete':session?.status==='cancelled'?'Cancelled':session?.status==='error'?'Test failed':'Ready to test';
  const summary=result?.status==='unavailable'?'No valid measurements. Check the agent.':result?.noReply===result?.measured&&result?'No ICMP replies. The device may still be online.':result?.avgLossPct>0?'Packet loss was observed.':result?'ICMP replies recorded.':'15-second ICMP check.';
  const metric=(v,unit)=>typeof v==='number'&&Number.isFinite(v)?`${v} ${unit}`:'—';
  return <section className="panel nm-cyber-deep ccfs-polish-deep" aria-label="Deep Test">
    <header className="ccfs-polish-deep-head"><div><h2><Activity size={18}/> Deep Test</h2><p>{device?.name||'Select a device'} {device?` · ${device.address}`:''}</p></div><span className="nm-cyber-safe">{allowed?'Approved target':agent?.connected?'Select approved target':'Agent offline'}</span></header>
    <div className="ccfs-polish-test-center">
      <TestRadar running={running}/>
      <div className={`ccfs-polish-test-ring ${running?'is-running':''} ${result?'is-complete':''}`} style={{'--ccfs-progress':`${percent}%`}} role={running?'progressbar':undefined} aria-label="Elapsed test window" aria-valuemin={running?0:undefined} aria-valuemax={running?100:undefined} aria-valuenow={running?percent:undefined}>
        <div className="ccfs-polish-test-core">{running?<><strong>{seconds>0?`${seconds}s`:'…'}</strong><small>{seconds>0?'Testing':'Finishing'}</small></>:result?<><CheckCircle2 size={30}/><small>Finished</small></>:<><Wifi size={33}/><small>15 sec</small></>}</div>
      </div>
      <div role="status" className="ccfs-polish-test-status"><strong>{running?'Testing connection…':status}</strong><p>{running?`Probe ${session?.attempt??0}/3 · ${seconds===0?'Awaiting response':'ICMP'}`:summary}</p></div>
      {running?<button className="secondary-button" type="button" onClick={onCancel}><Square size={15}/> Cancel</button>:<button className="primary-button" type="button" disabled={!allowed||busy} onClick={()=>onStart(device)}><Play size={16}/> {result?'Test again':'Start test'}</button>}
    </div>
    {result&&<div className="nm-cyber-test-results ccfs-polish-test-results" aria-label="Deep Test results">
      <div><small>Avg latency</small><strong>{metric(result.avgRttMs,'ms')}</strong></div><div><small>Peak latency</small><strong>{metric(result.peakRttMs,'ms')}</strong></div><div><small>Packet loss</small><strong>{metric(result.avgLossPct,'%')}</strong></div><div><small>Valid rounds</small><strong>{result.measured}/{result.attempts}</strong></div>
    </div>}
    {session?.events?.length>0&&<details className="ccfs-polish-disclosure"><summary>Test log {result?`· ${(result.durationMs/1000).toFixed(1)}s`:''}</summary><div className="nm-cyber-test-events">{session.events.map((e,i)=><div key={i} className={`nm-cyber-test-event ${e.kind}`}><Clock3 size={13}/><span>{e.text}</span></div>)}</div></details>}
    <p className="ccfs-polish-test-note">ICMP only · not an internet speed test. Slow probes can extend the session.</p>
  </section>;
}
