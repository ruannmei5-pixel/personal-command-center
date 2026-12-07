export function moveVisible(record, source, target) {
  if (!record || !Array.isArray(record.order) || source === target || source === 'welcome' || target === 'welcome') return record;
  const visible = record.order.filter(id => id !== 'welcome' && record.enabled?.[id] === true);
  const from=visible.indexOf(source), to=visible.indexOf(target);
  if(from<0 || to<0) return record;
  visible.splice(from,1); visible.splice(to,0,source);
  let i=0;
  return {...record,order:record.order.map(id=>id!=='welcome'&&record.enabled?.[id]===true?visible[i++]:id)};
}
export function adjacentVisible(record,id,offset){
  const ids=record.order.filter(x=>x!=='welcome'&&record.enabled?.[x]===true);
  const i=ids.indexOf(id);
  return i<0?null:ids[i+offset]??null;
}
