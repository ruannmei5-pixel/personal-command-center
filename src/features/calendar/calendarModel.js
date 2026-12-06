// Pure date calculations: use local calendar dates without timezone drift.
export const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const parseDay = (key) => new Date(`${key}T12:00:00`);
export const addDays = (key, count) => { const d=parseDay(key); d.setDate(d.getDate()+count); return dateKey(d); };
export const startOfWeek = (key, weekStart=1) => addDays(key,-((parseDay(key).getDay()-weekStart+7)%7));
export const monthGrid = (key, weekStart=1) => {
  const d=parseDay(key),first=dateKey(new Date(d.getFullYear(),d.getMonth(),1));
  const start=startOfWeek(first,weekStart);
  const last=dateKey(new Date(d.getFullYear(),d.getMonth()+1,0));
  const end=addDays(start,41);
  return Array.from({length: startOfWeek(last,weekStart) > addDays(start,28) ? 42:35},(_,i)=>addDays(start,i)).filter(k=>k<=end);
};
export function eventDates(event, from, to) {
  if(!event?.date || !from || !to || from>to || event.date>to) return [];
  const repeat=event.repeat || 'none';
  if(repeat==='none') return event.date>=from && event.date<=to?[event.date]:[];
  const output=[]; let current=event.date;
  const origin=parseDay(event.date), originDay=origin.getDate();
  let n=0;
  // Calendar horizon is capped; never scan unbounded user-controlled recurrence.
  while(current<=to && n<10000){
    if(current>=from && (!event.repeatUntil || current<=event.repeatUntil)) output.push(current);
    if(event.repeatUntil && current>=event.repeatUntil) break;
    n++;
    if(repeat==='daily') current=addDays(event.date,n);
    else if(repeat==='weekly') current=addDays(event.date,n*7);
    else if(repeat==='monthly') {
      const y=origin.getFullYear(),m=origin.getMonth()+n;
      const last=new Date(y,m+1,0).getDate();
      current=dateKey(new Date(y,m,Math.min(originDay,last)));
    } else break;
  }
  return output;
}
export function itemsForRange(events,tasks,from,to) {
  const items=[];
  for(const event of events){for(const day of eventDates(event,from,to)) items.push({kind:'event',day,id:`event-${event.id}-${day}`,event});}
  for(const task of tasks){if(task.deadline && !task.done && task.deadline>=from && task.deadline<=to) items.push({kind:'task',day:task.deadline,id:`task-${task.id}`,task});}
  return items.sort((a,b)=>a.day.localeCompare(b.day)||(a.event?.time||'99:99').localeCompare(b.event?.time||'99:99'));
}
export function cleanEventExtras(e){
  const repeat=['none','daily','weekly','monthly'].includes(e.repeat)?e.repeat:'none';
  const repeatUntil=typeof e.repeatUntil==='string' && /^\d{4}-\d{2}-\d{2}$/.test(e.repeatUntil) && e.repeatUntil>=e.date?e.repeatUntil:'';
  const reminder=[0,5,10,15,30,60,1440].includes(e.reminder)?e.reminder:null;
  return {description:typeof e.description==='string'?e.description:'',project:typeof e.project==='string'?e.project:'',repeat,repeatUntil,reminder};
}
