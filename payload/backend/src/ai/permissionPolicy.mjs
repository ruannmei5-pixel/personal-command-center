// Phase 5.4.1: permission settings only. Does NOT grant chat routes retrieval access.
export const KNOWLEDGE_SOURCES = Object.freeze(['tasks', 'notes', 'configs', 'topologies']);
export const DEFAULT_KNOWLEDGE_PERMISSIONS = Object.freeze(Object.fromEntries(KNOWLEDGE_SOURCES.map(k => [k, false])));
export function normalizeKnowledgePermissions(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid permissions payload');
  const keys = Object.keys(value);
  if (keys.length !== KNOWLEDGE_SOURCES.length || keys.some(k => !KNOWLEDGE_SOURCES.includes(k))) throw new Error('Invalid permissions fields');
  if (KNOWLEDGE_SOURCES.some(k => typeof value[k] !== 'boolean')) throw new Error('Permission flags must be boolean');
  return Object.fromEntries(KNOWLEDGE_SOURCES.map(k => [k, value[k]]));
}
