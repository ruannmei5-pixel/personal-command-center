import {radarActive,pathSteps} from './engineeringVisual.mjs';
export function TestRadar({running}){
 if(!radarActive(running))return null;
 return <div className="m33-radar-row"><svg viewBox="0 0 64 64" className="m33-radar" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="29" className="m33-radar-grid"/><circle cx="32" cy="32" r="20" className="m33-radar-grid"/><circle cx="32" cy="32" r="10" className="m33-radar-grid"/><path d="M3 32H61 M32 3V61" className="m33-radar-grid"/><g className="m33-sweep"><path d="M32 32 L32 3 A29 29 0 0 1 52.5 11.5 Z" fill="currentColor" opacity=".15"/><path d="M32 32L52.5 11.5" stroke="currentColor" strokeWidth="2"/></g><circle cx="32" cy="32" r="2" fill="currentColor"/></svg><div><strong>ICMP test running</strong><small>Radar dekoratif · bukan pemindaian perangkat</small></div></div>;
}
export function SimulatedPath({doc,result}){
 const steps=pathSteps(doc,result);
 return <div className="m33-flow"><div className="m33-flow-heading"><strong>Simulated gateway path</strong><small>Diagram only · not live traffic</small></div>{steps.length?<ol key={JSON.stringify(steps.map(s=>s.id))}>{steps.map((step,i)=><li key={step.id}><span>{step.name}</span>{i<steps.length-1&&<i aria-hidden="true" className="m33-flow-arrow">→</i>}</li>)}</ol>:<p>No selected path in simulation.</p>}</div>;
}
