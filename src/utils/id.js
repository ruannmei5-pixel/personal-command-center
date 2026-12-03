// crypto.randomUUID() only exists in secure contexts (https or localhost).
// This falls back so the app still works when opened over http://LAN-IP.
export const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
