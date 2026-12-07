import { useMemo, useState } from 'react';
import { CheckCircle2, GitBranch, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { TEMPLATES, RULE_PRIORITIES, RULE_TARGETS, RULE_WINDOWS, applyApprovedRule, localDay, normalizeRule, proposeRule, safeReadRules, saveRules } from './ruleBuilder.mjs';
import './rule-builder.css';

const storage = () => {try{return window.localStorage;}catch{return null;}};
const initial = () => {const db=storage();return db?safeReadRules(db):[];};
const blank = () => ({id:'',name:'',from:'Any',to:'High',days:3,project:'',includeOverdue:true,enabled:true});

/** No background scheduler or model API; changes require checkboxes and two explicit confirmations. */
export default function RuleBuilderPanel({tasks = [],setTasks,dataStatus='loading'}) {
  const [rules,setRules]=useState(initial);
  const [draft,setDraft]=useState(blank);
  const [activeId,setActiveId]=useState('');
  const [selected,setSelected]=useState([]);
  const [review,setReview]=useState(null);
  const [notice,setNotice]=useState('');
  const [today,setToday]=useState(localDay);
  const current=rules.find(r=>r.id===activeId);
  const ready=dataStatus==='ready' && Array.isArray(tasks);
  const proposed=useMemo(()=>ready&&current?proposeRule(tasks,current,today):[],[ready,tasks,current,today]);
  const matches=useMemo(()=>new Map(proposed.map(p=>[p.id,p])),[proposed]);
  const picked=selected.map(id=>matches.get(id)).filter(Boolean);
  function persist(next){const db=storage();if(!db||!saveRules(db,next)){setNotice('Tidak dapat menyimpan aturan di browser. Perubahan dibatalkan.');return false;}setRules(next);setReview(null);setSelected([]);setNotice('Konfigurasi disimpan di browser ini. Tidak ada tugas berubah.');return true;}
  function addRule(){const raw={...draft,id:crypto.randomUUID()};const checked=normalizeRule(raw);if(!checked){setNotice('Periksa nama, prioritas, hari, dan filter project pada aturan.');return;}if(rules.length>=15){setNotice('Maksimal 15 aturan per browser.');return;}if(persist([...rules,checked])){setActiveId(checked.id);setDraft(blank());}}
  function loadTemplate(t){setDraft({...t,id:''});setNotice('Template dimuat ke formulir. Klik Simpan aturan untuk menyimpannya.');}
  function removeRule(id){if(!window.confirm('Hapus konfigurasi aturan ini dari browser? Tidak mengubah Tasks.'))return;const next=rules.filter(r=>r.id!==id);if(persist(next)&&activeId===id)setActiveId('');}
  function setEnabled(r,enabled){persist(rules.map(x=>x.id===r.id?{...x,enabled}:x));}
  function apply(){
    if(!review||!current||!ready||!review.ids.length||typeof setTasks!=='function')return;
    const same=review.rule===JSON.stringify(current)&&review.today===today&&review.ids.every(id=>{
      const before=review.proposals.find(p=>p.id===id),now=matches.get(id);
      return before&&now&&before.signature===now.signature;
    });
    if(!same){setReview(null);setSelected([]);setNotice('Aturan atau data tugas berubah. Ulangi preview.');return;}
    if(!window.confirm(`Terapkan perubahan prioritas ${review.ids.length} tugas menjadi ${current.to}? Tindakan ini akan dicatat di Task History.`))return;
    const stamp=new Date().toISOString();
    setTasks(previous=>applyApprovedRule(previous,current,review.proposals,review.ids,review.today,stamp,()=>crypto.randomUUID()).tasks);
    setReview(null);setSelected([]);
    setNotice('Perubahan diminta. Verifikasi hasil di Tasks & Projects serta status penyimpanan. Jika ada konflik, perubahan ditolak.');
  }
  return <section className="panel ccfs-rule-builder" aria-label="Workflow Rule Builder 5.6.2">
    <header className="ccfs-rb-header"><div><span className="eyebrow">PHASE 5.6.2 Â· MANUAL RULES</span><h2><GitBranch size={20}/> Workflow Templates & Rule Builder</h2><p>Buat aturan prioritas sederhana, preview hasilnya, lalu pilih tindakan secara manual.</p></div><span className="ccfs-rb-pill"><ShieldCheck size={14}/> Tidak berjalan otomatis</span></header>
    <div className="ccfs-rb-templates"><strong>Template awal</strong><div>{TEMPLATES.map(t=><button type="button" key={t.id} className="secondary-button" onClick={()=>loadTemplate(t)}>{t.name}</button>)}</div></div>
    <form className="ccfs-rb-form" onSubmit={e=>{e.preventDefault();addRule();}}>
      <label>Nama aturan<input maxLength={70} required value={draft.name} onChange={e=>setDraft(s=>({...s,name:e.target.value}))} placeholder="Contoh: Deadline jaringan"/></label>
      <label>Prioritas saat ini<select value={draft.from} onChange={e=>setDraft(s=>({...s,from:e.target.value,to:e.target.value==='Medium'?'High':s.to}))}>{RULE_PRIORITIES.map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Deadline<select value={draft.days} onChange={e=>setDraft(s=>({...s,days:Number(e.target.value)}))}>{RULE_WINDOWS.map(x=><option value={x} key={x}>{x===0?'Hari ini':`Dalam ${x} hari`}</option>)}</select></label>
      <label>Ubah prioritas ke<select value={draft.to} onChange={e=>setDraft(s=>({...s,to:e.target.value}))}>{RULE_TARGETS.filter(x=>draft.from!=='Medium'||x==='High').map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Filter project (opsional)<input maxLength={80} value={draft.project} onChange={e=>setDraft(s=>({...s,project:e.target.value}))} placeholder="Kosong = semua project"/></label>
      <label className="ccfs-rb-check"><input type="checkbox" checked={draft.includeOverdue} onChange={e=>setDraft(s=>({...s,includeOverdue:e.target.checked}))}/> Sertakan tugas terlambat</label>
      <button type="submit" className="primary-button"><Plus size={15}/> Simpan aturan</button>
    </form>
    <div className="ccfs-rb-saved"><h3>Aturan tersimpan ({rules.length}/15)</h3>{!rules.length?<p>Belum ada aturan. Pilih template lalu simpan.</p>:<div className="ccfs-rb-rules">{rules.map(rule=><div key={rule.id} className="ccfs-rb-rule"><button type="button" aria-pressed={activeId===rule.id} onClick={()=>{setActiveId(rule.id);setSelected([]);setReview(null);setNotice('');}}><strong>{rule.name}</strong><small>{rule.from} â†’ {rule.to} Â· {rule.days} hari Â· {rule.project||'Semua project'}</small></button><label className="ccfs-rb-toggle"><input type="checkbox" checked={rule.enabled} onChange={e=>setEnabled(rule,e.target.checked)}/> Aktif</label><button type="button" className="ccfs-rb-delete" onClick={()=>removeRule(rule.id)} aria-label={`Hapus aturan ${rule.name}`}><Trash2 size={15}/></button></div>)}</div>}</div>
    <div className="ccfs-rb-preview"><div className="ccfs-rb-preview-head"><h3>Preview & Manual Approval</h3><button type="button" className="secondary-button" onClick={()=>{setToday(localDay());setSelected([]);setReview(null);}}>Perbarui</button></div>
      {!ready?<p role="status">Menunggu data Tasks. Tidak ada tindakan dijalankan.</p>:!current?<p>Pilih aturan yang tersimpan untuk melihat daftar tugas.</p>:!current.enabled?<p>Aturan nonaktif. Centang Aktif untuk melihat preview.</p>:<><p>{proposed.length} tugas cocok (maksimal 30). Tidak ada tugas terpilih otomatis.</p>{proposed.length>0&&<div className="ccfs-rb-candidates">{proposed.map(p=><label key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>{setSelected(s=>e.target.checked?[...new Set([...s,p.id])]:s.filter(id=>id!==p.id));setReview(null);}}/><span><strong>{p.title}</strong><small>{p.deadline} Â· {p.from} â†’ {p.to} Â· {p.days<0?'Terlambat':p.days===0?'Hari ini':`${p.days} hari lagi`}</small></span></label>)}</div>}
      <button className="secondary-button" type="button" disabled={!picked.length||!!review} onClick={()=>{setReview({today,rule:JSON.stringify(current),proposals:picked,ids:picked.map(p=>p.id)});setNotice('');}}>Review {picked.length} perubahan</button>
      {review&&<div className="ccfs-rb-confirm"><p>{review.ids.length} tugas akan berubah menjadi prioritas <strong>{current.to}</strong>. Periksa daftar, kemudian konfirmasi.</p><button className="primary-button" type="button" onClick={apply}><CheckCircle2 size={15}/> Konfirmasi & terapkan</button><button type="button" className="secondary-button" onClick={()=>setReview(null)}>Batal</button></div>}
      </>}
    </div>
    {notice&&<p role="status" className="ccfs-rb-notice">{notice}</p>}
    <p className="ccfs-rb-disclaimer">Aturan disimpan hanya pada localStorage browser ini, bukan sinkronisasi akun. Tidak ada scheduler, AI API, atau perubahan otomatis. Backup data Tasks terlebih dahulu sebelum menerapkan perubahan.</p>
  </section>;
}

