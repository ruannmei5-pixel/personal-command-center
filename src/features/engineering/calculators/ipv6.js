export function parseIPv6(text) {
  if (typeof text !== 'string') throw new Error('IPv6 harus berupa teks.');
  const raw = text.trim().toLowerCase();
  if (!raw || raw.includes('%') || raw.includes('.')) throw new Error('Gunakan IPv6 standar tanpa zone ID atau IPv4 embedded.');
  const parts = raw.split('::');
  if (parts.length > 2) throw new Error('IPv6 mengandung terlalu banyak ::');
  const parseSide = (side) => side ? side.split(':').map(s => {
    if (!/^[a-f0-9]{1,4}$/.test(s)) throw new Error('Grup heksadesimal IPv6 tidak valid.');
    return parseInt(s,16);
  }) : [];
  const left = parseSide(parts[0]), right = parts.length === 2 ? parseSide(parts[1]) : [];
  const missing = 8 - left.length - right.length;
  if (parts.length === 1 && missing !== 0) throw new Error('IPv6 harus memiliki 8 grup tanpa ::');
  if (parts.length === 2 && missing < 1) throw new Error(':: harus menggantikan setidaknya satu grup.');
  return [...left, ...Array(missing).fill(0), ...right];
}
export function expandIPv6(value) { return parseIPv6(value).map(x=>x.toString(16).padStart(4,'0')).join(':'); }
export function compressIPv6(value) {
  const g = parseIPv6(value).map(x=>x.toString(16));
  let bestStart = -1, bestLen = 1;
  for(let i=0;i<8;) {
    if(g[i]!=='0'){i++;continue;}
    let j=i; while(j<8 && g[j]==='0')j++;
    if(j-i>bestLen){bestStart=i;bestLen=j-i;}
    i=j;
  }
  if(bestStart<0) return g.join(':');
  const before=g.slice(0,bestStart).join(':'), after=g.slice(bestStart+bestLen).join(':');
  return `${before}::${after}`;
}
export function classifyIPv6(value) {
  const g=parseIPv6(value);
  if(g.every(x=>x===0))return 'Unspecified (::)';
  if(g.slice(0,7).every(x=>x===0) && g[7]===1)return 'Loopback (::1)';
  if((g[0]&0xff00)===0xff00)return 'Multicast (ff00::/8)';
  if((g[0]&0xfe00)===0xfc00)return 'Unique local (fc00::/7)';
  if((g[0]&0xffc0)===0xfe80)return 'Link-local (fe80::/10)';
  if((g[0]&0xe000)===0x2000)return 'Global unicast (2000::/3)';
  return 'Reserved / special-purpose';
}
export function ipv6Prefix(value, length) {
  if(!/^(0|[1-9]\d{0,2})$/.test(String(length).trim()) || Number(length)>128)throw new Error('Prefix IPv6 harus 0–128.');
  const bits=Number(length);
  const words=parseIPv6(value);
  const n=words.reduce((acc,x)=>(acc<<16n)|BigInt(x),0n);
  const hostBits=128n-BigInt(bits);
  const net=(n>>hostBits)<<hostBits;
  const arr=Array.from({length:8},(_,i)=>Number((net>>BigInt((7-i)*16))&0xffffn));
  return { address:compressIPv6(value), expanded:expandIPv6(value), network:compressIPv6(arr.map(x=>x.toString(16)).join(':')), prefix:bits, classification:classifyIPv6(value) };
}
