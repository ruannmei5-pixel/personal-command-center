import { useCallback, useEffect, useRef, useState } from "react";

// Loads one collection from its repository (async) and keeps it saved.
//
//   const { items, setItems, status, error, saveError, persisted, retry } = useCollection(repo, defaults)
//
// * status: "loading" | "ready" | "error". Nothing is ever written while loading or after a failed load, so a
//   read problem can never overwrite stored data.
// * `defaults` are used only when nothing was ever stored (exists=false); they are saved once, like before.
// * setItems accepts a value or an updater function, exactly like a React state setter.
// * Saves run one after another (a queue), so a slow write can never land after a newer one.
// * persisted=false means the browser refused to store the data (blocked/full): it only lives in memory.
export function useCollection(repository, defaults) {
  const [state, setState] = useState({ status: "loading", items: [], error: null, saveError: null, persisted: true });
  const [attempt, setAttempt] = useState(0);
  const lastSaved = useRef(null); // the items array already in storage (skips re-saving what was just loaded)
  const queue = useRef(Promise.resolve());
  const defaultsRef = useRef(defaults);

  useEffect(() => {
    let cancelled = false;
    setState((s) => (s.status === "ready" ? s : { ...s, status: "loading", error: null }));
    repository
      .load()
      .then(({ items, exists }) => {
        if (cancelled) return;
        lastSaved.current = exists ? items : null; // nothing stored yet -> defaults get saved once below
        setState({ status: "ready", items: exists ? items : defaultsRef.current, error: null, saveError: null, persisted: true });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: "error", items: [], error, saveError: null, persisted: true });
      });
    return () => {
      cancelled = true;
    };
  }, [repository, attempt]);

  useEffect(() => {
    if (state.status !== "ready" || state.items === lastSaved.current) return;
    const items = state.items;
    lastSaved.current = items;
    queue.current = queue.current
      .then(() => repository.replaceAll(items))
      .then(
        (result) => setState((s) => ({ ...s, persisted: result?.persisted !== false, saveError: null })),
        (saveError) => setState((s) => ({ ...s, persisted: false, saveError }))
      );
  }, [state.status, state.items, repository]);

  const setItems = useCallback((updater) => {
    setState((s) =>
      s.status !== "ready" ? s : { ...s, items: typeof updater === "function" ? updater(s.items) : updater }
    );
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { items: state.items, setItems, status: state.status, error: state.error, saveError: state.saveError, persisted: state.persisted, retry };
}
