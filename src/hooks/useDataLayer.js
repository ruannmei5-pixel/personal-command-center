import { useContext } from "react";
import { DataContext } from "../app/DataContext.js";

export function useDataLayer() {
  const value = useContext(DataContext);
  if (!value) throw new Error("useDataLayer must be used inside <DataProvider>");
  return value;
}
