// Phase 5.4.8. Pure, deterministic, read-only visualization model.
// Dates are compared as local-calendar YYYY-MM-DD keys; no historical activity is inferred.
const clean = (v, max = 100) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const dateKey = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(v + 'T00:00:00.000Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === v;
};
const completed = t => t?.done === true || t?.status === 'Done';
export function buildProductivityDashboard(tasks, today, limit = 5) {
  if (!Array.isArray(tasks)) throw new TypeError('Tasks must be an array');
  if (!dateKey(today)) throw new TypeError('Invalid calendar date');
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) throw new TypeError('Invalid project limit');
  const valid = tasks.filter(t => t && typeof t.id === 'string' && typeof t.title === 'string');
  const open = valid.filter(t => !completed(t));
  const done = valid.length - open.length;
  const inProgress = open.filter(t => t.status === 'In Progress').length;
  const overdue = open.filter(t => dateKey(t.deadline) && t.deadline < today).length;
  const noDeadline = open.filter(t => !dateKey(t.deadline)).length;
  const next7 = new Date(today + 'T00:00:00.000Z');
  next7.setUTCDate(next7.getUTCDate() + 7);
  const end = next7.toISOString().slice(0,10);
  const approaching = open.filter(t => dateKey(t.deadline) && t.deadline >= today && t.deadline <= end).length;
  const later = open.length - overdue - approaching - noDeadline;
  const projects = new Map();
  for (const task of valid) {
    const name = clean(task.project, 60) || 'Inbox / Tanpa project';
    if (!projects.has(name)) projects.set(name, { name, total: 0, completed: 0, active: 0, overdue: 0 });
    const row = projects.get(name);
    row.total += 1;
    if (completed(task)) row.completed += 1;
    else {
      row.active += 1;
      if (dateKey(task.deadline) && task.deadline < today) row.overdue += 1;
    }
  }
  const projectList = [...projects.values()]
    .sort((a, b) => b.active - a.active || b.total - a.total || a.name.localeCompare(b.name))
    .slice(0, limit).map(p => ({...p, rate: Math.round(p.completed * 100 / p.total)}));
  const messages = [];
  if (overdue) messages.push(`${overdue} tugas melewati deadline. Periksa tenggatnya terlebih dahulu.`);
  if (approaching) messages.push(`${approaching} tugas memiliki deadline dalam 7 hari, termasuk hari ini.`);
  if (noDeadline) messages.push(`${noDeadline} tugas aktif belum memiliki deadline; pertimbangkan meninjaunya.`);
  if (!open.length && valid.length) messages.push('Semua tugas tercatat selesai. Periksa kembali jika ada tugas baru.');
  if (!valid.length) messages.push('Belum ada data tugas untuk dianalisis.');
  return {
    today, total: valid.length, completed: done, open: open.length, inProgress, overdue,
    approaching, later, noDeadline,
    completionRate: valid.length ? Math.round(done * 100 / valid.length) : 0,
    projects: projectList, projectCount: projects.size, recommendations: messages.slice(0,3),
  };
}
