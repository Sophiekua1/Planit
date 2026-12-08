export const COMBINED_TYPES = ["work", "daily"] as const;
export type CombinedType = (typeof COMBINED_TYPES)[number];

type Planner = { name: string; emoji: string; category: string; subcategory: string };
export type CombinedTask = { id: string; completed: boolean; priority: string; size: string; assignee_id: string | null; planner_id: string; planners: Planner | null };
export type CombinedFilters = { type: string; priority: string; size: string; status: string; mine: boolean };

/** Overview: one planner type at a time (Work or Daily life, never mixed), never Travel. */
export function filterCombined<T extends CombinedTask>(tasks: T[], f: CombinedFilters, me?: string) {
  return tasks.filter((t) => {
    const cat = t.planners?.category;
    if (!cat || !(COMBINED_TYPES as readonly string[]).includes(cat)) return false;
    if (cat !== f.type) return false;
    if (f.priority && t.priority !== f.priority) return false;
    if (f.size && t.size !== f.size) return false;
    if (f.status === "open" && t.completed) return false;
    if (f.status === "done" && !t.completed) return false;
    if (f.mine && t.assignee_id !== me) return false;
    return true;
  });
}

export function groupByPlanner<T extends CombinedTask>(tasks: T[]) {
  const groups = new Map<string, { planner: Planner; tasks: T[] }>();
  for (const t of tasks) {
    if (!t.planners) continue;
    const g = groups.get(t.planner_id) ?? { planner: t.planners, tasks: [] };
    g.tasks.push(t);
    groups.set(t.planner_id, g);
  }
  return [...groups.entries()].map(([id, g]) => ({ id, ...g }));
}