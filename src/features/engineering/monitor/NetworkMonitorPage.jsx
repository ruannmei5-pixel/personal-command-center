import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Clock3, Database, MinusCircle, Plus, RefreshCw, Router, ShieldCheck, Trash2, Wifi, WifiOff, Pencil } from 'lucide-react';
import { useDataLayer } from '../../../hooks/useDataLayer.js';
import { useCollection } from '../../../hooks/useCollection.js';
import { DEVICE_TYPES, addObservation, createMonitorDevice, deviceStatus, normalizeMonitorDevice, overviewStats } from './monitorModel.js';
import './network-monitor.css';
import './monitor-motion.css'; // CCFS_UX_EXPERIENCE_610
import NetworkInsightsPanel from './NetworkInsightsPanel.jsx'; // CCFS_PHASE_7_3_NETWORK_INSIGHTS
import {normalizeSample} from './monitorModel.js';
import HostTelemetryPanel from './HostTelemetryPanel.jsx';
import DeepDiagnosticsPanel from './DeepDiagnosticsPanel.jsx';
import {DEEP_TEST_WINDOW_MS,runDeepTest} from './deepTest.mjs';
import './network-cyber.css'; // CCFS_PHASE_7_3_1_CYBER_CONSOLE
import '../../../styles/ccfs-ui-polish.css'; // CCFS_UI_POLISH_77

const EMPTY = [];
const AGENT_PATH = '/api/monitor';
const DEFAULT_FORM = { name: '', address: '', type: 'Router', note: '' };
const formatDate = (date) => { try { return new Date(date).toLocaleString('id-ID'); } catch { return '—'; } };
const latency = (sample) => sample?.latencyMs !== null && sample?.latencyMs !== undefined ? `${sample.latencyMs.toFixed(2)} ms` : sample?.underOneMs ? '<1 ms' : '—';
const elapsed = (at) => at ? formatDate(at) : 'Belum pernah dicek';

