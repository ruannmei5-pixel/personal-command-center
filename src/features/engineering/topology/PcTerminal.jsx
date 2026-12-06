import { useState } from 'react';
import { Monitor, Terminal, X } from 'lucide-react';
import { simulatePing, ipAddress } from './simulation.js';
const HELP=['Available demo commands:','  ipconfig  - Show diagram IP and gateway','  ping IP   - Check diagram-only path','  help      - Show this help','  clear     - Clear terminal'];
export default function PcTerminal({doc,node,onClose}){
  const [cmd,setCmd]=useState('');
  const [lines,setLines]=useState(['CCFS PC Console · SIMULATION ONLY','This window never sends real network packets.','Type help to see commands.']);
  function run(e){e.preventDefault();const q=cmd.trim();if(!q)return;
    if(q.toLowerCase()==='clear'){setLines([]);setCmd('');return;}
    let out=[];
    if(q.toLowerCase()==='help')out=HELP;
    else if(q.toLowerCase()==='ipconfig')out=[`Device: ${node.name}`,`IPv4: ${node.ip||'Not configured'}`,`Gateway: ${node.gateway||'Not configured'}`,`VLAN label: ${node.vlan||'Unspecified'}`];
    else if(/^ping\s+/i.test(q)){
      const dest=q.slice(5).trim();const result=simulatePing(doc,node.id,dest);
      out=[`SIMULATED PING ${dest}: ${result.ok?'DIAGRAM PATH FOUND':'NO DIAGRAM PATH'}`,result.message,
      'No real ICMP packets sent. IP routing, VLANs, firewall and latency are not emulated.'];
    }else out=[`Unknown demo command: ${q}. Type help.`];
    setLines(old=>[...old,`> ${q}`,...out].slice(-100));setCmd('');
  }
  return <div className="tp-pc-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="tp-pc-window" role="dialog" aria-modal="true" aria-label={`${node.name} simulated PC`}>
      <header className="tp-pc-heading"><Monitor size={18}/><strong>{node.name} · Virtual PC (Demo)</strong><button onClick={onClose} aria-label="Close virtual PC"><X size={18}/></button></header>
      <div className="tp-pc-desktop"><div className="tp-pc-terminal-title"><Terminal size={15}/> Command Prompt — Diagram Simulator</div>
        <pre className="tp-pc-output" aria-live="polite">{lines.join('\n')}</pre>
        <form onSubmit={run} className="tp-pc-prompt"><span>&gt;</span><input autoFocus value={cmd} onChange={e=>setCmd(e.target.value)} aria-label="Simulated PC command" placeholder="ping 192.168.10.1"/></form>
      </div>
      <footer>Model: {node.modelId} · IP: {ipAddress(node.ip)||'Not configured'} · Offline simulation</footer>
    </div>
  </div>;
}
