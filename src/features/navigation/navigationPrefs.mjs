// CCFS Phase 6.3: UI-only navigation preferences. No backend, tasks, or sync writes.
export const FAVORITES_LIMIT = 6;
export const RECENTS_LIMIT = 5;
export const RECENTS_KEY = 'ccfs:nav:recent:63';
export function normalizeFavorites(raw, allowed) {
  const ids = new Set(Array.isArray(allowed) ? allowed : []);
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter(id => typeof id === 'string' && ids.has(id) && id !== 'Command Palette'))].slice(0,FAVORITES_LIMIT);
}
export function toggleFavorite(current, id, allowed) {
  const existing = normalizeFavorites(current, allowed);
  if (!allowed.includes(id) || id === 'Command Palette') return existing;
  return existing.includes(id) ? existing.filter(x => x !== id) : existing.length >= FAVORITES_LIMIT ? existing : [...existing,id];
}
export function recordRecent(current, id, allowed) {
  const valid = new Set(allowed);
  const old = Array.isArray(current) ? current.filter(x => typeof x === 'string' && valid.has(x) && x !== 'Command Palette') : [];
  if (!valid.has(id) || id === 'Command Palette') return [...new Set(old)].slice(0,RECENTS_LIMIT);
  return [id,...new Set(old.filter(x => x !== id))].slice(0,RECENTS_LIMIT);
}
export function readRecents(storage,allowed) {
  try {return recordRecent(JSON.parse(storage?.getItem(RECENTS_KEY) || '[]'), '',allowed);}catch {return [];}
}
export function saveRecents(storage,recents,allowed) {
  const items=recordRecent(recents,'',allowed);
  try {storage?.setItem(RECENTS_KEY,JSON.stringify(items));return true;}catch {return false;}
}
export function filterNavigation(items,query) {
  const q = String(query || '').trim().toLocaleLowerCase();
  return q ? items.filter(item => [item.id,item.label,item.group].some(part=>String(part||'').toLocaleLowerCase().includes(q))) : items;
}
