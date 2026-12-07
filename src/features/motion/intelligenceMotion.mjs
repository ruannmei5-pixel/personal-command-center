// UI status only; no inference about model internals or token streaming.
export function orbState({busy=false,loading=false,error=false}={}) {
  if(busy) return 'processing';
  if(error) return 'error';
  if(loading) return 'loading';
  return 'idle';
}
export const ORB_LABELS=Object.freeze({processing:'Processing request',error:'Request or page error',loading:'Loading history',idle:'Idle'});
export function scrollBehaviorFor({mode,globalMode,reduced=false,systemReduce=false,hidden=false}={}) {
  if(globalMode==='off'||reduced||systemReduce||hidden) return 'instant';
  return mode==='smooth'||mode==='modern'?'smooth':'instant';
}
export function chatScrollBehavior(element) {
  const doc=element.ownerDocument;
  const root=doc.documentElement;
  return scrollBehaviorFor({mode:element.closest('[data-motion-mode]')?.dataset.motionMode,globalMode:root.dataset.m35Intelligence==='off'?'off':root.dataset.ccfsMotionGlobal,reduced:root.classList.contains('reduce-motion'),systemReduce:doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches,hidden:doc.hidden});
}

// CCFS_MOTION_V35
