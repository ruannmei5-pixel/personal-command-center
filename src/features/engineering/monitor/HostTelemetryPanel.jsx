import {useEffect,useRef,useState} from 'react';
import {ArrowDownToLine,ArrowUpFromLine,Network,RefreshCw,ShieldCheck} from 'lucide-react';
import {calculateHostRates} from './hostTelemetryRates.mjs';

export default function HostTelemetryPanel({agentConnected=false}) {
  const [report,setReport]=useState({available:false,interfaces:[]});
  const [selected,setSelected]=useState('');
  const [rates,setRates]=useState({});
  const [notice,setNotice]=useState('');
  const previous=useRef(null);
  const inFlight=useRef(false);
  useEffect(()=>{
    if(!agentConnected) {previous.current=null;return;}
    let alive=true;
    async function refresh(){
      if(inFlight.current)return;
      inFlight.current=true;
      try {
        const res=await fetch('/api/monitor/telemetry',{headers:{'X-CCFS-Agent':'1'},cache:'no-store',signal:AbortSignal.timeout(8000)});
        if(!res.ok)throw new Error('Agent telemetry endpoint unavailable');
        const fresh=await res.json();
        if(!alive)return;
        if(fresh.available!==true||fresh.source!=='windows-host-adapter-counters'||!Array.isArray(fresh.interfaces)){
          previous.current=null;setRates({});setReport({available:false,interfaces:[]});setNotice(fresh.reason||'Telemetry adapter tidak tersedia');return;
        }
        setRates(calculateHostRates(previous.current,fresh));previous.current=fresh;setReport(fresh);setNotice('');
      }catch{if(alive){previous.current=null;setRates({});setReport({available:false,interfaces:[]});setNotice('Endpoint host telemetry tidak tersedia. Restart agent setelah update.');}}
      finally{inFlight.current=false;}
    }
    refresh();const timer=setInterval(refresh,5000);
    return ()=>{alive=false;clearInterval(timer);};
  },[agentConnected]);
  const adapter=report.interfaces.find(x=>x.name===selected)||report.interfaces[0];
  const speed=adapter?rates[adapter.name]:null;
  const value=v=>typeof v==='number'?`${v.toFixed(3)} Mbps`:'—';
  return <section className="panel nm-cyber-telemetry" aria-label="Host interface traffic">
    <header className="nm-cyber-section-head"><div><span className="nm-cyber-kicker">TELEMETRY / HOST PC</span><h2><Network size={18}/> Adapter RX / TX</h2><p>Kecepatan terukur dari perubahan counter adapter laptop. Bukan trafik perangkat AP yang dipilih atau hasil speed test internet.</p></div><span className="nm-cyber-safe"><ShieldCheck size={14}/> Local only</span></header>
    <div className="nm-cyber-tel-grid">
      <div className="nm-cyber-rate nm-cyber-rx"><div><ArrowDownToLine size={18}/><span>RX • Received</span></div><strong>{value(speed?.rxMbps)}</strong><small>{speed?'Perubahan byte pada interval ±5 detik':'Menunggu dua sampel yang valid'}</small></div>
      <div className="nm-cyber-rate nm-cyber-tx"><div><ArrowUpFromLine size={18}/><span>TX • Sent</span></div><strong>{value(speed?.txMbps)}</strong><small>{speed?'Dari adapter host Windows':'Tidak menggunakan angka estimasi'}</small></div>
      <div className="nm-cyber-adapter"><label>Interface Windows<select value={adapter?.name||''} disabled={!report.available} onChange={e=>setSelected(e.target.value)}>{report.interfaces.length?report.interfaces.map(x=><option key={x.name} value={x.name}>{x.name}</option>):<option value="">Tidak tersedia</option>}</select></label>
      <span className="nm-cyber-tel-status">{agentConnected?(report.available?'<HOST COUNTERS ACTIVE>':notice||'Loading adapter counters…'):'Agent offline'}</span></div>
    </div>
    <p className="nm-cyber-disclaimer"><RefreshCw size={13}/> Pembacaan hanya selama halaman terbuka. Tidak ada traffic generator, network scan, maupun deteksi ancaman.</p>
  </section>;
}
