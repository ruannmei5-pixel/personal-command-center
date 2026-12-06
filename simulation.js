// Diagram-only cable-path simulation; NOT ICMP, routing, switching or VLAN emulation.
export function parseIPv4(text) {
  if (typeof text !== 'string') return null;
  const p = text.split('.');
  if (p.length !== 4) return null;
  const parts = [];
  for (const s of p) {
    if (!/^(0|[1-9]\d{0,2})$/.test(s)) return null;
    const n = Number(s);
    if (n > 255) return null;
    parts.push(n);
  }
  return parts;
}
export function validIPSetting(value) {
  if (value === '' || value === undefined || value === null) return true;
  if (typeof value !== 'string') return false;
  const [ip, prefix, ...rest] = value.split('/');
  if (rest.length || !parseIPv4(ip)) return false;
  return prefix === undefined || (/^\d{1,2}$/.test(prefix) && Number(prefix) <= 32);
}
export const ipAddress = value => String(value || '').trim().split('/')[0];
export function isLinkActive(doc, link) {
  const from = doc.nodes.find(n => n.id === link.from);
  const to = doc.nodes.find(n => n.id === link.to);
  if (!from || !to) return false;
  const a = from.interfaces?.[link.sourceInterface];
  const b = to.interfaces?.[link.targetInterface];
  return a?.enabled !== false && b?.enabled !== false;
}
export function pathBetween(doc, sourceId, targetId) {
  if (!doc?.nodes?.some(n => n.id === sourceId) || !doc.nodes.some(n => n.id === targetId)) return null;
  const queue = [[sourceId]], visited = new Set([sourceId]);
  for (let head = 0; head < queue.length; head++) {
    const path = queue[head], current = path.at(-1);
    if (current === targetId) return path;
    for (const e of doc.links || []) {
      if (!isLinkActive(doc, e)) continue;
      const next = e.from === current ? e.to : e.to === current ? e.from : null;
      if (next && !visited.has(next)) { visited.add(next); queue.push([...path, next]); }
    }
  }
  return null;
}
export function simulatePing(doc, sourceId, destination) {
  const source = doc?.nodes?.find(n => n.id === sourceId);
  if (!source) return { ok: false, message: 'Select a diagram device first.' };
  const query = String(destination || '').trim();
  if (!query) return { ok: false, message: 'Enter an IP label or device name.' };
  let target = doc.nodes.find(n => n.id !== sourceId &&
    (ipAddress(n.ip) === query || n.name.toLowerCase() === query.toLowerCase()));
  if (!target && ['internet', '1.1.1.1', '8.8.8.8'].includes(query.toLowerCase())) {
    target = doc.nodes.find(n => n.type === 'internet');
  }
  if (!target) return { ok: false, message: `No matching device in diagram for "${query}".` };
  const route = pathBetween(doc, sourceId, target.id);
  if (!route) return { ok: false, message: `No cable path through enabled interfaces to ${target.name}.` };
  return {
    ok: true, target: target.name,
    path: route.map(id => doc.nodes.find(n => n.id === id)?.name || id),
    message: `Diagram cable path found: ${route.map(id => doc.nodes.find(n => n.id === id)?.name || id).join(' → ')}. This is NOT ICMP or proof of IP connectivity.`,
  };
}
