// Date and event-type helpers shared by the Dashboard and the Calendar page.

export const EVENT_TYPES = [
  { name: "Work", color: "#5969e8" },
  { name: "Study", color: "#269b72" },
  { name: "Personal", color: "#c59b45" },
  { name: "Important", color: "#e17b76" },
];

export const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function typeColor(name) {
  const found = EVENT_TYPES.find((type) => type.name === name);
  return found ? found.color : "#5969e8";
}

export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function byTime(a, b) {
  return (a.time || "99:99").localeCompare(b.time || "99:99");
}
