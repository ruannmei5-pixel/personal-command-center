import {useEffect,useRef,useState} from 'react';
import {Activity,Play,Square} from 'lucide-react';
import DeepDiagnosticsPanel from './DeepDiagnosticsPanel.jsx';
import {abortableWait} from './deepTest.mjs';
import {appendRound,availability,transitionAlert} from './nocSchedule.mjs';
import {INTERVALS,LIMITS,nextStart,roundStatus,reachedLimit,aggregate} from './unifiedDiagnostics.mjs';
import './unified-diagnostics.css';
export default function UnifiedDiagnostics({device,agent,running,busy,onStart,onCancel,onAutoActive,session}){
 const [mode,setMode]=useState('single'),[interval,setIntervalSeconds]=useState(30),[limit,setLimit]=useState('2');
 const [active,setActive]=useState(false),[phase,setPhase]=useState('Standby'),[count,setCount]=useState(0),[rows,setRows]=useState([]),[alerts,setAlerts]=useState([]),[results,setResults]=useState([]),[deadline,setDeadline]=useState(null),[clock,setClock]=useState(Date.now());
 const control=useRef(null),latest=useRef({});latest.current={onStart,onCancel,onAutoActive,allowed:Boolean(device&&agent?.connected&&agent.allowedIPv4?.includes(device.address))};
 const allowed=latest.current.allowed;
 function stop(){const c=control.current;if(c){c.abort();latest.current.onCancel();setPhase('Stopping…');setDeadline(null);}}
 useEffect(()=>()=>{if(control.current){control.current.abort();latest.current.onCancel();latest.current.onAutoActive(false);}},[]);
 useEffect(()=>{if(!allowed&&control.current){control.current.abort();latest.current.onCancel();}},[allowed]);
 useEffect(()=>{if(!deadline)return;const t=setInterval(()=>setClock(Date.now()),200);return()=>clearInterval(t);},[deadline]);
 async function start(){
  if(control.current||busy||running||!allowed)return;
  const c=new AbortController();control.current=c;setActive(true);latest.current.onAutoActive(true);setCount(0);setRows([]);setResults([]);setAlerts([]);let n=0,history=[];
  try{
   // Respect cooldown after any prior manual probe.
   setPhase('Preparing');setDeadline(Date.now()+5000);setClock(Date.now());await abortableWait(5000,c.signal);
   while(!c.signal.aborted&&latest.current.allowed){
    setDeadline(null);setPhase('Testing');const began=Date.now();const r=await latest.current.onStart(device);
    if(c.signal.aborted){setPhase('Stopped');break;}
    if(!r){setPhase('Test failed');return;}
    n++;setCount(n);setResults(old=>[...old,r].slice(-180));
    const row={at:began,status:roundStatus(r)};history=appendRound(history,row);setRows(history);const alert=transitionAlert(history);if(alert)setAlerts(old=>[{at:began,text:alert},...old].slice(0,30));
    if(reachedLimit(n,limit)){setPhase('Completed');return;}
    const next=nextStart(began,Date.now(),interval);setDeadline(next);setClock(Date.now());setPhase('Next test');await abortableWait(Math.max(0,next-Date.now()),c.signal);
   }
   setPhase('Stopped');
  }catch(e){setPhase(c.signal.aborted?'Stopped':'Test failed');}
  finally{if(control.current===c){control.current=null;setActive(false);setDeadline(null);latest.current.onAutoActive(false);}}
 }
 const a=availability(rows,interval),summary=aggregate(results),fmt=(v,u)=>Number.isFinite(v)?`${v.toFixed(1)}${u}`:'—';
 return <div className={`noc-unified ${mode==='auto'?'noc-unified-auto':''}`}><section className="panel noc-unified-controls"><header><h2><Activity size={18}/> Network Diagnostics</h2><span role="status">{phase}{deadline?` · ${Math.max(0,Math.ceil((deadline-clock)/1000))}s`:''}</span></header><div className="noc-unified-actions"><button type="button" className={mode==='single'?'primary-button':'secondary-button'} disabled={active||running||busy} onClick={()=>setMode('single')} aria-pressed={mode==='single'}>Single Test</button><button type="button" className={mode==='auto'?'primary-button':'secondary-button'} disabled={active||running||busy} onClick={()=>setMode('auto')} aria-pressed={mode==='auto'}>Auto Test</button>{mode==='auto'&&<><label>Interval <select value={interval} disabled={active} onChange={e=>{setIntervalSeconds(Number(e.target.value));setCount(0);setRows([]);setResults([]);setAlerts([]);setPhase('Standby');}}>{INTERVALS.map(x=><option key={x} value={x}>{x}s</option>)}</select></label><label>Stop after <select value={limit} disabled={active} onChange={e=>{setLimit(e.target.value);setCount(0);setRows([]);setResults([]);setAlerts([]);setPhase('Standby');}}>{LIMITS.map(x=><option key={x} value={x}>{x} tests</option>)}<option value="manual">Manual</option></select></label>{active?<button type="button" className="secondary-button" onClick={stop}><Square size={15}/> Stop</button>:<button type="button" className="primary-button" disabled={!allowed||busy||running} onClick={start}><Play size={15}/> Start Auto Test</button>}<button type="button" className="secondary-button" disabled={active||running} onClick={()=>{setCount(0);setRows([]);setResults([]);setAlerts([]);setPhase('Standby');}}>Reset session</button></>}</div></section>
 <DeepDiagnosticsPanel device={device} agent={agent} running={running} busy={busy||active||mode==='auto'} onStart={onStart} onCancel={active?stop:onCancel} session={session}/>
 {mode==='auto'&&<section className="panel noc-unified-summary"><h3>Session summary</h3><div className="noc-unified-metrics">{[['Completed',`${count} / ${limit==='manual'?'∞':limit}`],['Mean session RTT',fmt(summary.rtt,' ms')],['Mean session loss',fmt(summary.loss,'%')],['Availability estimate',fmt(a.percent,'%')],['Coverage',fmt(a.coverage,'%')]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div><details><summary>Alerts ({alerts.length})</summary>{alerts.length?alerts.map((x,i)=><p key={i}>{new Date(x.at).toLocaleTimeString()} · {x.text}</p>):<p>No alerts</p>}</details><small>ICMP only. Session averages are unweighted across valid tests; availability is estimated from observed intervals, not device uptime. Latest 180 results, page memory only. Auto Test stops when leaving the page or agent becomes unavailable.</small></section>}</div>;
}
