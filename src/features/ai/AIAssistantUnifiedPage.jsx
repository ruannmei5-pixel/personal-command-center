import IntelligenceOrb from '../motion/IntelligenceOrb.jsx'; // CCFS_MOTION_V34
import {chatScrollBehavior} from '../motion/intelligenceMotion.mjs';
// CCFS_PHASE_5_4_5 — opt-in, draft-only AI task planning.
// CCFS_PHASE_5_4_4 — source review and attachment receipts
import { useEffect, useRef, useState } from 'react';
import { Bot, Send, RefreshCw, ShieldCheck, Server, Cloud, Trash2, Plus, Pencil, History } from 'lucide-react';
import AiMessageRenderer from './components/AiMessageRenderer.jsx';
import { sameMessages, canRetrySavedUser, classifyRecoveryError } from './aiErrorRecovery.mjs';
import AiRecoveryNotice from './components/AiRecoveryNotice.jsx';
import './ai-recovery.css';
import AiHealthMonitor from './components/AiHealthMonitor.jsx';
import AiUsageAnalytics from './components/AiUsageAnalytics.jsx';
import { appendUsage } from './usageMetrics.mjs'; // CCFS_PHASE_5_5_3_USAGE_ANALYTICS
import KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';
import ContextPicker from './ContextPicker.jsx';
import TaskPlanningPanel from './components/TaskPlanningPanel.jsx';
import TaskInsightsPanel from './components/TaskInsightsPanel.jsx';
import { Activity } from 'lucide-react';
import './ai-focus-layout.css';
import './task-planning.css';
import { ContextReviewPanel, ContextSourceReceipt } from './components/ContextReviewPanel.jsx';
import './context-viewer.css';
import './ai-knowledge-unified.css';
import './ai-assistant.css';
import './ai-renderer.css';
import './ai-history.css';
import './ai-focus-overrides.css'; // CCFS_UX_EXPERIENCE_610

const BASE = '/api/sync/ai';
const intro = 'Halo! Saya CCFS AI Assistant. Riwayat percakapan disimpan di akunmu. Saya belum membaca Tasks, Notes atau konfigurasi CCFS secara otomatis.';
async function apiCore(path, options = {}) {
  let response;
  try {
    response = await fetch(BASE + path, {
      credentials: 'same-origin', cache: 'no-store',
      headers: { 'X-CCFS-Client': '1', ...(options.body ? { 'Content-Type': 'application/json' } : {}) }, ...options,
    });
  } catch { throw new Error('Backend AI tidak dapat dihubungi. Pastikan backend CCFS aktif di port 4320.'); }
  let body;
  try { body = await response.json(); } catch { throw new Error('Server AI tidak mengembalikan JSON valid.'); }
  if (!response.ok) {
    const err = new Error(response.status === 401 ? 'Login melalui tombol Account terlebih dahulu.' : body.error || `HTTP ${response.status}`);
    err.status = response.status; err.code = body.code; throw err;
  }
  return body;
}
// Metadata-only usage capture. Do not log user prompts, responses, or credentials.
// No retries are initiated here; this wrapper preserves Phase 5.5.2 error handling.
async function api(path, options = {}) {
  if (path !== '/chat') return apiCore(path, options);
  const started = performance.now();
  let usageProvider = 'unknown';
  try {
    const parsed = JSON.parse(options.body || '{}');
    if (['ollama','openai','openrouter','nvidia'].includes(parsed.provider)) usageProvider = parsed.provider;
  } catch { /* No request data is retained. */ }
  function finish(ok, status) {
    try {
      appendUsage(window.sessionStorage, {
        time: Date.now(), provider: usageProvider, ok,
        durationMs: Math.max(0, performance.now() - started), status,
      });
      window.dispatchEvent(new Event('ccfs:ai-usage-updated'));
    } catch { /* Analytics cannot affect AI responses. */ }
  }
  try {
    const result = await apiCore(path, options);
    finish(true, 200);
    return result;
  } catch (error) {
    finish(false, Number.isInteger(error?.status) ? error.status : null);
    throw error;
  }
}

