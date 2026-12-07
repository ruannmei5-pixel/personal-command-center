// CCFS Motion 3.1: delegated, visual-only interactions; no network or data access.
const CARD = '.ov-stat,.ov-link,.dt-tool-card,.ccfs-an-metric,.eng-result,.ccfs-auto-module,.nm-cyber-rate,.sp-metrics>*,.phase2-kanban-card,.result-item,.m31-demo-card,.m31-demo-button';
const ACTION = 'button.primary-button,button.secondary-button,button.quick-item,button.ov-link,button.dt-tool-card,button.m31-demo-button';
const UNSAFE = '.tp-canvas-scroll,.tp-node,.tp-edge,.dl-editing,[draggable="true"],.wm-backdrop,.cp-overlay .cp-result';
export function motionPolicy(mode, blocked=false){
 if(blocked || !['normal','smooth','modern'].includes(mode))return {mode:'off',ripple:false,lift:false,spotlight:false};
 return {mode,ripple:true,lift:mode!=='normal',spotlight:mode==='modern'};
}
export function pointerPercent(x,y,rect){
 const clamp=v=>Math.min(100,Math.max(0,v));
 if(![x,y,rect?.left,rect?.top,rect?.width,rect?.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return {x:50,y:50};
 return {x:clamp((x-rect.left)/rect.width*100),y:clamp((y-rect.top)/rect.height*100)};
}
export function installInteractiveMotion(doc=document){
 const win=doc.defaultView,root=doc.documentElement;
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 let hovered=null,frame=0,last=null;
 const timers=new Map();
 const modeFor=el=>{
  const mode=el.closest('[data-motion-mode]')?.dataset.motionMode || (el.closest('.cp-dialog,.cp-launcher')?root.dataset.ccfsMotionCommand:root.dataset.ccfsMotion);
  return motionPolicy(mode,doc.hidden||reduced.matches||root.classList.contains('reduce-motion')||root.dataset.ccfsMotionGlobal==='off');
 };
 function clearHover(){
  if(frame)win.cancelAnimationFrame(frame);frame=0;last=null;
  if(hovered){delete hovered.dataset.m31Hover;hovered.style.removeProperty('--m31-x');hovered.style.removeProperty('--m31-y');hovered=null;}
 }
 function clearPress(el){win.clearTimeout(timers.get(el));timers.delete(el);delete el.dataset.m31Press;el.style.removeProperty('--m31-rx');el.style.removeProperty('--m31-ry');}
 function reset(){clearHover();for(const el of timers.keys())clearPress(el);}
 function candidate(event,selector){const el=event.target?.closest?.(selector);return el && el.closest('.app-shell,.m31-demo') && !el.closest(UNSAFE) && !el.matches(':disabled,[aria-disabled="true"]')?el:null;}
 function move(event){
  if(event.pointerType==='touch'||event.buttons){clearHover();return;}
  const el=candidate(event,CARD);const policy=el?modeFor(el):motionPolicy('off');
  if(!el||!policy.lift||root.dataset.m35Hover==='off'){clearHover();return;}
  if(el!==hovered){clearHover();hovered=el;}
  el.dataset.m31Hover=policy.mode;
  if(!policy.spotlight||root.dataset.m35Spotlight==='off')return;
  last={x:event.clientX,y:event.clientY};
  if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;if(!hovered?.isConnected||!last){clearHover();return;}const p=pointerPercent(last.x,last.y,hovered.getBoundingClientRect());hovered.style.setProperty('--m31-x',`${p.x}%`);hovered.style.setProperty('--m31-y',`${p.y}%`);});
 }
 function out(event){if(hovered&&(!event.relatedTarget?.nodeType||!hovered.contains(event.relatedTarget)))clearHover();}
 function click(event){
  const el=candidate(event,ACTION);if(!el)return;const policy=modeFor(el);if(!policy.ripple||root.dataset.m35Ripple==='off')return;
  clearPress(el);const p=event.detail===0?{x:50,y:50}:pointerPercent(event.clientX,event.clientY,el.getBoundingClientRect());
  el.style.setProperty('--m31-rx',`${p.x}%`);el.style.setProperty('--m31-ry',`${p.y}%`);
  // A synchronous style read restarts the short animation on repeated clicks only.
  void el.offsetWidth;el.dataset.m31Press=policy.mode;
  timers.set(el,win.setTimeout(()=>clearPress(el),650*100/(Number(root.dataset.m35Speed)||100))); // CCFS_MOTION_V35
 }
 const observer=new win.MutationObserver(reset);observer.observe(root,{attributes:true,attributeFilter:['data-ccfs-motion','data-ccfs-motion-global','data-ccfs-motion-command','class','data-m35-hover','data-m35-spotlight','data-m35-ripple','data-m35-speed']});
 doc.addEventListener('pointermove',move,{passive:true});doc.addEventListener('pointerout',out,{passive:true});doc.addEventListener('pointerdown',clearHover,{passive:true});doc.addEventListener('pointercancel',clearHover);doc.addEventListener('click',click,true);doc.addEventListener('visibilitychange',reset);win.addEventListener('blur',reset);win.addEventListener('hashchange',reset);reduced.addEventListener('change',reset);
 return ()=>{observer.disconnect();reset();doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerout',out);doc.removeEventListener('pointerdown',clearHover);doc.removeEventListener('pointercancel',clearHover);doc.removeEventListener('click',click,true);doc.removeEventListener('visibilitychange',reset);win.removeEventListener('blur',reset);win.removeEventListener('hashchange',reset);reduced.removeEventListener('change',reset);};
}
