import { useEffect, useState } from "react";
import { DataContext } from "./DataContext.js";
import LoadingState from "../components/feedback/LoadingState.jsx";
import { BACKENDS, createLocalDataLayer, getBackendPreference, initDataLayer } from "../services/storage/dataLayer.js";

// Makes the data layer (repositories) available to the app.
// With the default LocalStorage backend it is ready on the first render. Only a configured IndexedDB backend
// has to be opened asynchronously, and then a loading state is shown meanwhile.
export default function DataProvider({ children }) {
  const [state, setState] = useState(() =>
    getBackendPreference() === BACKENDS.local
      ? { layer: createLocalDataLayer(), backend: BACKENDS.local, fallbackReason: null }
      : null
  );

  useEffect(() => {
    if (state) return undefined;
    let cancelled = false;
    initDataLayer().then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, [state]);

  if (!state) return <LoadingState label="Membuka penyimpanan…" />;
  return <DataContext.Provider value={state}>{children}</DataContext.Provider>;
}
