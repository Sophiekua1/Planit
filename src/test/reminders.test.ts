import { describe, expect, it } from "vitest";
import { dueToday, gardenAlerts } from "@/lib/reminders";

describe("automatic due-day reminders", () => {
  it("reminds only tasks due today, with no manual reminder needed", () => {
    const tasks = [{ id: "a", due_date: "2026-12-07" }, { id: "b", due_date: "2026-12-08" }, { id: "c", due_date: null }];
    expect(dueToday(tasks, "2026-12-07").map((t) => t.id)).toEqual(["a"]);
  });
});

describe("garden alerts", () => {
  const team = { name: "Crew", emoji: "🚀", mode: "team" };
  it("pings only team planners with overdue tasks, wilting at 3+", () => {
    const tasks = [
      ...[1, 2, 3].map(() => ({ due_date: "2026-12-01", planner_id: "a", planners: team })),
      { due_date: "2026-12-01", planner_id: "b", planners: { ...team, mode: "solo" } },
      { due_date: "2026-12-09", planner_id: "c", planners: team },
      { due_date: "2026-12-02", planner_id: "d", planners: team },
    ];
    expect(gardenAlerts(tasks, "2026-12-08")).toEqual([
      { planner_id: "a", name: "Crew", emoji: "🚀", overdue: 3, wilting: true },
      { planner_id: "d", name: "Crew", emoji: "🚀", overdue: 1, wilting: false },
    ]);
  });
});
