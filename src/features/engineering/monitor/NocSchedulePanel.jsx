import {useEffect,useRef,useState} from 'react';
import {Activity, Bell, Play, Square} from 'lucide-react';
import {appendRound,availability,transitionAlert,INTERVALS} from './nocSchedule.mjs';
import './noc-schedule.css';
export default function NocSchedulePanel({device,agent,busy,onProbe}){
  const [interval,setIntervalSeconds]=useState(60);
  const [running,setRunning]=useState(false);
  const [rows,setRows]=useState([]);
  const [alerts,setAlerts]=useState([]);
  const [status,setStatus]=useState('Standby');
  const probe=useRef(onProbe);probe.current=onProbe;
  const history=useRef([]);
  const allowed=Boolean(device&&agent.connected&&agent.allowedIPv4.includes(device.address));
  useEffect(()=>{if(!allowed)setRunning(false);},[allowed]);
  useEffect(()=>{
    if(!running||!allowed)return;
    let alive=true,timer;const controller=new AbortController();
    async function tick(){
      if(!alive)return;
      setStatus('Mengukur…');
      let result;
      try{result=await probe.current(device,controller.signal);}catch{result=null;}
      if(!alive)return;
      const round={at:Date.now(),status:result?.status==='up'||result?.status==='down'?result.status:'unknown'};
      const next=appendRound(history.current,round);history.current=next;setRows(next);
      const alert=transitionAlert(next);if(alert)setAlerts(old=>[{at:round.at,text:alert},...old].slice(0,30));
      setStatus(round.status==='up'?'Responding':round.status==='down'?'No ICMP reply':'Tidak ada sampel valid');
      timer=setTimeout(tick,interval*1000);
    }
    // First round waits one interval to avoid colliding with a preceding manual test.
    setStatus('Menunggu interval');timer=setTimeout(tick,interval*1000);
    return()=>{alive=false;clearTimeout(timer);controller.abort();};
  },[running,allowed,device?.id,device?.address,interval]);
  function start(){history.current=[];setRows([]);setAlerts([]);setRunning(true);}
  const a=availability(rows,interval);
  const pct=v=>v===null?'—':`${v.toFixed(1)}%`;
  return <section className="panel noc-schedule" aria-label="Scheduled monitoring">
    <header><div><h2><Activity size={18}/> Auto Monitor</h2><p>{device?.name||'Pilih perangkat'} · {running?status:'Standby'}</p></div><div className="noc-schedule-actions"><label>Interval <select value={interval} disabled={running} onChange={e=>{setIntervalSeconds(Number(e.target.value));history.current=[];setRows([]);setAlerts([]);}}>{INTERVALS.map(n=><option key={n} value={n}>{n}s</option>)}</select></label>{running?<button type="button" className="secondary-button" onClick={()=>setRunning(false)}><Square size={15}/> Stop</button>:<button type="button" className="primary-button" disabled={!allowed||busy} onClick={start}><Play size={15}/> Start</button>}</div></header>
    <div className="noc-schedule-metrics"><div><small>Availability estimasi</small><strong>{pct(a.percent)}</strong></div><div><small>Cakupan interval</small><strong>{pct(a.coverage)}</strong></div><div><small>Sampel sesi</small><strong>{rows.length}</strong></div></div>
    <details><summary><Bell size={15}/> Alerts ({alerts.length})</summary>{alerts.length? <ul>{alerts.map((x,i)=><li key={`${x.at}:${i}`}>{new Date(x.at).toLocaleTimeString('id-ID')} · {x.text}</li>)}</ul>:<p>Belum ada alert sesi.</p>}</details>
    <details><summary>Info monitoring</summary><p>Hanya target terpilih yang diizinkan agent. Berjalan selama halaman terbuka; berhenti saat berpindah perangkat atau agent offline. Statistik sesi tersimpan di memori (maksimal 180 sampel). Estimasi memakai interval antara dua hasil berstatus sama; celah dan perubahan status dianggap tidak diketahui. Bukan uptime perangkat sebenarnya. Tidak ada balasan ICMP bukan bukti perangkat mati.</p></details>
  </section>;
}
