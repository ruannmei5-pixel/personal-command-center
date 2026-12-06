import { useEffect, useRef, useState } from "react";
import { Cable, Download, FolderOpen, Plus, Save, Trash2, Upload } from "lucide-react";
import { useDataLayer } from "../../../hooks/useDataLayer.js";
import { useCollection } from "../../../hooks/useCollection.js";
import { BOARD, DEVICE_LABELS, DEVICE_TYPES, TEMPLATES, addNode, connectNodes, createFromTemplate, deleteNode, exportDocument, normalizeTopology, updateLink, updateNode } from "./topologyModel.js";
import "./topology.css";

const TYPE_COLORS = { router: "#805cf3", switch: "#2c9bc7", server: "#df9256", pc: "#25a784", "access-point": "#d26ba2" };
const escapeText = (value) => String(value ?? "");
function DiagramContent({ diagram, selected, onChoose, onNodeDown, onNodeUp }) {
  const nodes = new Map(diagram.nodes.map((n) => [n.id, n]));
  return <>
    <defs><pattern id="tp-grid" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#64748b" opacity="0.23"/></pattern></defs>
    <rect x="0" y="0" width={BOARD.width} height={BOARD.height} fill="var(--tp-bg, #141b28)"/>
    <rect x="0" y="0" width={BOARD.width} height={BOARD.height} fill="url(#tp-grid)"/>
    {diagram.links.map((e) => { const a = nodes.get(e.from), b = nodes.get(e.to); if (!a || !b) return null; const midX = (a.x + b.x)/2, midY = (a.y + b.y)/2; const label = [e.label, e.vlan ? `VLAN ${e.vlan}` : ""].filter(Boolean).join(" · "); return <g key={e.id} className="tp-edge" onClick={(event) => { event.stopPropagation(); onChoose("link", e.id); }}>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={selected?.type === "link" && selected.id === e.id ? "#f7bc53" : "#94a3b8"} strokeWidth="3"/>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="24"/>
      {e.sourceInterface && <text x={a.x + (b.x-a.x)*0.2} y={a.y+(b.y-a.y)*0.2 - 10} className="tp-link-label">{e.sourceInterface}</text>}
      {e.targetInterface && <text x={a.x + (b.x-a.x)*0.8} y={a.y+(b.y-a.y)*0.8 - 10} className="tp-link-label">{e.targetInterface}</text>}
      {label && <><rect x={midX - 65} y={midY - 15} width="130" height="25" rx="7" fill="#1f2937"/><text x={midX} y={midY + 2} textAnchor="middle" className="tp-link-label">{label.slice(0, 25)}</text></>}
    </g>; })}
    {diagram.nodes.map((node) => { const focused = selected?.type === "node" && selected.id === node.id; return <g key={node.id} className="tp-node" onPointerDown={(e) => { e.stopPropagation(); onNodeDown(e, node.id); }} onPointerUp={(e) => { e.stopPropagation(); onNodeUp(e, node.id); }} onClick={(e) => { e.stopPropagation(); onChoose("node", node.id); }} transform={`translate(${node.x} ${node.y})`}>
      <rect x="-68" y="-39" width="136" height="78" rx="15" fill="#243044" stroke={focused ? "#f7bc53" : TYPE_COLORS[node.type]} strokeWidth={focused ? 4 : 2.5}/>
      <circle cy="-11" r="17" fill={TYPE_COLORS[node.type]}/>
      <text textAnchor="middle" y="-5" fontSize="13" fontWeight="800" fill="white">{node.type === "router" ? "R" : node.type === "switch" ? "SW" : node.type === "server" ? "SV" : node.type === "pc" ? "PC" : "AP"}</text>
      <text y="23" textAnchor="middle" fontSize="13" fontWeight="700" fill="#eaf0fa">{node.name.slice(0, 18)}</text>
      {node.ip && <text y="56" textAnchor="middle" fontSize="12" fill="#a5bad6">{node.ip.slice(0, 32)}</text>}
      {node.vlan && <text y="72" textAnchor="middle" fontSize="11" fill="#c6b4ff">VLAN {node.vlan.slice(0, 24)}</text>}
    </g>; })}
  </>;
}
function saveBlob(blob, filename) { const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500); }
function safeFileName(name) { return (name || "topology").replace(/[^\w-]+/g, "-").slice(0, 70); }

