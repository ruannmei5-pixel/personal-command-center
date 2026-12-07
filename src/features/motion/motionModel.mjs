export const MODES = ['off','normal','smooth','modern'];
export const MOTION_PAGES = Object.freeze([
 ['Overview','Overview','overview','Orbital reveal'],
 ['Tasks','Tasks & Projects','tasks','Checklist cascade'],
 ['Notes','Knowledge Base','notes','Page turn'],
 ['Calendar','Calendar','calendar','Calendar rise'],
 ['Analytics','Analytics','analytics','Metric growth'],
 ['Network Toolkit','Network Toolkit','network-toolkit','Signal sweep'],
 ['Network Topology','Topology Designer','network-topology','Node connection'],
 ['Configuration Library','Configuration Library','configuration-library','Code slide'],
 ['Developer Tools','Developer Tools','developer-tools','Terminal snap'],
 ['Network Monitor','Network Monitor','network-monitor','Wave pulse'],
 ['Security Posture','Security Posture','security-posture','Shield lock'],
 ['AI Assistant','AI Assistant','ai-assistant','Soft emergence'],
 ['Automation Center','Automation Center','automation-center','Workflow step'],
 ['Command Palette','Command Palette','command-palette','Command pop'],
 ['Quick Tools','Quick Tools','quick-tools','Tool bounce'],
 ['Activity','Activity Center','activity','Timeline sweep'],
 ['Integrations','Integrations','integrations','Connector snap'],
 ['Settings','Settings','settings','Precision dial'],
].map(([id,label,key,effect])=>Object.freeze({id,label,key,effect})));
export function normalizeMode(value){return MODES.includes(value)?value:'smooth';}
export function motionPage(id){return MOTION_PAGES.find(p=>p.id===id)?.key||'generic';}
export function normalizeOverrides(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 return Object.fromEntries(MOTION_PAGES.filter(p=>Object.hasOwn(raw,p.key)&&MODES.includes(raw[p.key])).map(p=>[p.key,raw[p.key]]));
}
export function effectiveMotion(prefs={},id,systemReduce=false){
 const base=normalizeMode(prefs.motionPreset);
 if(base==='off'||prefs.reduceMotion===true||systemReduce)return 'off';
 return normalizeOverrides(prefs.motionOverrides)[motionPage(id)]||base;
}
export function setMotionOverride(raw,key,value){
 const result=normalizeOverrides(raw);
 if(!MOTION_PAGES.some(p=>p.key===key))return result;
 if(MODES.includes(value))result[key]=value;else delete result[key];
 return result;
}
