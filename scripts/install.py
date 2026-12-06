#!/usr/bin/env python3
"""Non-destructive maintenance 3.6.4 patch for CCFS. Atomic preflight, per-file backups."""
import argparse
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
CSS_SOURCE = ROOT / 'src/styles/maintenance-364.css'


def replace_once(text, old, new, label):
    if new in text:
        return text
    count = text.count(old)
    if count != 1:
        raise ValueError(f'{label}: expected one anchor, got {count}. No changes installed.')
    return text.replace(old, new, 1)


def build_changes(project):
    shell = project / 'src/app/AppShell.jsx'
    topology = project / 'src/features/engineering/topology/TopologyPage.jsx'
    css = project / 'src/styles/maintenance-364.css'
    for p in (shell, topology):
        if not p.is_file():
            raise ValueError(f'Missing {p}. Confirm the project root.')
    if not CSS_SOURCE.is_file():
        raise ValueError('Patch CSS missing: archive may be incomplete.')
    s = shell.read_text(encoding='utf-8')
    t = topology.read_text(encoding='utf-8')
    s = replace_once(s, 'import "../styles/grouped-navigation.css";',
        'import "../styles/grouped-navigation.css";\nimport "../styles/maintenance-364.css";', 'AppShell stylesheet')
    t = replace_once(t, "import { Cable, Download, FolderOpen, Plus, Save, Trash2, Upload, Monitor } from 'lucide-react';",
        "import { Cable, Download, FolderOpen, Plus, Save, Trash2, Upload, Monitor, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';", 'Topology icon import')
    t = replace_once(t, "  const svgRef=useRef(null),fileRef=useRef(null),dragRef=useRef(null);",
        "  const svgRef=useRef(null),fileRef=useRef(null),dragRef=useRef(null);\n"
        "  const [viewport,setViewport]=useState({x:0,y:0,w:BOARD.width,h:BOARD.height});\n"
        "  const [isPanning,setIsPanning]=useState(false);\n"
        "  const panRef=useRef(null);\n"
        "  const fitView=()=>setViewport({x:0,y:0,w:BOARD.width,h:BOARD.height});\n"
        "  function zoomView(factor){setViewport(v=>{const w=Math.max(240,Math.min(BOARD.width,v.w*factor));"
        "const h=w*BOARD.height/BOARD.width;return {x:v.x+(v.w-w)/2,y:v.y+(v.h-h)/2,w,h};});}\n"
        "  function panDown(e){if(e.button!==0||!e.shiftKey||mode==='connect')return;"
        "e.preventDefault();panRef.current={clientX:e.clientX,clientY:e.clientY,originX:viewport.x,originY:viewport.y};"
        "setIsPanning(true);e.currentTarget.setPointerCapture(e.pointerId);}\n"
        "  function panMove(e){if(!panRef.current)return;const rect=svgRef.current?.getBoundingClientRect();"
        "if(!rect)return;const p=panRef.current;setViewport(v=>({...v,x:p.originX-(e.clientX-p.clientX)*v.w/rect.width,"
        "y:p.originY-(e.clientY-p.clientY)*v.h/rect.height}));}\n"
        "  function panUp(){panRef.current=null;setIsPanning(false);}", 'Topology view state')
    t = replace_once(t, "  function point(e){const rect=svgRef.current.getBoundingClientRect();return{x:(e.clientX-rect.left)*BOARD.width/rect.width,y:(e.clientY-rect.top)*BOARD.height/rect.height};}",
        "  function point(e){const svg=svgRef.current;const matrix=svg?.getScreenCTM();"
        "if(!matrix) return {x:0,y:0};const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());"
        "return {x:p.x,y:p.y};}", 'Topology coordinate mapping')
    t = replace_once(t, 'function svgText(){if(!svgRef.current)return \'\';const copy=svgRef.current.cloneNode(true);',
        'function svgText(){if(!svgRef.current)return \'\';const copy=svgRef.current.cloneNode(true);'
        'copy.setAttribute(\'viewBox\',`0 0 ${BOARD.width} ${BOARD.height}`);', 'Topology full export')
    t = replace_once(t, "          <div className={`tp-canvas-scroll ${mode==='connect'?'tp-canvas-wiring':''}`}><svg ref={svgRef} viewBox={`0 0 ${BOARD.width} ${BOARD.height}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={()=>{if(mode!=='connect')setSelected(null);}}",
        "          <div className=\"tp-view-tools\" role=\"group\" aria-label=\"Topology canvas controls\">"
        "<button type=\"button\" className=\"secondary-button\" onClick={()=>zoomView(.8)} disabled={viewport.w<=241} aria-label=\"Zoom in\" title=\"Zoom in\"><ZoomIn size={16}/></button>"
        "<span className=\"tp-zoom-indicator\">{Math.round(BOARD.width/viewport.w*100)}%</span>"
        "<button type=\"button\" className=\"secondary-button\" onClick={()=>zoomView(1.25)} disabled={viewport.w>=BOARD.width} aria-label=\"Zoom out\" title=\"Zoom out\"><ZoomOut size={16}/></button>"
        "<button type=\"button\" className=\"secondary-button\" onClick={fitView} aria-label=\"Fit topology to screen\"><Maximize2 size={16}/> Fit to screen</button>"
        "<span className=\"tp-muted\">Shift + drag background to pan</span></div>"
        "          <div className={`tp-canvas-scroll ${mode==='connect'?'tp-canvas-wiring':''} ${isPanning?'tp-panning':''}`}><svg ref={svgRef} viewBox={`${viewport.x} ${viewport.y} ${viewport.w} ${viewport.h}`}"
        " onPointerDown={panDown} onPointerMove={e=>{panMove(e);move(e);}} onPointerUp={e=>{panUp();up(e);}} onPointerCancel={e=>{panUp();up(e);}} onClick={()=>{if(mode!=='connect')setSelected(null);}}", 'Topology view toolbar')
    # Ensure node drag cannot compete with background panning initiated using shift.
    t = replace_once(t, "function down(e,id){if(mode==='connect'||e.button!==0)return;",
        "function down(e,id){if(mode==='connect'||e.button!==0||e.shiftKey)return;", 'Topology drag guard')
    return {'shell':s,'topology':t,'css':CSS_SOURCE.read_text(encoding='utf-8')}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('project_root')
    args=parser.parse_args()
    project=Path(args.project_root).expanduser().resolve()
    if not project.is_dir():
        raise ValueError(f'Project directory not found: {project}')
    changes=build_changes(project)
    dests={project/'src/app/AppShell.jsx':changes['shell'],
           project/'src/features/engineering/topology/TopologyPage.jsx':changes['topology'],
           project/'src/styles/maintenance-364.css':changes['css']}
    to_write={p:text for p,text in dests.items() if not p.exists() or p.read_text(encoding='utf-8')!=text}
    # Validate and stage before writing any file.
    for p in to_write:
        if not p.parent.is_dir():raise ValueError(f'Missing directory {p.parent}')
    for p,text in to_write.items():
        if p.exists():
            backup=p.with_name(p.name+'.pre-maint364.bak')
            if not backup.exists():shutil.copy2(p,backup)
        staged=p.with_name(p.name+'.maint364.tmp')
        staged.write_text(text,encoding='utf-8')
    for p in to_write:
        p.with_name(p.name+'.maint364.tmp').replace(p)
        print('Updated',p.relative_to(project))
    print('Maintenance 3.6.4 installed.' if to_write else 'Already installed; no changes.')

if __name__=='__main__':
    try:main()
    except Exception as e:
        print('Installation stopped safely:',e,file=sys.stderr)
        sys.exit(1)
