import { useEffect, useState } from "react";
import { storageService } from "../services/storage/storageService";

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() =>
    storageService.read(key, initialValue)
  );

  useEffect(() => {
    storageService.write(key, value);
  }, [key, value]);

  return [value, setValue];
}