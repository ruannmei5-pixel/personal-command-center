import { useCallback, useEffect, useState } from "react";
import { getPermission } from "../services/notifications";

// Reads the browser permission. It only asks when request() is called from a user action.
export function useNotificationPermission() {
  const [permission, setPermission] = useState(getPermission);

  useEffect(() => {
    const refresh = () => setPermission(getPermission());
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const request = useCallback(async () => {
    if (getPermission() !== "default") return;
    try {
      await Notification.requestPermission();
    } catch {
      /* the browser refused to show the prompt */
    }
    setPermission(getPermission());
  }, []);

  return [permission, request];
}
