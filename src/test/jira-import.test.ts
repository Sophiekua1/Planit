import { describe, expect, it } from "vitest";
import { jiraTask, jiraText } from "@/lib/jira-import";

describe("Jira import", () => {
  it("imports a Jira task into the selected planner with its due date and priority", () => {
    const task = jiraTask({ id: "101", key: "WORK-7", summary: "Review client brief", description: "Check scope", dueDate: "2026-12-10", status: "In Progress", url: "https://example.atlassian.net/browse/WORK-7" }, "planner-1", "high");
    expect(task).toEqual({ planner_id: "planner-1", title: "Review client brief", notes: "Check scope\n\nJira: WORK-7 · In Progress\n\nhttps://example.atlassian.net/browse/WORK-7", due_date: "2026-12-10", priority: "high", completed: false, assignee_id: null });
  });

  it("reads nested Jira rich text including hard breaks", () => {
    expect(jiraText({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Review" }, { type: "hardBreak" }, { type: "text", text: "brief" }] }] })).toBe("Review\nbrief\n");
  });
});