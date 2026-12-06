#!/usr/bin/env python3
"""Safe offline regression for both LF and CRLF variants of the current CCFS page."""
from pathlib import Path
import tempfile,sys,subprocess,importlib.util
SPEC=importlib.util.spec_from_file_location('install',Path(__file__).parent/'install.py')
M=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(M)

SOURCE='''import { useEffect, useRef, useState } from 'react';
import AiMessageRenderer from './components/AiMessageRenderer.jsx';
const BASE='/api/sync/ai';
async function api(path, options = {}) {
  const response = await fetch(BASE+path,options);
  const body=await response.json();
  if(!response.ok) {
    const err = new Error(body.error);
    err.status = response.status; throw err;
  }
  return body;
}
const isConfigured=(ps,id)=>true;
const makeTitle=content=>content;
export default function AIAssistantUnifiedPage({ tasks = [], setTasks, dataReady = false }) {
  const [messages,setMessages]=useState([]);
  const [input,setInput]=useState('');
  const [busy, setBusy] = useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [providers,setProviders]=useState([]);
  const [provider,setProvider]=useState('openrouter');
  const [current,setCurrent]=useState(null);
  const [sessions,setSessions]=useState([]);
  const [contextApproval,setContextApproval]=useState(null);
  const [contextReceipts,setContextReceipts]=useState({});
  async function storeSession(session, nextMessages, title, providerId){return session;}
  async function openSession(id) {
    const {conversation}=await api(`/conversations/${id}`);
    setCurrent(conversation); setMessages(conversation.messages);
      setInput(''); setContextApproval(null); setContextReceipts({});
  }
  function newChat(){
    setCurrent(null); setMessages([]); setInput(''); setContextApproval(null); setContextReceipts({}); setError(''); setNotice('');
  }
  async function send(event) {
    event.preventDefault();
    const content = input.trim();
    if (busy || !content) return;
    if (!isConfigured(providers, provider)) { setError('Provider ini belum dikonfigurasi. Periksa API key di backend/.env lalu klik Refresh status.'); return; }
    if (messages.length >= 98) { setError('Percakapan mencapai batas 100 pesan. Buat chat baru untuk melanjutkan.'); return; }
    setBusy(true); setError(''); setNotice('');
    const userMessage = { role: 'user', content };
    const draft = [...messages, userMessage];
    setMessages(draft); setInput('');
    try {
      let session = current;
      if (!session) {
        const created = await api('/conversations', { method: 'POST', body: JSON.stringify({ provider }) });
        session = created.conversation;
        setCurrent(session);
        setSessions(old => [session, ...old]);
      }
      const title = session.title === 'New conversation' ? makeTitle(content) : session.title;
      session = await storeSession(session, draft, title, provider);
      const recent = draft.slice(-12);
      const approvedContext = contextApproval?.query === content && contextApproval.items?.length > 0
        ? { consent: true, items: contextApproval.items } : undefined;
      const answer = await api('/chat', { method: 'POST', body: JSON.stringify({ provider, messages: recent, ...(approvedContext ? { context: approvedContext } : {}) }) });
      setContextApproval(null);
      const finished = [...draft, { role: 'assistant', content: answer.text }];
      setContextReceipts(prev => ({ ...prev, [finished.length - 1]: answer.contextSources ?? [] }));
      setMessages(finished);
      await storeSession(session, finished, title, provider);
    } catch(e) {
      setError(`${e.message} Jika penyimpanan gagal atau sesi berubah di browser lain, buka ulang percakapan sebelum mengirim kembali.`);
    } finally { setBusy(false); }
  }
  async function renameSession(session) {}
  async function deleteSession(session) { if (current?.id===session.id) {setContextReceipts({});} }
  async function changeProvider(id) {}
  return <main><div className="ccfs-ai-history-layout">
    <div>{error && <div className="ccfs-ai-error" role="alert">{error}</div>}{notice && <p>{notice}</p>}</div>
    <form onSubmit={send}><textarea value={input} onChange={e=>setInput(e.target.value)}/></form>
    <aside className="panel ccfs-ai-side"><div className="ccfs-ai-privacy">Example</div></aside>
  </div></main>;
}
'''

def run():
    for ending in ('LF','CRLF'):
        src=SOURCE.replace('\n','\r\n') if ending=='CRLF' else SOURCE
        with tempfile.TemporaryDirectory() as t:
            root=Path(t)
            page=root/M.PAGE
            page.parent.mkdir(parents=True)
            page.write_bytes(src.encode('utf-8'))
            (root/'package.json').write_text('{}')
            old=page.read_bytes()
            M.install(root,True)
            assert page.read_bytes()==old, 'check must not write'
            M.install(root)
            patched=page.read_bytes()
            assert patched!=old
            assert patched.count(M.MARK.encode())==1
            assert patched.count(b'<AiRecoveryNotice')==1
            assert (b'\r\r\n' not in patched)
            if ending=='CRLF': assert b'\r\n' in patched and b'\n' not in patched.replace(b'\r\n',b'')
            M.install(root,True)
            M.install(root)
            assert page.read_bytes()==patched, 'repeat changes file'
            # Assert preflight refuses modified code / conflicts, while leaving it unchanged.
            incompatible=old.replace(b'async function send(event)',b'async function transmit(event)')
            page.write_bytes(incompatible)
            try: M.install(root,True)
            except M.Blocked: pass
            else: raise AssertionError('changed send should fail')
            assert page.read_bytes()==incompatible
            print('SMOKE OK',ending)
    print('All smoke checks passed.')
if __name__=='__main__':run()
