export function cinematicPolicy(mode, blocked=false){
 if(blocked || !['normal','smooth','modern'].includes(mode)) return {duration:0,ambient:false};
 return {duration:mode==='normal'?0:mode==='smooth'?320:520,ambient:mode==='modern'};
}
export function interpolateCount(from,to,progress){
 if(!Number.isFinite(to))return 0;
 if(!Number.isFinite(from))from=to;
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:1));
 return Math.round(from+(to-from)*(1-(1-p)**3));
}
export function installCinematicVisibility(doc=document){
 const root=doc.documentElement;
 const update=()=>{root.toggleAttribute('data-m32-hidden',doc.hidden);};
 update();doc.addEventListener('visibilitychange',update);
 return ()=>{doc.removeEventListener('visibilitychange',update);root.removeAttribute('data-m32-hidden');};
}
