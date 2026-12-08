import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { plannersQuery, plantsGrownQuery, profileQuery } from "@/lib/planit-queries";
import { levelFor, plantType, unlockedPlantStickers, unlockedStickers, PLANT_STAGES } from "@/lib/levels";
import { LevelSummary } from "@/components/planit/LevelProgress";
import { JourneyMap } from "@/components/planit/Journey";
import { MyAvatar } from "@/components/planit/AvatarBadge";
import { Closet } from "@/components/planit/Closet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My profile — planit" },
      { name: "description", content: "Your planit profile, level and stickers." },
      { property: "og:title", content: "My profile — planit" },
      { property: "og:description", content: "Your planit profile, level and stickers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

const AVATARS = ["🪐", "🚀", "👩‍🚀", "👨‍🚀", "👽", "🌙", "⭐", "☄️", "🛸", "🌍", "🐱", "🐻"];

function ProfilePage() {
  const { data: p } = useQuery(profileQuery);
  const { data: planners = [] } = useQuery(plannersQuery);
  const qc = useQueryClient();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("🪐");

  useEffect(() => {
    if (!p) return;
    setDisplayName(p.display_name);
    setUsername(p.username);
    setAvatar(p.avatar);
  }, [p]);

  const save = useMutation({
    mutationFn: async () => {
      if (!p) return;
      const clean = username.trim().replace(/^@/, "").toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(clean)) throw new Error("Usernames are 3–20 letters, numbers or _");
      const { error } = await supabase.from("profiles").update({ display_name: displayName.trim(), username: clean, avatar }).eq("id", p.id);
      if (error) throw new Error(error.code === "23505" ? "That username is taken" : error.message);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["members"] });
      toast.success("Profile saved ✨");
    },
    onError: (e) => toast.error(e.message),
  });

  const points = p?.points ?? 0;
  const done = p?.tasks_completed ?? 0;
  const lvl = levelFor(points);
  const { data: plants = [] } = useQuery(plantsGrownQuery);
  const stickers = [...unlockedStickers(done), ...unlockedPlantStickers(plants)];
  const shared = planners.filter((pl) => (pl.planner_members[0]?.count ?? 1) > 1).length;

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <section className="animate-pop rounded-3xl bg-card p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <span className="animate-float"><MyAvatar avatar={avatar} size="lg" /></span>
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-semibold">{p?.display_name || p?.username}</h1>
              <p className="truncate text-muted-foreground">@{p?.username}</p>
              <p className="mt-1 inline-block rounded-full bg-accent px-3 py-0.5 text-sm font-semibold text-accent-foreground">{lvl.current.emoji} {lvl.current.name}</p>
            </div>
          </div>
          <LevelSummary points={points} tasksDone={done} />
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Points", value: points, emoji: "✨" },
            { label: "Tasks done", value: done, emoji: "✅" },
            { label: "Coins", value: p?.coins ?? 0, emoji: "🪙" },
            { label: "Shared planners", value: shared, emoji: "🛸" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-card p-4 text-center shadow-soft">
              <p className="text-2xl">{s.emoji}</p>
              <p className="font-display text-2xl font-semibold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">My closet & pets</h2>
            <Link to="/store" className="text-sm font-semibold text-primary">Visit store 🛍️</Link>
          </div>
          <Closet />
        </section>

        <section>
          <h2 className="text-xl font-semibold">Journey map</h2>
          <JourneyMap points={points} />
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">My stickers</h2>
            <Link to="/rewards" className="text-sm font-semibold text-primary">See all</Link>
          </div>
          {stickers.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Finish your first task to earn a sticker 🚀</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-3">
              {stickers.map((s) => (
                <span key={s.id} title={s.name} className={cn("animate-pop flex h-16 w-16 items-center justify-center rounded-full border-4 border-card text-3xl shadow-soft transition-transform hover:rotate-12 hover:scale-110", s.tint)}>{s.emoji}</span>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold">Plants grown 🌱</h2>
          {plants.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Complete a team planner to save its plant here.</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {plants.map((pl) => {
                const k = plantType(pl.plant_type);
                const st = PLANT_STAGES[Math.min(pl.stage, PLANT_STAGES.length - 1)]!;
                return (
                  <div key={pl.id} className="animate-pop rounded-2xl bg-linear-to-b from-sky/50 to-mint/60 p-3 text-center shadow-soft">
                    <p className="text-4xl">{pl.stage >= 4 ? k.emoji : st.emoji}</p>
                    <p className="mt-1 truncate text-sm font-semibold">{k.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{st.label} · {pl.planner_name}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <form
        className="h-fit space-y-4 rounded-3xl bg-card p-6 shadow-soft"
        onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
      >
        <h2 className="text-lg font-semibold">Edit profile</h2>
        <div className="space-y-1.5">
          <Label htmlFor="display">Display name</Label>
          <Input id="display" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="uname">Username</Label>
          <Input id="uname" value={username} onChange={(e) => setUsername(e.target.value)} />
          <p className="text-xs text-muted-foreground">Friends use this to add you to planners.</p>
        </div>
        <div className="space-y-1.5">
          <Label>Avatar</Label>
          <div className="grid grid-cols-6 gap-1">
            {AVATARS.map((a) => (
              <button type="button" key={a} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`} aria-pressed={avatar === a} className={cn("h-11 rounded-xl text-2xl", avatar === a ? "bg-accent ring-2 ring-primary" : "hover:bg-muted")}>{a}</button>
            ))}
          </div>
        </div>
        <Button type="submit" disabled={save.isPending} className="w-full rounded-full bg-gradient-primary">Save</Button>
      </form>
    </div>
  );
}
