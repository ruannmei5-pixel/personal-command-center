import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Search, FilePlus2, ListPlus, ArrowRight, X, Check } from 'lucide-react';
import { getPaletteEntries, newQuickNote, newQuickTask, searchPalette } from './commandRegistry.js';
import './command-palette.css';

export default function CommandPalette({ navigate, setTasks, setNotes, defaultPriority = 'Medium', onToggleTheme, dataReady = true }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [feedback, setFeedback] = useState('');
  const inputRef = useRef(null);
  const triggerRef = useRef(null);
  const entries = useMemo(getPaletteEntries, []);
  const trimmed = query.trim();
  const options = useMemo(() => [
    ...(trimmed && dataReady ? [
      { id: 'create:task', kind: 'create-task', title: `Create task: ${trimmed}`, subtitle: 'Save to Tasks repository' },
      { id: 'create:note', kind: 'create-note', title: `Create note: ${trimmed}`, subtitle: 'Save to Notes repository' },
    ] : []),
    ...searchPalette(entries, query),
  ].filter((item) => item.ready !== false).slice(0, 20), [entries, query, trimmed, dataReady]);

  useEffect(() => {
    const openFromSidebar = () => { setActive(0); setOpen(true); };
    window.addEventListener("ccfs:open-command-palette", openFromSidebar);
    return () => window.removeEventListener("ccfs:open-command-palette", openFromSidebar);
  }, []);
  useEffect(() => {
    function handleGlobalKey(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus();
    function handleTab(e) {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
      if (e.key === 'Tab') { e.preventDefault(); inputRef.current?.focus(); }
    }
    window.addEventListener('keydown', handleTab);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleTab);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
      else triggerRef.current?.focus();
    };
  }, [open]);

  function close() { setOpen(false); setQuery(''); setActive(0); }
  function execute(item) {
    if (!item) return;
    if (item.kind === 'create-task' || item.kind === 'create-note') {
      if (!dataReady || !trimmed) return;
      if (item.kind === 'create-task') setTasks((before) => [newQuickTask(trimmed, defaultPriority), ...before]);
      else setNotes((before) => [newQuickNote(trimmed), ...before]);
      setFeedback(item.kind === 'create-task' ? 'Task added' : 'Note added');
      close();
      return;
    }
    if (item.kind === 'command') {
      if (item.action === 'theme') onToggleTheme();
      if (item.action === 'calendar') navigate('Calendar');
    } else navigate(item.target);
    setFeedback('');
    close();
  }
  function handleInputKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((v) => Math.min(v + 1, options.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((v) => Math.max(v - 1, 0)); }
    if (e.key === 'Enter') { e.preventDefault(); execute(options[Math.max(0, active)]); }
  }
  return <>
    <button ref={triggerRef} type="button" className="cp-launcher" onClick={() => { setActive(0); setOpen(true); }} aria-label="Open command palette" title="DevTools CFS (Ctrl+K)"><Command size={17}/><span>Search or command</span><kbd>Ctrl K</kbd></button>
    {feedback && <span className="cp-toast" role="status"><Check size={14}/>{feedback}</span>}
    {open && <div className="cp-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section className="cp-dialog" role="dialog" aria-modal="true" aria-label="DevTools CFS"><div className="cp-brand">DevTools CFS <span>Command Palette</span></div>
        <div className="cp-input-row"><Search size={20}/><input ref={inputRef} aria-label="Search commands, pages and tools" role="combobox" aria-expanded="true" aria-controls="cp-results" aria-activedescendant={options[active]?.id ? `cp-option-${options[active].id.replace(/[^a-zA-Z0-9-]/g,'-')}` : undefined} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={handleInputKey} placeholder="Search pages and tools, or type a task / note title..."/><button className="cp-close" onClick={close} aria-label="Close command palette"><X size={18}/></button></div>
        <div className="cp-results" id="cp-results" role="listbox" aria-label="Search results">
          {options.length === 0 ? <p className="cp-empty">No results. Try another search.</p> : options.map((item, idx) => <button type="button" role="option" aria-selected={active===idx} id={`cp-option-${item.id.replace(/[^a-zA-Z0-9-]/g,'-')}`} key={item.id} className={`cp-result ${active===idx?'selected':''}`} onMouseEnter={() => setActive(idx)} onClick={() => execute(item)}><span className="cp-result-icon">{item.kind==='create-task'?<ListPlus size={17}/>:item.kind==='create-note'?<FilePlus2 size={17}/>:<Command size={17}/>}</span><span className="cp-result-text"><strong>{item.title}</strong><small>{item.subtitle}</small></span><ArrowRight size={15}/></button>)}
        </div>
        <div className="cp-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Select</span><span><kbd>Enter</kbd> Run</span><span><kbd>Esc</kbd> Close</span><span>{dataReady ? 'Repository ready' : 'Data loading; creation disabled'}</span></div>
      </section>
    </div>}
  </>;
}
