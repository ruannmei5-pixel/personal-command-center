import { DEVICE_TYPES, DEVICE_LABELS, DEFAULT_MODELS, DEVICE_CATALOG, getModel, portsForNode } from './deviceCatalog.js';
import { validIPSetting } from './simulation.js';
export { DEVICE_TYPES, DEVICE_LABELS } from './deviceCatalog.js';
export const BOARD = {width:1200,height:760};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=(x,n=100)=>typeof x==='string'?x.slice(0,n):'';
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const iso=()=>new Date().toISOString();

export function createTopology(name='Untitled topology',id=crypto.randomUUID()){
  return {id,name,version:2,nodes:[],links:[],createdAt:iso(),updatedAt:iso()};
}
function makeNode(type,id,index,patch={}){
  if(!DEVICE_TYPES.includes(type))throw Error('Unknown device type');
  return {id,type,modelId:DEFAULT_MODELS[type],name:`${DEVICE_LABELS[type]} ${index+1}`,
    x:180+(index%5)*205,y:155+(Math.floor(index/5)%3)*180,ip:'',gateway:'',vlan:'',note:'',interfaces:{},...patch};
}
export function addNode(doc,type,id=crypto.randomUUID(),modelId=DEFAULT_MODELS[type]){
  if(!DEVICE_TYPES.includes(type)||!DEVICE_CATALOG.some(m=>m.id===modelId&&m.type===type))throw Error('Unknown device model');
  if(doc.nodes.length>=150)throw Error('Maximum 150 devices');
  if(doc.nodes.some(x=>x.id===id))throw Error('Device id already exists');
  return {...doc,nodes:[...doc.nodes,makeNode(type,id,doc.nodes.length,{modelId})],updatedAt:iso()};
}
export function getFreePorts(doc,nodeId,excludeLinkId=null){
  const node=doc.nodes.find(x=>x.id===nodeId);
  if(!node)return [];
  const occupied=new Set(doc.links.filter(e=>e.id!==excludeLinkId).flatMap(e=>e.from===nodeId?[e.sourceInterface]:e.to===nodeId?[e.targetInterface]:[]).filter(Boolean));
  return portsForNode(node).filter(p=>!occupied.has(p));
}
export function connectNodesWithPorts(doc, from, to, sourceInterface, targetInterface, id=crypto.randomUUID()) {
  if (from===to || !doc.nodes.some(n=>n.id===from) || !doc.nodes.some(n=>n.id===to)) throw Error('Choose two different devices');
  if (doc.links.some(l=>(l.from===from&&l.to===to)||(l.from===to&&l.to===from))) throw Error('Connection already exists');
  if (doc.links.length>=300) throw Error('Maximum 300 connections');
  if (doc.links.some(l=>l.id===id)) throw Error('Connection id already exists');
  if (!getFreePorts(doc,from).includes(sourceInterface)) throw Error('Source interface is unavailable or occupied');
  if (!getFreePorts(doc,to).includes(targetInterface)) throw Error('Target interface is unavailable or occupied');
  return {...doc,links:[...doc.links,{id,from,to,sourceInterface,targetInterface,vlan:'',label:''}],updatedAt:iso()};
}
export function connectNodes(doc,from,to,id=crypto.randomUUID()) {
  const sourceInterface=getFreePorts(doc,from)[0];
  const targetInterface=getFreePorts(doc,to)[0];
  return connectNodesWithPorts(doc,from,to,sourceInterface,targetInterface,id);
}

export function updateNode(doc,id,patch){
  const old=doc.nodes.find(n=>n.id===id);if(!old)throw Error('Device not found');
  if('modelId' in patch){
    const target=DEVICE_CATALOG.find(m=>m.id===patch.modelId&&m.type===old.type);
    if(!target)throw Error('Invalid model for this device');
    const used=doc.links.flatMap(l=>l.from===id?[l.sourceInterface]:l.to===id?[l.targetInterface]:[]).filter(Boolean);
    if(used.some(port=>!target.ports.includes(port)))throw Error('New model lacks an interface in use. Remove the affected cable first, then change the model.');
    if(Object.keys(old.interfaces||{}).some(port=>!target.ports.includes(port)))throw Error('New model lacks a configured interface; clear its settings first.');
  }
  return {...doc,nodes:doc.nodes.map(n=>n.id===id?{...n,...patch}:n),updatedAt:iso()};
}
export function updateLink(doc,id,patch){
  const old=doc.links.find(l=>l.id===id);if(!old)throw Error('Connection not found');
  const updated={...old,...patch};
  for(const [node,field] of [[old.from,'sourceInterface'],[old.to,'targetInterface']]){
    if(!getFreePorts(doc,node,id).includes(updated[field]))throw Error(`Interface ${updated[field]} is unavailable or already connected`);
  }
  return {...doc,links:doc.links.map(l=>l.id===id?updated:l),updatedAt:iso()};
}
export function deleteNode(doc,id){return {...doc,nodes:doc.nodes.filter(n=>n.id!==id),links:doc.links.filter(l=>l.from!==id&&l.to!==id),updatedAt:iso()};}
export function deleteLink(doc,id){return {...doc,links:doc.links.filter(l=>l.id!==id),updatedAt:iso()};}

