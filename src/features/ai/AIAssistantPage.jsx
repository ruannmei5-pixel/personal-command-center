import { useEffect, useRef, useState } from 'react';
import { Bot, Send, RefreshCw, ShieldCheck, Server, Cloud, Trash2 } from 'lucide-react';
import './ai-assistant.css';
import KnowledgeAccessPanel from './KnowledgeAccessPanel.jsx';
import './ai-renderer.css';
import AiMessageRenderer from './components/AiMessageRenderer.jsx';

const BASE = '/api/sync/ai';
async function api(path, options) {
  let response;
  try { response = await fetch(BASE + path, { credentials: 'same-origin', cache: 'no-store', headers: { 'X-CCFS-Client': '1', ...(options?.body ? { 'Content-Type': 'application/json' } : {}) }, ...options }); }
  catch { throw new Error('Backend AI tidak dapat dihubungi. Jalankan backend CCFS di port 4320.'); }
  let body;
  try { body = await response.json(); } catch { throw new Error('Server AI tidak mengembalikan JSON yang valid.'); }
  if (!response.ok) throw new Error(response.status === 401 ? 'Login melalui tombol Account terlebih dahulu.' : body.error || `HTTP ${response.status}`);
  return body;
}
const welcome = { role: 'assistant', content: 'Halo! Saya AI Assistant CCFS. Pilih provider yang tersedia, lalu mulai percakapan. Pada Phase 5.1 saya belum memiliki akses ke Tasks atau Notes milikmu.' };
export default function AIAssistantPage() {
  const [providers, setProviders] = useState([]);
  const [provider, setProvider] = useState('openrouter');
  const [messages, setMessages] = useState([welcome]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const bottom = useRef(null);
  async function refresh() {
    setLoading(true); setError('');
    try {
      const result = await api('/providers');
      setProviders(result.providers ?? []);
      setProvider(current => result.providers?.some(p => p.id === current && p.configured) ? current : result.providers?.find(p => p.configured)?.id ?? 'openrouter');
    } catch (e) { setError(e.message); setProviders([]); }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);
  const selected = providers.find(p => p.id === provider);
  async function send(e) {
    e.preventDefault();
    const content = input.trim();
    if (busy || !content) return;
    if (!selected?.configured) { setError('Provider belum dikonfigurasi. Aktifkan Ollama di backend/.env atau siapkan provider cloud, lalu klik Refresh status. Pesanmu tetap tersimpan di kolom chat.'); return; }
    const next = [...messages, { role: 'user', content }];
    setMessages(next); setInput(''); setBusy(true); setError('');
    try {
      const history = next.filter((m, i) => i !== 0).slice(-12).map(({role, content: text}) => ({role, content: text}));
      const out = await api('/chat', { method: 'POST', body: JSON.stringify({ provider, messages: history }) });
      setMessages(previous => [...previous, { role: 'assistant', content: out.text }]);
    } catch (e) {
      setError(`${e.message} Pesanmu tetap ada dan bisa dikirim ulang.`);
      setInput(content);
      setMessages(previous => previous.slice(0,-1));
    } finally { setBusy(false); }
  }
  return <main className="page-content ccfs-ai-page">
    <div className="page-title"><span className="eyebrow">PHASE 5.1 · FOUNDATION</span><h1>AI Assistant</h1><p>Chat melalui backend CCFS dengan provider yang bisa dipilih. Tidak ada akses otomatis ke data pribadimu.</p></div>
    <section className="panel ccfs-knowledge-visible" aria-label="AI Knowledge Access">
      <KnowledgeAccessPanel />
    </section>
    <div className="ccfs-ai-layout">
      <section className="panel ccfs-ai-main" aria-label="AI conversation">
        <div className="ccfs-ai-toolbar">
          <div className="ccfs-ai-toolbar-title"><Bot size={21}/><div><strong>CCFS AI Chat</strong><small>Riwayat sementara di tab ini</small></div></div>
          <button type="button" className="secondary-button" onClick={() => { setMessages([welcome]); setError(''); }} disabled={busy}><Trash2 size={15}/> New chat</button>
        </div>
        <div className="ccfs-ai-messages" aria-live="polite">
          {messages.map((message, index) => <div className={`ccfs-ai-message ${message.role}`} key={index}>
            <div className="ccfs-ai-avatar">{message.role === 'assistant' ? <Bot size={16}/> : 'You'}</div>
            <div className="ccfs-ai-bubble"><div className="ccfs-ai-role">{message.role === 'assistant' ? 'CCFS Assistant' : 'You'}</div>{message.role === 'assistant' ? <AiMessageRenderer content={message.content} /> : <p>{message.content}</p>}</div>
          </div>)}
          {busy && <div className="ccfs-ai-wait" role="status">Provider sedang memproses jawaban…</div>}
          <div ref={bottom}/>
        </div>
        {error && <div className="ccfs-ai-error" role="alert">{error}</div>}
        <form className="ccfs-ai-compose" onSubmit={send}>
          <textarea aria-label="AI prompt" rows={2} maxLength={4000} placeholder="Tulis pesan untuk AI di sini…" value={input} onChange={e=>setInput(e.target.value)} disabled={busy}/>
          <button type="submit" className="primary-button" disabled={busy || !input.trim()}><Send size={16}/> Send</button>
        </form>
      </section>
      <aside className="panel ccfs-ai-side">
        
        <div className="ccfs-ai-side-heading"><Server size={18}/><h2>AI Provider</h2></div>
        <label htmlFor="ccfs-ai-provider">Choose provider</label>
        <select id="ccfs-ai-provider" value={provider} onChange={e=>{setProvider(e.target.value);setMessages([welcome]);setError('');}} disabled={busy || loading}>
          {providers.length ? providers.map(p=><option key={p.id} value={p.id}>{p.label}{p.configured ? '' : ' · not configured'}</option>) : <option value="openrouter">Not connected</option>}
        </select>
        {!loading && !selected?.configured && <p className="ccfs-ai-setup" role="status">Provider belum aktif. Kamu tetap bisa mengetik, tetapi perlu mengaktifkan provider di backend sebelum mengirim pesan.</p>}
        <div className="ccfs-ai-provider-status"><span>{provider === 'ollama' ? <Server size={16}/> : <Cloud size={16}/>} {selected?.model || 'No model'}</span><strong>{loading ? 'Checking...' : selected?.configured ? 'Configured' : 'Unavailable'}</strong></div>
        <button type="button" className="secondary-button" onClick={refresh} disabled={busy || loading}><RefreshCw size={15}/> Refresh status</button>
        <div className="ccfs-ai-privacy"><ShieldCheck size={19}/><div><strong>Privacy controls</strong><p>Phase 5.1 mengirim hanya percakapan yang kamu tulis ke provider terpilih. Tasks, Notes, Knowledge Base, dan konfigurasi jaringan tidak dilampirkan otomatis.</p><p>Cloud provider memproses prompt di layanannya. Ollama lokal dapat dinonaktifkan; OpenRouter dan NVIDIA menggunakan API cloud.</p></div></div>
      </aside>
    </div>
  </main>;
}
