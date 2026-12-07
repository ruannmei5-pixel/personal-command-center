import {useLayoutEffect,useRef} from 'react';
import {cinematicPolicy,interpolateCount} from './cinematicModel.mjs';
export default function CinematicValue({value,suffix=''}){
 const visual=useRef(null),previous=useRef(0);
 useLayoutEffect(()=>{
  const el=visual.current;if(!el)return undefined;
  const doc=el.ownerDocument,win=doc.defaultView,root=doc.documentElement;
  const page=el.closest('[data-motion-mode]');
  const media=win.matchMedia('(prefers-reduced-motion: reduce)');
  const policy=()=>cinematicPolicy(page?.dataset.motionMode||root.dataset.ccfsMotion,doc.hidden||media.matches||root.classList.contains('reduce-motion')||root.dataset.ccfsMotionGlobal==='off'||root.dataset.m35Counter==='off');
  let frame=0,start=null;const from=previous.current;previous.current=value;
  const finish=()=>{if(frame)win.cancelAnimationFrame(frame);frame=0;el.textContent=`${value}${suffix}`;};
  const duration=policy().duration*100/(Number(root.dataset.m35Speed)||100); // CCFS_MOTION_V35
  const tick=now=>{if(!policy().duration){finish();return;}if(start===null)start=now;const progress=(now-start)/duration;el.textContent=`${interpolateCount(from,value,progress)}${suffix}`;if(progress<1)frame=win.requestAnimationFrame(tick);else finish();};
  if(duration&&from!==value){el.textContent=`${from}${suffix}`;frame=win.requestAnimationFrame(tick);}else finish();
  const observer=new win.MutationObserver(()=>{if(!policy().duration)finish();});
  observer.observe(root,{attributes:true,attributeFilter:['class','data-ccfs-motion','data-ccfs-motion-global','data-m35-counter','data-m35-speed']});
  if(page)observer.observe(page,{attributes:true,attributeFilter:['data-motion-mode']});
  doc.addEventListener('visibilitychange',finish);media.addEventListener('change',finish);
  return ()=>{finish();observer.disconnect();doc.removeEventListener('visibilitychange',finish);media.removeEventListener('change',finish);};
 },[value,suffix]);
 return <strong className="m32-counter"><span className="m32-sr">{value}{suffix}</span><span className="m32-number" aria-hidden="true" ref={visual}>{value}{suffix}</span></strong>;
}
