// Phase 7.4 — deterministic, read-only insights. No invented activity or AI inference.
const utcDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s+'T00:00:00Z'));
const done = t => t?.done===true || t?.status==='Done';
export function buildIntelligentInsights(report,tasks,events) {
  if (!report || !Array.isArray(tasks) || !Array.isArray(events)) return null;
  const s = report.summary;
  const notices = [];
  if (!s.total) notices.push({kind:'info',title:'Mulai dengan satu tugas',detail:'Belum ada tugas dalam filter ini. Tambahkan tugas untuk mendapatkan insight yang relevan.',action:'tasks'});
  else {
    if (s.overdue) notices.push({kind:'warning',title:`${s.overdue} tugas aktif melewati deadline`,detail:'Periksa deadline dan prioritas sebelum mengubah jadwal. Tidak ada perubahan otomatis.',action:'tasks'});
    if (s.dueSoon) notices.push({kind:'info',title:`${s.dueSoon} tugas aktif jatuh tempo dalam ${report.period} hari`,detail:'Tinjau beban kerja mendatang melalui Tasks & Projects.',action:'tasks'});
    const highOpen=report.selected.filter(t=>t?.priority==='High' && !done(t)).length;
    if(highOpen>=3)notices.push({kind:'warning',title:`${highOpen} tugas prioritas High masih aktif`,detail:'Pertimbangkan memilih satu fokus utama. Ini saran, bukan perubahan data.',action:'tasks'});
    if(!notices.length)notices.push({kind:'success',title:'Tidak ada sinyal prioritas mendesak dari data ini',detail:'Tidak ada tugas terlambat atau tenggat dekat yang terdeteksi dalam filter saat ini. Ini bukan jaminan semua pekerjaan selesai.',action:'tasks'});
  }
  const histories = report.selected.flatMap(t=>Array.isArray(t?.history)?t.history.filter(h=>h&&typeof h.at==='string'&&Number.isFinite(Date.parse(h.at)) && typeof h.action==='string').map(h=>({at:h.at,action:h.action})):[]);
  const daily = new Map();
  for(const h of histories) {
    const date=h.at.slice(0,10);
    if(utcDate(date))daily.set(date,(daily.get(date)||0)+1);
  }
  const sorted=[...daily].sort(([a],[b])=>a.localeCompare(b)).slice(-14).map(([date,count])=>({date,count}));
  return {notices:notices.slice(0,4),trend:{points:sorted,total:histories.length,coverage:sorted.length,disclaimer:'Hitungan ini berasal dari event task.history yang masih tersimpan. Bukan jumlah pekerjaan yang selesai, bukan histori lengkap, dan tanggal dalam UTC.'},scope:'Tasks dan Calendar yang sedang dimuat; tidak mencakup penggunaan AI atau statistik monitor jaringan.'};
}
