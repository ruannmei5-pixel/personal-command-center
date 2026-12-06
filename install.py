#!/usr/bin/env python3
"""Phase 5.5.2: guarded, transactional patch to current CCFS AI page."""
import argparse
import datetime as dt
import os
from pathlib import Path
import shutil
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PAYLOAD = ROOT / 'payload'
PAGE = Path('src/features/ai/AIAssistantUnifiedPage.jsx')
FILES = [Path(x) for x in (
 'src/features/ai/aiErrorRecovery.mjs',
 'src/features/ai/components/AiRecoveryNotice.jsx',
 'src/features/ai/ai-recovery.css',
 'checks/ai.error-recovery.spec.mjs',
)]
MARK='CCFS_PHASE_5_5_2_ERROR_RECOVERY'
IMPORT="import AiMessageRenderer from './components/AiMessageRenderer.jsx';"
ERROR_UI='{error && <div className="ccfs-ai-error" role="alert">{error}</div>}'
CLASSIFY="import { sameMessages, canRetrySavedUser, classifyRecoveryError } from './aiErrorRecovery.mjs';"
NOTICE="import AiRecoveryNotice from './components/AiRecoveryNotice.jsx';"

class Blocked(Exception): pass

def once(source, string, what):
    count = source.count(string)
    if count != 1:
        raise Blocked(f'{what}: expected exactly one anchor; found {count}. No changes made.')

def transform(source):
    if MARK in source:
        for phrase in (CLASSIFY, NOTICE, '<AiRecoveryNotice', 'async function retryFailedAnswer', 'async function saveFailedAnswer'):
            once(source, phrase, 'Previously installed recovery')
        return source, True
    if 'AiRecoveryNotice' in source or 'aiErrorRecovery.mjs' in source:
        raise Blocked('Partial recovery installation detected. Refusing to overwrite.')
    eol = '\r\n' if '\r\n' in source else '\n'
    source = source.replace('\r\n', '\n')
    for phrase, name in [
        (IMPORT,'AI renderer import'), (ERROR_UI,'AI error panel'),
        ('  async function send(event) {','send function'),
        ('  async function renameSession(session) {','rename boundary'),
        ("    const draft = [...messages, userMessage];",'optimistic draft'),
        ("      const answer = await api('/chat'",'AI chat request'),
        ("      await storeSession(session, finished, title, provider);",'final answer persistence'),
        ("    } catch(e) {\n      setError(`${e.message} Jika penyimpanan gagal",'old failure handling'),
        ("    err.status = response.status; throw err;",'API error metadata'),
        ("  const [busy, setBusy] = useState(false);",'busy state'),
        ("      setInput(''); setContextApproval(null); setContextReceipts({});",'openSession reset'),
        ("    setCurrent(null); setMessages([]); setInput(''); setContextApproval(null); setContextReceipts({});",'newChat reset'),
    ]:
        once(source,phrase,name)
    a=source.index('  async function send(event) {')
    b=source.index('  async function renameSession(session) {')
    if a >= b: raise Blocked('Function order changed.')
    previous=source[a:b]
    if previous.count("setMessages(draft);")!=1 or previous.count("const approvedContext =")!=1 or previous.count("setMessages(finished);")!=1 or previous.count('await storeSession(')!=2:
        raise Blocked('Send flow has custom modifications. Manual review required.')
    # Source was normalized earlier for reliable Windows CRLF matching.
    def insert(anchor, replacement):
        nonlocal source
        once(source,anchor,'Patch target')
        source=source.replace(anchor,replacement,1)
    insert(IMPORT, IMPORT+'\n'+CLASSIFY+'\n'+NOTICE+'\nimport \'./ai-recovery.css\';')
    insert('    err.status = response.status; throw err;', '    err.status = response.status; err.code = body.code; throw err;')
    insert('  const [busy, setBusy] = useState(false);', '  const [busy, setBusy] = useState(false);\n  const [recovery, setRecovery] = useState(null); // '+MARK)
    insert("      setInput(''); setContextApproval(null); setContextReceipts({});", "      setInput(''); setContextApproval(null); setContextReceipts({});\n      const lastMessage = conversation.messages?.at(-1);\n      setRecovery(lastMessage?.role === 'user' ? { kind: 'retry', conversationId: conversation.id, content: lastMessage.content, provider: conversation.provider, approvedContext: null } : null);")
    insert('    setCurrent(null); setMessages([]); setInput(\'\'); setContextApproval(null); setContextReceipts({});', '    setCurrent(null); setMessages([]); setInput(\'\'); setContextApproval(null); setContextReceipts({}); setRecovery(null);')
    # add state reset for deletion (the currently selected session only). Nonessential but prevents stale recovery UI.
    src_start=source.index('  async function deleteSession(session) {')
    src_end=source.index('  async function changeProvider(id) {')
    sub=source[src_start:src_end]
    if 'setContextReceipts({});' in sub and 'setRecovery(null)' not in sub:
        sub=sub.replace('setContextReceipts({});', 'setContextReceipts({}); setRecovery(null);',1)
        source=source[:src_start]+sub+source[src_end:]
    a=source.index('  async function send(event) {')
    b=source.index('  async function renameSession(session) {')
    # Explicit state machine prevents accidental repetition of user messages when provider errors occur.
    new_send = '''  async function send(event) {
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

'''
    source=source[:a]+new_send+source[b:]
    insert(ERROR_UI, ERROR_UI+'\n        <AiRecoveryNotice recovery={recovery} disabled={busy || loading} onRetry={retryFailedAnswer} onSave={saveFailedAnswer} onVerify={verifySavedUser} />')
    if eol=='\r\n': source=source.replace('\n','\r\n')
    return source, False

