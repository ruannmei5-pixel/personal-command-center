import { createContext } from "react";

// Value: { layer, backend, fallbackReason } (see services/storage/dataLayer.js)
export const DataContext = createContext(null);
