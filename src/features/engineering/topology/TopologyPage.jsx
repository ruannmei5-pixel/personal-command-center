import { useEffect, useRef, useState } from 'react';
import { Cable, Download, FolderOpen, Plus, Save, Trash2, Upload, Monitor, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import { useDataLayer } from '../../../hooks/useDataLayer.js';
import { useCollection } from '../../../hooks/useCollection.js';
import { DEVICE_TYPES, DEVICE_LABELS, BOARD, TEMPLATES, addNode, connectNodesWithPorts, createFromTemplate, deleteNode, deleteLink, exportDocument, normalizeTopology, getFreePorts, updateNode, updateLink } from './topologyModel.js';
import { DEFAULT_MODELS, modelsOfType, getModel, portsForNode } from './deviceCatalog.js';
import { validIPSetting } from './simulation.js';
import DeviceTerminal from './DeviceTerminal.jsx';
import './topology.css';
import NetworkLab from './NetworkLab.jsx'; // CCFS_PHASE_8_2_1_LAB
const COLORS={router:'#805cf3',switch:'#2c9bc7',server:'#df9256',pc:'#25a784','access-point':'#d26ba2',internet:'#5799fb'};
const ICON_TEXT={router:'R',switch:'SW',server:'SV',pc:'PC','access-point':'AP',internet:'WAN'};
const title=x=>String(x||'').slice(0,26);
const safeName=x=>(x||'topology').replace(/[^a-z0-9_-]/gi,'-').slice(0,60);
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function Diagram({doc,selected,choose,onDown,onUp,onCableClick,onOpenTerminal,first,second,mode}){
  const nodes=new Map(doc.nodes.map(n=>[n.id,n]));
  return <>
    <defs><pattern id="tp-grid" width="27" height="27" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#64748b" opacity=".23"/></pattern></defs>
    <rect width={BOARD.width} height={BOARD.height} fill="#141b28"/>
    <rect width={BOARD.width} height={BOARD.height} fill="url(#tp-grid)"/>
    {doc.links.map(link=>{const a=nodes.get(link.from),b=nodes.get(link.to);if(!a||!b)return null;
      const chosen=selected?.kind==='link'&&selected.id===link.id,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      return <g className="tp-edge" key={link.id} role="button" tabIndex={0} aria-label={`Connection ${a.name} to ${b.name}`}
        onClick={e=>{e.stopPropagation();choose('link',link.id);}}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();choose('link',link.id);}}}>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={chosen?'#f7bc53':'#94a3b8'} strokeWidth={chosen?5:3}/>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="20"/>
        <text x={a.x+(b.x-a.x)*.17} y={a.y+(b.y-a.y)*.17-11} className="tp-link-label">{link.sourceInterface}</text>
        <text x={a.x+(b.x-a.x)*.83} y={a.y+(b.y-a.y)*.83-11} className="tp-link-label">{link.targetInterface}</text>
        {(link.label||link.vlan)&&<><rect x={mx-65} y={my+3} width="130" height="22" rx="7" fill="#233248"/>
          <text x={mx} y={my+18} className="tp-link-label">{title([link.label,link.vlan?`VLAN ${link.vlan}`:''].filter(Boolean).join(' · '))}</text></>}
      </g>;})}
    {doc.nodes.map(n=>{const chosen=selected?.kind==='node'&&selected.id===n.id;
      const cabling=mode==='connect'&&(first===n.id||second===n.id);
      return <g key={n.id} className="tp-node" role="button" tabIndex={0} aria-label={`Device ${n.name}`}
      onPointerDown={e=>{e.stopPropagation();onDown(e,n.id);}} onPointerUp={e=>{e.stopPropagation();onUp(e,n.id);}}
      onClick={e=>{e.stopPropagation();choose('node',n.id);}}
      onDoubleClick={e=>{e.stopPropagation();if(mode!=='connect')onOpenTerminal(n.id);}}
      onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();choose('node',n.id);}}}
      transform={`translate(${n.x} ${n.y})`}>
        <rect x="-75" y="-40" width="150" height="80" rx="15" fill="#243044" stroke={cabling?'#45dfb1':chosen?'#f7bc53':COLORS[n.type]} strokeWidth={cabling?5:chosen?4:2.5}/>
        <circle cy="-13" r="17" fill={COLORS[n.type]}/><text y="-8" textAnchor="middle" fontSize="12" fontWeight="800" fill="white">{ICON_TEXT[n.type]}</text>
        <text y="22" textAnchor="middle" fontSize="13" fontWeight="700" fill="#eaf0fa">{title(n.name)}</text>
        <text y="54" textAnchor="middle" fontSize="11" fill="#a5bad6">{title(getModel(n.modelId,n.type)?.name)}</text>
        {n.ip&&<text y="70" textAnchor="middle" fontSize="11" fill="#b6d6ff">{title(n.ip)}</text>}
        <g role="button" tabIndex={0} aria-label={`Connect cable to ${n.name}`} className="tp-port-handle"
          onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onCableClick(n.id);}}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onCableClick(n.id);}}}>
          <circle cx="70" cy="-35" r="17" fill={cabling?'#128c71':'#40516b'} stroke="#a5f3fc" strokeWidth="1.5"/>
          <path d="M62 -35h16M66 -40v10M74 -40v10" fill="none" stroke="#f0ffff" strokeWidth="2" strokeLinecap="round"/>
          <title>{`Connect cable · ${n.name}`}</title>
        </g>
      </g>;})}
  </>;
}
export default function TopologyPage(){
  const {layer}=useDataLayer();
  const {items,setItems,status,error,retry,persisted,saveError}=useCollection(layer.repositories.topologies,[]);
  const [doc,setDoc]=useState(null),[dirty,setDirty]=useState(false),[notice,setNotice]=useState('');
  const [template,setTemplate]=useState('lan'),[type,setType]=useState('router'),[modelId,setModelId]=useState(DEFAULT_MODELS.router);
  const [mode,setMode]=useState('select'),[first,setFirst]=useState(null),[second,setSecond]=useState(null),[sourcePort,setSourcePort]=useState(''),[targetPort,setTargetPort]=useState(''),[selected,setSelected]=useState(null),[terminalId,setTerminalId]=useState(null);
  const svgRef=useRef(null),fileRef=useRef(null),dragRef=useRef(null);
  const [viewport,setViewport]=useState({x:0,y:0,w:BOARD.width,h:BOARD.height});
  const [isPanning,setIsPanning]=useState(false);
  const panRef=useRef(null);
  const fitView=()=>setViewport({x:0,y:0,w:BOARD.width,h:BOARD.height});
  function zoomView(factor){setViewport(v=>{const w=Math.max(240,Math.min(BOARD.width,v.w*factor));const h=w*BOARD.height/BOARD.width;return {x:v.x+(v.w-w)/2,y:v.y+(v.h-h)/2,w,h};});}
  function panDown(e){if(e.button!==0||!e.shiftKey||mode==='connect')return;e.preventDefault();panRef.current={clientX:e.clientX,clientY:e.clientY,originX:viewport.x,originY:viewport.y};setIsPanning(true);e.currentTarget.setPointerCapture(e.pointerId);}
  function panMove(e){if(!panRef.current)return;const rect=svgRef.current?.getBoundingClientRect();if(!rect)return;const p=panRef.current;setViewport(v=>({...v,x:p.originX-(e.clientX-p.clientX)*v.w/rect.width,y:p.originY-(e.clientY-p.clientY)*v.h/rect.height}));}
  function panUp(){panRef.current=null;setIsPanning(false);}
  useEffect(()=>{const onKey=e=>{if(e.key==='Escape'){setMode('select');setFirst(null);setSecond(null);setTerminalId(null);}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[]);
  const activeNode=selected?.kind==='node'?doc?.nodes.find(n=>n.id===selected.id):null;
  const activeLink=selected?.kind==='link'?doc?.links.find(l=>l.id===selected.id):null;
  const terminalNode=doc?.nodes.find(n=>n.id===terminalId);
  function change(fn){setDoc(old=>old?fn(old):old);setDirty(true);}
  function makeNew(){if(dirty&&!window.confirm('Discard unsaved changes?'))return;
    setDoc(createFromTemplate(template));setSelected(null);setMode('select');setFirst(null);setSecond(null);setDirty(true);setNotice('Diagram created. Press Save to persist.');}
  function load(other){if(dirty&&!window.confirm('Discard unsaved changes?'))return;setDoc(other);setSelected(null);setMode('select');setFirst(null);setSecond(null);setDirty(false);setNotice('Saved diagram loaded.');}
  function save(){if(!doc)return;const normalized=normalizeTopology(doc);if(!normalized){setNotice('Invalid data: check diagram name, IP/CIDR and gateway fields.');return;}
    setItems(old=>old.some(d=>d.id===normalized.id)?old.map(d=>d.id===normalized.id?normalized:d):[normalized,...old]);
    setDoc(normalized);setDirty(false);setNotice('Save requested through repository. Check persistence status.');}
  function addDevice(){try{change(d=>addNode(d,type,crypto.randomUUID(),modelId));setNotice('');}catch(e){setNotice(e.message)}}
  function resetCable(){setMode('select');setFirst(null);setSecond(null);setSourcePort('');setTargetPort('');}
  function startCable(id=null){
    setMode('connect');setFirst(id);setSecond(null);setSourcePort(id?getFreePorts(doc,id)[0]||'':'');setTargetPort('');
    setNotice(id?'Select the destination device on the canvas.':'Select the first device or click its cable icon.');
  }
  function choose(kind,id){
    if(mode==='connect' && kind==='node'){
      if(!first){setFirst(id);setSourcePort(getFreePorts(doc,id)[0]||'');setSecond(null);setSelected({kind,id});setNotice('Source selected. Now select the destination.');return;}
      if(first===id){setNotice('Choose a different destination device.');return;}
      setSecond(id);setTargetPort(getFreePorts(doc,id)[0]||'');setSelected({kind,id});
      setNotice('Select source and target interfaces, then click Connect cable.');return;
    }
    setSelected({kind,id});
  }
  function cableClick(id){
    if(mode!=='connect'){startCable(id);return;}
    choose('node',id);
  }
  function confirmCable(){
    try{
      if(!first||!second)throw Error('Select two devices first.');
      const next=connectNodesWithPorts(doc,first,second,sourcePort,targetPort);
      setDoc(next);setDirty(true);resetCable();setSelected({kind:'link',id:next.links.at(-1).id});
      setNotice('Cable connected with the selected interfaces. Press Save to persist.');
    }catch(err){setNotice(err.message);}
  }
  function configureDevice(id,patch){
    const existing=doc.nodes.find(n=>n.id===id);
    if(!existing)return;
    const next=updateNode(doc,id,patch);
    if(!normalizeTopology(next))throw Error('Invalid configuration.');
    setDoc(next);setDirty(true);
  }
  function point(e){const svg=svgRef.current;const matrix=svg?.getScreenCTM();if(!matrix) return {x:0,y:0};const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return {x:p.x,y:p.y};}
  function down(e,id){if(mode==='connect'||e.button!==0||e.shiftKey)return;const n=doc?.nodes.find(n=>n.id===id);if(!n)return;
    const p=point(e);dragRef.current={id,dx:p.x-n.x,dy:p.y-n.y};setSelected({kind:'node',id});e.currentTarget.setPointerCapture(e.pointerId);}
  function move(e){const drag=dragRef.current;if(!drag)return;const p=point(e);
    change(d=>updateNode(d,drag.id,{x:Math.min(BOARD.width-80,Math.max(80,p.x-drag.dx)),y:Math.min(BOARD.height-105,Math.max(75,p.y-drag.dy))}));}
  function up(){dragRef.current=null;}
  function editNode(k,value){try{change(d=>updateNode(d,activeNode.id,{[k]:value}));setNotice('');}catch(e){setNotice(e.message)}}
  function editLink(k,value){try{change(d=>updateLink(d,activeLink.id,{[k]:value}));setNotice('');}catch(e){setNotice(e.message)}}
  function removeSelected(){if(!selected)return;change(d=>selected.kind==='node'?deleteNode(d,selected.id):deleteLink(d,selected.id));setSelected(null);}
  function removeDiagram(){if(!doc||!window.confirm(`Delete saved diagram "${doc.name}"?`))return;
    setItems(list=>list.filter(d=>d.id!==doc.id));setDoc(null);setDirty(false);setSelected(null);setNotice('Deleted saved diagram.');}
  async function importJson(e){const f=e.target.files?.[0];e.target.value='';if(!f)return;
    if(f.size>1024*1024){setNotice('File exceeds 1 MB');return;}
    try{const v=normalizeTopology(JSON.parse(await f.text()));if(!v)throw Error('Invalid topology or IP addresses');if(dirty&&!window.confirm('Discard unsaved changes?'))return;
      setDoc({...v,id:crypto.randomUUID(),name:`${v.name} (imported)`});setDirty(true);setSelected(null);setNotice('Imported as a new diagram. Press Save.');}
    catch(err){setNotice('Import failed: '+err.message)}}
  function svgText(){if(!svgRef.current)return '';const copy=svgRef.current.cloneNode(true);copy.setAttribute('viewBox',`0 0 ${BOARD.width} ${BOARD.height}`);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('width',BOARD.width);copy.setAttribute('height',BOARD.height);copy.querySelectorAll('.tp-link-label').forEach(el=>{el.setAttribute('fill','#dbeafe');el.setAttribute('font-size','11');el.setAttribute('text-anchor','middle');});return new XMLSerializer().serializeToString(copy);}
  function exportSvg(){download(new Blob([svgText()],{type:'image/svg+xml'}),safeName(doc.name)+'.svg');}
  async function exportPng(){let url;try{url=URL.createObjectURL(new Blob([svgText()],{type:'image/svg+xml'}));const img=new Image();img.src=url;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=BOARD.width*2;canvas.height=BOARD.height*2;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));if(!blob)throw Error('Canvas export failed');download(blob,safeName(doc.name)+'.png');}
    catch(e){setNotice('PNG failed: '+e.message+'; try SVG.');}finally{if(url)URL.revokeObjectURL(url)}}
  return <main className="page-content tp-page">
    <header className="page-title"><div><span className="eyebrow">ENGINEERING · PHASE 3.2+</span><h1>Topology Designer</h1><p>Device catalog, guided cabling, per-device terminal and diagram-only configuration. No real-device execution.</p></div></header>
    {status==='loading'&&<section className="panel tp-banner">Loading diagrams…</section>}
    {status==='error'&&<section className="panel tp-banner" role="alert">Repository error: {error?.message}<button onClick={retry} className="secondary-button">Retry</button></section>}
    {status==='ready'&&<>
      <div className="panel tp-commandbar"><label>Template<select value={template} onChange={e=>setTemplate(e.target.value)}>{Object.entries(TEMPLATES).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}</select></label>
        <button className="primary-button" onClick={makeNew}><Plus size={15}/> New Diagram</button>
        <label>Saved<select value={items.some(i=>i.id===doc?.id)?doc.id:''} onChange={e=>{const item=items.find(d=>d.id===e.target.value);if(item)load(item);}}><option value="">Open saved diagram…</option>{items.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>
        <button className="secondary-button" onClick={()=>fileRef.current?.click()}><Upload size={15}/> Import JSON</button>
        <input ref={fileRef} hidden type="file" accept=".json,application/json" onChange={importJson}/>
      </div>
      {!doc?<section className="panel tp-welcome"><FolderOpen size={40}/><h2>No diagram open</h2><p>Pick a template and click New Diagram, or choose a saved topology.</p></section>:<>
        <div className="panel tp-commandbar tp-toolbar"><label>Diagram name<input value={doc.name} onChange={e=>change(d=>({...d,name:e.target.value}))} maxLength={100}/></label>
          <button className="primary-button" onClick={save}><Save size={15}/> Save</button>
          <button className="secondary-button" onClick={()=>{try{download(new Blob([exportDocument(doc)],{type:'application/json'}),safeName(doc.name)+'.json')}catch(e){setNotice(e.message)}}}><Download size={15}/> JSON</button>
          <button className="secondary-button" onClick={exportSvg}>SVG</button><button className="secondary-button" onClick={exportPng}>PNG</button>
          {items.some(i=>i.id===doc.id)&&<button className="secondary-button tp-delete" onClick={removeDiagram}><Trash2 size={15}/> Delete</button>}
          <span className="tp-state">{dirty?'● Unsaved changes':'Saved'}</span>
        </div>
        <div className="tp-workspace"><section className="panel tp-editor">
          <div className="tp-devices"><label>Device type<select value={type} onChange={e=>{setType(e.target.value);setModelId(DEFAULT_MODELS[e.target.value]);}}>{DEVICE_TYPES.map(t=><option key={t} value={t}>{DEVICE_LABELS[t]}</option>)}</select></label>
            <label>Brand / model<select value={modelId} onChange={e=>setModelId(e.target.value)}>{modelsOfType(type).map(m=><option key={m.id} value={m.id}>{m.brand} — {m.name}</option>)}</select></label>
            <button className="primary-button" onClick={addDevice}><Plus size={15}/> Add device</button>
            <button className={mode==='connect'?'primary-button':'secondary-button'} onClick={()=>mode==='connect'?resetCable():startCable()}><Cable size={15}/>{mode==='connect'?'Cancel cable':'Connect devices'}</button>
          </div>
          <div className={`tp-cable-guide ${mode==='connect'?'is-active':''}`} aria-live="polite">
            <div className="tp-guide-header"><Cable size={19}/><strong>Cable Connection Assistant</strong><span>{mode==='connect'?'CONNECT MODE':'READY'}</span></div>
            <div className="tp-guide-steps">
              <div className={first?'done':'current'}><b>1</b><span>{first?`Source: ${doc.nodes.find(n=>n.id===first)?.name}`:'Select source device'}</span></div>
              <div className={second?'done':first?'current':''}><b>2</b><span>{second?`Target: ${doc.nodes.find(n=>n.id===second)?.name}`:'Select destination device'}</span></div>
              <div className={second?'current':''}><b>3</b><span>Choose interfaces & connect</span></div>
            </div>
            {mode==='connect' && <div className="tp-cable-controls">
              <label>Source port<select aria-label="Source interface" value={sourcePort} onChange={e=>setSourcePort(e.target.value)} disabled={!first}>
                {!first?<option value="">Select source first</option>:getFreePorts(doc,first).length===0?<option value="">No free ports</option>:getFreePorts(doc,first).map(port=><option value={port} key={port}>{port}</option>)}
              </select></label>
              <label>Target port<select aria-label="Target interface" value={targetPort} onChange={e=>setTargetPort(e.target.value)} disabled={!second}>
                {!second?<option value="">Select target first</option>:getFreePorts(doc,second).length===0?<option value="">No free ports</option>:getFreePorts(doc,second).map(port=><option value={port} key={port}>{port}</option>)}
              </select></label>
              <button type="button" className="primary-button" disabled={!first||!second||!sourcePort||!targetPort} onClick={confirmCable}><Cable size={16}/> Connect cable</button>
              <button type="button" className="secondary-button" onClick={resetCable}>Cancel</button>
            </div>}
            <p>{mode==='connect'?'Tip: click the connector icon on each device or click anywhere on its card. Press Esc to cancel.':'Click Connect devices or use the small cable connector icon on any node to start wiring. Double-click a device for its virtual terminal.'}</p>
          </div>
          <div className="tp-view-tools" role="group" aria-label="Topology canvas controls"><button type="button" className="secondary-button" onClick={()=>zoomView(.8)} disabled={viewport.w<=241} aria-label="Zoom in" title="Zoom in"><ZoomIn size={16}/></button><span className="tp-zoom-indicator">{Math.round(BOARD.width/viewport.w*100)}%</span><button type="button" className="secondary-button" onClick={()=>zoomView(1.25)} disabled={viewport.w>=BOARD.width} aria-label="Zoom out" title="Zoom out"><ZoomOut size={16}/></button><button type="button" className="secondary-button" onClick={fitView} aria-label="Fit topology to screen"><Maximize2 size={16}/> Fit to screen</button><span className="tp-muted">Shift + drag background to pan</span></div>          <div className={`tp-canvas-scroll ${mode==='connect'?'tp-canvas-wiring':''} ${isPanning?'tp-panning':''}`}><svg ref={svgRef} viewBox={`${viewport.x} ${viewport.y} ${viewport.w} ${viewport.h}`} onPointerDown={panDown} onPointerMove={e=>{panMove(e);move(e);}} onPointerUp={e=>{panUp();up(e);}} onPointerCancel={e=>{panUp();up(e);}} onClick={()=>{if(mode!=='connect')setSelected(null);}}
            role="img" aria-label="Interactive network topology canvas"><Diagram doc={doc} selected={selected} choose={choose} onDown={down} onUp={up} onCableClick={cableClick} onOpenTerminal={setTerminalId} first={first} second={second} mode={mode}/></svg></div>
          <p className="tp-muted">Cable connections are logical diagram links. VLAN, routing, link speed and IP configuration are labels, not a protocol emulator.</p>
        </section>
        <aside className="panel tp-properties"><h3>Properties</h3>{!activeNode&&!activeLink?<p className="tp-muted">Select any device or connection to edit it.</p>:activeNode?<>
          <strong>{DEVICE_LABELS[activeNode.type]}</strong>
          <label>Name<input value={activeNode.name} maxLength={60} onChange={e=>editNode('name',e.target.value)}/></label>
          <label>Vendor / model<select value={activeNode.modelId} onChange={e=>editNode('modelId',e.target.value)}>{modelsOfType(activeNode.type).map(m=><option value={m.id} key={m.id}>{m.brand} — {m.name}</option>)}</select></label>
          <div className="tp-port-summary"><strong>Available ports ({getFreePorts(doc,activeNode.id).length}/{portsForNode(activeNode).length})</strong>
          <p>{getFreePorts(doc,activeNode.id).join(', ')||'All ports occupied'}</p></div>
          {[["ip","IPv4 / prefix"],["gateway","Default gateway"],["vlan","VLAN label"],["note","Notes"]].map(([k,label])=><label key={k}>{label}<input value={activeNode[k]||''} onChange={e=>editNode(k,e.target.value)} placeholder={k==='ip'?'192.168.1.10/24':''}/>{(k==='ip'||k==='gateway')&&!validIPSetting(activeNode[k])&&<small className="tp-error">Invalid IPv4/CIDR</small>}</label>)}
          <button className="primary-button" onClick={()=>setTerminalId(activeNode.id)}><Monitor size={16}/> Open device terminal</button>
          <button className="secondary-button tp-delete" onClick={removeSelected}><Trash2 size={15}/> Remove device</button>
        </>:<>
          <strong>Connection details</strong>
          <p className="tp-muted">{doc.nodes.find(n=>n.id===activeLink.from)?.name} ↔ {doc.nodes.find(n=>n.id===activeLink.to)?.name}</p>
          {[["sourceInterface",activeLink.from],["targetInterface",activeLink.to]].map(([field,id])=><label key={field}>{field==='sourceInterface'?'Source interface':'Destination interface'}<select value={activeLink[field]} onChange={e=>editLink(field,e.target.value)}>{getFreePorts(doc,id,activeLink.id).map(p=><option key={p} value={p}>{p}</option>)}</select></label>)}
          <label>Link name<input value={activeLink.label||''} onChange={e=>editLink('label',e.target.value)}/></label>
          <label>VLAN label<input value={activeLink.vlan||''} onChange={e=>editLink('vlan',e.target.value)}/></label>
          <button className="secondary-button tp-delete" onClick={removeSelected}><Trash2 size={15}/> Remove cable</button>
        </>}
          <div className="tp-divider"/><strong>Diagram summary</strong><p className="tp-muted">{doc.nodes.length} devices · {doc.links.length} cables</p>
          <p className="tp-muted">Internet Cloud is visual only. All terminal commands are simulated diagram edits; no real ping/SSH/API connection.</p>
        </aside></div>
      </>}
      {notice&&<p className="tp-notice" role="status">{notice}</p>}
      {(!persisted||saveError)&&<p className="tp-error" role="alert">Repository persistence unavailable. Export JSON before closing. {saveError?.message}</p>}
    </>}
    {doc&&status==='ready'&&<NetworkLab key={doc.id} doc={doc}/>}
    {terminalNode&&doc&&<DeviceTerminal doc={doc} node={terminalNode} onConfigure={configureDevice} onClose={()=>setTerminalId(null)}/>}
    <footer className="footer"><span>Command Center For Yours Self</span><span>Engineering · Topology Designer</span></footer>
  </main>;
}