def atomic_write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix='.ccfs-552-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f: f.write(data)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def preflight(project):
    page=project/PAGE
    if not (project/'package.json').is_file() or not page.is_file():
        raise Blocked('Project root or AI page not found.')
    if not all((PAYLOAD/p).is_file() for p in FILES):
        raise Blocked('Installer payload incomplete. Extract full ZIP first.')
    try: orig=page.read_bytes(); source=orig.decode('utf-8')
    except UnicodeDecodeError: raise Blocked('AI page is not UTF-8.') from None
    transformed,already=transform(source)
    for rel in FILES:
        dst=project/rel
        if dst.exists() and (not dst.is_file() or dst.read_bytes()!=(PAYLOAD/rel).read_bytes()):
            raise Blocked(f'Existing file differs: {rel}. No overwrite permitted.')
    return orig,transformed.encode('utf-8'),already

def install(project,check=False):
    orig,patched,already=preflight(project)
    if check:
        print('CHECK OK - no files modified' + (' (already installed)' if already else '')); return
    if already:
        print('ALREADY INSTALLED - no files modified'); return
    backup=project/'.ccfs-backups'/('ai-recovery-552-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup_page=backup/PAGE
    backup_page.parent.mkdir(parents=True,exist_ok=False)
    backup_page.write_bytes(orig)
    created=[]
    try:
        for rel in FILES:
            dst=project/rel
            if not dst.exists():
                atomic_write(dst,(PAYLOAD/rel).read_bytes()); created.append(dst)
        atomic_write(project/PAGE,patched)
    except Exception:
        atomic_write(project/PAGE,orig)
        for dst in reversed(created): dst.unlink(missing_ok=True)
        raise
    print('INSTALL OK - Phase 5.5.2 manual AI Error Recovery installed')
    print('BACKUP CODE:',backup)
    print('NEXT: node --test checks/ai.error-recovery.spec.mjs && npm run build && npm run lint')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description='CCFS Phase 5.5.2 safe installer')
    parser.add_argument('project');parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    try: install(Path(args.project).expanduser().resolve(),args.check)
    except Blocked as e: print('INSTALL BLOCKED:',e);sys.exit(2)
    except OSError as e: print('INSTALL ERROR:',e);sys.exit(3)
