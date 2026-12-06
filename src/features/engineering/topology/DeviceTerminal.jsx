import { useEffect, useRef, useState } from 'react';
import { Terminal, X, Info } from 'lucide-react';
import { executeDeviceCommand } from './terminalModel.js';

export default function DeviceTerminal({doc,node,onClose,onConfigure}) {
  const [command,setCommand]=useState('');
  const [history,setHistory]=useState([]);
  const [historyIndex,setHistoryIndex]=useState(-1);
  const [lines,setLines]=useState([
    'CCFS DEVICE CONSOLE — SIMULATION ONLY',
    `${node.name} · ${node.modelId}`,
    'Commands edit diagram data only; no network requests or device login.',
    'Type help for commands.'
  ]);
  const inputRef=useRef(null),scrollRef=useRef(null);
  useEffect(()=>{scrollRef.current?.scrollTo({top:scrollRef.current.scrollHeight});},[lines]);
  function submit(e){e.preventDefault();const input=command.trim();if(!input)return;
    const result=executeDeviceCommand(doc,node,input);
    setHistory(h=>[input,...h].slice(0,30));setHistoryIndex(-1);
    if(result.clear)setLines([]);
    else {
      if(result.patch){
        try {onConfigure(node.id,result.patch);}catch(error){result.output.push(`Could not update diagram: ${error.message}`);}
      }
      setLines(old=>[...old,`> ${input}`,...result.output].slice(-150));
    }
    setCommand('');
  }
  function handleKeys(e){
    if(e.key==='Escape'){e.stopPropagation();onClose();}
    if(e.key==='ArrowUp'){e.preventDefault();const next=Math.min(history.length-1,historyIndex+1);if(next>=0){setHistoryIndex(next);setCommand(history[next]);}}
    if(e.key==='ArrowDown'){e.preventDefault();const next=historyIndex-1;setHistoryIndex(next);setCommand(next<0?'':history[next]);}
  }
  return <div className="tp-pc-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="tp-pc-window" role="dialog" aria-modal="true" aria-label={`${node.name} simulated device terminal`}>
      <header className="tp-pc-heading"><Terminal size={18}/><strong>{node.name} · Device Terminal</strong><button type="button" onClick={onClose} aria-label="Close device terminal"><X size={18}/></button></header>
      <div className="tp-terminal-banner"><Info size={15}/> <span>Simulasi konfigurasi CCFS, bukan console RouterOS/Cisco/Linux asli. Tidak ada konfigurasi dikirim ke perangkat nyata.</span></div>
      <div className="tp-pc-desktop"><div className="tp-pc-terminal-title">{node.type.toUpperCase()} / {node.modelId} · DIAGRAM MODE</div>
        <pre className="tp-pc-output" ref={scrollRef} aria-live="polite">{lines.join('\n')}</pre>
        <form className="tp-pc-prompt" onSubmit={submit}><span>{node.name}&gt;</span><input ref={inputRef} autoFocus value={command} maxLength={300} onChange={e=>setCommand(e.target.value)} onKeyDown={handleKeys} spellCheck={false} aria-label="Diagram configuration command" placeholder="help  |  set ip 192.168.10.1/24"/><button type="submit">Run</button></form>
      </div>
      <footer><span>Changes modify the diagram. Press <strong>Save</strong> in Topology Designer to persist them.</span></footer>
    </section>
  </div>;
}
