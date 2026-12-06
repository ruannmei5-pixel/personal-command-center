// Configuration Library data model. Pure functions; no network access or command execution.
export const VERSIONS = ['RouterOS v6', 'RouterOS v7', 'General'];
export const CATEGORIES = [
  'RouterOS Basics', 'VLAN', 'Bridge', 'DHCP', 'NAT', 'Firewall',
  'Static Routing', 'OSPF', 'BGP', 'VRRP', 'VPN', 'Troubleshooting',
];
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const trim = (v, limit) => typeof v === 'string' ? v.trim().slice(0, limit) : '';
const validDate = s => typeof s === 'string' && Number.isFinite(Date.parse(s));
const validId = s => typeof s === 'string' && s.length > 0 && s.length <= 90;

export function parseTags(input) {
  const values = Array.isArray(input) ? input : String(input ?? '').split(',');
  return [...new Set(values.filter(x => typeof x === 'string')
    .map(x => x.trim().toLowerCase().slice(0, 32)).filter(Boolean))].slice(0, 12);
}

export function normalizeConfig(raw) {
  if (!isRecord(raw) || !validId(raw.id)) return null;
  const title = trim(raw.title, 100);
  const code = typeof raw.code === 'string' ? raw.code : '';
  if (!title || !code.trim() || code.length > 12000) return null;
  const version = VERSIONS.includes(raw.version) ? raw.version : 'General';
  const category = CATEGORIES.includes(raw.category) ? raw.category : 'RouterOS Basics';
  const updatedAt = validDate(raw.updatedAt) ? raw.updatedAt : '';
  const createdAt = validDate(raw.createdAt) ? raw.createdAt : updatedAt;
  return {
    id: raw.id, title, version, category, code,
    description: trim(raw.description, 1500), tags: parseTags(raw.tags),
    createdAt, updatedAt, source: 'user',
  };
}

export function prepareConfig(data, {id, createdAt, now} = {}) {
  const title = trim(data?.title, 100);
  const code = typeof data?.code === 'string' ? data.code : '';
  if (!title) throw new Error('Judul wajib diisi (maksimal 100 karakter).');
  if (!code.trim()) throw new Error('Blok konfigurasi tidak boleh kosong.');
  if (code.length > 12000) throw new Error('Konfigurasi terlalu panjang (maksimal 12.000 karakter).');
  if (!VERSIONS.includes(data?.version)) throw new Error('Versi RouterOS tidak valid.');
  if (!CATEGORIES.includes(data?.category)) throw new Error('Kategori tidak valid.');
  const date = now ?? new Date().toISOString();
  const newId = id ?? crypto.randomUUID();
  return normalizeConfig({ ...data, id: newId, createdAt: createdAt ?? date, updatedAt: date });
}

export function searchConfigs(entries, {query = '', category = 'All', version = 'All', tag = 'All', source = 'All'} = {}) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(e => {
    if (category !== 'All' && e.category !== category) return false;
    if (version !== 'All' && e.version !== version) return false;
    if (tag !== 'All' && !(e.tags || []).includes(tag)) return false;
    if (source !== 'All' && e.source !== source) return false;
    const haystack = [e.title, e.description, e.category, e.version, ...(e.tags ?? []), e.code].join(' ').toLowerCase();
    return words.every(word => haystack.includes(word));
  });
}

export function mergeConfigs(builtins, saved) {
  const clean = (Array.isArray(saved) ? saved : []).map(normalizeConfig).filter(Boolean);
  const builtinIds = new Set(builtins.map(x => x.id));
  return [...clean.filter(x => !builtinIds.has(x.id)).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)), ...builtins];
}
