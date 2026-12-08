import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/planit-queries";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback — planit" },
      { name: "description", content: "Suggest improvements to planit and upvote your favourite ideas." },
      { property: "og:title", content: "Feedback — planit" },
      { property: "og:description", content: "Suggest improvements to planit and upvote your favourite ideas." },
    ],
  }),
  component: FeedbackPage,
});

function FeedbackPage() {
  const qc = useQueryClient();
  const { data: me } = useQuery(profileQuery);
  const [body, setBody] = useState("");
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["suggestions"],
    queryFn: async () => {
      // Only the avatar is selected: usernames stay hidden on this page.
      // suggestions has no foreign key to profiles, so avatars are fetched in a second query
      // (an embedded profiles(...) select failed and left the list empty after posting).
      const { data, error } = await supabase.from("suggestions").select("id, body, created_at, user_id, suggestion_votes(user_id)");
      if (error) throw error;
      const ids = [...new Set(data.map((s) => s.user_id))];
      // RLS returns only profiles the viewer may see; others fall back to the default planet.
      const { data: profs } = ids.length ? await supabase.from("profiles").select("id, avatar").in("id", ids) : { data: [] };
      const avatarOf = new Map((profs ?? []).map((p) => [p.id, p.avatar]));
      return data.map((s) => ({ ...s, profiles: { avatar: avatarOf.get(s.user_id) ?? null }, votes: s.suggestion_votes.length })).sort((a, b) => b.votes - a.votes || b.created_at.localeCompare(a.created_at));
    },
  });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["suggestions"] });
  const post = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("suggestions").insert({ body: body.trim() }); if (error) throw error; },
    onSuccess: () => { setBody(""); refresh(); toast.success("Idea launched! 🚀"); },
    onError: (e) => toast.error(e.message),
  });
  const vote = useMutation({
    mutationFn: async ({ id, voted }: { id: string; voted: boolean }) => {
      const { error } = voted
        ? await supabase.from("suggestion_votes").delete().eq("suggestion_id", id).eq("user_id", me!.id)
        : await supabase.from("suggestion_votes").insert({ suggestion_id: id });
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("suggestions").delete().eq("id", id); if (error) throw error; },
    onSuccess: refresh,
  });

  return (
    <div className="mx-auto mt-4 max-w-2xl">
      <h1 className="text-3xl font-semibold">💌 Feedback</h1>
      <p className="text-muted-foreground">Suggest ways to make planit better and upvote the ideas you love.</p>
      <form className="mt-5 space-y-2 rounded-3xl bg-card p-4 shadow-soft" onSubmit={(e) => { e.preventDefault(); if (body.trim().length >= 3) post.mutate(); }}>
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="I wish planit could…" aria-label="Your suggestion" />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{body.length}/500</span>
          <Button type="submit" className="rounded-full" disabled={post.isPending || body.trim().length < 3}>Send idea 🚀</Button>
        </div>
      </form>
      <ul className="mt-6 space-y-3">
        {isLoading && <p className="text-center text-muted-foreground">Loading ideas…</p>}
        {!isLoading && items.length === 0 && <p className="text-center text-muted-foreground">No ideas yet — be the first! ✨</p>}
        {items.map((s) => {
          const voted = s.suggestion_votes.some((v) => v.user_id === me?.id);
          return (
            <li key={s.id} className="animate-pop grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-2xl bg-card p-3 shadow-soft">
              <button type="button" onClick={() => vote.mutate({ id: s.id, voted })} aria-pressed={voted} aria-label={voted ? "Remove upvote" : "Upvote"} className={cn("flex w-11 flex-col items-center rounded-xl py-1 text-sm font-bold transition-colors", voted ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-mint")}>
                <ChevronUp className="h-4 w-4" />{s.votes}
              </button>
              <p className="whitespace-pre-wrap break-words pt-1 text-sm">{s.body}</p>
              <div className="flex items-center gap-1">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky text-lg" aria-label="Posted by a planit astronaut">{s.profiles?.avatar ?? "🪐"}</span>
                {s.user_id === me?.id && <button type="button" onClick={() => del.mutate(s.id)} aria-label="Delete my suggestion" className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
