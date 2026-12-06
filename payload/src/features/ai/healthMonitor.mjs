// Phase 5.5.1: read-only diagnostics for the existing authenticated /providers endpoint.
// A configured provider has NOT been proven reachable or able to complete a model request.
export const HEALTH_PROVIDER_IDS = Object.freeze(['ollama', 'openai', 'openrouter', 'nvidia']);

export function classifyHealthResponse(status, body, durationMs) {
  if (status === 401 || status === 403) return { state: 'auth', message: 'Sesi perlu login ulang.', providers: [], durationMs: null };
  if (status !== 200 || !Array.isArray(body?.providers)) return { state: 'error', message: `Respons backend tidak valid (HTTP ${status}).`, providers: [], durationMs: null };
  const found = new Map(body.providers.filter(x => x && typeof x.id === 'string').map(x => [x.id, x]));
  const providers = HEALTH_PROVIDER_IDS.map(id => {
    const item = found.get(id);
    return { id, label: typeof item?.label === 'string' ? item.label.slice(0,80) : id,
      configured: item?.configured === true,
      model: typeof item?.model === 'string' ? item.model.slice(0,120) : '' };
  });
  return { state: 'reachable', message: 'Endpoint backend merespons. Status provider eksternal belum diuji.', providers,
    durationMs: Number.isFinite(durationMs) ? Math.max(0, Math.round(durationMs)) : null };
}
export function classifyHealthFailure(error) {
  if (error?.name === 'AbortError' || error?.name === 'TimeoutError') return { state: 'error', message: 'Pemeriksaan backend melewati batas waktu (8 detik).', providers: [], durationMs: null };
  return { state: 'error', message: 'Tidak dapat menjangkau endpoint backend AI.', providers: [], durationMs: null };
}
