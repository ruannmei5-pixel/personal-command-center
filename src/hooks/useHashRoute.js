import { useCallback, useEffect, useSyncExternalStore } from "react";
import { hashForRoute, resolveRoute, routeFromHash } from "../app/routes.js";

const subscribe = (onChange) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const getHash = () => window.location.hash;

// Current route from the URL hash. `fallbackId` (the start page setting) is used when the URL names no page.
export function useHashRoute(fallbackId) {
  const hash = useSyncExternalStore(subscribe, getHash, () => "");
  const route = resolveRoute(hash, fallbackId);

  // Write the resolved page into the URL without adding a history entry.
  useEffect(() => {
    if (!routeFromHash(window.location.hash)) {
      window.history.replaceState(null, "", hashForRoute(route.id));
    }
  }, [route.id, hash]);

  const navigate = useCallback((id) => {
    const next = hashForRoute(id);
    if (window.location.hash !== next) window.location.hash = next;
  }, []);

  return { route, navigate };
}
