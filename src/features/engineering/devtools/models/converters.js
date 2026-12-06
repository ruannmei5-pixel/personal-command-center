const SCALES = {
  length: {m:1, km:1000, cm:0.01, mm:0.001, ft:0.3048, mi:1609.344},
  mass: {kg:1, g:0.001, lb:0.45359237, oz:0.028349523125},
  data: {B:1, KB:1000, MB:1e6, GB:1e9, KiB:1024, MiB:1048576, GiB:1073741824},
  speed: {'bit/s':1, Kbps:1000, Mbps:1e6, Gbps:1e9, 'MB/s':8e6, 'MiB/s':8*1048576},
  time: {s:1, min:60, h:3600, day:86400},
};
export const UNIT_OPTIONS = Object.fromEntries(Object.entries(SCALES).map(([k,v])=>[k,Object.keys(v)]));
UNIT_OPTIONS.temperature = ['C','F','K'];
export function convertUnits(value, category, from, to) {
  const n = Number(value);
  if (String(value).trim() === '' || !Number.isFinite(n)) throw new Error('Nilai harus angka valid.');
  if (category === 'temperature') {
    if (!UNIT_OPTIONS.temperature.includes(from) || !UNIT_OPTIONS.temperature.includes(to)) throw new Error('Satuan tidak dikenal.');
    const kelvin = from === 'C' ? n+273.15 : from === 'F' ? (n-32)*5/9+273.15 : n;
    if (kelvin < -1e-9) throw new Error('Suhu lebih rendah dari nol mutlak.');
    return to === 'C' ? kelvin-273.15 : to === 'F' ? (kelvin-273.15)*9/5+32 : kelvin;
  }
  const scale=SCALES[category]; if (!scale || !Object.hasOwn(scale,from) || !Object.hasOwn(scale,to)) throw new Error('Kategori atau satuan tidak dikenal.');
  const out=n*scale[from]/scale[to]; if (!Number.isFinite(out)) throw new Error('Hasil terlalu besar.');
  return out;
}
export function normalizeHex(input) {
  let val=String(input).trim();
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(val)) throw new Error('Warna harus format #RGB atau #RRGGBB.');
  val=val.slice(1);
  if (val.length === 3) val=val.split('').map(ch=>ch+ch).join('');
  return '#'+val.toUpperCase();
}
export function hexToRgb(hex) {
  const val=normalizeHex(hex); const n=parseInt(val.slice(1),16);
  return { hex:val, r:(n>>16)&255, g:(n>>8)&255, b:n&255 };
}
export function rgbToHex(r,g,b) {
  const nums=[r,g,b].map(Number);
  if (nums.some(n=>!Number.isInteger(n)||n<0||n>255)) throw new Error('RGB harus bilangan bulat 0–255.');
  return '#'+nums.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function luminance(hex) {
  const {r,g,b}=hexToRgb(hex);
  const linear=[r,g,b].map(c=>{let n=c/255;return n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4;});
  return 0.2126*linear[0]+0.7152*linear[1]+0.0722*linear[2];
}
export function parseTimestamp(input, unit='auto') {
  const value=String(input).trim(); if(!value) throw new Error('Masukkan timestamp atau tanggal.');
  let ms;
  if (/^-?\d+(?:\.\d+)?$/.test(value)) {
    const n=Number(value);if(!Number.isFinite(n)) throw new Error('Timestamp tidak valid.');
    const chosen=unit==='auto'?(Math.abs(n)<1e11?'s':'ms'):unit;
    ms=chosen==='s'?n*1000:chosen==='ms'?n:NaN;
  } else ms=Date.parse(value);
  if (!Number.isFinite(ms)) throw new Error('Tanggal / timestamp tidak valid.');
  const date=new Date(ms);if(Number.isNaN(date.getTime())) throw new Error('Di luar rentang tanggal yang didukung.');
  return { iso:date.toISOString(), unixSeconds:Math.floor(ms/1000), unixMilliseconds:Math.trunc(ms), local:date.toLocaleString('id-ID') };
}
