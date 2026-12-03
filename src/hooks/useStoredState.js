import { useCallback, useEffect, useMemo, useState } from "react";
import { storageService } from "../services/storage/storageService";

// Persisted preference object. `sanitize` repairs anything read from storage or passed to update().
// update(patch) shallow-merges; for nested objects pass the whole nested value.
export function useStoredState(key, sanitize) {
  const [value, setValue] = useState(() => sanitize(storageService.read(key, null)));

  useEffect(() => {
    storageService.write(key, value);
  }, [key, value]);

  const update = useCallback(
    (patch) => setValue((prev) => sanitize(typeof patch === "function" ? patch(prev) : { ...prev, ...patch })),
    [sanitize]
  );
  const reset = useCallback(() => setValue(sanitize(null)), [sanitize]);

  return useMemo(() => ({ value, update, reset }), [value, update, reset]);
}
