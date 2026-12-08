import { describe, expect, it } from "vitest";
import { filterCombined, groupByPlanner } from "@/lib/combined";

const p = (category: string, name = category) => ({ name, emoji: "🪐", category, subcategory: "" });
const tasks = [
  { id: "1", completed: false, priority: "high", size: "small", assignee_id: "me", planner_id: "a", planners: p("work", "Client A") },
  { id: "2", completed: true, priority: "", size: "", assignee_id: null, planner_id: "b", planners: p("daily", "Home") },
  { id: "3", completed: false, priority: "high", size: "large", assignee_id: "me", planner_id: "c", planners: p("travel", "Tokyo") },
];
const all = { type: "work", priority: "", size: "", status: "all", mine: false };

describe("combined planner view", () => {
  it("keeps work and daily life separate and never shows travel", () => {
    expect(filterCombined(tasks, all).map((t) => t.id)).toEqual(["1"]);
    expect(filterCombined(tasks, { ...all, type: "daily" }).map((t) => t.id)).toEqual(["2"]);
    expect(filterCombined(tasks, { ...all, type: "travel" })).toEqual([]);
  });
  it("filters by planner type, category, status and assignee", () => {
    expect(filterCombined(tasks, { ...all, type: "daily" }).map((t) => t.id)).toEqual(["2"]);
    expect(filterCombined(tasks, { ...all, priority: "high" }).map((t) => t.id)).toEqual(["1"]);
    expect(filterCombined(tasks, { ...all, size: "large" }).map((t) => t.id)).toEqual([]);
    expect(filterCombined(tasks, { ...all, size: "small" }).map((t) => t.id)).toEqual(["1"]);
    expect(filterCombined(tasks, { ...all, type: "daily", status: "open" })).toEqual([]);
    expect(filterCombined(tasks, { ...all, mine: true }, "me").map((t) => t.id)).toEqual(["1"]);
  });
  it("groups tasks by the planner they came from", () => {
    expect(groupByPlanner(filterCombined(tasks, all)).map((g) => g.planner.name)).toEqual(["Client A"]);
  });
});