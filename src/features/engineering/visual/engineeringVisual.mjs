// Presentation helpers only. No probing, telemetry synthesis or changes to simulation.
export function radarActive(running){return running===true;}
export function pathSteps(doc,result){
 const path=result?.master?.path;
 if(result?.tie||!Array.isArray(path)||path.length<2||path.at(-1)!==result.master.id||new Set(path).size!==path.length)return [];
 const nodes=new Map((doc?.nodes||[]).map(n=>[n.id,n]));
 const links=doc?.links||[];
 if(path.some(id=>!nodes.has(id)))return [];
 if(path.slice(1).some((id,i)=>!links.some(l=>(l.from===path[i]&&l.to===id)||(l.to===path[i]&&l.from===id))))return [];
 return path.map(id=>({id,name:nodes.get(id).name||id}));
}
