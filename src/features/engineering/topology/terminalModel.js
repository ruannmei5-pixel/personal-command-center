import { getModel, portsForNode } from './deviceCatalog.js';
import { ipAddress, simulatePing, validIPSetting } from './simulation.js';

// Educational commands: only return a patch to diagram state. NEVER run OS/network commands.
const matchPort = (node, text) => portsForNode(node).find(p => p.toLowerCase() === text.trim().toLowerCase());
const validVlan = v => v === 'none' || ( /^[1-9]\d{0,3}$/.test(v) && Number(v) <= 4094 );
const ok = (output, patch=null) => ({output:Array.isArray(output)?output:[output],patch});
const fail = text => ok(`ERROR: ${text}`);

export function executeDeviceCommand(doc, node, input) {
  const cmd = String(input ?? '').trim().slice(0,300);
  const lower = cmd.toLowerCase();
  if (!cmd) return ok('');
  if (lower === 'help' || lower === '?') return ok([
    'CCFS DIAGRAM TERMINAL (SIMULATION — NOT REAL DEVICE CLI)',
    'help                     List supported commands',
    'show status              Device overview',
    'show interfaces          Interfaces, configurations and links',
    'show links               Physical cables in this diagram',
    'show running-config      Saved diagram labels and interface settings',
    'ipconfig                 Show IP and gateway labels',
    'set hostname NAME        Rename this diagram device',
    'set ip ADDRESS/PREFIX    Set primary IPv4 label',
    'set gateway ADDRESS      Set gateway IPv4 label',
    'set vlan 10|none         Set device VLAN label',
    'set interface PORT ip ADDRESS/PREFIX|none',
    'set interface PORT vlan 10|none',
    'set interface PORT state up|down',
    'ping ADDRESS|NAME        Simulate cable-path reachability only',
    'clear                    Clear console text',
    'Only these CCFS-specific commands are accepted; no real RouterOS/Cisco shell.'
  ]);
  const links = doc.links.filter(l => l.from === node.id || l.to === node.id);
  const portText = port => {
    const info = node.interfaces?.[port] || {};
    const cable = links.find(l => (l.from===node.id?l.sourceInterface:l.targetInterface) === port);
    const remoteId = cable ? (cable.from===node.id?cable.to:cable.from) : null;
    const remote = doc.nodes.find(n=>n.id===remoteId);
    return `${port.padEnd(14)} ${info.enabled===false?'DOWN':'UP  '}  ${info.ip||'—'}  VLAN:${info.vlan||'—'}  ${remote ? `→ ${remote.name}` : '(unconnected)'}`;
  };
  if (lower === 'show status') return ok([
    `Device: ${node.name}`, `Type: ${node.type}`, `Model: ${getModel(node.modelId,node.type)?.name || 'Unknown'}`,
    `IPv4 label: ${node.ip||'—'}`, `Gateway: ${node.gateway||'—'}`, `VLAN label: ${node.vlan||'—'}`,
    `Ports: ${portsForNode(node).length}   Cables: ${links.length}`, 'STATE: diagram-only simulation'
  ]);
  if (lower === 'ipconfig') return ok([`Hostname: ${node.name}`,`IPv4: ${node.ip || 'Not configured'}`,`Gateway: ${node.gateway || 'Not configured'}`,`VLAN label: ${node.vlan || 'Not set'}`]);
  if (lower === 'show interfaces' || lower === 'show interface') return ok(['PORT           STATE  IPv4/CIDR  VLAN  CONNECTED TO',...portsForNode(node).map(portText)]);
  if (lower === 'show links') return ok(links.length ? links.map(l=>{
    const local=l.from===node.id?l.sourceInterface:l.targetInterface;
    const otherId=l.from===node.id?l.to:l.from;
    const remote=l.from===node.id?l.targetInterface:l.sourceInterface;
    return `${local} ↔ ${doc.nodes.find(n=>n.id===otherId)?.name||otherId} (${remote})`;
  }):['No cables connected.']);
  if (lower === 'show running-config' || lower === 'show config') return ok([
    `hostname ${node.name}`,`ip ${node.ip||'none'}`,`gateway ${node.gateway||'none'}`,`vlan ${node.vlan||'none'}`,
    ...portsForNode(node).filter(p=>node.interfaces?.[p]).flatMap(p=>{
      const val=node.interfaces[p];return [`interface ${p}`,`  ip ${val.ip||'none'}`,`  vlan ${val.vlan||'none'}`,`  state ${val.enabled===false?'down':'up'}`];
    }), '(CCFS diagram configuration; not vendor CLI)'
  ]);
  if (lower.startsWith('ping ')) {
    const target=cmd.slice(5).trim();const result=simulatePing(doc,node.id,target);
    return ok([`SIMULATED PING ${target}: ${result.ok?'CABLE PATH FOUND':'NO CABLE PATH'}`,result.message,
      'This is NOT ICMP. VLAN, IP routing, firewall, link state and latency are NOT simulated.']);
  }
  const name = /^set hostname\s+(.+)$/i.exec(cmd);
  if (name) {
    const value=name[1].trim();
    if (value.length<1||value.length>60) return fail('Hostname must be 1–60 characters.');
    return ok(`Device name set to ${value}. Save diagram to persist.`,{name:value});
  }
  const ip = /^set ip\s+(\S+)$/i.exec(cmd);
  if (ip) {
    if (ip[1]!=='none' && !validIPSetting(ip[1])) return fail('Invalid IPv4/prefix; example: 192.168.10.1/24');
    return ok(`Primary IPv4 label: ${ip[1]}`,{ip:ip[1]==='none'?'':ip[1]});
  }
  const gw = /^set gateway\s+(\S+)$/i.exec(cmd);
  if (gw) {
    if (gw[1]!=='none' && (!validIPSetting(gw[1])||gw[1].includes('/'))) return fail('Gateway must be a plain IPv4 address, no CIDR.');
    return ok(`Gateway label: ${gw[1]}`,{gateway:gw[1]==='none'?'':gw[1]});
  }
  const vlan = /^set vlan\s+(\S+)$/i.exec(cmd);
  if (vlan) {
    if(!validVlan(vlan[1])) return fail('VLAN must be 1–4094 or none.');
    return ok(`VLAN label: ${vlan[1]}`,{vlan:vlan[1]==='none'?'':vlan[1]});
  }
  const intf=/^set interface\s+(.+?)\s+(ip|vlan|state)\s+(\S+)$/i.exec(cmd);
  if (intf) {
    const port=matchPort(node,intf[1]);if(!port)return fail(`Unknown interface ${intf[1]}. Use 'show interfaces'.`);
    const field=intf[2].toLowerCase(),value=intf[3];
    const current=node.interfaces?.[port]||{ip:'',vlan:'',enabled:true};
    let config={...current};
    if(field==='ip'){
      if(value!=='none'&&!validIPSetting(value))return fail('Invalid interface IP/CIDR.');
      config.ip=value==='none'?'':value;
    }
    if(field==='vlan'){
      if(!validVlan(value))return fail('Interface VLAN must be 1–4094 or none.');
      config.vlan=value==='none'?'':value;
    }
    if(field==='state'){
      if(!['up','down'].includes(value.toLowerCase()))return fail('State must be up or down.');
      config.enabled=value.toLowerCase()==='up';
    }
    return ok(`${port}: ${field} set to ${value}. Save the diagram to persist.`,{
      interfaces:{...(node.interfaces||{}),[port]:config}
    });
  }
  if (lower==='clear') return {output:[],clear:true,patch:null};
  return fail(`Command not supported in this diagram simulator: ${cmd}. Type help.`);
}