async function requestAgent(path, options={}) {
  const response = await fetch(`${AGENT_PATH}${path}`, {
    ...options, headers: { 'X-CCFS-Agent': '1', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    cache: 'no-store', signal: options.signal ? AbortSignal.any([options.signal,AbortSignal.timeout(9500)]) : AbortSignal.timeout(9500),
  });
  let body;
  try { body = await response.json(); } catch { throw new Error('Agent tidak memberikan respons JSON. Periksa konfigurasi proxy Vite.'); }
  if (!response.ok) throw new Error(body?.error || `Agent HTTP ${response.status}`);
  return body;
}

function HealthBanner({ agent, refresh, loading }) {
  return <section className={`panel nm-agent ${agent.connected ? 'connected' : 'disconnected'}`}>
    <div className="nm-agent-icon">{agent.connected ? <Wifi size={23}/> : <WifiOff size={23}/>}</div>
    <div className="nm-agent-text"><strong>{agent.connected ? 'Agent connected' : 'Agent offline'}</strong>
      <p>{agent.connected ? 'Target harus disetujui.' : 'Jalankan npm run monitor:agent.'}</p>
    </div>
    <button type="button" className="secondary-button" onClick={refresh} disabled={loading}><RefreshCw size={15}/>{loading?'Checking…':'Refresh agent'}</button>
  </section>;
}
function StatusBadge({ state, label }) {
  return <span className={`nm-status nm-status-${state}`} title={label}>
    {state==='up'?<CheckCircle2 size={14}/>:state==='down'?<AlertCircle size={14}/>:<MinusCircle size={14}/>}
    {state==='up'?'Responding':state==='down'?'No ICMP reply':state==='stale'?'Historical':'Not monitored'}
  </span>;
}
function LatencyChart({ history }) {
  const data = history.filter(r => typeof r.latencyMs === 'number').slice(-25);
  if (!data.length) return <div className="nm-chart-empty">Grafik latency akan muncul setelah agent mengukur RTT.</div>;
  const max=Math.max(1,...data.map(r=>r.latencyMs));
  const points=data.map((p,i)=>`${20+(i*Math.max(1,540)/(Math.max(1,data.length-1)))},${122-(p.latencyMs/max)*95}`).join(' ');
  return <svg className="nm-chart" viewBox="0 0 590 155" role="img" aria-label={`Latency chart, ${data.length} measured results in milliseconds`}>
    <line x1="15" y1="124" x2="572" y2="124" stroke="currentColor" opacity=".25"/>
    <line x1="15" y1="30" x2="572" y2="30" stroke="currentColor" opacity=".1"/>
    <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
    {data.map((r,i)=><circle key={`${r.at}:${i}`} cx={20+i*540/Math.max(1,data.length-1)} cy={122-(r.latencyMs/max)*95} r="3.5" fill="var(--accent)"/>)}
    <text x="20" y="17" fill="currentColor" fontSize="12">Max {max.toFixed(2)} ms · measured RTT only</text>
  </svg>;
}

export default function NetworkMonitorPage() {
  const { layer } = useDataLayer();
  const repo = useCollection(layer.repositories.monitors, EMPTY);
  const [agent, setAgent] = useState({connected:false,allowedIPv4:[]});
  const [healthLoading,setHealthLoading] = useState(false);
  const [checking,setChecking] = useState(null); // device id | 'all' | null
  const busy = useRef(false);
  const [selectedId,setSelectedId] = useState('');
  const [editingId,setEditingId] = useState(null);
  const [form,setForm] = useState(DEFAULT_FORM);
  const [formError,setFormError] = useState('');
  const [notice,setNotice] = useState('');
  const [filter,setFilter] = useState('');
  const [now,setNow] = useState(() => Date.now());
  const [deepRunning,setDeepRunning]=useState(false);
  const [deepState,setDeepState]=useState(null);
  const deepAbort=useRef(null);
  useEffect(()=>()=>deepAbort.current?.abort(),[]);
  const refreshAgent = useCallback(async()=>{
    setHealthLoading(true);
    try { const response = await requestAgent('/health');
      if (response.mode !== 'real' || response.source !== 'local-agent' || !Array.isArray(response.allowedIPv4)) throw new Error('Agent response invalid');
      setAgent({ connected:true, allowedIPv4:response.allowedIPv4 });
    } catch { setAgent({ connected:false, allowedIPv4:[] }); }
    finally { setHealthLoading(false); setNow(Date.now()); }
  },[]);
  useEffect(()=>{ refreshAgent(); const timer=setInterval(()=>{refreshAgent()},20000);return()=>clearInterval(timer); },[refreshAgent]);
  const stats=useMemo(()=>overviewStats(repo.items,agent,now),[repo.items,agent,now]);
  const visible=useMemo(()=>repo.items.filter(d=>`${d.name} ${d.address} ${d.type} ${d.note}`.toLowerCase().includes(filter.toLowerCase())),[repo.items,filter]);
  const selected=repo.items.find(d=>d.id===selectedId) ?? visible[0] ?? null;

  function startForm(item=null){setFormError('');setNotice('');setEditingId(item?item.id:'new');setForm(item?{name:item.name,address:item.address,type:item.type,note:item.note}:DEFAULT_FORM);}
  function saveDevice(event){event.preventDefault();setFormError('');try{
    const dupe=repo.items.some(x=>x.address===form.address.trim()&&x.id!==editingId);
    if(dupe)throw new Error('Alamat IP sudah terdaftar pada perangkat lain.');
    const existing=repo.items.find(x=>x.id===editingId);
    const next=existing?normalizeMonitorDevice({...existing,...form,history:existing.address===form.address.trim()?existing.history:[]}):createMonitorDevice(form);
    if(!next)throw new Error('Alamat IPv4 tidak valid, atau bukan alamat privat/loopback.');
    repo.setItems(prev=>existing?prev.map(x=>x.id===existing.id?next:x):[...prev,next]);setEditingId(null);setSelectedId(next.id);
    setNotice('Inventaris diperbarui di repository. Tambahkan IP yang sama ke agent/targets.json sebelum mengecek.');
  }catch(error){setFormError(error.message);}}
  function deleteDevice(item){if(!window.confirm(`Hapus ${item.name} dan riwayat pengukurannya?`))return;repo.setItems(old=>old.filter(x=>x.id!==item.id));if(selectedId===item.id)setSelectedId('');setNotice('Perangkat dihapus dari inventaris lokal.');}
  async function runCheck(devices,all=false) {
    if(busy.current || !agent.connected)return;
    busy.current=true;setChecking(all?'all':devices[0]?.id);setNotice('');
    const errors=[];
    try {
      for(const device of devices){
        if(!agent.allowedIPv4.includes(device.address)){errors.push(`${device.name}: not approved in agent/targets.json`);continue;}
        try {const result=await requestAgent('/probe',{method:'POST',body:JSON.stringify({address:device.address})});
          // Ignore any response with an unexpected address or invalid measurement.
          repo.setItems(old=>old.map(d=>d.id===device.id && d.address===device.address?addObservation(d,result):d));
        } catch(error){errors.push(`${device.name}: ${error.message}`);}
      }
      setNotice(errors.length?errors.join(' · '):'Pengukuran selesai.');setNow(Date.now());
    } finally {busy.current=false;setChecking(null);}
  }
  function cancelDeepCheck(){deepAbort.current?.abort();}
  async function runDeepCheck(device) {
    if(busy.current||!device||!agent.connected||!agent.allowedIPv4.includes(device.address))return;
    busy.current=true;setChecking('deep');setDeepRunning(true);setNotice('');
    const controller=new AbortController();deepAbort.current=controller;
    setSelectedId(device.id);
    const began=Date.now();
    setDeepState({targetId:device.id,targetAddress:device.address,status:'running',attempt:0,phase:'Preparing',percent:0,elapsedMs:0,events:[],result:null});
    const ticker=setInterval(()=>setDeepState(prev=>prev?.status==='running'?{
      ...prev,elapsedMs:Date.now()-began,percent:Math.min(99,Math.floor((Date.now()-began)/DEEP_TEST_WINDOW_MS*100))
    }:prev),200);
    try {
      const result=await runDeepTest({address:device.address,signal:controller.signal,
        probe:async(address,signal)=>{
          const reading=await requestAgent('/probe',{method:'POST',body:JSON.stringify({address}),signal});
          if(reading.address!==address)throw new Error('Agent mengembalikan alamat berbeda.');
          const sample=normalizeSample({...reading,source:'local-agent'});
          if(!sample)throw new Error('Pengukuran agent tidak valid.');
          if(!signal.aborted)repo.setItems(old=>old.map(d=>d.id===device.id&&d.address===address?addObservation(d,reading):d));
          return sample;
        },
        onAttempt:index=>setDeepState(prev=>({...prev,attempt:index,phase:`ICMP ${index}/3`,events:[...prev.events,{kind:'info',text:`Probe ${index}/3 dikirim melalui agent lokal.`}].slice(-8)})),
        onSample:(sample,index)=>setDeepState(prev=>({...prev,events:[...prev.events,{kind:'success',text:`Probe ${index}: ${sample.replies}/3 balasan, loss ${sample.packetLossPct}%${sample.latencyMs!==null?`, RTT ${sample.latencyMs} ms`:''}.`}].slice(-8)})),
        onFailure:(message,index)=>setDeepState(prev=>({...prev,events:[...prev.events,{kind:'error',text:`Probe ${index} gagal: ${message}`}].slice(-8)})),
      });
      setDeepState(prev=>({...prev,status:'completed',percent:100,phase:'Completed',elapsedMs:result.durationMs,result,
        events:[...prev.events,{kind:result.status==='completed'?'success':'info',text:`Sesi selesai: ${result.measured}/${result.attempts} pengukuran valid. RX/TX dicatat terpisah dari adapter host.`}].slice(-8)}));
      setNotice('Deep Test selesai.');
    } catch(error) {
      if(controller.signal.aborted||error?.name==='AbortError'){
        setDeepState(prev=>({...prev,status:'cancelled',phase:'Cancelled',events:[...prev.events,{kind:'info',text:'Dibatalkan. Sampel valid yang sudah diterima tetap berada di riwayat.'}].slice(-8)}));
      } else {
        setDeepState(prev=>({...prev,status:'error',phase:'Error',events:[...prev.events,{kind:'error',text:String(error?.message||'Deep Test failed').slice(0,160)}].slice(-8)}));
      }
    } finally {
      clearInterval(ticker);if(deepAbort.current===controller)deepAbort.current=null;
      busy.current=false;setChecking(null);setDeepRunning(false);setNow(Date.now());
    }
  }
  if(repo.status==='loading')return <main className="page-content nm-page"><div className="panel nm-empty">Memuat inventaris jaringan…</div></main>;
  if(repo.status==='error')return <main className="page-content nm-page"><div className="panel nm-empty" role="alert"><AlertCircle/> Repository gagal dibaca: {repo.error?.message}<button className="secondary-button" onClick={repo.retry}>Retry</button></div></main>;
  return <main className={`page-content nm-page ccfs-polish-monitor ${checking !== null ? "nm-testing" : ""}`}>
    <header className="page-title nm-heading"><div><span className="eyebrow">NETWORK OPERATIONS</span><h1><Activity size={28}/> Network Monitor</h1><p>ICMP · Host telemetry</p></div>
      <button className="primary-button" type="button" disabled={checking!==null} onClick={()=>startForm()}><Plus size={17}/> Add device</button>
    </header>
    <HealthBanner agent={agent} refresh={refreshAgent} loading={healthLoading}/>
    {checking !== null && checking !== 'deep' && <div className="nm-test-indicator" role="status" aria-live="polite">
      <strong><Activity size={16}/> Mengukur ICMP melalui agent lokal…</strong>
      <div className="nm-test-track" aria-hidden="true"/>
      <small>Animasi menandai proses berlangsung, bukan estimasi paket atau latency.</small>
    </div>}
    <div className="nm-stats">
      <div className="panel"><span>Inventory</span><strong>{stats.total}</strong><small>Devices</small></div>
      <div className="panel"><span>Responding</span><strong>{stats.up}</strong><small>Recent replies</small></div>
      <div className="panel"><span>No ICMP reply</span><strong>{stats.down}</strong><small>Within 2 min</small></div>
      <div className="panel"><span>Not monitored</span><strong>{stats.notMonitored}</strong><small>No live reading</small></div>
    </div>
    <DeepDiagnosticsPanel device={selected} agent={agent} running={deepRunning} busy={checking!==null||editingId!==null} onStart={runDeepCheck} onCancel={cancelDeepCheck} session={deepState?.targetId===selected?.id&&deepState?.targetAddress===selected?.address?deepState:null}/>
    {repo.saveError&&<p className="nm-message nm-error" role="alert">Penyimpanan gagal: {repo.saveError.message}. Jangan hapus data sebelum ekspor backup.</p>}
    {notice&&<p className="nm-message" role="status">{notice}</p>}
    <div className="nm-layout">
      <section className="panel nm-inventory">
        <div className="nm-panel-head"><div><h2>Device Inventory</h2><p>Perangkat terdaftar manual.</p></div>
          <button className="secondary-button" type="button" disabled={!agent.connected||checking!==null||!repo.items.some(d=>agent.allowedIPv4.includes(d.address))}
            onClick={()=>runCheck(repo.items.filter(d=>agent.allowedIPv4.includes(d.address)),true)}><RefreshCw size={15}/>{checking==='all'?'Checking…':'Check approved'}</button></div>
        <label className="nm-search">Search devices<input type="search" placeholder="Name, private IPv4, type…" value={filter} disabled={checking!==null} onChange={e=>setFilter(e.target.value)}/></label>
        {!visible.length?<div className="nm-empty"><Router size={28}/><strong>{filter?'Tidak ada hasil pencarian':'Inventaris masih kosong'}</strong><p>Tambahkan perangkat milikmu untuk memulai. Agent tidak akan mengukur alamat yang belum disetujui.</p></div>:
          <div className="nm-list">{visible.map(d=>{const s=deviceStatus(d,agent,now),last=d.history.at(-1);
            return <button key={d.id} className={`nm-device ${selected?.id===d.id?'active':''}`} type="button" disabled={checking!==null} onClick={()=>setSelectedId(d.id)} aria-pressed={selected?.id===d.id}>
              <div className="nm-device-main"><strong>{d.name}</strong><small>{d.type} · {d.address}</small></div>
              <div className="nm-device-metrics"><StatusBadge state={s.state} label={s.label}/><small>{s.state==='up'||s.state==='down'?`${latency(last)} · ${last?.packetLossPct}% loss`:'No current reading'}</small></div>
            </button>})}</div>}
      </section>
      <section className="panel nm-detail">
        {editingId!==null?<form className="nm-form" onSubmit={saveDevice}>
          <div className="nm-panel-head"><h2>{editingId==='new'?'Add monitored device':'Edit device'}</h2><button type="button" className="secondary-button" onClick={()=>setEditingId(null)}>Cancel</button></div>
          <label>Device name<input required maxLength={70} placeholder="e.g. MikroTik Gateway" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))}/></label>
          <label>Private IPv4<input required placeholder="e.g. 192.168.1.1" value={form.address} onChange={e=>setForm(p=>({...p,address:e.target.value}))}/></label>
          <label>Device type<select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>{DEVICE_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>
          <label>Notes<textarea rows={3} maxLength={240} value={form.note} onChange={e=>setForm(p=>({...p,note:e.target.value}))}/></label>
          {formError&&<p className="nm-error" role="alert">{formError}</p>}
          <button className="primary-button" type="submit"><Database size={16}/> Save inventory</button>
          <p className="nm-hint">Hanya alamat IPv4 privat/loopback yang diterima. Setelah disimpan, setujui alamat di <code>agent/targets.json</code>.</p>
        </form>:selected?<>
          <div className="nm-panel-head"><div><h2>{selected.name}</h2><p>{selected.type} · {selected.address}</p></div><StatusBadge {...deviceStatus(selected,agent,now)}/></div>
          {selected.note&&<p className="nm-hint">{selected.note}</p>}
          <div className="nm-actions"><button className="primary-button" type="button" disabled={!agent.connected||!agent.allowedIPv4.includes(selected.address)||checking!==null} onClick={()=>runCheck([selected])}><RefreshCw size={15}/>{checking===selected.id?'Checking…':'Check now'}</button>
            <button className="secondary-button" disabled={checking!==null} onClick={()=>startForm(selected)}><Pencil size={15}/> Edit</button><button className="secondary-button nm-delete" disabled={checking!==null} onClick={()=>deleteDevice(selected)}><Trash2 size={15}/> Delete</button></div>
          <div className="nm-observation-summary"><div><span>Last measured</span><strong>{elapsed(selected.history.at(-1)?.at)}</strong></div><div><span>RTT</span><strong>{latency(selected.history.at(-1))}</strong></div><div><span>Packet loss</span><strong>{selected.history.length?`${selected.history.at(-1).packetLossPct}%`:'—'}</strong></div></div>
          <h3>Latency history</h3><LatencyChart history={selected.history}/>
          <details className="ccfs-polish-disclosure"><summary>Observation history</summary>
          {!selected.history.length?<div className="nm-chart-empty">Belum ada pengukuran. Klik Check now setelah agent aktif dan IP disetujui.</div>:
            <div className="nm-history">{[...selected.history].reverse().slice(0,20).map((h,i)=><div key={`${h.at}:${i}`} className="nm-history-row"><span><Clock3 size={13}/> {formatDate(h.at)}</span><StatusBadge state={h.status} label="Historical measured ICMP observation"/><span>{latency(h)} · {h.packetLossPct}% loss</span></div>)}</div>}</details>
        </>:<div className="nm-empty"><ShieldCheck size={28}/><strong>Pilih perangkat</strong><p>Pilih item dari daftar untuk melihat riwayat pengukurannya.</p></div>}
      </section>
    </div>
    <HostTelemetryPanel agentConnected={agent.connected}/>
    <details className="ccfs-polish-disclosure ccfs-polish-network-insights"><summary>Historical Network Insights</summary><NetworkInsightsPanel devices={repo.items} agent={agent} now={now}/></details>
    <footer className="nm-footnote"><ShieldCheck size={16}/> Status berlaku 2 menit saat agent aktif. Tidak ada balasan ICMP ≠ perangkat mati.</footer>
  </main>;
}
