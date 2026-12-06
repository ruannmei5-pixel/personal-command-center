const MAX_TEXT = 1_000_000;
function limit(value, max = MAX_TEXT) {
  if (typeof value !== 'string' || value.length > max) throw new Error(`Input harus teks maksimal ${max.toLocaleString()} karakter.`);
  return value;
}
export function jsonFormat(value, indent = 2) {
  const parsed = JSON.parse(limit(value));
  return { formatted: JSON.stringify(parsed, null, indent), type: Array.isArray(parsed) ? 'array' : parsed === null ? 'null' : typeof parsed };
}
export function base64Encode(value) {
  const bytes = new TextEncoder().encode(limit(value));
  if (bytes.length > MAX_TEXT * 4) throw new Error('Input terlalu besar.');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export function base64Decode(value) {
  const input = limit(value).replace(/\s/g, '');
  if (input.length > MAX_TEXT) throw new Error('Base64 terlalu besar.');
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input)) {
    throw new Error('Base64 tidak valid. Gunakan format standar dengan padding yang benar.');
  }
  const binary = atob(input);
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
export function urlEncode(value) { return encodeURIComponent(limit(value)); }
export function urlDecode(value) { return decodeURIComponent(limit(value)); }
function jwtPart(part) {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error('JWT segment bukan Base64URL valid.');
  const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(base64Decode(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
}
export function decodeJwt(value) {
  const raw = limit(value, 50_000).trim();
  const parts = raw.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) throw new Error('JWT harus memiliki tiga segmen: header.payload.signature.');
  const header = jwtPart(parts[0]), payload = jwtPart(parts[1]);
  if (!header || typeof header !== 'object' || !payload || typeof payload !== 'object') throw new Error('Header/payload JWT harus JSON object.');
  return { header, payload, signaturePresent: parts[2].length > 0, warning: 'HANYA decode. Signature, issuer, audience, expiry, dan keaslian token TIDAK diverifikasi. Jangan gunakan hasil ini sebagai bukti autentikasi.' };
}
export async function shaDigest(value, algorithm = 'SHA-256', cryptoApi = globalThis.crypto) {
  if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm)) throw new Error('Algoritma hash tidak didukung.');
  if (!cryptoApi?.subtle) throw new Error('Web Crypto tidak tersedia; gunakan localhost atau HTTPS.');
  const buf = await cryptoApi.subtle.digest(algorithm, new TextEncoder().encode(limit(value)));
  return [...new Uint8Array(buf)].map(n => n.toString(16).padStart(2, '0')).join('');
}
