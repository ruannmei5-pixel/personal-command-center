import {useState} from 'react';
import {CalendarDays,History} from 'lucide-react';
import {readJournal,commit,addEvent,validDate,reminderStatus} from './securityJournal.mjs';
import './security-journal.css';
const labels={login:'Login API berhasil',logout:'Logout API berhasil',review:'Review dicatat',reminder:'Jadwal review diperbarui'};
export default function SecurityJournalPanel({deviceKey}){
 const [rev,setRev]=useState(0),[notice,setNotice]=useState('');
 const journal=readJournal(window.localStorage);const date=journal.reminders[deviceKey]||'';const now=new Date();const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
 function save(value){if(!deviceKey||value&&!validDate(value))return;const ok=commit(window.localStorage,j=>{const reminders={...j.reminders};if(value)reminders[deviceKey]=value;else delete reminders[deviceKey];return addEvent({...j,reminders},'reminder')});setNotice(ok?'Jadwal disimpan.':'Penyimpanan gagal.');setRev(rev+1)}
 return <section className="panel sp-journal"><div><h2><CalendarDays size={18}/> Update reminder</h2><p>Jadwal pemeriksaan firmware / OS manual.</p><label>Tanggal review <input type="date" disabled={!deviceKey} value={date} onChange={e=>save(e.target.value)}/></label><strong>{reminderStatus(date,today)}</strong><button className="secondary-button" disabled={!deviceKey||!date} onClick={()=>save('')}>Clear</button>{notice&&<p role="status">{notice}</p>}</div><div><h2><History size={18}/> Activity journal</h2><p>Browser ini · bukan log server atau audit tahan manipulasi.</p><button className="secondary-button" onClick={()=>setRev(rev+1)}>Refresh</button><div className="sp-journal-events">{journal.events.length?[...journal.events].reverse().map((e,i)=><div key={`${e.at}-${i}`}><strong>{labels[e.kind]}</strong><small>{new Date(e.at).toLocaleString('id-ID')}</small></div>):<p>Belum ada aktivitas tercatat.</p>}</div></div></section>;
}
