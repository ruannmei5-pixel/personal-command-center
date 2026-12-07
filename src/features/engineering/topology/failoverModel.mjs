// Educational, abstract gateway election; no network I/O.
export function simulate({nodes=[],links=[],client,routers=[],failedNodes=[],failedLinks=[]}) {
 const map=new Map(nodes.map(n=>[n.id,n]));
 const blocked=new Set(failedNodes),cut=new Set(failedLinks);
 function path(target){
  if(!map.has(client)||!map.has(target)||blocked.has(client)||blocked.has(target))return null;
  const q=[[client]],seen=new Set([client]);
  while(q.length){const p=q.shift(),last=p.at(-1);if(last===target)return p;
   if(last!==client&&!['switch','access-point'].includes(map.get(last)?.type))continue;
   for(const l of links){if(cut.has(l.id))continue;const n=l.from===last?l.to:l.to===last?l.from:null;
    if(!n||seen.has(n)||blocked.has(n)||!map.has(n))continue;
    if(map.get(l.from)?.interfaces?.[l.sourceInterface]?.enabled===false||map.get(l.to)?.interfaces?.[l.targetInterface]?.enabled===false)continue;
    seen.add(n);q.push([...p,n]);}
  }return null;
 }
 const candidates=routers.filter(r=>map.get(r.id)?.type==='router'&&Number.isInteger(r.priority)&&r.priority>=1&&r.priority<=254).map(r=>({...r,path:path(r.id)}));
 const eligible=candidates.filter(r=>r.path).sort((a,b)=>b.priority-a.priority);
 const tie=eligible.length>1&&eligible[0].priority===eligible[1].priority;
 return {master:tie?null:eligible[0]||null,tie,candidates,backups:tie?[]:eligible.slice(1)};
}
