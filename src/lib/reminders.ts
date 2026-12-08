/** Automatic reminders: every open task is reminded on its due day (local date "YYYY-MM-DD"). */
export function dueToday<T extends { due_date: string | null }>(tasks: T[], today: string) {
  return tasks.filter((t) => t.due_date === today);
}
export function localDay(offset = 0, now = Date.now()) {
  const d = new Date(now + offset * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Team planners with overdue tasks: their crew garden is drooping (1–2 overdue) or wilting (3+, see PLANT_WITHER_EVERY). */
export function gardenAlerts<T extends { due_date: string | null; planner_id: string; planners: { name: string; emoji: string; mode?: string } | null }>(tasks: T[], today: string) {
  const by = new Map<string, { planner_id: string; name: string; emoji: string; overdue: number }>();
  for (const t of tasks) {
    if (t.planners?.mode !== "team" || !t.due_date || t.due_date >= today) continue;
    const a = by.get(t.planner_id) ?? { planner_id: t.planner_id, name: t.planners.name, emoji: t.planners.emoji, overdue: 0 };
    a.overdue++; by.set(t.planner_id, a);
  }
  return [...by.values()].map((a) => ({ ...a, wilting: a.overdue >= 3 }));
}
