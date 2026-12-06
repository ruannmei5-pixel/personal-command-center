// CCFS Network Monitor: pure, validated inventory and real-agent observation model.
// Never synthesizes measurements or claims real-time availability from historic samples.
export const DEVICE_TYPES = ['Router', 'Switch', 'Server', 'PC', 'Access Point', 'Other'];
export const HISTORY_LIMIT = 60;
export const FRESH_MS = 120_000;
const isRecord = (v) => v && typeof v === 'object' && !Array.isArray(v);
const validTime = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));

export function parseIPv4(input) {
  if (typeof input !== 'string') return null;
  const values = input.trim().split('.');
  if (values.length !== 4 || values.some(s => !/^(0|[1-9]\d{0,2})$/.test(s) || Number(s) > 255)) return null;
  return values.map(Number);
}
export function isAllowedLocalIPv4(ip) {
  const p = parseIPv4(ip);
  if (!p) return false;
  return p[0] === 10 || p[0] === 127 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
    || (p[0] === 192 && p[1] === 168);
}
export function normalizeSample(raw) {
  if (!isRecord(raw) || !validTime(raw.at) || !['up', 'down'].includes(raw.status) || raw.source !== 'local-agent') return null;
  if (!Number.isInteger(raw.sent) || raw.sent !== 3 || !Number.isInteger(raw.replies) || raw.replies < 0 || raw.replies > 3) return null;
  const loss = (3 - raw.replies) / 3 * 100;
  const latencyMs = raw.latencyMs === null ? null : Number(raw.latencyMs);
  if (latencyMs !== null && (!Number.isFinite(latencyMs) || latencyMs < 0 || latencyMs > 60000)) return null;
  if (raw.status === 'up' && raw.replies === 0) return null;
  if (raw.status === 'down' && raw.replies > 0) return null;
  return { at: new Date(raw.at).toISOString(), status: raw.status, sent: 3, replies: raw.replies,
    packetLossPct: Number(loss.toFixed(1)), latencyMs, underOneMs: raw.underOneMs === true, source: 'local-agent' };
}
export function normalizeMonitorDevice(raw) {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id || raw.id.length > 90) return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 70) : '';
  const address = typeof raw.address === 'string' ? raw.address.trim() : '';
  if (!name || !isAllowedLocalIPv4(address)) return null;
  const type = DEVICE_TYPES.includes(raw.type) ? raw.type : 'Other';
  const history = (Array.isArray(raw.history) ? raw.history : []).map(normalizeSample).filter(Boolean)
    .sort((a, b) => a.at.localeCompare(b.at)).slice(-HISTORY_LIMIT);
  return { id: raw.id, name, address, type,
    note: typeof raw.note === 'string' ? raw.note.slice(0, 240) : '',
    createdAt: validTime(raw.createdAt) ? new Date(raw.createdAt).toISOString() : '', history };
}
export function createMonitorDevice({ name, address, type = 'Other', note = '' }, id = crypto.randomUUID(), now = new Date().toISOString()) {
  const device = normalizeMonitorDevice({ id, name, address, type, note, createdAt: now, history: [] });
  if (!device) throw new Error('Isi nama dan IPv4 privat/loopback yang valid (misalnya 192.168.1.1).');
  return device;
}
export function addObservation(device, agentResult) {
  if (!isRecord(agentResult) || agentResult.address !== device.address) throw new Error('Agent returned an unexpected device address.');
  const sample = normalizeSample({ ...agentResult, source: 'local-agent' });
  if (!sample) throw new Error('Agent returned an invalid observation.');
  return { ...device, history: [...device.history, sample].slice(-HISTORY_LIMIT) };
}
export function deviceStatus(device, agent, now = Date.now()) {
  if (!agent?.connected) return { state: 'not-monitored', label: 'Agent offline' };
  if (!agent.allowedIPv4?.includes(device.address)) return { state: 'not-monitored', label: 'Not approved in agent' };
  const last = device.history.at(-1);
  if (!last) return { state: 'not-monitored', label: 'Not checked yet' };
  const age = now - Date.parse(last.at);
  if (age < 0 || age > FRESH_MS) return { state: 'stale', label: 'Historical result' };
  return last.status === 'up' ? { state: 'up', label: 'Responding to ICMP' } : { state: 'down', label: 'No ICMP reply' };
}
export function overviewStats(devices, agent, now = Date.now()) {
  const counts = { total: devices.length, up: 0, down: 0, notMonitored: 0 };
  for (const d of devices) {
    const s = deviceStatus(d, agent, now).state;
    if (s === 'up') counts.up++;
    else if (s === 'down') counts.down++;
    else counts.notMonitored++;
  }
  return counts;
}