const makeTitle = content => content.replace(/\s+/g, ' ').trim().slice(0, 65) || 'New conversation';
const isConfigured = (providers, id) => providers.some(p => p.id === id && p.configured);

export default function AIAssistantUnifiedPage({ tasks = [], setTasks, dataReady = false }) {
  const [providers, setProviders] = useState([]);
  const [provider, setProvider] = useState('openrouter');
  const [sessions, setSessions] = useState([]);
  const [current, setCurrent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [contextApproval, setContextApproval] = useState(null);
  const [contextReceipts, setContextReceipts] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState(null); // CCFS_PHASE_5_5_2_ERROR_RECOVERY
  const [loading, setLoading] = useState(true);
  // CCFS_AI_FOCUS_LAYOUT_V1 — optional panels remain mounted unless the sidebar is hidden.
  const [showHistory, setShowHistory] = useState(false);
  const [showProvider, setShowProvider] = useState(false);
  const [showInsights, setShowInsights] = useState(false);
  const bottom = useRef(null);
  const activeId = current?.id;

  async function refreshProviders() {
    const result = await api('/providers');
    setProviders(result.providers ?? []);
    setProvider(p => isConfigured(result.providers ?? [], p) ? p : result.providers?.find(x => x.configured)?.id ?? 'openrouter');
  }
  async function refreshList() {
    const result = await api('/conversations');
    setSessions(result.conversations ?? []);
  }
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [p, s] = await Promise.all([api('/providers'), api('/conversations')]);
        if (!live) return;
        setProviders(p.providers ?? []);
        setProvider(p.providers?.find(x => x.configured)?.id ?? 'openrouter');
        setSessions(s.conversations ?? []);
      } catch(e) { if (live) setError(e.message); }
      finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, []);
  useEffect(() => { const el=bottom.current; if(el) el.scrollIntoView({ block: 'end', behavior: chatScrollBehavior(el) }); }, [messages, busy]);

  async function openSession(id) {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const { conversation } = await api(`/conversations/${id}`);
      setCurrent(conversation);
      setMessages(conversation.messages ?? []);
      setProvider(conversation.provider);
      setInput(''); setContextApproval(null); setContextReceipts({});
      const lastMessage = conversation.messages?.at(-1);
      setRecovery(lastMessage?.role === 'user' ? { kind: 'retry', conversationId: conversation.id, content: lastMessage.content, provider: conversation.provider, approvedContext: null } : null);
    } catch(e) { setError(e.message); }
    finally { setBusy(false); }
  }
  function newChat() {
    if (busy) return;
    setCurrent(null); setMessages([]); setInput(''); setContextApproval(null); setContextReceipts({}); setRecovery(null); setError(''); setNotice('');
  }
  async function storeSession(session, nextMessages, nextTitle, nextProvider) {
    const { conversation } = await api(`/conversations/${session.id}`, {
      method: 'PUT', body: JSON.stringify({
        revision: Number(session.revision), title: nextTitle, provider: nextProvider, messages: nextMessages,
      }),
    });
    setCurrent(conversation);
    setSessions(old => [conversation, ...old.filter(s => s.id !== conversation.id)]);
    return conversation;
  }
  async function send(event) {
    event.preventDefault();
    const content = input.trim();
    if (busy || !content) return;
    if (!isConfigured(providers, provider)) { setError('Provider ini belum dikonfigurasi. Periksa API key pada backend.'); return; }
    if (messages.length >= 98) { setError('Percakapan mencapai batas 100 pesan. Buat chat baru.'); return; }
    if (recovery) { setError('Selesaikan pemulihan sebelumnya atau buka ulang percakapan sebelum mengirim pesan baru.'); return; }
    setBusy(true); setError(''); setNotice('');
    const before = messages;
    const draft = [...messages, { role: 'user', content }];
    const approvedContext = contextApproval?.query === content && contextApproval.items?.length > 0
      ? { consent: true, items: contextApproval.items } : undefined;
    let session = current;
    let title = '';
    let stage = 'create';
    let finished;
    setMessages(draft); setInput('');
    try {
      if (!session) {
        const created = await api('/conversations', { method: 'POST', body: JSON.stringify({ provider }) });
        session = created.conversation;
        setCurrent(session);
        setSessions(old => [session, ...old]);
      }
      title = session.title === 'New conversation' ? makeTitle(content) : session.title;
      stage = 'save_user';
      session = await storeSession(session, draft, title, provider);
      stage = 'chat';
      const recent = draft.slice(-12);
      const answer = await api('/chat', { method: 'POST', body: JSON.stringify({ provider, messages: recent, ...(approvedContext ? { context: approvedContext } : {}) }) });
      finished = [...draft, { role: 'assistant', content: answer.text }];
      setContextReceipts(prev => ({ ...prev, [finished.length - 1]: answer.contextSources ?? [] }));
      setMessages(finished);
      setContextApproval(null);
      stage = 'save_reply';
      await storeSession(session, finished, title, provider);
      setRecovery(null);
    } catch (e) {
      const detail = classifyRecoveryError(e);
      if (stage === 'create' && !session) {
        // No conversation exists. Restore user's text rather than pretending it was saved.
        setMessages(before); setInput(content);
        setError(`${detail} Pesan dipulihkan ke kolom input.`);
      } else if (stage === 'chat') {
        // The user message is already saved. Only a deliberate manual retry may call the model.
        setRecovery({ kind: 'retry', conversationId: session.id, content, provider, approvedContext: approvedContext ?? null });
        setError(`${detail} Pesan pengguna tersimpan. Tinjau tombol pemulihan di bawah.`);
      } else if (stage === 'save_reply' && finished) {
        // Provider already generated the reply. Never call it again just to save the answer.
        setRecovery({ kind: 'save', conversationId: session.id, content, provider, title, draft, finished });
        setError(`${detail} Jawaban sudah terlihat, tetapi penyimpanannya belum dipastikan. Jangan kirim ulang.`);
      } else {
        // The save-user step could have succeeded remotely despite a network failure.
        // Block new sends until the server state is rechecked.
        setRecovery({ kind: 'verify', conversationId: session.id, provider, content, draft, before });
        setError(`${detail} Status penyimpanan pesan belum pasti. Periksa ulang sebelum mengirim lagi.`);
      }
    } finally { setBusy(false); }
  }

  async function verifySavedUser() {
    if (busy || recovery?.kind !== 'verify') return;
    const r = recovery;
    if (!current || current.id !== r.conversationId) {
      setError('Percakapan berubah. Buka ulang Chat History.'); return;
    }
    setBusy(true); setError('');
    try {
      const { conversation } = await api(`/conversations/${r.conversationId}`);
      setCurrent(conversation);
      if (sameMessages(conversation.messages, r.draft)) {
        setMessages(conversation.messages);
        setRecovery({ kind: 'retry', conversationId: r.conversationId, content: r.content, provider: r.provider, approvedContext: null });
        setNotice('Pesan pengguna sudah tersimpan. Kamu bisa meninjau percobaan ulang. Smart Context harus disetujui ulang jika dibutuhkan.');
      } else if (sameMessages(conversation.messages, r.before)) {
        setMessages(conversation.messages); setInput(r.content); setRecovery(null);
        setNotice('Pesan belum tersimpan. Teks sudah kembali ke kolom input.');
      } else {
        setError('Riwayat sudah berubah pada server. Buka ulang chat untuk melihat pesan terbaru.');
      }
    } catch (error) { setError(classifyRecoveryError(error)); }
    finally { setBusy(false); }
  }

  async function retryFailedAnswer() {
    if (busy || recovery?.kind !== 'retry') return;
    const r = recovery;
    if (!current || current.id !== r.conversationId || provider !== r.provider) {
      setError('Percakapan atau provider berubah. Buka ulang chat sebelum pemulihan.'); return;
    }
    if (!window.confirm('Percobaan sebelumnya MUNGKIN telah diproses atau dikenai biaya. Coba hubungi model AI sekali lagi? Tidak ada pengulangan otomatis.')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      // Reload before retry: protect against another tab that already saved an assistant reply.
      const { conversation } = await api(`/conversations/${r.conversationId}`);
      if (!canRetrySavedUser(conversation, r.content, r.provider)) {
        setRecovery(null);
        setError('Riwayat sudah berubah atau AI sudah membalas. Buka ulang chat untuk memeriksanya.'); return;
      }
      if (conversation.messages.length > 98) throw new Error('Batas panjang chat telah tercapai.');
      if (r.approvedContext && !window.confirm(`Ulangi dengan ${r.approvedContext.items.length} sumber Smart Context yang sebelumnya kamu setujui? Server akan memvalidasi ulang izin dan versi sumber.`)) return;
      const answer = await api('/chat', { method: 'POST', body: JSON.stringify({
        provider: r.provider, messages: conversation.messages.slice(-12),
        ...(r.approvedContext ? { context: r.approvedContext } : {}),
      }) });
      const finished = [...conversation.messages, { role: 'assistant', content: answer.text }];
      setMessages(finished);
      setContextReceipts(prev => ({ ...prev, [finished.length - 1]: answer.contextSources ?? [] }));
      setContextApproval(null);
      try {
        await storeSession(conversation, finished, conversation.title, r.provider);
        setRecovery(null); setNotice('Jawaban telah diterima dan penyimpanannya dikonfirmasi.');
      } catch (error) {
        setRecovery({ kind: 'save', conversationId: conversation.id, provider: r.provider,
          content: r.content, title: conversation.title, draft: conversation.messages, finished });
        setError(`${classifyRecoveryError(error)} Jawaban ada di layar, tetapi belum pasti tersimpan.`);
      }
    } catch (error) { setError(classifyRecoveryError(error)); }
    finally { setBusy(false); }
  }

  async function saveFailedAnswer() {
    if (busy || recovery?.kind !== 'save') return;
    const r = recovery;
    if (!current || current.id !== r.conversationId) {
      setError('Percakapan berubah. Buka ulang Chat History.'); return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      const { conversation } = await api(`/conversations/${r.conversationId}`);
      if (sameMessages(conversation.messages, r.finished)) {
        setCurrent(conversation); setMessages(conversation.messages); setRecovery(null);
        setNotice('Jawaban ternyata sudah tersimpan pada server. Tidak dibuat duplikat.'); return;
      }
      if (!sameMessages(conversation.messages, r.draft) || conversation.provider !== r.provider) {
        setError('Riwayat server berubah. Tidak menimpa perubahan dari tab lain. Buka ulang chat.'); return;
      }
      await storeSession(conversation, r.finished, r.title, r.provider);
      setMessages(r.finished); setRecovery(null);
      setNotice('Jawaban berhasil disimpan. Tidak ada panggilan tambahan ke model AI.');
    } catch (error) { setError(classifyRecoveryError(error)); }
    finally { setBusy(false); }
  }

  async function renameSession(session) {
    if (busy) return;
    const proposed = window.prompt('Judul percakapan:', session.title);
    if (proposed == null || !proposed.trim()) return;
    setBusy(true); setError('');
    try {
      const full = current?.id === session.id ? current : (await api(`/conversations/${session.id}`)).conversation;
      const updated = (await api(`/conversations/${session.id}`, { method: 'PUT', body: JSON.stringify({ revision: Number(full.revision), title: proposed.trim().slice(0,100), provider: full.provider, messages: full.messages ?? [] }) })).conversation;
      setSessions(old => [updated, ...old.filter(s => s.id !== updated.id)]);
      if (current?.id === updated.id) setCurrent(updated);
    } catch(e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function deleteSession(session) {
    if (busy || !window.confirm(`Hapus percakapan “${session.title}” secara permanen dari akun?`)) return;
    setBusy(true); setError('');
    try {
      await api(`/conversations/${session.id}`, { method: 'DELETE' });
      setSessions(s => s.filter(x => x.id !== session.id));
      if (current?.id === session.id) { setCurrent(null); setMessages([]); setInput(''); setContextReceipts({}); setRecovery(null); }
      setNotice('Percakapan berhasil dihapus.');
    } catch(e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function changeProvider(id) {
    if (busy) return;
    if (messages.length && current && id !== provider) {
      setError('Untuk mengganti provider, buat New chat. Riwayat lama tetap tersimpan.');
      return;
    }
    setProvider(id); setError('');
  }
  const selected = providers.find(p => p.id === provider);
  return <main className="page-content ccfs-ai-page ccfs-ai-history-page ccfs-ai-focus-page">
    <div className="page-title"><span className="eyebrow">PHASE 5.4.1 · HISTORY & KNOWLEDGE ACCESS</span><h1>AI Assistant</h1><p>Riwayat percakapan tersimpan di akun CCFS. Informasi Tasks dan Notes tidak dibagikan otomatis.</p></div>
    <details className="ccfs-ai-knowledge-fold">
      <summary><ShieldCheck size={16}/> Knowledge Access <span className="ccfs-ai-fold-hint">Izin sumber data · klik untuk membuka pengaturan</span></summary>
      <section className="panel ccfs-knowledge-unified" aria-label="AI Knowledge Access settings">
        <KnowledgeAccessPanel />
      </section>
    </details>
    <div className="ccfs-ai-focus-toolbar" role="group" aria-label="Tampilkan atau sembunyikan panel">
      <button type="button" aria-pressed={showHistory} onClick={() => setShowHistory(v => !v)}><History size={16}/><span className="ccfs-ai-focus-label">Chat History</span></button>
      <button type="button" aria-pressed={showProvider} onClick={() => setShowProvider(v => !v)}><Server size={16}/><span className="ccfs-ai-focus-label">AI Provider</span></button>
      <button type="button" aria-pressed={showInsights} onClick={() => setShowInsights(v => !v)}><Activity size={16}/><span className="ccfs-ai-focus-label">Task Insights</span></button>
    </div>
    <div className={`ccfs-ai-history-layout ccfs-ai-focus-grid ${showHistory ? 'show-history' : ''} ${showProvider ? 'show-provider' : ''}`}>
      {showHistory && <aside className="panel ccfs-ai-sessions" aria-label="Saved conversations">
        <div className="ccfs-ai-session-top"><strong><History size={17}/> Chat history</strong><button type="button" className="ccfs-ai-history-close" aria-label="Tutup Chat History" onClick={() => setShowHistory(false)}>×</button><button type="button" className="secondary-button" disabled={busy} onClick={newChat}><Plus size={15}/> New</button></div>
        {loading ? <p className="ccfs-ai-session-empty">Memuat riwayat…</p> : sessions.length === 0 ? <p className="ccfs-ai-session-empty">Belum ada percakapan tersimpan.</p> : <div className="ccfs-ai-session-list">
          {sessions.map(s => <div className={`ccfs-ai-session ${activeId === s.id ? 'is-active' : ''}`} key={s.id}>
            <button type="button" className="ccfs-ai-session-open" disabled={busy} onClick={() => { openSession(s.id); setShowHistory(false); }} title={s.title}><strong>{s.title}</strong><small>{new Date(s.updated_at).toLocaleString('id-ID')}</small></button>
            <button type="button" className="ccfs-ai-session-action" aria-label={`Rename ${s.title}`} title="Rename" disabled={busy} onClick={() => renameSession(s)}><Pencil size={13}/></button>
            <button type="button" className="ccfs-ai-session-action" aria-label={`Delete ${s.title}`} title="Delete" disabled={busy} onClick={() => deleteSession(s)}><Trash2 size={13}/></button>
          </div>)}
        </div>}
        <p className="ccfs-ai-session-empty">Maksimal 50 chat per akun dan 100 pesan per chat. Chat tersinkron lewat backend akun.</p>
      </aside>}
      <section className="panel ccfs-ai-main" aria-label="AI conversation">
        <div className="ccfs-ai-toolbar"><div className="ccfs-ai-toolbar-title"><IntelligenceOrb busy={busy} loading={loading} error={Boolean(error)}><Bot size={21}/></IntelligenceOrb><div><strong>{current?.title || 'New conversation'}</strong><small>{current ? 'Saved to your CCFS account' : 'Chat baru · tersimpan setelah pesan pertama'}</small></div></div><button type="button" className="secondary-button" onClick={newChat} disabled={busy}><Plus size={15}/> New chat</button></div>
        <div className="ccfs-ai-messages" aria-live="polite">
          {!messages.length && <div className="ccfs-ai-message assistant"><div className="ccfs-ai-avatar"><Bot size={16}/></div><div className="ccfs-ai-bubble"><div className="ccfs-ai-role">CCFS Assistant</div><p>{intro}</p></div></div>}
          {messages.map((message, i) => <div className={`ccfs-ai-message ${message.role}`} key={i}><div className="ccfs-ai-avatar">{message.role === 'assistant' ? <Bot size={16}/> : 'You'}</div><div className="ccfs-ai-bubble"><div className="ccfs-ai-role">{message.role === 'assistant' ? 'CCFS Assistant' : 'You'}</div>{message.role === 'assistant' ? <><AiMessageRenderer content={message.content}/><ContextSourceReceipt sources={contextReceipts[i]}/></> : <p>{message.content}</p>}</div></div>)}
          {busy && <div className="ccfs-ai-wait" role="status">Memproses…</div>}
          <div ref={bottom}/>
        </div>
        {error && <div className="ccfs-ai-error" role="alert">{error}</div>}
        <AiRecoveryNotice recovery={recovery} disabled={busy || loading} onRetry={retryFailedAnswer} onSave={saveFailedAnswer} onVerify={verifySavedUser} />
        {notice && <div className="ccfs-ai-notice" role="status">{notice}</div>}
        <details className="ccfs-ai-context-fold">
          <summary><ShieldCheck size={16}/> Smart Context <span className="ccfs-ai-fold-hint">Cari sumber relevan (opsional) · klik untuk membuka</span></summary>
          <ContextPicker query={input} disabled={busy || loading} approval={contextApproval} onApprove={setContextApproval} />
        </details>
        {showInsights && <div className="ccfs-ai-insights-wrap">
          <TaskInsightsPanel tasks={tasks} ready={dataReady} disabled={busy || loading} currentPrompt={input} hasApprovedContext={Boolean(contextApproval?.items?.length)} onUsePrompt={prompt => { setInput(prompt); setContextApproval(null); }} />
        </div>}
        <ContextReviewPanel approval={contextApproval} query={input} onChange={setContextApproval} provider={provider} />
        <TaskPlanningPanel disabled={busy || loading} currentPrompt={input} hasApprovedContext={Boolean(contextApproval?.items?.length)} onUsePrompt={prompt => { setInput(prompt); setContextApproval(null); }} />
        <form className="ccfs-ai-compose" onSubmit={send}><textarea aria-label="AI prompt" rows={2} maxLength={4000} value={input} onChange={e => { setInput(e.target.value); setContextApproval(null); }} disabled={busy || loading} placeholder="Tulis pesan untuk AI di sini…"/><button type="submit" className="primary-button" disabled={busy || loading || !input.trim()}><Send size={16}/> Send</button></form>
      </section>
      {showProvider && <aside className="panel ccfs-ai-side"><div className="ccfs-ai-side-heading"><Server size={18}/><h2>AI Provider</h2></div><label htmlFor="ccfs-ai-provider-history">Choose provider</label><select id="ccfs-ai-provider-history" value={provider} onChange={e => changeProvider(e.target.value)} disabled={busy || loading}>{providers.length ? providers.map(p => <option key={p.id} value={p.id}>{p.label}{p.configured ? '' : ' · not configured'}</option>) : <option value="openrouter">Not connected</option>}</select><div className="ccfs-ai-provider-status"><span>{provider === 'ollama' ? <Server size={16}/> : <Cloud size={16}/>} {selected?.model || 'No model'}</span><strong>{selected?.configured ? 'Configured' : 'Unavailable'}</strong></div><button type="button" className="secondary-button" disabled={busy || loading} onClick={() => refreshProviders().catch(e => setError(e.message))}><RefreshCw size={15}/> Refresh status</button><AiHealthMonitor /><AiUsageAnalytics /><div className="ccfs-ai-privacy"><ShieldCheck size={19}/><div><strong>Privacy controls</strong><p>Hanya isi chat yang dikirim ke provider terpilih. Percakapan tersimpan pada backend akun CCFS dan dapat dihapus melalui History.</p><p>Cloud provider memproses pesan yang kamu kirim. Tasks, Notes, dan Knowledge Base belum dikirim sebagai konteks otomatis.</p></div></div></aside>}
    </div>
  </main>;
}
