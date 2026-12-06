export const DEVICE_TYPES = ["router", "switch", "server", "pc", "access-point"];
export const DEVICE_LABELS = { router: "Router", switch: "Switch", server: "Server", pc: "PC", "access-point": "Access Point" };
export const BOARD = { width: 1200, height: 720 };
export const TEMPLATES = {
  blank: { name: "Blank canvas", nodes: [], links: [] },
  lan: { name: "Small office LAN", nodes: [
    { id: "r1", type: "router", name: "R1", x: 560, y: 110, ip: "192.168.10.1/24" },
    { id: "sw1", type: "switch", name: "SW1", x: 560, y: 300, vlan: "10" },
    { id: "pc1", type: "pc", name: "PC1", x: 320, y: 515, ip: "192.168.10.10/24" },
    { id: "pc2", type: "pc", name: "PC2", x: 800, y: 515, ip: "192.168.10.11/24" },
  ], links: [
    { id: "e1", from: "r1", to: "sw1", sourceInterface: "ether2", targetInterface: "ether1" },
    { id: "e2", from: "sw1", to: "pc1", sourceInterface: "ether3", targetInterface: "eth0", vlan: "10" },
    { id: "e3", from: "sw1", to: "pc2", sourceInterface: "ether4", targetInterface: "eth0", vlan: "10" },
  ] },
  ha: { name: "Dual-router redundancy", nodes: [
    { id: "r1", type: "router", name: "Router A", x: 340, y: 175, ip: "10.0.0.1/30" },
    { id: "r2", type: "router", name: "Router B", x: 850, y: 175, ip: "10.0.0.2/30" },
    { id: "sw1", type: "switch", name: "Core SW", x: 600, y: 400, vlan: "10,20" },
    { id: "pc1", type: "pc", name: "Client", x: 600, y: 605, ip: "192.168.10.10/24" },
  ], links: [
    { id: "a", from: "r1", to: "r2", sourceInterface: "ether5", targetInterface: "ether5" },
    { id: "b", from: "r1", to: "sw1", sourceInterface: "ether2", targetInterface: "ether1", vlan: "10,20" },
    { id: "c", from: "r2", to: "sw1", sourceInterface: "ether2", targetInterface: "ether2", vlan: "10,20" },
    { id: "d", from: "sw1", to: "pc1", sourceInterface: "ether3", targetInterface: "eth0", vlan: "10" },
  ] },
};
const obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v, max = 100) => typeof v === "string" ? v.slice(0, max) : "";
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const finite = (v) => typeof v === "number" && Number.isFinite(v);
export function createTopology(name = "Untitled topology", id = crypto.randomUUID()) {
  const now = new Date().toISOString();
  return { id, name: str(name, 100), version: 1, nodes: [], links: [], createdAt: now, updatedAt: now };
}
export function createFromTemplate(key, name, id = crypto.randomUUID()) {
  const template = TEMPLATES[key];
  if (!template) throw new Error("Unknown template");
  return { ...createTopology(name || template.name, id), nodes: template.nodes.map((n) => ({ ...n, ip: n.ip || "", vlan: n.vlan || "", note: "" })), links: template.links.map((l) => ({ ...l, sourceInterface: l.sourceInterface || "", targetInterface: l.targetInterface || "", vlan: l.vlan || "", label: "" })) };
}
export function normalizeTopology(raw) {
  if (!obj(raw) || !str(raw.id) || !str(raw.name)) return null;
  const ids = new Set();
  const nodes = (Array.isArray(raw.nodes) ? raw.nodes : []).filter((n) => {
    if (!obj(n) || typeof n.id !== "string" || !n.id || ids.has(n.id) || !DEVICE_TYPES.includes(n.type) || !finite(n.x) || !finite(n.y)) return false;
    ids.add(n.id); return true;
  }).slice(0, 150).map((n) => ({ id: n.id, type: n.type, name: str(n.name, 60), x: clamp(n.x, 60, BOARD.width - 60), y: clamp(n.y, 60, BOARD.height - 60), ip: str(n.ip, 70), vlan: str(n.vlan, 70), note: str(n.note, 250) }));
  const linksSeen = new Set();
  const links = (Array.isArray(raw.links) ? raw.links : []).filter((e) => {
    if (!obj(e) || typeof e.id !== "string" || !e.id || linksSeen.has(e.id) || !ids.has(e.from) || !ids.has(e.to) || e.from === e.to) return false;
    linksSeen.add(e.id); return true;
  }).slice(0, 300).map((e) => ({ id: e.id, from: e.from, to: e.to, sourceInterface: str(e.sourceInterface, 50), targetInterface: str(e.targetInterface, 50), vlan: str(e.vlan, 60), label: str(e.label, 100) }));
  return { id: raw.id, name: str(raw.name, 100), version: 1, nodes, links, createdAt: str(raw.createdAt, 35) || new Date().toISOString(), updatedAt: str(raw.updatedAt, 35) || new Date().toISOString() };
}
export function addNode(doc, type, id = crypto.randomUUID()) {
  if (!DEVICE_TYPES.includes(type)) throw new Error("Invalid device type");
  if (doc.nodes.length >= 150) throw new Error("Diagram node limit reached");
  const i = doc.nodes.length;
  return { ...doc, nodes: [...doc.nodes, { id, type, name: `${DEVICE_LABELS[type]} ${i + 1}`, x: 150 + (i % 6) * 160, y: 140 + (Math.floor(i / 6) % 3) * 170, ip: "", vlan: "", note: "" }] };
}
export function connectNodes(doc, from, to, id = crypto.randomUUID()) {
  if (from === to || !doc.nodes.some((n) => n.id === from) || !doc.nodes.some((n) => n.id === to)) throw new Error("Choose two different existing nodes");
  if (doc.links.some((e) => (e.from === from && e.to === to) || (e.from === to && e.to === from))) throw new Error("Connection already exists");
  if (doc.links.length >= 300) throw new Error("Connection limit reached");
  return { ...doc, links: [...doc.links, { id, from, to, sourceInterface: "", targetInterface: "", vlan: "", label: "" }] };
}
export function deleteNode(doc, id) { return { ...doc, nodes: doc.nodes.filter((n) => n.id !== id), links: doc.links.filter((e) => e.from !== id && e.to !== id) }; }
export function updateNode(doc, id, patch) { return { ...doc, nodes: doc.nodes.map((n) => n.id === id ? { ...n, ...patch } : n) }; }
export function updateLink(doc, id, patch) { return { ...doc, links: doc.links.map((e) => e.id === id ? { ...e, ...patch } : e) }; }
export function exportDocument(doc) { const normalized = normalizeTopology(doc); if (!normalized) throw new Error("Invalid topology"); return JSON.stringify(normalized, null, 2); }
