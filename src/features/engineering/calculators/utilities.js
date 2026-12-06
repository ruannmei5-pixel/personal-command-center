export function formatMac(raw, separator=':') {
  const hex=String(raw).replace(/[.:\s-]/g,'').toUpperCase();
  if(!/^[0-9A-F]{12}$/.test(hex))throw new Error('MAC harus terdiri dari tepat 12 digit heksadesimal.');
  if(separator==='cisco')return hex.match(/.{4}/g).join('.').toLowerCase();
  if(![':', '-'].includes(separator))throw new Error('Separator tidak dikenali.');
  return hex.match(/.{2}/g).join(separator);
}
export function bandwidth({size,unit='MB',speed,speedUnit='Mbps',efficiency=100}) {
  const sizes={KB:1e3, MB:1e6, GB:1e9, TB:1e12, KiB:1024, MiB:1024**2, GiB:1024**3};
  const rates={Kbps:1e3,Mbps:1e6,Gbps:1e9};
  const amount=Number(size), rate=Number(speed), eff=Number(efficiency);
  if(!Number.isFinite(amount)||amount<0||!Number.isFinite(rate)||rate<=0||!Number.isFinite(eff)||eff<=0||eff>100||!sizes[unit]||!rates[speedUnit])throw new Error('Ukuran, bandwidth atau efisiensi tidak valid.');
  const bits=amount*sizes[unit]*8, bps=rate*rates[speedUnit]*eff/100;
  return {bits, effectiveMbps:bps/1e6, seconds:bits/bps, mbPerSecond:bps/8e6};
}
export function mtuMss(mtu, ipVersion=4, transport='TCP', extraOverhead=0) {
  const n=Number(mtu), extra=Number(extraOverhead);
  if(!Number.isInteger(n)||n<68||n>65535||!Number.isInteger(extra)||extra<0||extra>10000||![4,6].includes(Number(ipVersion)))throw new Error('MTU, versi IP, atau overhead tidak valid.');
  const ipHeader=Number(ipVersion)===6?40:20, tcpHeader=20;
  const mss=n-extra-ipHeader-tcpHeader;
  if(mss<=0)throw new Error('MTU terlalu kecil untuk header yang dipilih.');
  return {mtu:n,ipHeader,tcpHeader,extraOverhead:extra,mss,notes:'Asumsi header minimum IP + TCP tanpa opsi (IPv4 20 B, IPv6 40 B, TCP 20 B). Tunnel/VLAN perlu overhead tambahan. PMTUD tetap diperlukan.'};
}
export function validateDnsName(name) {
  const v=String(name).trim().replace(/\.$/,'').toLowerCase();
  if(v.length<1||v.length>253||!v.split('.').every(x=>x.length>0&&x.length<=63&&/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(x)))throw new Error('Nama DNS tidak valid. Gunakan nama domain tanpa URL.');
  return v;
}
