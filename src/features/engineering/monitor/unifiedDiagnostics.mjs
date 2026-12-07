export const INTERVALS=[30,60,120];
export const LIMITS=[2,5,10];
export function nextStart(start,end,seconds){return Math.max(start+seconds*1000,end+5000);}
export function roundStatus(r){if(!r||r.status!=='completed'||r.measured!==r.attempts)return 'unknown';return r.noReply===r.measured?'down':'up';}
export function reachedLimit(count,limit){return limit!=='manual'&&LIMITS.includes(Number(limit))&&count>=Number(limit);}
export function aggregate(rows){const valid=rows.filter(r=>r&&r.measured>0);const avg=k=>{const v=valid.map(r=>r[k]).filter(Number.isFinite);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};return {rtt:avg('avgRttMs'),loss:avg('avgLossPct')};}
