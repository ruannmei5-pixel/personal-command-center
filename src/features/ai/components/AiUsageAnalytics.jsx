import { useEffect, useState } from 'react';
import { BarChart3, Trash2 } from 'lucide-react';
import { clearUsage, readUsage, summarizeUsage } from '../usageMetrics.mjs';
import '../ai-usage-analytics.css';

const LABELS = {ollama:'Ollama',openai:'OpenAI',openrouter:'OpenRouter',nvidia:'NVIDIA'};
const safeStorage = () => { try { return window.sessionStorage; } catch { return null; } };

export default function AiUsageAnalytics() {
  const [entries, setEntries] = useState(() => { const storage = safeStorage(); return storage ? readUsage(storage) : []; });
  useEffect(() => {
    // The API wrapper emits metadata only; never prompt or response content.
    const onUsage = () => {
      const storage = safeStorage();
      if (storage) setEntries(readUsage(storage));
    };
    window.addEventListener('ccfs:ai-usage-updated', onUsage);
    // Reload on mount: requests may have occurred while the Provider panel was closed.
    const storage = safeStorage();
    if (storage) setEntries(readUsage(storage));
    return () => window.removeEventListener('ccfs:ai-usage-updated', onUsage);
  }, []);
  const report = summarizeUsage(entries);
  function reset() {
    if (!window.confirm('Hapus statistik AI untuk tab browser ini? Chat History dan pesan tidak akan dihapus.')) return;
    const storage = safeStorage();
    if (storage) clearUsage(storage);
    setEntries([]);
  }
  return <details className="ccfs-ai-usage" aria-label="AI Usage Analytics">
    <summary><BarChart3 size={16}/><strong>AI Usage Analytics</strong><small>5.5.3 · sesi tab ini</small></summary>
    <div className="ccfs-ai-usage-content">
      <p>Statistik lokal untuk permintaan chat yang dilakukan <strong>setelah Phase 5.5.3 dipasang</strong> di tab ini. Tidak mencakup riwayat lama atau tab/perangkat lain.</p>
      <div className="ccfs-ai-usage-metrics">
        {[['Permintaan',report.total],['Berhasil',report.succeeded],['Gagal',report.failed],['Keberhasilan',report.rate === null ? '—' : `${report.rate}%`]].map(([label,value]) => <div key={label}><strong>{value}</strong><small>{label}</small></div>)}
      </div>
      <p><strong>Rata-rata respons berhasil:</strong> {report.averageMs === null ? 'Belum ada data' : `${(report.averageMs / 1000).toFixed(2)} detik`}.</p>
      {report.byProvider.length > 0 && <div className="ccfs-ai-usage-providers"><strong>Per provider</strong>{report.byProvider.map(p => <div key={p.provider}><span>{LABELS[p.provider] || p.provider}</span><span>{p.succeeded}/{p.total} berhasil</span></div>)}</div>}
      <p><strong>Token dan biaya:</strong> Belum tersedia. Endpoint chat saat ini tidak memberikan metadata penggunaan yang terverifikasi.</p>
      <p className="ccfs-ai-usage-note">Statistik ini menunjukkan hasil HTTP permintaan chat, bukan jaminan jawaban telah tersimpan di Chat History. Percobaan ulang dihitung sebagai permintaan baru. Data disimpan sementara dalam sessionStorage browser, dibatasi 500 entri, dan tidak berisi teks percakapan.</p>
      <button className="secondary-button" type="button" onClick={reset} disabled={!entries.length}><Trash2 size={14}/> Hapus statistik tab</button>
    </div>
  </details>;
}
