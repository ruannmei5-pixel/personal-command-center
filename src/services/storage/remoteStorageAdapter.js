// Placeholder for a future backend. Disabled on purpose and not wired into storageService.
// A real implementation will need an async interface (for example a write-through cache
// over localStorage), so the synchronous contract will be revisited at that point.
const notReady = () => {
  throw new Error("Remote storage is not implemented. No backend is configured.");
};

export const remoteStorageAdapter = {
  name: "remote",
  enabled: false,
  isAvailable: () => false,
  get: notReady,
  set: notReady,
  remove: notReady,
  keys: notReady,
};
