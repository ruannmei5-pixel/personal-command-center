import { useCallback } from "react";
import { useDataLayer } from "./useDataLayer.js";
import { useCollection } from "./useCollection.js";
import { initialTasks } from "../features/tasks/defaultTasks.js";
import { restoreWidgets } from "../features/dashboard/widgetModel.js";

const NO_ITEMS = [];

// The user's three collections, loaded through the repositories, plus one combined status for the UI.
export function useWorkspaceData() {
  const { layer } = useDataLayer();
  const tasks = useCollection(layer.repositories.tasks, initialTasks);
  const notes = useCollection(layer.repositories.notes, NO_ITEMS);
  const events = useCollection(layer.repositories.events, NO_ITEMS);
  const activity = useCollection(layer.repositories.activity, NO_ITEMS);
  const widgets = useCollection(layer.repositories.widgets, [restoreWidgets()]);

  const all = [tasks, notes, events, activity, widgets];
  const status = all.some((c) => c.status === "error") ? "error" : all.some((c) => c.status === "loading") ? "loading" : "ready";
  const error = all.find((c) => c.error)?.error ?? null;
  const saveError = all.find((c) => c.saveError)?.saveError ?? null;
  const persisted = all.every((c) => c.persisted);

  const { retry: retryTasks } = tasks;
  const { retry: retryNotes } = notes;
  const { retry: retryEvents } = events;
  const { retry: retryActivity } = activity;
  const { retry: retryWidgets } = widgets;
  const retry = useCallback(() => {
    retryTasks();
    retryNotes();
    retryEvents();
    retryActivity();
    retryWidgets();
  }, [retryTasks, retryNotes, retryEvents, retryActivity, retryWidgets]);

  return { tasks, notes, events, activity, widgets, status, error, saveError, persisted, retry };
}
