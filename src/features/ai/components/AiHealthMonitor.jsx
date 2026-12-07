import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, RefreshCw, WifiOff, ShieldCheck } from 'lucide-react';
import { classifyHealthFailure, classifyHealthResponse } from '../healthMonitor.mjs';
import '../ai-health-monitor.css';

const ENDPOINT = '/api/sync/ai/providers';

/** No chat requests, no provider API calls, and no secrets. Checks the authenticated CCFS backend only. */
export default function AiHealthMonitor() {
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const [auto, setAuto] = useState(false);
  const [checkedAt, setCheckedAt] = useState('');
  const inflight = useRef(null);
  const mounted = useRef(true);
  const run = useCallback(async () => {
    // Do not overlap checks or allow old results to overwrite a newer one.
    if (inflight.current) return;
    const controller = new AbortController();
    inflight.current = controller;
    setPending(true);
    const timeout = setTimeout(() => controller.abort(), 8000);
    const started = performance.now();
    try {
      const response = await fetch(ENDPOINT, {
        credentials: 'same-origin', cache: 'no-store',
        headers: { 'X-CCFS-Client': '1' }, signal: controller.signal,
      });
      // Non-200 responses are not assumed to be valid JSON.
      const body = response.ok ? await response.json().catch(() => null) : null;
      if (!mounted.current) return;
      setResult(classifyHealthResponse(response.status, body, performance.now() - started));
    } catch (error) {
      if (mounted.current) setResult(classifyHealthFailure(error));
    } finally {
      clearTimeout(timeout);
      if (inflight.current === controller) inflight.current = null;
      if (mounted.current) {
        setCheckedAt(new Date().toLocaleTimeString('id-ID'));
        setPending(false);
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; inflight.current?.abort(); };
  }, []);
  useEffect(() => {
    if (!auto) return undefined;
    run();
    const interval = setInterval(run, 60000);
    return () => clearInterval(interval);
  }, [auto, run]);

  return <details className="ccfs-ai-health" aria-label="AI Health Monitor">
    <summary className="ccfs-ai-health-title"><Activity size={16}/><strong>AI Health Monitor</strong><span>5.5.1 · buka detail</span></summary>
    <p className="ccfs-ai-health-help">Memeriksa backend CCFS dan konfigurasi provider. Tidak menghubungi layanan model AI atau memakai token.</p>
    <div className="ccfs-ai-health-actions">
      <button type="button" className="secondary-button" disabled={pending} onClick={run}><RefreshCw size={14}/>{pending?'Memeriksa…':'Periksa sekarang'}</button>
      <label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Ulangi tiap 60 detik</label>
    </div>
    {!result ? <p className="ccfs-ai-health-idle">Belum diperiksa. Klik Periksa sekarang.</p> : <>
      <div className={`ccfs-ai-health-status ${result.state}`} role="status">
        {result.state === 'reachable' ? <ShieldCheck size={15}/> : <WifiOff size={15}/>}
        <span>{result.state === 'reachable' ? 'Backend merespons' : result.state === 'auth' ? 'Login diperlukan' : 'Backend tidak terverifikasi'}</span>
      </div>
      <p className="ccfs-ai-health-meta">{result.message} {result.durationMs !== null && `· ${result.durationMs} ms`} {checkedAt && `· diperiksa ${checkedAt}`}</p>
      {result.state === 'reachable' && <ul className="ccfs-ai-health-providers">
        {result.providers.map(p=><li key={p.id}><span><strong>{p.label}</strong><small>{p.model || 'Model belum ditentukan'}</small></span><span className="ccfs-ai-health-provider-state">{p.configured?'Terkonfigurasi · koneksi belum diuji':'Belum dikonfigurasi'}</span></li>)}
      </ul>}
    </>}
    <p className="ccfs-ai-health-disclaimer">Status “terkonfigurasi” bukan jaminan API key valid, model tersedia, atau permintaan chat berhasil. Untuk menguji respons model diperlukan permintaan terpisah.</p>
  </details>; // CCFS_UX_EXPERIENCE_610
}
