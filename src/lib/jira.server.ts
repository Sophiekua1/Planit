import { z } from "zod";
import { jiraText } from "@/lib/jira-import";
import type { JiraImportIssue } from "@/lib/jira-import";

export const redirectUri = () => process.env['JIRA_REDIRECT_URI'] || "https://id-preview--d1649b47-6e1d-4cbd-8c2f-2cb77def5e71.lovable.app/api/public/jira/callback";
export function jiraConfigured() { return Boolean(process.env['JIRA_CLIENT_ID'] && process.env['JIRA_CLIENT_SECRET'] && process.env['JIRA_TOKEN_ENCRYPTION_SECRET']); }
function env(name: string) { const value = process.env[name]; if (!value) throw new Error("Jira needs its Atlassian app details before connecting."); return value; }
export async function hash(value: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), (v) => v.toString(16).padStart(2, "0")).join("");
}
async function encryptionKey() {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(env("JIRA_TOKEN_ENCRYPTION_SECRET")));
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function encrypt(value: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(), new TextEncoder().encode(JSON.stringify(value))));
  return btoa(String.fromCharCode(...iv, ...ciphertext));
}
export async function decrypt(value: string): Promise<unknown> {
  const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await encryptionKey(), bytes.slice(12));
  return JSON.parse(new TextDecoder().decode(plaintext));
}
const tokenSchema = z.object({ access_token: z.string(), refresh_token: z.string().optional(), expires_in: z.number() });
const storedSchema = z.object({ access_token: z.string(), refresh_token: z.string().optional() });
async function tokenRequest(body: Record<string, string>) {
  const response = await fetch("https://auth.atlassian.com/oauth/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, client_id: env("JIRA_CLIENT_ID"), client_secret: env("JIRA_CLIENT_SECRET") }) });
  if (!response.ok) {
    // Token responses can contain credentials: never log or return their bodies.
    throw new Error(`Jira authorization failed (${response.status}). Please reconnect Jira.`);
  }
  return tokenSchema.parse(await response.json());
}
export async function exchangeCode(code: string) { return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri() }); }
export async function saveTokens(userId: string, tokens: z.infer<typeof tokenSchema>) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("jira_connections").upsert({ user_id: userId, tokens_ciphertext: await encrypt(tokens), expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(), updated_at: new Date().toISOString() });
  if (error) throw error;
}
export async function accessToken(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("jira_connections").select("tokens_ciphertext, expires_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Connect your Jira account first.");
  const stored = storedSchema.parse(await decrypt(data.tokens_ciphertext));
  if (Date.parse(data.expires_at) > Date.now() + 60_000) return stored.access_token;
  if (!stored.refresh_token) throw new Error("Your Jira access expired. Please reconnect Jira.");
  const refreshed = await tokenRequest({ grant_type: "refresh_token", refresh_token: stored.refresh_token });
  await saveTokens(userId, { ...refreshed, refresh_token: refreshed.refresh_token ?? stored.refresh_token });
  return refreshed.access_token;
}
export async function jiraRequest(token: string, path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`https://api.atlassian.com${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json" } });
  if (!response.ok) {
    const body = await response.text();
    console.error(`Jira request failed [${response.status}]: ${body}`);
    throw new Error(`Jira request failed (${response.status}): ${body}`);
  }
  return response.json();
}
export const sitesSchema = z.array(z.object({ id: z.string(), name: z.string(), url: z.string().url(), scopes: z.array(z.string()) }));
export async function sites(token: string) { return sitesSchema.parse(await jiraRequest(token, "/oauth/token/accessible-resources")).filter((site) => site.scopes.includes("read:jira-work")); }
const issueSchema = z.object({ id: z.string(), key: z.string(), fields: z.object({ summary: z.string(), description: z.unknown().optional(), duedate: z.string().nullable().optional(), status: z.object({ name: z.string() }) }) });
export const issuePageSchema = z.object({ issues: z.array(issueSchema), nextPageToken: z.string().optional() });
export const projectPageSchema = z.object({ values: z.array(z.object({ id: z.string(), key: z.string(), name: z.string() })), isLast: z.boolean().optional() });
export function mapIssue(raw: unknown, siteUrl: string): JiraImportIssue {
  const issue = issueSchema.parse(raw);
  return { id: issue.id, key: issue.key, summary: issue.fields.summary, description: jiraText(issue.fields.description).trim(), dueDate: issue.fields.duedate ?? null, status: issue.fields.status.name, url: `${siteUrl}/browse/${encodeURIComponent(issue.key)}` };
}