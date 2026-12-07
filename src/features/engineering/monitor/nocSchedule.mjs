export const LIMIT=180;
export const INTERVALS=[30,60,120];
export function appendRound(rows, round){
  if(!Number.isFinite(round?.at)||!['up','down','unknown'].includes(round.status))return rows;
  return [...rows,round].slice(-LIMIT);
}
export function availability(rows, intervalSeconds){
  let up=0,down=0,unknown=0;
  const max=intervalSeconds*1500;
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],dt=b.at-a.at;
    if(!Number.isFinite(dt)||dt<=0)continue;
    if(dt>max||a.status!==b.status||a.status==='unknown')unknown+=dt;
    else if(a.status==='up')up+=dt;else down+=dt;
  }
  const covered=up+down,total=covered+unknown;
  return {percent:covered?100*up/covered:null,coverage:total?100*covered/total:null,coveredMs:covered,unknownMs:unknown};
}
export function transitionAlert(rows){
  const a=rows.at(-2),b=rows.at(-1),c=rows.at(-3);
  if(!a||!b)return null;
  if(a.status==='down'&&b.status==='down'&&c?.status!=='down')return 'Dua pengukuran berurutan tanpa balasan ICMP.';
  if(a.status==='down'&&b.status==='up')return 'Respons ICMP kembali terukur.';
  return null;
}
