import { useEffect, useRef } from "react";
import { TRACKED_DOMAINS, capActivity, diffCollection } from "./activityModel.js";

// Watch repository-backed workspace state. Skip initial hydration so imported/old
// records never appear as newly created actions. Tracker owns no duplicate data.
export default function ActivityTracker({ data }) {
  const previous = useRef({});
  const { activity, tasks, notes, events } = data;
  const ready = activity.status === "ready";
  const taskItems = tasks.items;
  const noteItems = notes.items;
  const eventItems = events.items;
  const taskReady = tasks.status === "ready";
  const noteReady = notes.status === "ready";
  const eventReady = events.status === "ready";
  const setActivity = activity.setItems;

  useEffect(() => {
    if (!ready) return;
    const sources = {
      tasks: { items: taskItems, ready: taskReady },
      notes: { items: noteItems, ready: noteReady },
      events: { items: eventItems, ready: eventReady },
    };
    const changes = [];
    for (const domain of TRACKED_DOMAINS) {
      const source = sources[domain];
      if (!source.ready) {
        delete previous.current[domain];
        continue;
      }
      const snapshot = structuredClone(source.items);
      const old = previous.current[domain];
      if (old) changes.push(...diffCollection(domain, old, snapshot));
      previous.current[domain] = snapshot;
    }
    if (changes.length) setActivity((current) => capActivity([...current, ...changes]));
  }, [ready, taskItems, noteItems, eventItems, taskReady, noteReady, eventReady, setActivity]);
  return null;
}
