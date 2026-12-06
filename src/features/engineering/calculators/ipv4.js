export function parseIPv4(value) {
  if (typeof value !== 'string') throw new Error('Alamat IPv4 harus berupa teks.');
  const parts = value.trim().split('.');
  if (parts.length !== 4 || parts.some(p => !/^(0|[1-9]\d{0,2})$/.test(p) || Number(p) > 255)) throw new Error('IPv4 tidak valid. Contoh: 192.168.1.10');
  return parts.reduce((n, p) => n * 256 + Number(p), 0) >>> 0;
}
export function formatIPv4(value) {
  const n = value >>> 0;
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}
export function parsePrefix(value) {
  const s = String(value).trim();
  if (!/^(0|[1-9]\d?)$/.test(s) || Number(s) > 32) throw new Error('Prefix harus bilangan bulat 0–32.');
  return Number(s);
}
export function prefixMask(prefixInput) {
  const prefix = parsePrefix(prefixInput);
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}
export function maskToPrefix(mask) {
  const m = parseIPv4(mask);
  const bits = m.toString(2).padStart(32, '0');
  if (!/^1*0*$/.test(bits)) throw new Error('Subnet mask harus kontigu.');
  return bits.indexOf('0') === -1 ? 32 : bits.indexOf('0');
}
export function subnet(ipText, prefixInput) {
  const ip = parseIPv4(ipText);
  const prefix = typeof prefixInput === 'string' && prefixInput.includes('.') ? maskToPrefix(prefixInput) : parsePrefix(prefixInput);
  const mask = prefixMask(prefix), network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, total - 2);
  const first = prefix >= 31 ? network : network + 1;
  const last = prefix >= 31 ? broadcast : broadcast - 1;
  return {
    cidr: `${formatIPv4(network)}/${prefix}`, prefix, ip: formatIPv4(ip),
    network: formatIPv4(network), broadcast: formatIPv4(broadcast), mask: formatIPv4(mask),
    wildcard: formatIPv4(~mask >>> 0), first: formatIPv4(first), last: formatIPv4(last),
    total, usable, range: `${formatIPv4(first)} – ${formatIPv4(last)}`,
    note: prefix === 31 ? 'RFC 3021: kedua alamat /31 dapat dipakai pada link point-to-point.' : prefix === 32 ? 'Satu alamat host (/32).' : '',
  };
}
export function parseCIDR(text) {
  const parts = String(text).trim().split('/');
  if (parts.length !== 2) throw new Error('Gunakan format alamat/prefix, misalnya 10.0.0.0/24.');
  return subnet(parts[0], parts[1]);
}
export function summarizeRange(startText, endText) {
  let start = parseIPv4(startText), end = parseIPv4(endText);
  if (start > end) throw new Error('Alamat awal harus lebih kecil atau sama dengan alamat akhir.');
  const blocks = [];
  while (start <= end) {
    let prefix = 32;
    while (prefix > 0) {
      const size = 2 ** (32 - (prefix - 1));
      if (start % size !== 0 || start + size - 1 > end) break;
      prefix--;
    }
    blocks.push(`${formatIPv4(start)}/${prefix}`);
    start += 2 ** (32 - prefix);
  }
  return blocks;
}
export function summarizeCIDRs(input) {
  const ranges = [...new Set(String(input).split(/[\s,;]+/).filter(Boolean))].map(v => {
    const s = parseCIDR(v);
    return { start: parseIPv4(s.network), end: parseIPv4(s.broadcast) };
  }).sort((a,b) => a.start - b.start || a.end - b.end);
  if (!ranges.length) throw new Error('Masukkan minimal satu prefix.');
  const merged = [];
  for (const r of ranges) {
    const last = merged.at(-1);
    if (last && r.start <= last.end + 1) last.end = Math.max(last.end, r.end);
    else merged.push({...r});
  }
  return merged.flatMap(r => summarizeRange(formatIPv4(r.start), formatIPv4(r.end)));
}
export function vlsm(baseCIDR, requests) {
  const base = parseCIDR(baseCIDR);
  const start = parseIPv4(base.network), end = parseIPv4(base.broadcast);
  if (!Array.isArray(requests) || requests.length < 1 || requests.length > 100) throw new Error('VLSM membutuhkan 1–100 permintaan host.');
  const sorted = requests.map((r, i) => {
    const hosts = Number(r.hosts);
    if (!Number.isSafeInteger(hosts) || hosts < 1 || hosts > 4294967294) throw new Error(`Host pada baris ${i+1} harus bilangan bulat positif.`);
    // LAN counts usable host addresses; reserve network/broadcast.
    // /31 is only selected explicitly for a two-endpoint point-to-point link.
    const kind = String(r.kind ?? 'lan').trim().toLowerCase();
    if (!['lan', 'ptp'].includes(kind)) throw new Error(`Jenis subnet pada baris ${i+1} harus LAN atau PTP.`);
    if (kind === 'ptp' && hosts !== 2) throw new Error(`PTP pada baris ${i+1} membutuhkan tepat 2 endpoint.`);
    const prefix = kind === 'ptp' ? 31 : 32 - Math.ceil(Math.log2(hosts + 2));
    return { name: String(r.name || `LAN ${i+1}`), hosts, kind, prefix, index: i };
  }).sort((a,b) => a.prefix - b.prefix || a.index - b.index);
  let cursor = start;
  const result = sorted.map(item => {
    const size = 2 ** (32 - item.prefix);
    cursor = Math.ceil(cursor / size) * size;
    if (cursor + size - 1 > end) throw new Error('Alamat pada network dasar tidak cukup untuk seluruh kebutuhan VLSM.');
    const row = { ...item, ...subnet(formatIPv4(cursor), item.prefix) };
    cursor += size;
    return row;
  });
  return { base: base.cidr, assignments: result, remaining: end - cursor + 1 };
}
