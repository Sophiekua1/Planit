import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { jiraTask } from "@/lib/jira-import";
import { PRIORITIES } from "@/lib/levels";

const selection = z.object({ siteId: z.string().uuid(), projectKey: z.string().regex(/^[A-Z][A-Z0-9_]*$/), pageToken: z.string().max(4096).optional(), mine: z.boolean() });

export const jiraStatus = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const api = await import("@/lib/jira.server");
  if (!api.jiraConfigured()) return { configured: false, connected: false, sites: [], error: "" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("jira_connections").select("user_id").eq("user_id", context.userId).maybeSingle();
  if (error) throw error;
  if (!data) return { configured: true, connected: false, sites: [], error: "" };
  try { return { configured: true, connected: true, sites: await api.sites(await api.accessToken(context.userId)), error: "" }; }
  catch (e) { return { configured: true, connected: false, sites: [], error: e instanceof Error ? e.message : "Please reconnect Jira." }; }
});

export const startJira = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((value: unknown) => z.object({ origin: z.string().url() }).parse(value)).handler(async ({ data, context }) => {
  const request = getRequest();
  if (!request || request.headers.get("origin") !== data.origin || new URL(data.origin).origin !== data.origin) throw new Error("Invalid connection origin.");
  const api = await import("@/lib/jira.server");
  if (!api.jiraConfigured()) throw new Error("Jira needs its Atlassian app details before connecting.");
  const state = crypto.randomUUID() + crypto.randomUUID();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("jira_oauth_states").delete().lt("expires_at", new Date().toISOString());
  const { error } = await supabaseAdmin.from("jira_oauth_states").insert({ state_hash: await api.hash(state), user_id: context.userId, target_origin: data.origin, expires_at: new Date(Date.now() + 10 * 60_000).toISOString() });
  if (error) throw error;
  const params = new URLSearchParams({ audience: "api.atlassian.com", client_id: process.env['JIRA_CLIENT_ID'] ?? "", scope: "read:jira-work offline_access", redirect_uri: api.redirectUri(), state, response_type: "code", prompt: "consent" });
  return { url: `https://auth.atlassian.com/authorize?${params}`, state, callbackOrigin: new URL(api.redirectUri()).origin };
});

export const finishJira = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((value: unknown) => z.object({ state: z.string().max(200), code: z.string().min(1).max(4096) }).parse(value)).handler(async ({ data, context }) => {
  const api = await import("@/lib/jira.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pending, error } = await supabaseAdmin.from("jira_oauth_states").delete().eq("state_hash", await api.hash(data.state)).eq("user_id", context.userId).gt("expires_at", new Date().toISOString()).select("user_id").maybeSingle();
  if (error) throw error;
  if (!pending) throw new Error("This Jira connection request expired or was already used. Please try again.");
  await api.saveTokens(context.userId, await api.exchangeCode(data.code));
  return { success: true };
});

export const disconnectJira = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("jira_connections").delete().eq("user_id", context.userId);
  if (error) throw error;
  return { success: true };
});

export const jiraProjects = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((value: unknown) => z.object({ siteId: z.string().uuid(), startAt: z.number().int().nonnegative().default(0) }).parse(value)).handler(async ({ data, context }) => {
  const api = await import("@/lib/jira.server");
  const token = await api.accessToken(context.userId);
  if (!(await api.sites(token)).some((site) => site.id === data.siteId)) throw new Error("This Jira site is not connected to your account.");
  const result = api.projectPageSchema.parse(await api.jiraRequest(token, `/ex/jira/${data.siteId}/rest/api/3/project/search?maxResults=50&startAt=${data.startAt}`));
  return { projects: result.values, more: result.isLast === false };
});

export const jiraIssues = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((value: unknown) => selection.parse(value)).handler(async ({ data, context }) => {
  const api = await import("@/lib/jira.server");
  const token = await api.accessToken(context.userId);
  const site = (await api.sites(token)).find((item) => item.id === data.siteId);
  if (!site) throw new Error("This Jira site is not connected to your account.");
  const page = api.issuePageSchema.parse(await api.jiraRequest(token, `/ex/jira/${data.siteId}/rest/api/3/search/jql`, { method: "POST", body: JSON.stringify({ jql: `project = "${data.projectKey}" AND statusCategory != Done${data.mine ? " AND assignee = currentUser()" : ""} ORDER BY updated DESC`, fields: ["summary", "description", "duedate", "status"], maxResults: 50, ...(data.pageToken ? { nextPageToken: data.pageToken } : {}) }) }));
  return { issues: page.issues.map((issue) => api.mapIssue(issue, site.url)), nextPageToken: page.nextPageToken ?? null };
});

export const importJira = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((value: unknown) => z.object({ plannerId: z.string().uuid(), siteId: z.string().uuid(), issueIds: z.array(z.string().regex(/^\d+$/)).min(1).max(50), priority: z.string().refine((v) => v === "" || PRIORITIES.some((p) => p.id === v)) }).parse(value)).handler(async ({ data, context }) => {
  const { data: planner, error: plannerError } = await context.supabase.from("planners").select("id").eq("id", data.plannerId).maybeSingle();
  if (plannerError) throw plannerError;
  if (!planner) throw new Error("You must be in this planner’s crew to import tasks.");
  const api = await import("@/lib/jira.server");
  const token = await api.accessToken(context.userId);
  const site = (await api.sites(token)).find((item) => item.id === data.siteId);
  if (!site) throw new Error("This Jira site is not connected to your account.");
  const ids = [...new Set(data.issueIds)];
  const page = api.issuePageSchema.parse(await api.jiraRequest(token, `/ex/jira/${data.siteId}/rest/api/3/search/jql`, { method: "POST", body: JSON.stringify({ jql: `id in (${ids.join(",")})`, fields: ["summary", "description", "duedate", "status"], maxResults: 50, reconcileIssues: ids.map(Number) }) }));
  const found = new Set(page.issues.map((issue) => issue.id));
  if (ids.some((id) => !found.has(id))) throw new Error("Some selected Jira issues are no longer accessible. Refresh and try again.");
  let imported = 0; let skipped = 0;
  for (const issue of page.issues) {
    const mapped = api.mapIssue(issue, site.url);
    const { error } = await context.supabase.from("tasks").insert({ ...jiraTask(mapped, data.plannerId, data.priority), created_by: context.userId, jira_site_id: site.id, jira_issue_id: mapped.id, jira_key: mapped.key, jira_url: mapped.url });
    if (error?.code === "23505") { skipped++; continue; }
    if (error) throw new Error(`${imported} tasks imported before an error: ${error.message}. Retry safely; existing imports are skipped.`);
    imported++;
  }
  return { imported, skipped };
});