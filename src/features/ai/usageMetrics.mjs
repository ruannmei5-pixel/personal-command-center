// CCFS 5.5.3: per-tab, metadata-only AI request statistics.
// Never store prompts, responses, URLs, headers, or API keys.
export const USAGE_KEY = 'ccfs-ai-usage-v1';
const PROVIDERS = new Set(['openai', 'openrouter', 'nvidia', 'ollama']);
const MAX_ENTRIES = 500;

export function normalizeEntry(item) {
  if (!item || typeof item !== 'object') return null;
  const time = Number(item.time);
  const durationMs = Number(item.durationMs);
  if (!Number.isFinite(time) || time < 0 || !Number.isFinite(durationMs) || durationMs < 0 || durationMs > 600000) return null;
  if (typeof item.ok !== 'boolean') return null;
  return {
    time: Math.round(time),
    provider: PROVIDERS.has(item.provider) ? item.provider : 'unknown',
    ok: item.ok,
    durationMs: Math.round(durationMs),
    // status does not include arbitrary error messages or request contents
    status: Number.isInteger(item.status) && item.status >= 100 && item.status <= 599 ? item.status : null,
  };
}

export function sanitizeEntries(value) {
  return Array.isArray(value) ? value.slice(-MAX_ENTRIES).map(normalizeEntry).filter(Boolean) : [];
}

export function readUsage(storage) {
  try { return sanitizeEntries(JSON.parse(storage.getItem(USAGE_KEY) || '[]')); }
  catch { return []; }
}

export function appendUsage(storage, item) {
  const entry = normalizeEntry(item);
  if (!entry) return readUsage(storage);
  const entries = [...readUsage(storage), entry].slice(-MAX_ENTRIES);
  try { storage.setItem(USAGE_KEY, JSON.stringify(entries)); } catch { /* Stats never block chat. */ }
  return entries;
}

export function clearUsage(storage) {
  try { storage.removeItem(USAGE_KEY); } catch { /* Optional operation */ }
}

export function summarizeUsage(raw) {
  const data = sanitizeEntries(raw);
  const total = data.length;
  const succeeded = data.filter(entry => entry.ok).length;
  const failed = total - succeeded;
  const durations = data.filter(entry => entry.ok).map(entry => entry.durationMs);
  const averageMs = durations.length ? Math.round(durations.reduce((a,b) => a+b, 0) / durations.length) : null;
  const byProvider = [...PROVIDERS].map(provider => ({provider, total: data.filter(x => x.provider === provider).length, succeeded: data.filter(x => x.provider === provider && x.ok).length})).filter(x => x.total > 0);
  const latest = data.length ? data[data.length - 1] : null;
  return {total, succeeded, failed, rate: total ? Math.round(succeeded * 100 / total) : null, averageMs, byProvider, latest};
}
