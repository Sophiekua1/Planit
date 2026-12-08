import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo, Moon, Planet, Stars } from "@/components/planit/Space";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — planit" },
      { name: "description", content: "Sign in or create your planit account." },
      { property: "og:title", content: "Sign in — planit" },
      { property: "og:description", content: "Sign in or create your planit account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "up") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/planners", data: { username, display_name: username } },
        });
        if (error) throw error;
        setSent(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        void navigate({ to: "/planners" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  /** Google sign-in via Lovable Cloud's managed OAuth; returns to the home page, then the user continues to /planners. */
  async function google() {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) { toast.error("Google sign-in didn't work. Please try again."); return; }
    if (result.redirected) return; // browser is leaving for Google
    void navigate({ to: "/planners" }); // session already set (preview popup flow)
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4">
      <Stars />
      <Planet className="absolute left-[8%] top-[12%] hidden h-32 w-32 md:block" />
      <Moon className="absolute bottom-[14%] right-[10%] h-20 w-20" />
      <div className="animate-pop relative z-10 w-full max-w-sm rounded-3xl bg-card p-8 shadow-soft">
        <div className="mb-6 text-center"><Logo /></div>
        {sent ? (
          <div className="text-center">
            <p className="text-4xl">📬</p>
            <h1 className="mt-2 text-xl font-semibold">Check your inbox</h1>
            <p className="mt-2 text-sm text-muted-foreground">Tap the link we sent to {email} to launch your account.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <h1 className="text-center text-xl font-semibold">{mode === "in" ? "Welcome back, astronaut" : "Join the crew"}</h1>
            {mode === "up" && (
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input id="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="stargazer" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy} className="w-full rounded-full bg-gradient-primary">
              {mode === "in" ? "Sign in 🚀" : "Create account ✨"}
            </Button>
            {/* Google button follows Google's light-theme branding (see google-sign-in-button guidance) */}
            <button type="button" onClick={google} className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-white px-3 py-2 text-sm font-medium text-[#1F1F1F]">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </button>
            <button type="button" className="w-full text-sm text-muted-foreground hover:text-primary" onClick={() => setMode(mode === "in" ? "up" : "in")}>
              {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
