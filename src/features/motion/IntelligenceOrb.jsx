import {orbState,ORB_LABELS} from './intelligenceMotion.mjs';
export default function IntelligenceOrb({busy,loading,error,children}) {
  const state=orbState({busy,loading,error});
  return <span className="m34-orb-wrap" data-m34-state={state} title={ORB_LABELS[state]}>
    <span className="m34-orb" aria-hidden="true"><span className="m34-orb-ring"/><span className="m34-orb-core">{children}</span><span className="m34-orb-dot"/></span>
    <span className="m34-orb-label">{ORB_LABELS[state]}</span>
  </span>;
}
