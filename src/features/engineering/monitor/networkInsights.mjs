// Phase 7.3: deterministic, read-only interpretation of observed ICMP history.
// Not an AI diagnosis and not a new measurement source.
const finite = n => typeof n === 'number' && Number.isFinite(n);
const median = values => { const s=[...values].sort((a,b)=>a-b);const m=Math.floor(s.length/2);return s.length ? (s.length%2?s[m]:(s[m-1]+s[m])/2):null; };
export function summarizeDevice(device, agent, now=Date.now()) {
  const history=Array.isArray(device?.history)?device.history.filter(s=>s && s.source==='local-agent' && Number.isFinite(Date.parse(s.at)) && ['up','down'].includes(s.status) && finite(s.packetLossPct) && s.packetLossPct>=0 && s.packetLossPct<=100).slice(-20):[];
  const latest=history.at(-1);
  const age=latest?now-Date.parse(latest.at):null;
  const approved=Boolean(agent?.connected && agent.allowedIPv4?.includes(device?.address));
  const fresh=approved && age!==null && age>=0 && age<=120000;
  const losses=history.map(x=>x.packetLossPct);
  const validRtt=history.filter(x=>finite(x.latencyMs)&&x.latencyMs>=0).map(x=>x.latencyMs);
  const avgLoss=losses.length?Math.round(losses.reduce((a,b)=>a+b,0)/losses.length*10)/10:null;
  const medianRtt=median(validRtt);
  const downCount=history.filter(x=>x.status==='down').length;
  const findings=[];
  if(!history.length) findings.push({severity:'info',title:'Belum ada sampel',detail:'Lakukan pengukuran dari agent lokal untuk mendapat data.'});
  else {
    if(!approved)findings.push({severity:'info',title:'Agent tidak tersedia atau IP belum disetujui',detail:'Riwayat di bawah bersifat historis, bukan status perangkat saat ini.'});
    else if(!fresh)findings.push({severity:'info',title:'Pengukuran sudah kedaluwarsa',detail:'Sampel terakhir lebih dari 2 menit atau memiliki waktu tidak valid.'});
    if(history.length<3)findings.push({severity:'info',title:'Sampel terbatas',detail:'Minimal 3 pengukuran membantu membedakan gangguan sesaat dan pola berulang.'});
    if(downCount>=2)findings.push({severity:'warning',title:'Beberapa pengukuran tanpa respons ICMP',detail:'Periksa konektivitas dan kebijakan firewall ICMP; ini bukan bukti perangkat mati.'});
    if(avgLoss!==null&&avgLoss>=20)findings.push({severity:'warning',title:'Packet loss historis tinggi',detail:`Rata-rata ${avgLoss}% pada ${history.length} sampel terakhir. Periksa kualitas link dan stabilitas rute.`});
    if(medianRtt!==null&&medianRtt>=100)findings.push({severity:'warning',title:'RTT historis relatif tinggi',detail:`Median ${medianRtt.toFixed(1)} ms dari ${validRtt.length} sampel. Interpretasikan sesuai tipe jaringan.`});
    if(!findings.some(f=>f.severity==='warning'))findings.push({severity:'info',title:'Tidak ada pola ambang batas yang terdeteksi',detail:'Tidak membuktikan perangkat sehat; pengukuran dapat dipengaruhi konfigurasi ICMP dan jumlah sampel.'});
  }
  return {name:String(device?.name||'Unnamed device').slice(0,70),type:String(device?.type||'Other').slice(0,30),count:history.length,downCount,avgLoss,medianRtt,fresh,approved,latestAt:latest?.at||null,findings};
}
export function generateReviewPrompt(report){
  if(!report || !report.count)return '';
  const loss=report.avgLoss===null?'not available':`${report.avgLoss}%`;
  const latency=report.medianRtt===null?'not available':`${report.medianRtt.toFixed(1)} ms`;
  return `Analyze this limited historical ICMP monitoring summary for a ${report.type} (device name and address intentionally excluded). Samples: ${report.count} (last 20 maximum), no-reply observations: ${report.downCount}, average observed packet loss: ${loss}, median observed RTT: ${latency}. Latest sample time: ${report.latestAt||'unknown'}. Current status: ${report.fresh?'last observation within 2 minutes with approved local agent':'unknown/stale or agent offline'}. Explain possible causes, data limitations, and safe non-destructive troubleshooting checks. Do not assume the device is offline from ICMP alone.`;
}
