import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, CopyPlus, FileCode2, Pencil, Plus, RotateCcw, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import CopyButton from '../../../components/common/CopyButton.jsx';
import { useDataLayer } from '../../../hooks/useDataLayer.js';
import { useCollection } from '../../../hooks/useCollection.js';
import { BUILTIN_CONFIGS } from './builtins.js';
import { CATEGORIES, VERSIONS, mergeConfigs, parseTags, prepareConfig, searchConfigs } from './configModel.js';
import './configuration-library.css';

const EMPTY = [];
const EMPTY_FORM = { title: '', version: 'RouterOS v7', category: 'RouterOS Basics', tags: [], description: '', code: '' };

function Editor({ initial, mode, onClose, onSave }) {
  const [draft, setDraft] = useState(() => ({ ...initial, tags: (initial.tags ?? []).join(', ') }));
  const [error, setError] = useState('');
  const change = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  function submit(event) {
    event.preventDefault();
    try {
      const value = prepareConfig({ ...draft, tags: parseTags(draft.tags) }, {
        id: mode === 'edit' ? initial.id : undefined,
        createdAt: mode === 'edit' ? initial.createdAt : undefined,
      });
      onSave(value);
    } catch (e) { setError(e.message || 'Periksa isi konfigurasi.'); }
  }
  return <section className="cl-editor panel" aria-label="Configuration editor">
    <div className="cl-section-top"><div><span className="eyebrow">PERSONAL LIBRARY</span><h2>{mode === 'edit' ? 'Edit configuration' : 'New configuration'}</h2></div><button type="button" className="cl-icon-button" aria-label="Close editor" onClick={onClose}><X size={19}/></button></div>
    <form onSubmit={submit} className="cl-edit-form">
      <label>Title<input autoFocus required maxLength={100} value={draft.title} onChange={e=>change('title',e.target.value)} placeholder="e.g. OSPF Lab R1" /></label>
      <div className="cl-input-grid">
        <label>RouterOS version<select value={draft.version} onChange={e=>change('version',e.target.value)}>{VERSIONS.map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Category<select value={draft.category} onChange={e=>change('category',e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
      </div>
      <label>Tags (comma separated)<input maxLength={450} placeholder="ospf, lab, failover" value={draft.tags} onChange={e=>change('tags',e.target.value)}/></label>
      <label>Notes<textarea rows={3} maxLength={1500} placeholder="Purpose, prerequisites, and precautions" value={draft.description} onChange={e=>change('description',e.target.value)}/></label>
      <label>Configuration / command block<textarea className="cl-code-input" rows={12} spellCheck={false} maxLength={12000} required placeholder={'# Paste your own configuration here\n# Never store passwords, private keys or tokens'} value={draft.code} onChange={e=>change('code',e.target.value)}/></label>
      <p className="cl-note"><ShieldCheck size={15}/> For reference only. Commands are never executed. Remove credentials or secrets before saving.</p>
      {error && <p role="alert" className="cl-error">{error}</p>}
      <div className="cl-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><CheckCircle2 size={16}/> Save to library</button></div>
    </form>
  </section>;
}

export default function ConfigurationLibraryPage() {
  const { layer } = useDataLayer();
  const collection = useCollection(layer.repositories.configs, EMPTY);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [version, setVersion] = useState('All');
  const [tag, setTag] = useState('All');
  const [source, setSource] = useState('All');
  const [selectedId, setSelectedId] = useState('');
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');

  const entries = useMemo(() => mergeConfigs(BUILTIN_CONFIGS, collection.items), [collection.items]);
  const tags = useMemo(() => [...new Set(entries.flatMap(e=>e.tags ?? []))].sort(), [entries]);
  const filtered = useMemo(() => searchConfigs(entries, {query, category, version, tag, source}), [entries, query, category, version, tag, source]);
  const selected = filtered.find(e => e.id === selectedId) ?? filtered[0] ?? null;

  function save(entry) {
    collection.setItems(items => {
      const index = items.findIndex(item => item.id === entry.id);
      return index === -1 ? [entry, ...items] : items.map(item => item.id === entry.id ? entry : item);
    });
    setSource('All'); setCategory('All'); setVersion('All'); setTag('All'); setQuery('');
    setSelectedId(entry.id); setEditing(null); setNotice('Saved locally through the Configurations repository.');
  }
  function remove() {
    if (!selected || selected.source !== 'user') return;
    if (!window.confirm(`Delete your configuration "${selected.title}"?`)) return;
    collection.setItems(items=>items.filter(e=>e.id !== selected.id));
    setSelectedId(''); setNotice('User configuration deleted.');
  }
  function startNew(copy = null) {
    setEditing({mode:'new', initial:copy ? {...copy, id:'', title:copy.title+' (copy)'} : EMPTY_FORM});
    setNotice('');
  }
  if (collection.status === 'loading') return <main className="page-content cl-page"><div className="panel cl-loading">Loading Configuration Library…</div></main>;
  if (collection.status === 'error') return <main className="page-content cl-page"><div className="panel cl-loading"><strong>Could not load your configuration library.</strong><p>{collection.error?.message}</p><button className="secondary-button" onClick={collection.retry}><RotateCcw size={15}/> Retry</button></div></main>;

  return <main className="page-content cl-page">
    <header className="page-title cl-title"><div><span className="eyebrow">PHASE 3.3 · ENGINEERING SUITE</span><h1>Network Configuration Library</h1><p>RouterOS v6/v7 snippets, searchable references and your own saved configurations.</p></div><button type="button" className="primary-button" onClick={()=>startNew()}><Plus size={17}/> New configuration</button></header>
    <div className="cl-summary"><span><BookOpen size={16}/> {BUILTIN_CONFIGS.length} built-in references</span><span><FileCode2 size={16}/> {collection.items.length} saved by you</span><span><ShieldCheck size={16}/> Reference only · no remote execution</span></div>
    {collection.saveError && <p className="cl-error" role="alert">Save failed: {collection.saveError.message}. Check browser storage.</p>}
    {notice && <p className="cl-notice" role="status">{notice}</p>}
    <div className="cl-layout">
      <aside className="cl-sidebar panel" aria-label="Configuration search and results">
        <label className="cl-search"><Search size={18}/><input type="search" aria-label="Search configurations" placeholder="Search title, tag, or command…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <div className="cl-filter-grid">
          <label>Category<select aria-label="Filter by category" value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
          <label>Version<select aria-label="Filter by RouterOS version" value={version} onChange={e=>setVersion(e.target.value)}><option>All</option>{VERSIONS.map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Tag<select aria-label="Filter by tag" value={tag} onChange={e=>setTag(e.target.value)}><option>All</option>{tags.map(t=><option key={t}>{t}</option>)}</select></label>
          <label>Source<select aria-label="Filter by source" value={source} onChange={e=>setSource(e.target.value)}><option>All</option><option value="builtin">Built-in</option><option value="user">My entries</option></select></label>
        </div>
        <div className="cl-results-heading"><strong>{filtered.length} results</strong><button type="button" onClick={()=>{setQuery('');setCategory('All');setVersion('All');setTag('All');setSource('All');}}><RotateCcw size={14}/> Reset</button></div>
        <div className="cl-results-list">
          {filtered.length === 0 ? <div className="cl-empty">No configurations found. Try another search or create your own.</div> : filtered.map(item=><button type="button" key={item.id} onClick={()=>{setSelectedId(item.id);setEditing(null);setNotice('');}} className={`cl-item ${selected?.id===item.id ? 'cl-selected':''}`} aria-pressed={selected?.id===item.id}>
            <span className="cl-item-head"><strong>{item.title}</strong><small>{item.source==='user'?'Mine':'Guide'}</small></span>
            <span className="cl-item-sub">{item.category} · {item.version}</span>
            <span className="cl-item-tags">{(item.tags??[]).slice(0,3).map(t=><i key={t}>#{t}</i>)}</span>
          </button>)}
        </div>
      </aside>
      {editing ? <Editor key={`${editing.mode}:${editing.initial?.id||'new'}`} mode={editing.mode} initial={editing.initial} onClose={()=>setEditing(null)} onSave={save}/> : selected ? <article className="cl-detail panel">
        <div className="cl-section-top"><div><span className="eyebrow">{selected.source === 'user' ? 'PERSONAL REFERENCE' : 'BUILT-IN REFERENCE'}</span><h2>{selected.title}</h2><p>{selected.category} · {selected.version}</p></div></div>
        {selected.description && <p className="cl-description">{selected.description}</p>}
        <div className="cl-tag-line">{(selected.tags??[]).map(t=><span key={t}>#{t}</span>)}</div>
        <div className="cl-code-head"><strong>RouterOS commands</strong><CopyButton text={selected.code} label="Copy code"/></div>
        <pre className="cl-code-block"><code>{selected.code}</code></pre>
        <p className="cl-note"><ShieldCheck size={15}/> Review firmware version, interfaces and management access before using on equipment you administer. Saved text is never automatically executed.</p>
        <div className="cl-actions">
          <button className="secondary-button" onClick={()=>startNew(selected)}><CopyPlus size={16}/> Duplicate</button>
          {selected.source==='user' && <><button className="secondary-button" onClick={()=>setEditing({mode:'edit', initial:selected})}><Pencil size={16}/> Edit</button><button className="secondary-button cl-danger" onClick={remove}><Trash2 size={16}/> Delete</button></>}
        </div>
      </article> : <section className="cl-detail panel cl-empty-large"><BookOpen size={40}/><h2>No selected configuration</h2><p>Clear filters or create a new entry.</p><button type="button" className="secondary-button" onClick={()=>startNew()}><Plus size={16}/> Create entry</button></section>}
    </div>
    <footer className="footer"><span>CCFS · Engineering Suite</span><span>Configuration Library · Offline reference</span></footer>
  </main>;
}
