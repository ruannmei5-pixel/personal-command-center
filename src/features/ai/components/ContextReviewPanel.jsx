import { useState } from 'react';
import { Eye, ShieldCheck, X, ExternalLink } from 'lucide-react';
import '../context-viewer.css';

const ROUTES = { tasks: '#/tasks', notes: '#/notes', configs: '#/configuration-library', topologies: '#/network-topology' };
const LABELS = { tasks: 'Tasks & Projects', notes: 'Knowledge Base', configs: 'Configuration Library', topologies: 'Network Topology' };

// This is an in-page preview of the sources the user actively approved.
// Backend independently checks permissions and content hashes before dispatch.
export function ContextReviewPanel({ approval, query, onChange, provider }) {
  const [expanded, setExpanded] = useState(false);
  if (!approval?.items?.length || approval.query !== query.trim()) return null;
  const previews = approval.preview ?? [];
  function removeItem(item) {
    const items = approval.items.filter(x => !(x.collection === item.collection && x.recordId === item.recordId));
    const preview = previews.filter(x => !(x.collection === item.collection && x.recordId === item.recordId));
    onChange(items.length ? { ...approval, items, preview } : null);
  }
  return <section className="ccfs-context-review" aria-label="Review approved context">
    <div className="ccfs-context-review-head">
      <div><ShieldCheck size={17}/><strong>Review sebelum kirim</strong></div>
      <button className="secondary-button" type="button" onClick={() => setExpanded(v => !v)}><Eye size={14}/>{expanded ? 'Tutup detail' : 'Lihat detail'}</button>
    </div>
    <p>{approval.items.length} sumber disetujui untuk <strong>satu pesan</strong>. Cuplikan akan dikirim ke <strong>{provider}</strong> setelah kamu menekan Send. Tidak ada pengiriman saat hanya melakukan pencarian.</p>
    <div className="ccfs-context-review-list">
      {approval.items.map((item, index) => {
        const preview = previews.find(x => x.collection === item.collection && x.recordId === item.recordId);
        return <article key={`${item.collection}:${item.recordId}`}>
          <div className="ccfs-context-review-item"><span><strong>[Source {index + 1}] {preview?.title || item.recordId}</strong><small>{LABELS[item.collection] || item.collection} · ID {item.recordId}</small></span><button type="button" aria-label={`Remove source ${index + 1}`} title="Hapus sumber ini" onClick={() => removeItem(item)}><X size={16}/></button></div>
          {expanded && <><pre>{preview?.snippet || 'Preview unavailable. Return to search and approve again to inspect its content.'}</pre><a href={ROUTES[item.collection] || '#/ai-assistant'} title="Buka halaman koleksi sumber"><ExternalLink size={13}/> Buka halaman {LABELS[item.collection] || item.collection}</a></>}
        </article>;
      })}
    </div>
    <p className="ccfs-context-disclaimer">Periksa teks secara manual sebelum Send, khususnya konfigurasi yang mungkin mengandung informasi sensitif. Tombol buka sumber menuju halaman koleksi, belum menuju item tertentu.</p>
    <button type="button" className="secondary-button" onClick={() => onChange(null)}>Batalkan seluruh persetujuan</button>
  </section>;
}

// Source metadata returned by the server after validating the user's selection.
// It documents attachment to the model request, not whether the model used every item.
export function ContextSourceReceipt({ sources }) {
  const [open, setOpen] = useState(false);
  if (!Array.isArray(sources) || !sources.length) return null;
  return <div className="ccfs-source-receipt">
    <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}><ShieldCheck size={14}/> {sources.length} sumber dilampirkan ke AI <span>{open ? '▴' : '▾'}</span></button>
    {open && <div className="ccfs-source-receipt-list">{sources.map((source, index) => <div key={`${source.collection}:${source.recordId}`}><strong>[Source {index + 1}] {source.title}</strong><small>{LABELS[source.collection] || source.collection}</small><a href={ROUTES[source.collection] || '#/ai-assistant'}><ExternalLink size={12}/> Buka halaman sumber</a></div>)}<p>Label ini mengonfirmasi konteks dikirim bersama permintaan, bukan menjamin semua sumber dipakai dalam jawaban. Referensi ini hanya ditampilkan untuk respons di sesi halaman saat ini.</p></div>}
  </div>;
}
