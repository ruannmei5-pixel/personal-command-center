// CCFS 5.6.5 — pure, read-only local automation diagnostics. Never executes workflows.
import { normalizeRule } from './ruleBuilder.mjs';
import { normalizeSchedule, scheduleStatus, SCHEDULE_KEY } from './scheduleRules.mjs';
import { extractAuditEvents } from './automationAudit.mjs';
export const RULE_KEY = 'ccfs:auto:rules:562';

export function parseStoredCollection(raw, validator, maxItems = 15) {
  if (raw == null) return { items: [], total: 0, invalid: 0, duplicates: 0, error: null };
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { return { items: [], total: 0, invalid: 0, duplicates: 0, error: 'JSON tidak valid' }; }
  if (!Array.isArray(parsed)) return { items: [], total: 0, invalid: 0, duplicates: 0, error: 'Format bukan daftar' };
  // Never silently treat excessive data as an empty, healthy store.
  const seen = new Set(), items = [];
  let invalid = 0, duplicates = 0;
  for (const entry of parsed) {
    const clean = validator(entry);
    if (!clean) { invalid++; continue; }
    if (seen.has(clean.id)) { duplicates++; continue; }
    seen.add(clean.id);
    items.push(clean);
  }
  return { items: items.slice(0, maxItems), total: parsed.length,
    invalid: invalid + Math.max(0, items.length - maxItems), duplicates,
    error: parsed.length > maxItems ? `Melebihi batas ${maxItems} item` : null };
}

export function evaluateAutomationMonitor(rulesReport, schedulesReport, tasks = [], now = new Date()) {
  const validNow = now instanceof Date && Number.isFinite(now.getTime());
  if (!validNow) return { ready: false, issues: [], counts: {}, recentAudit: 0 };
  const rules = rulesReport?.items || [];
  const schedules = schedulesReport?.items || [];
  const ruleMap = new Map(rules.map(r => [r.id, r]));
  const issues = [];
  if (rulesReport?.error || rulesReport?.invalid || rulesReport?.duplicates)
    issues.push({ kind: 'rules-data', title: 'Konfigurasi Rule Builder perlu diperiksa', detail: 'Data aturan tidak seluruhnya valid. Jangan reset penyimpanan secara otomatis.', target: 'rules' });
  if (schedulesReport?.error || schedulesReport?.invalid || schedulesReport?.duplicates)
    issues.push({ kind: 'schedule-data', title: 'Konfigurasi jadwal perlu diperiksa', detail: 'Sebagian data jadwal tidak valid atau melewati batas. Simpan backup browser sebelum perbaikan manual.', target: 'schedule' });
  const counters = { total: schedules.length, due: 0, upcoming: 0, paused: 0, missing: 0, reviewed: 0 };
  const rows = schedules.map(s => {
    const rule = ruleMap.get(s.ruleId);
    const state = scheduleStatus(s, rule, now);
    if (state.status === 'due') counters.due++;
    else if (state.status === 'upcoming') counters.upcoming++;
    else if (state.status === 'paused') counters.paused++;
    else if (state.status === 'rule-missing') counters.missing++;
    if (s.lastReviewedSlot) counters.reviewed++;
    if (state.status === 'rule-missing') issues.push({kind:'missing-rule', id:s.id, title:'Jadwal tanpa aturan',detail:'Aturan tujuan sudah dihapus. Tinjau dan hapus jadwal yang tidak diperlukan lewat panel penjadwalan.', target:'schedule'});
    return {id:s.id, ruleName: rule?.name || 'Aturan tidak ditemukan', frequency:s.frequency, time:s.time, status:state.status, next:state.next, lastReviewed: s.lastReviewedSlot};
  });
  const recentAudit = extractAuditEvents(tasks).filter(e => Date.parse(e.at) <= now.getTime()).length;
  return {ready:true, issues, counts:counters, rows, recentAudit,
    storageHealthy: !issues.some(i => i.kind === 'rules-data' || i.kind === 'schedule-data')};
}

export function loadAutomationMonitor(storage, tasks = [], now = new Date()) {
  if (!storage || typeof storage.getItem !== 'function') return {ready:false,storageError:'Penyimpanan browser tidak tersedia.',issues:[],counts:{},recentAudit:0};
  try {
    const rulesRaw = storage.getItem(RULE_KEY);
    const schedulesRaw = storage.getItem(SCHEDULE_KEY);
    return evaluateAutomationMonitor(parseStoredCollection(rulesRaw,normalizeRule),parseStoredCollection(schedulesRaw,normalizeSchedule),tasks,now);
  } catch {
    return {ready:false,storageError:'Tidak dapat membaca pengaturan otomasi di browser.',issues:[],counts:{},recentAudit:0};
  }
}

// Export a metadata-only diagnostic report. Never include titles, task IDs, rules or storage contents.
export function diagnosticSnapshot(report, timestamp) {
  const safe = report && typeof report === 'object' ? report : {};
  return {phase:'5.6.5',generatedAt:timestamp,storageAvailable:safe.ready===true,
    scheduleCounts:{total:safe.counts?.total||0,due:safe.counts?.due||0,upcoming:safe.counts?.upcoming||0,paused:safe.counts?.paused||0,missing:safe.counts?.missing||0},
    issueTypes:[...new Set((safe.issues||[]).map(x=>x.kind))],
    taskHistoryEventsObserved:safe.recentAudit||0,
    note:'Hanya diagnostik browser, bukan bukti eksekusi workflow atau sinkronisasi server.'};
}
