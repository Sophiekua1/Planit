export type JiraImportIssue = {
  id: string;
  key: string;
  summary: string;
  description: string;
  dueDate: string | null;
  status: string;
  url: string;
};

/** Rich text from Jira is flattened as text, never rendered as HTML. */
export function jiraText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const node = value as Record<string, unknown>;
  if (node['type'] === "hardBreak") return "\n";
  const text = typeof node['text'] === "string" ? node['text'] : "";
  const children = Array.isArray(node['content']) ? node['content'].map(jiraText).join("") : "";
  const breakAfter = ["paragraph", "heading", "listItem"].includes(String(node['type']));
  return text + children + (breakAfter ? "\n" : "");
}

export function jiraTask(issue: JiraImportIssue, plannerId: string, priority: string) {
  return {
    planner_id: plannerId,
    title: issue.summary,
    notes: [issue.description.trim(), `Jira: ${issue.key} · ${issue.status}`, issue.url].filter(Boolean).join("\n\n"),
    due_date: issue.dueDate,
    priority,
    completed: false,
    assignee_id: null,
  };
}