// Diagram-only graph reachability. Does not send ICMP packets or emulate IP routing.
export function parseIPv4(text){
  if(typeof text!=='string')return null;
  const p=text.split('.');if(p.length!==4)return null;
  const parts=[];
  for(const s of p){if(!/^(0|[1-9]\d{0,2})$/.test(s))return null;const n=Number(s);if(n>255)return null;parts.push(n);}
  return parts;
}
export function validIPSetting(value){
  if(value===''||value===undefined||value===null)return true;
  if(typeof value!=='string')return false;
  const [ip,prefix,...more]=value.split('/');
  if(more.length||!parseIPv4(ip))return false;
  return prefix===undefined||(/^\d{1,2}$/.test(prefix)&&Number(prefix)<=32);
}
export const ipAddress = (value)=>String(value||'').trim().split('/')[0];
// Only checks diagram cable state (not VLAN/IP/routing or real network traffic).
function isDiagramCableUp(doc, link) {
  const from = doc.nodes.find(n => n.id === link.from);
  const to = doc.nodes.find(n => n.id === link.to);
  return !!from && !!to &&
    from.interfaces?.[link.sourceInterface]?.enabled !== false &&
    to.interfaces?.[link.targetInterface]?.enabled !== false;
}
export function pathBetween(doc,sourceId,targetId){
  if(!doc.nodes.some(n=>n.id===sourceId)||!doc.nodes.some(n=>n.id===targetId))return null;
  const queue=[[sourceId]],seen=new Set([sourceId]);
  while(queue.length){
    const path=queue.shift(),last=path.at(-1);if(last===targetId)return path;
    for(const e of doc.links){if(!isDiagramCableUp(doc,e))continue;const next=e.from===last?e.to:e.to===last?e.from:null;
      if(next&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}}
  }return null;
}
export function simulatePing(doc,sourceId,destination){
  const src=doc.nodes.find(n=>n.id===sourceId);
  if(!src)return {ok:false,message:'Select a PC first.'};
  const query=String(destination||'').trim();
  if(!query)return {ok:false,message:'Enter an IP address or device name.'};
  let target=doc.nodes.find(n=>n.id!==sourceId && (ipAddress(n.ip)===query||n.name.toLowerCase()===query.toLowerCase()));
  if(!target && doc.nodes.some(n=>n.type==='internet') && ['internet','1.1.1.1','8.8.8.8'].includes(query.toLowerCase())){
    target=doc.nodes.find(n=>n.type==='internet');
  }
  if(!target)return {ok:false,message:`No matching device in the diagram for "${query}".`};
  const route=pathBetween(doc,sourceId,target.id);
  if(!route)return {ok:false,message:`No cable path to ${target.name}.`};
  return {ok:true,target:target.name,path:route.map(id=>doc.nodes.find(n=>n.id===id)?.name||id),
    message:`Diagram path found (NOT ICMP): ${route.map(id=>doc.nodes.find(n=>n.id===id)?.name||id).join(' → ')}`};
}
