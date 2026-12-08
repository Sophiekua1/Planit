import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { activityQuery, currentUserId, friendsQuery, profileQuery } from "@/lib/planit-queries";
import { levelFor, unlockedStickers } from "@/lib/levels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/planit/LevelProgress";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/friends")({
  head: () => ({
    meta: [
      { title: "Friends — planit" },
      { name: "description", content: "Add friends, compare levels and cheer on their achievements." },
      { property: "og:title", content: "Friends — planit" },
      { property: "og:description", content: "Add friends, compare levels and cheer on their achievements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FriendsPage,
});

function timeAgo(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
}

function FriendsPage() {
  const { data: links = [] } = useQuery(friendsQuery);
  const { data: me } = useQuery(profileQuery);
  const { data: feed = [] } = useQuery(activityQuery);
  const qc = useQueryClient();
  const [username, setUsername] = useState("");
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["friends"] });
    void qc.invalidateQueries({ queryKey: ["activity"] });
  };

  const add = useMutation({
    mutationFn: async () => {
      const u = username.trim().replace(/^@/, "").toLowerCase();
      const meId = await currentUserId();
      // find_profile RPC returns only public card fields for an exact username (see migration 0001).
      const { data: rows, error } = await supabase.rpc("find_profile", { _username: u });
      if (error) throw error;
      const data = rows?.[0];
      if (!data) throw new Error(`No astronaut called @${u}`);
      if (data.id === meId) throw new Error("That's you! 😄");
      const ins = await supabase.from("friendships").insert({ requester_id: meId, addressee_id: data.id });
      if (ins.error) throw new Error(ins.error.code === "23505" ? "You're already friends or a request is waiting" : ins.error.message);
    },
    onSuccess: () => { setUsername(""); refresh(); toast.success("Friend request sent 💌"); },
    onError: (e) => toast.error(e.message),
  });
  const accept = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("friendships").update({ status: "accepted" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("New friend! 🤝"); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("friendships").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const friends = links.filter((l) => l.status === "accepted");
  const incoming = links.filter((l) => l.status === "pending" && l.incoming);
  const outgoing = links.filter((l) => l.status === "pending" && !l.incoming);
  const board = [
    ...(me ? [{ ...me, isMe: true, linkId: "" }] : []),
    ...friends.map((f) => ({ ...f.friend, isMe: false, linkId: f.id })),
  ].sort((a, b) => b.points - a.points);
  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="mt-4 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Friends 👽</h1>
          <p className="text-muted-foreground">Race your friends across the galaxy.</p>
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (username.trim()) add.mutate(); }}>
          <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="friend's username" aria-label="Friend's username" className="w-56" />
          <Button type="submit" disabled={add.isPending} className="rounded-full bg-gradient-primary"><UserPlus className="h-4 w-4" /> Add friend</Button>
        </form>
      </div>
      {me && <p className="text-sm text-muted-foreground">Your username is <span className="font-semibold text-foreground">@{me.username}</span> — share it so friends can add you.</p>}

      {incoming.length > 0 && (
        <section className="rounded-3xl bg-sun p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Friend requests 💌</h2>
          <ul className="mt-2 space-y-2">
            {incoming.map((r) => (
              <li key={r.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint text-xl">{r.friend.avatar}</span>
                <p className="truncate font-semibold">{r.friend.display_name || r.friend.username} <span className="font-normal text-muted-foreground">@{r.friend.username}</span></p>
                <div className="flex gap-1">
                  <Button size="sm" className="rounded-full" onClick={() => accept.mutate(r.id)}><Check className="h-4 w-4" /> Accept</Button>
                  <Button size="icon" variant="ghost" onClick={() => remove.mutate(r.id)} aria-label={`Decline ${r.friend.username}`}><X className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Leaderboard 🏆</h2>
          {board.length <= 1 && <p className="mt-1 text-sm text-muted-foreground">Add a friend to start a race!</p>}
          <ol className="mt-3 space-y-2">
            {board.map((p, i) => {
              const l = levelFor(p.points);
              return (
                <li key={p.id} className={cn("animate-pop grid grid-cols-[2rem_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-3", p.isMe ? "bg-accent" : "bg-muted")} style={{ animationDelay: `${i * 0.05}s` }}>
                  <span className="text-center font-display text-xl font-semibold">{medals[i] ?? i + 1}</span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-2xl">{p.avatar}</span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{p.isMe ? "You" : p.display_name || p.username}</p>
                    <p className="truncate text-xs text-muted-foreground">{l.current.emoji} {l.current.name} · {l.built}/{l.current.items.length} built · {unlockedStickers(p.tasks_completed).length} stickers</p>
                    <ProgressBar value={l.progress} className="mt-1 h-1.5" label={`${p.username} world progress`} />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-display text-lg font-semibold text-primary">{p.points}</span>
                    {!p.isMe && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => remove.mutate(p.linkId)} aria-label={`Remove friend ${p.username}`}><X className="h-3.5 w-3.5" /></Button>}
                  </div>
                </li>
              );
            })}
          </ol>
          {outgoing.length > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">
              Waiting on: {outgoing.map((o) => `@${o.friend.username}`).join(", ")}
            </p>
          )}
        </section>

        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Galaxy news 📡</h2>
          {feed.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Achievements from you and your friends will show up here.</p>
          ) : (
            <ul className="mt-3 space-y-2" aria-live="polite">
              {feed.map((a) => {
                const who = a.user_id === me?.id ? "You" : a.profiles?.display_name || a.profiles?.username || "A friend";
                const text = a.kind === "level" ? `travelled to ${a.detail}! 🚀` : `unlocked the ${a.detail} sticker ⭐`;
                return (
                  <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-2xl p-2 hover:bg-muted">
                    <span className={cn("flex h-9 w-9 items-center justify-center rounded-full text-lg", a.kind === "level" ? "bg-lilac" : "bg-sun")}>{a.profiles?.avatar ?? "🪐"}</span>
                    <div className="min-w-0">
                      <p className="text-sm"><span className="font-semibold">{who}</span> {text}</p>
                      <p className="text-xs text-muted-foreground">{timeAgo(a.created_at)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
