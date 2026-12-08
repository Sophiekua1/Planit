import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/jira/callback")({
  server: { handlers: { GET: async ({ request }) => {
    const url = new URL(request.url);
    const state = url.searchParams.get("state");
    if (!state || state.length > 200) return new Response("Invalid Jira connection request.", { status: 400 });
    const { hash } = await import("@/lib/jira.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A valid unguessable state is required; the authenticated opener redeems it.
    const { data, error } = await supabaseAdmin.from("jira_oauth_states").select("target_origin").eq("state_hash", await hash(state)).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (error || !data) return new Response("This Jira connection request expired. Close this window and try again.", { status: 400 });
    const nonce = crypto.randomUUID();
    const result = JSON.stringify({ type: "planit-jira-oauth", state, code: url.searchParams.get("code"), error: url.searchParams.has("error") ? "Jira access was not granted. Please try again." : null }).replace(/</g, "\\u003c");
    const origin = JSON.stringify(data.target_origin).replace(/</g, "\\u003c");
    return new Response(`<!doctype html><html><head><title>Connect Jira — planit</title><meta name="referrer" content="no-referrer"></head><body><p>Returning to planit… You can close this window.</p><script nonce="${nonce}">if(window.opener){window.opener.postMessage(${result},${origin});}window.close();</script></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'` } });
  } } },
});