function normalizeInterfaces(n) {
  if (!obj(n.interfaces)) return {};
  const allowed=new Set(portsForNode(n));
  const result={};
  for(const [port,raw] of Object.entries(n.interfaces)){
    if (!allowed.has(port) || !obj(raw)) continue;
    result[port]={ip:text(raw.ip,50),vlan:text(raw.vlan,10),enabled:raw.enabled!==false};
  }
  return result;
}
function coerceNode(n){
  return {id:n.id,type:n.type,modelId:getModel(n.modelId,n.type)?.id||DEFAULT_MODELS[n.type],
   name:text(n.name,60)||DEVICE_LABELS[n.type],x:clamp(n.x,60,BOARD.width-60),y:clamp(n.y,60,BOARD.height-85),
   ip:text(n.ip,50),gateway:text(n.gateway,50),vlan:text(n.vlan,50),note:text(n.note,500),interfaces:normalizeInterfaces(n)};
}
export function normalizeTopology(raw){
  if(!obj(raw)||typeof raw.id!=='string'||!raw.id||typeof raw.name!=='string'||!raw.name.trim())return null;
  const ids=new Set();
  const nodes=(Array.isArray(raw.nodes)?raw.nodes:[]).filter(n=>{
    if(!obj(n)||typeof n.id!=='string'||!n.id||ids.has(n.id)||!DEVICE_TYPES.includes(n.type)||!Number.isFinite(n.x)||!Number.isFinite(n.y))return false;
    ids.add(n.id);return true;
  }).slice(0,150).map(n=>{
    if(!n.modelId){
      const used=(Array.isArray(raw.links)?raw.links:[]).flatMap(l=>l.from===n.id?[l.sourceInterface]:l.to===n.id?[l.targetInterface]:[]).filter(Boolean);
      const candidate=DEVICE_CATALOG.find(m=>m.type===n.type&&used.every(p=>m.ports.includes(p)));
      if(candidate)n={...n,modelId:candidate.id};
    }
    return coerceNode(n);
  });
  if(nodes.some(n=>!validIPSetting(n.ip)||!validIPSetting(n.gateway)||Object.values(n.interfaces).some(p=>!validIPSetting(p.ip)|| (p.vlan!==''&&!/^(?:[1-9]\d{0,3})$/.test(p.vlan)) || (p.vlan!==''&&(Number(p.vlan)<1||Number(p.vlan)>4094)))))return null;
  const used=new Set(),linked=new Set(),occupied=new Set(),nodeIds=new Set(nodes.map(n=>n.id));
  const links=(Array.isArray(raw.links)?raw.links:[]).filter(l=>{
    if(!obj(l)||typeof l.id!=='string'||!l.id||used.has(l.id)||!nodeIds.has(l.from)||!nodeIds.has(l.to)||l.from===l.to)return false;
    used.add(l.id);return true;
  }).slice(0,300).map(l=>({id:l.id,from:l.from,to:l.to,sourceInterface:text(l.sourceInterface,60),targetInterface:text(l.targetInterface,60),vlan:text(l.vlan,60),label:text(l.label,100)}))
    .filter(l=>{
      const k=[l.from,l.to].sort().join('|');if(linked.has(k))return false;
      const src=l.sourceInterface?`${l.from}:${l.sourceInterface}`:null, dst=l.targetInterface?`${l.to}:${l.targetInterface}`:null;
      if((src&&occupied.has(src))||(dst&&occupied.has(dst)))return false;
      linked.add(k);if(src)occupied.add(src);if(dst)occupied.add(dst);return true;
    });
  return {id:raw.id,name:text(raw.name,100),version:2,nodes,links,createdAt:text(raw.createdAt,35)||iso(),updatedAt:text(raw.updatedAt,35)||iso()};
}
export function exportDocument(doc){const clean=normalizeTopology(doc);if(!clean)throw Error('Invalid topology data');return JSON.stringify(clean,null,2);}

const n=(id,type,x,y,ip='',name='')=>makeNode(type,id,0,{x,y,ip,name:name||id});
const l=(id,from,to,a,b,vlan='')=>({id,from,to,sourceInterface:a,targetInterface:b,vlan,label:''});
export const TEMPLATES={
 blank:{name:'Blank canvas',nodes:[],links:[]},
 lan:{name:'Small office LAN',nodes:[n('r1','router',550,165,'192.168.10.1/24','Gateway'),n('sw1','switch',550,360,'','SW-Office'),n('pc1','pc',300,590,'192.168.10.10/24','PC-1'),n('pc2','pc',830,590,'192.168.10.11/24','PC-2')],
 links:[l('a','r1','sw1','ether1','ether1','10'),l('b','sw1','pc1','ether2','Ethernet','10'),l('c','sw1','pc2','ether3','Ethernet','10')]},
 ha:{name:'Router redundancy demo',nodes:[n('r1','router',330,190,'10.0.0.1/30','Router A'),n('r2','router',850,190,'10.0.0.2/30','Router B'),n('sw1','switch',590,435,'','Core Switch'),n('pc1','pc',600,635,'192.168.10.10/24','Client')],
 links:[l('a','r1','r2','ether1','ether1'),l('b','r1','sw1','ether2','ether1','10'),l('c','r2','sw1','ether2','ether2','10'),l('d','sw1','pc1','ether3','Ethernet','10')]},
 wan:{name:'Office + Internet diagram',nodes:[n('net','internet',620,115,'','Internet Cloud'),n('r1','router',620,285,'10.0.0.1/24','Router WAN'),n('sw1','switch',620,455,'','LAN Switch'),n('pc1','pc',620,640,'192.168.10.10/24','Client PC')],
 links:[l('a','net','r1','WAN1','ether1'),l('b','r1','sw1','ether2','ether1'),l('c','sw1','pc1','ether2','Ethernet')]},
};
export function createFromTemplate(key,name,id=crypto.randomUUID()){
  const data=TEMPLATES[key];if(!data)throw Error('Unknown template');
  return {...createTopology(name||data.name,id),nodes:data.nodes.map(node=>({...node})),links:data.links.map(link=>({...link}))};
}
