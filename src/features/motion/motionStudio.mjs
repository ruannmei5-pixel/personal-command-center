// Motion preferences only; never change application data or functional timers.
export const EFFECTS=Object.freeze([
 ['page','Page & sidebar reveal','Heading, panel, navigation and dialog entry'],
 ['hover','Card highlight & lift','Interactive card borders and shortcut lift'],
 ['spotlight','Cursor spotlight','Pointer-following accent light'],
 ['ripple','Button ripple','Click feedback'],
 ['ambient','Ambient motion','Aurora, decorative orbit and continuous radar / AI effects'],
 ['counter','Animated counters','Overview number interpolation and progress ring'],
 ['engineering','Engineering effects','Radar, simulated path, graph and risk effects'],
 ['intelligence','Intelligence effects','AI orb, chat, workflow and command effects'],
].map(([id,label,description])=>Object.freeze({id,label,description})));
const bounded=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):fallback;
export function normalizeStudio(raw){
 const r=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 return {speed:bounded(r.speed,50,150,100),intensity:bounded(r.intensity,0,100,65),performance:r.performance===true,effects:Object.fromEntries(EFFECTS.map(({id})=>[id,r.effects?.[id]!==false]))};
}
export function studioPolicy(raw){
 const s=normalizeStudio(raw);const effects={...s.effects};
 if(s.performance){effects.ambient=false;effects.spotlight=false;effects.counter=false;}
 if(!effects.hover)effects.spotlight=false;
 return {...s,effects,durationScale:100/s.speed,intensityScale:s.intensity/100};
}
export function applyStudio(raw,root=document.documentElement){
 const p=studioPolicy(raw);
 root.style.setProperty('--m35-duration-scale',String(p.durationScale));
 root.style.setProperty('--m35-intensity',String(p.intensityScale));
 root.dataset.m35Speed=String(p.speed);
 root.dataset.m35Performance=p.performance?'on':'off';
 for(const {id} of EFFECTS)root.setAttribute(`data-m35-${id}`,p.effects[id]?'on':'off');
 return ()=>{root.style.removeProperty('--m35-duration-scale');root.style.removeProperty('--m35-intensity');delete root.dataset.m35Speed;delete root.dataset.m35Performance;for(const {id} of EFFECTS)root.removeAttribute(`data-m35-${id}`);};
}
