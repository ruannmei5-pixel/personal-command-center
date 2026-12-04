import { useCallback } from "react";
import { useDataLayer } from "./useDataLayer.js";
import { useCollection } from "./useCollection.js";
import { initialTasks } from "../features/tasks/defaultTasks.js";

const NO_ITEMS = [];

// The user's three collections, loaded through the repositories, plus one combined status for the UI.
export function useWorkspaceData() {
  const { layer } = useDataLayer();
  const tasks = useCollection(layer.repositories.tasks, initialTasks);
  const notes = useCollection(layer.repositories.notes, NO_ITEMS);
  const events = useCollection(layer.repositories.events, NO_ITEMS);

  const all = [tasks, notes, events];
  const status = all.some((c) => c.status === "error") ? "error" : all.some((c) => c.status === "loading") ? "loading" : "ready";
  const error = all.find((c) => c.error)?.error ?? null;
  const saveError = all.find((c) => c.saveError)?.saveError ?? null;
  const persisted = all.every((c) => c.persisted);

  const { retry: retryTasks } = tasks;
  const { retry: retryNotes } = notes;
  const { retry: retryEvents } = events;
  const retry = useCallback(() => {
    retryTasks();
    retryNotes();
    retryEvents();
  }, [retryTasks, retryNotes, retryEvents]);

  return { tasks, notes, events, status, error, saveError, persisted, retry };
}