export default function TopologyPage() {
  const { layer } = useDataLayer();
  const { items, setItems, status, error, saveError, persisted, retry } = useCollection(layer.repositories.topologies, []);
  const [draft, setDraft] = useState(null);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("select");
  const [pending, setPending] = useState(null);
  const [template, setTemplate] = useState("blank");
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const svgRef = useRef(null); const dragRef = useRef(null); const inputRef = useRef(null);

  useEffect(() => { function onKey(e) { if (e.key === "Escape") { setPending(null); setMode("select"); } } window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, []);
  function change(fn) { setDraft((old) => old ? { ...fn(old), updatedAt: new Date().toISOString() } : old); setDirty(true); }
  function chooseDocument(doc) { if (dirty && !window.confirm("Unsaved changes will be discarded. Continue?")) return; setDraft(normalizeTopology(doc)); setSelected(null); setMode("select"); setPending(null); setDirty(false); setNotice(""); }
  function newDocument() { if (dirty && !window.confirm("Discard unsaved changes?")) return; const doc = createFromTemplate(template); setDraft(doc); setSelected(null); setPending(null); setMode("select"); setDirty(true); setNotice("New diagram. Press Save to keep it."); }
  function save() { if (!draft) return; const result = normalizeTopology(draft); if (!result || !result.name.trim()) { setNotice("Diagram name is required."); return; } setItems((old) => old.some((d) => d.id === result.id) ? old.map((d) => d.id === result.id ? result : d) : [result, ...old]); setDraft(result); setDirty(false); setNotice("Diagram queued for repository storage. Check persistence status below."); }
  function remove() { if (!draft || !window.confirm(`Delete saved diagram “${draft.name}”?`)) return; setItems((old) => old.filter((d) => d.id !== draft.id)); setDraft(null); setSelected(null); setDirty(false); setNotice("Diagram removed."); }
  function add(type) { try { change((d) => addNode(d, type)); setNotice(""); } catch(e) { setNotice(e.message); } }
  function choose(type, id) { if (mode === "connect" && type === "node") { if (!pending) { setPending(id); setSelected({ type, id }); return; } try { change((d) => connectNodes(d, pending, id)); setNotice("Devices connected. Select the line to edit interfaces."); } catch (e) { setNotice(e.message); } setPending(null); setMode("select"); } else setSelected({ type, id }); }
  function position(e) { const rect = svgRef.current.getBoundingClientRect(); return { x: (e.clientX - rect.left) * BOARD.width / rect.width, y: (e.clientY - rect.top) * BOARD.height / rect.height }; }
  function nodeDown(e,id) { if (mode === "connect") return; if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); const current = draft?.nodes.find((n) => n.id === id); if (!current) return; const p = position(e); dragRef.current = { id, dx: p.x - current.x, dy: p.y - current.y }; setSelected({ type: "node", id }); }
  function nodeUp() { dragRef.current = null; }
  function pointerMove(e) { if (!dragRef.current || !draft) return; const p = position(e); const { id, dx, dy } = dragRef.current; change((d) => updateNode(d, id, { x: Math.max(70,Math.min(BOARD.width - 70,p.x-dx)), y: Math.max(50,Math.min(BOARD.height - 85,p.y-dy)) })); }
  function pointerUp() { dragRef.current = null; }
  function exportSvgString() { if (!svgRef.current) return ""; const copy = svgRef.current.cloneNode(true); copy.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copy.setAttribute("width", String(BOARD.width)); copy.setAttribute("height", String(BOARD.height)); const bg = copy.querySelector("rect"); if (bg) bg.setAttribute("fill", "#141b28"); copy.querySelectorAll(".tp-link-label").forEach((x) => { x.setAttribute("fill", "#dbeafe"); x.setAttribute("font-size", "12"); x.setAttribute("text-anchor", "middle"); }); return new XMLSerializer().serializeToString(copy); }
  function exportSvg() { if (!draft) return; saveBlob(new Blob([exportSvgString()], { type: "image/svg+xml;charset=utf-8" }), safeFileName(draft.name) + ".svg"); }
  async function exportPng() { if (!draft) return; try { const src = URL.createObjectURL(new Blob([exportSvgString()], { type: "image/svg+xml" })); const img = new Image(); img.src = src; await img.decode(); const canvas = document.createElement("canvas"); canvas.width=BOARD.width*2; canvas.height=BOARD.height*2; const ctx=canvas.getContext("2d"); ctx.drawImage(img,0,0,canvas.width,canvas.height); URL.revokeObjectURL(src); const blob = await new Promise((resolve) => canvas.toBlob(resolve,"image/png")); if (!blob) throw new Error("PNG encoding failed"); saveBlob(blob,safeFileName(draft.name)+".png"); } catch(e) { setNotice(`PNG export failed: ${e.message}. Try SVG.`); } }
  async function importJson(e) { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; if (file.size > 1024*1024) { setNotice("JSON file exceeds 1 MB limit."); return; } try { const doc = normalizeTopology(JSON.parse(await file.text())); if (!doc) throw new Error("Invalid JSON topology"); if (dirty && !window.confirm("Discard unsaved changes to import this diagram?")) return; setDraft({ ...doc, id: crypto.randomUUID(), name: `${doc.name} (imported)` }); setSelected(null); setMode("select"); setPending(null); setDirty(true); setNotice("Imported. Press Save to persist."); } catch (err) { setNotice(`Import failed: ${err.message}`); } }
  const activeNode = selected?.type === "node" ? draft?.nodes.find(n=>n.id === selected.id) : null;
  const activeLink = selected?.type === "link" ? draft?.links.find(l=>l.id === selected.id) : null;
  function editField(field,value) { if (activeNode) change((d) => updateNode(d,activeNode.id,{ [field]: value })); if (activeLink) change((d) => updateLink(d,activeLink.id,{ [field]:value })); }
  function deleteSelection() { if (!selected) return; change((d) => selected.type === "node" ? deleteNode(d,selected.id) : { ...d, links:d.links.filter(l=>l.id !== selected.id) }); setSelected(null); }
  return <main className="page-content tp-page">
    <header className="page-title tp-top"><div><span className="eyebrow">ENGINEERING · PHASE 3.2</span><h1>Network Topology Designer</h1><p>Design network diagrams locally. No device connections or live monitoring.</p></div></header>
    {status === "loading" && <section className="panel tp-banner">Loading diagrams…</section>}
    {status === "error" && <section className="panel tp-banner" role="alert">Unable to load saved diagrams: {error?.message} <button className="secondary-button" onClick={retry}>Retry</button></section>}
    {status === "ready" && <>
      <div className="tp-commandbar panel"><label>Template<select value={template} onChange={e=>setTemplate(e.target.value)}>{Object.entries(TEMPLATES).map(([id,t])=><option key={id} value={id}>{t.name}</option>)}</select></label><button className="primary-button" onClick={newDocument}><Plus size={16}/> New diagram</button><label>Saved diagrams<select value={items.some(i=>i.id===draft?.id) ? draft.id : ""} onChange={e => { const target=items.find(i=>i.id===e.target.value); if(target) chooseDocument(target); }}><option value="">Choose saved diagram…</option>{items.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><button className="secondary-button" onClick={()=>inputRef.current?.click()}><Upload size={15}/> Import JSON</button><input ref={inputRef} hidden type="file" accept=".json,application/json" onChange={importJson}/></div>
      {!draft ? <section className="panel tp-welcome"><FolderOpen size={40}/><h2>No diagram open</h2><p>Choose a template and click New diagram, or open a saved topology.</p></section> : <>
      <div className="tp-commandbar panel tp-toolbar"><label>Diagram name<input value={draft.name} onChange={e=>change(d=>({...d,name:e.target.value}))} maxLength={100}/></label><button className="primary-button" onClick={save}><Save size={16}/> Save</button><button className="secondary-button" onClick={()=>saveBlob(new Blob([exportDocument(draft)],{type:"application/json"}),safeFileName(draft.name)+".json")}><Download size={15}/> JSON</button><button className="secondary-button" onClick={exportSvg}>SVG</button><button className="secondary-button" onClick={exportPng}>PNG</button>{items.some(i=>i.id===draft.id) && <button className="secondary-button" onClick={remove}><Trash2 size={15}/> Delete</button>}<span className="tp-state">{dirty ? "● Unsaved changes" : "Saved in workspace"}</span></div>
      <div className="tp-workspace"><div className="tp-editor panel"><div className="tp-devices"><span>Add:</span>{DEVICE_TYPES.map(type=><button key={type} className="secondary-button" onClick={()=>add(type)}><Plus size={14}/>{DEVICE_LABELS[type]}</button>)}<button className={mode==="connect"?"primary-button":"secondary-button"} onClick={()=>{setMode(mode==="connect"?"select":"connect");setPending(null);}}><Cable size={15}/>{mode === "connect" ? "Connecting…" : "Connect"}</button></div><div className="tp-instruction">{mode==="connect" ? pending ? "Click second device (Esc to cancel)." : "Click first device, then second." : "Drag devices to position them; select a device or connection to edit details."}</div><div className="tp-canvas-scroll"><svg ref={svgRef} viewBox={`0 0 ${BOARD.width} ${BOARD.height}`} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onClick={()=>setSelected(null)} aria-label="Network topology canvas" role="img"><DiagramContent diagram={draft} selected={selected} onChoose={choose} onNodeDown={nodeDown} onNodeUp={nodeUp}/></svg></div></div>
      <aside className="panel tp-properties"><h3>Properties</h3>{!activeNode && !activeLink ? <p className="tp-muted">Select a device or connection to edit its labels.</p> : <><p className="tp-muted">{activeNode?DEVICE_LABELS[activeNode.type]:"Connection"}</p>{(activeNode ? [["name","Device name"],["ip","IP / prefix"],["vlan","VLAN(s)"],["note","Notes"]] : [["label","Connection name"],["sourceInterface","Source interface"],["targetInterface","Target interface"],["vlan","VLAN label"]]).map(([field,title])=><label key={field}>{title}<input value={escapeText((activeNode||activeLink)[field])} onChange={e=>editField(field,e.target.value)} /></label>)}<button className="secondary-button tp-delete" onClick={deleteSelection}><Trash2 size={15}/> Remove selected</button></>}<div className="tp-divider"/><strong>Diagram</strong><p className="tp-muted">{draft.nodes.length} devices · {draft.links.length} connections</p><p className="tp-muted">Files are saved in CCFS repositories. Export JSON for portable editing.</p></aside></div></>}
      {notice && <p role="status" className="tp-notice">{notice}</p>}{(!persisted || saveError) && <p role="alert" className="tp-notice">Storage write failed. Export JSON now; changes may not survive a reload. {saveError?.message}</p>}
    </>}
    <footer className="footer"><span>Command Center For Yours Self</span><span>Phase 3 · Engineering Suite · Topology</span></footer>
  </main>;
}
