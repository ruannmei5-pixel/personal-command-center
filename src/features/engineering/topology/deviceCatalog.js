// Educational topology designer model presets, not hardware emulation.
// Port names are representative; edit and verify against your device documentation.
const eth = (n, prefix = "ether") => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);
const fa = (n) => Array.from({ length: n }, (_, i) => `Fa0/${i + 1}`);
const gi = (n) => Array.from({ length: n }, (_, i) => `Gi0/${i + 1}`);

export const DEVICE_CATALOG = [
  { id:"router-generic",type:"router",brand:"Generic",name:"Router (4-port)",ports:eth(4) },
  { id:"mikrotik-hex",type:"router",brand:"MikroTik",name:"hEX (RB750Gr3)",ports:eth(5) },
  { id:"mikrotik-rb951",type:"router",brand:"MikroTik",name:"RB951Ui-2HnD",ports:[...eth(5),"wlan1"] },
  { id:"cisco-isr",type:"router",brand:"Cisco",name:"ISR (illustrative)",ports:["Gi0/0/0","Gi0/0/1","Gi0/0/2"] },
  { id:"switch-generic",type:"switch",brand:"Generic",name:"Managed switch (8-port)",ports:eth(8) },
  { id:"mikrotik-crs",type:"switch",brand:"MikroTik",name:"CRS (illustrative 8-port)",ports:[...eth(8),"sfp1"] },
  { id:"cisco-2960",type:"switch",brand:"Cisco",name:"Catalyst 2960 (24-port)",ports:[...fa(24),"Gi0/1","Gi0/2"] },
  { id:"tplink-sg",type:"switch",brand:"TP-Link",name:"TL-SG1024 (24-port)",ports:gi(24) },
  { id:"server-generic",type:"server",brand:"Generic",name:"Linux Server",ports:["eth0","eth1"] },
  { id:"server-win",type:"server",brand:"Generic",name:"Windows Server",ports:["Ethernet","Ethernet 2"] },
  { id:"pc-win",type:"pc",brand:"Generic",name:"Windows PC",ports:["Ethernet"] },
  { id:"pc-linux",type:"pc",brand:"Generic",name:"Linux PC",ports:["eth0"] },
  { id:"ap-generic",type:"access-point",brand:"Generic",name:"Access Point",ports:["ether1","wlan1"] },
  { id:"ubiquiti-u6",type:"access-point",brand:"Ubiquiti",name:"UniFi AP (illustrative)",ports:["eth0","wlan0"] },
  { id:"internet-cloud",type:"internet",brand:"Cloud",name:"Internet (diagram only)",ports:["WAN1","WAN2","WAN3","WAN4"] },
];
export const DEVICE_TYPES = ["router","switch","server","pc","access-point","internet"];
export const DEVICE_LABELS = { router:"Router",switch:"Switch",server:"Server",pc:"PC","access-point":"Access Point",internet:"Internet" };
export const DEFAULT_MODELS = Object.fromEntries(DEVICE_TYPES.map(t=>[t,DEVICE_CATALOG.find(d=>d.type===t).id]));
export const modelsOfType = (type) => DEVICE_CATALOG.filter(d=>d.type===type);
export const getModel = (id,type) => DEVICE_CATALOG.find(d=>d.id===id && (!type||d.type===type)) || DEVICE_CATALOG.find(d=>d.id===DEFAULT_MODELS[type]) || null;
export const portsForNode = (node) => getModel(node.modelId,node.type)?.ports || [];
