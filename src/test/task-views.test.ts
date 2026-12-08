import { describe, expect, it } from "vitest";
import { weekSpan, workweek, weekLength, rescheduleTo, onDay } from "@/lib/task-views";

const week = workweek("2026-12-09"); // a Wednesday
describe("workweek gantt", () => {
  it("shows Monday to Friday", () => {
    expect(week).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"]);
    expect(workweek("2026-12-09", 1)[0]).toBe("2026-12-14");
  });
  it("puts the card on the start day with a trail to the due day", () => {
    expect(weekSpan({ start_date: "2026-12-08", due_date: "2026-12-10" }, week)).toEqual({ from: 1, to: 3, startsBefore: false, endsAfter: false });
  });
  it("uses the due day alone when there is no start date", () => {
    expect(weekSpan({ start_date: null, due_date: "2026-12-11" }, week)).toMatchObject({ from: 4, to: 4 });
  });
  it("clips tasks spanning beyond the week and hides tasks outside it", () => {
    expect(weekSpan({ start_date: "2026-12-01", due_date: "2026-12-20" }, week)).toEqual({ from: 0, to: 4, startsBefore: true, endsAfter: true });
    expect(weekSpan({ start_date: "2026-12-14", due_date: "2026-12-15" }, week)).toBeNull();
    expect(weekSpan({ start_date: null, due_date: null }, week)).toBeNull();
  });
});
describe("weekLength", () => {
  it("shows only weekdays for work and the full week for daily life and travel", () => {
    expect(weekLength("work")).toBe(5);
    expect(weekLength("daily")).toBe(7);
    expect(weekLength("travel")).toBe(7);
    expect(workweek("2026-12-09", 0, 7)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"]);
  });
});

describe("rescheduleTo", () => {
  it("moves the start to the dropped day and keeps the task's length", () => {
    expect(rescheduleTo({ start_date: "2026-12-08", due_date: "2026-12-10" }, "2026-12-11")).toEqual({ start_date: "2026-12-11", due_date: "2026-12-13" });
  });
  it("moves a due-only task to the dropped day", () => {
    expect(rescheduleTo({ start_date: null, due_date: "2026-12-11" }, "2026-12-07")).toEqual({ start_date: null, due_date: "2026-12-07" });
  });
});

describe("itinerary days", () => {
  it("shows a stop on each day of its trip and nowhere else", () => {
    const t = { start_date: "2026-12-08", due_date: "2026-12-10" };
    expect(["2026-12-07", "2026-12-08", "2026-12-10", "2026-12-11"].map((d) => onDay(t, d))).toEqual([false, true, true, false]);
    expect(onDay({ start_date: null, due_date: null }, "2026-12-08")).toBe(false);
  });
});
