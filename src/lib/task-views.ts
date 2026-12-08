export const STATUSES = [
  { id: "todo", label: "To do", emoji: "🪐" },
  { id: "in_progress", label: "In progress", emoji: "🚀" },
  { id: "done", label: "Done", emoji: "🌟" },
] as const;
export type Status = (typeof STATUSES)[number]["id"];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Week view length: Work planners show Monday–Friday, Daily life and Travel show the full week. */
export function weekLength(plannerType: string): 5 | 7 {
  return plannerType === "work" ? 5 : 7;
}

/** Monday–Friday (or Monday–Sunday with length 7) of the week containing `day` (local "YYYY-MM-DD"), shifted by `offset` weeks. */
export function workweek(day: string, offset = 0, length: 5 | 7 = 5) {
  const d = new Date(day + "T00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return iso(x); });
}

/**
 * Where a task sits on the workweek: its card on the start day (or due day if no start),
 * with a trail running to the due day. Clipped to the visible week; null when outside it.
 */
export function weekSpan(t: { start_date: string | null; due_date: string | null }, days: string[]) {
  const start = t.start_date ?? t.due_date;
  const end = t.due_date && start && t.due_date >= start ? t.due_date : start;
  if (!start || !end) return null;
  const first = days[0]!, last = days[days.length - 1]!;
  if (end < first || start > last) return null;
  const from = start < first ? 0 : days.indexOf(start);
  const to = end > last ? days.length - 1 : days.indexOf(end);
  if (from < 0 || to < 0) return null;
  return { from, to, startsBefore: start < first, endsAfter: end > last };
}
/** Dropping a task on a week day moves its start there and shifts the due date by the same amount (keeps its length). */
export function rescheduleTo(t: { start_date: string | null; due_date: string | null }, day: string) {
  const anchor = t.start_date ?? t.due_date;
  if (!anchor) return { start_date: day, due_date: day };
  const shift = Math.round((new Date(day + "T00:00").getTime() - new Date(anchor + "T00:00").getTime()) / 86400000);
  const move = (d: string | null) => { if (!d) return null; const x = new Date(d + "T00:00"); x.setDate(x.getDate() + shift); return iso(x); };
  return { start_date: t.start_date ? day : null, due_date: move(t.due_date) };
}

/** Itinerary (Travel planners): a stop appears on every day from its start (or due) date to its due date. */
export function onDay(t: { start_date: string | null; due_date: string | null }, day: string) {
  const start = t.start_date ?? t.due_date;
  const end = t.due_date && start && t.due_date >= start ? t.due_date : start;
  return !!start && !!end && start <= day && day <= end;
}
