import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId, plannersQuery, profileQuery } from "@/lib/planit-queries";
import { CATEGORIES, isCategory, type CategoryKey } from "@/lib/levels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Upcoming } from "@/components/planit/Upcoming";
import { Planet } from "@/components/planit/Space";
import { CrewPicker, type CrewProfile } from "@/components/planit/CrewPicker";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/planners/")({
  head: () => ({
    meta: [
      { title: "My planners — planit" },
      { name: "description", content: "All your planit planners." },
      { property: "og:title", content: "My planners — planit" },
      { property: "og:description", content: "All your planit planners." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlannersPage,
});

const EMOJIS = ["🪐", "🚀", "🌙", "⭐", "☄️", "🌍", "🛸", "🌱", "🗺️", "💼"];
const TINT: Record<CategoryKey, string> = { work: "bg-sky", daily: "bg-mint", travel: "bg-lilac" };

function PlannersPage() {
  const { data: planners = [], isLoading } = useQuery(plannersQuery);
  const { data: profile } = useQuery(profileQuery);
  const [filter, setFilter] = useState<CategoryKey | "all">("all");
  const shown = planners.filter((p) => filter === "all" || p.category === filter);

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Hi {profile?.display_name || "astronaut"} {profile?.avatar}</h1>
          <p className="text-muted-foreground">Which orbit are we planning today?</p>
        </div>
        <NewPlanner />
      </div>
      <Upcoming />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">My planners</h2>
        <div className="flex flex-wrap gap-2">
          {(["work", "daily"] as const).map((k) => (
            <Link key={k} to="/combined" search={{ type: k, view: "board", priority: "", size: "", status: "open", mine: false }} className="rounded-full bg-card px-4 py-1.5 text-sm font-semibold text-primary shadow-soft hover:bg-muted">{CATEGORIES[k].emoji} {CATEGORIES[k].label} overview</Link>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["all", "work", "daily", "travel"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            aria-pressed={filter === k}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold transition-all",
              filter === k ? "bg-primary text-primary-foreground shadow-soft" : "bg-card hover:bg-muted",
            )}
          >
            {k === "all" ? "✨ All" : `${CATEGORIES[k].emoji} ${CATEGORIES[k].label}`}
          </button>
        ))}
      </div>
      {isLoading ? (
        <p className="mt-10 text-center text-muted-foreground">Warming up the rockets…</p>
      ) : shown.length === 0 ? (
        <div className="mt-12 flex flex-col items-center text-center">
          <Planet className="h-32 w-32" />
          <p className="mt-4 text-lg font-semibold">No planners here yet</p>
          <p className="text-muted-foreground">Create one to start your mission.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p, i) => {
            const total = p.tasks.length;
            const done = p.tasks.filter((t) => t.completed).length;
            const members = p.planner_members[0]?.count ?? 1;
            const cat = isCategory(p.category) ? p.category : "daily";
            return (
              <Link
                key={p.id}
                to="/planners/$plannerId"
                params={{ plannerId: p.id }}
                className="animate-pop group rounded-3xl bg-card p-5 shadow-soft transition-transform hover:-translate-y-1"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="flex items-start justify-between">
                  <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl text-2xl transition-transform group-hover:rotate-12", TINT[cat])}>{p.emoji}</span>
                  {members > 1 && (
                    <span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground">
                      <Users className="h-3 w-3" /> {members}
                    </span>
                  )}
                </div>
                <h2 className="mt-3 truncate text-lg font-semibold">{p.name}</h2>
                <p className="text-sm text-muted-foreground">{CATEGORIES[cat].label}{p.subcategory ? ` · ${p.subcategory}` : ""}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-gradient-primary transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{done}/{total} tasks done</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NewPlanner() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryKey>("daily");
  const [sub, setSub] = useState<string>(CATEGORIES.daily.subs[0]);
  const [emoji, setEmoji] = useState("🪐");
  const [mode, setMode] = useState<"solo" | "team">("solo");
  const [crew, setCrew] = useState<CrewProfile[]>([]);
  const qc = useQueryClient();

  const create = useMutation({
    mutationFn: async () => {
      const owner_id = await currentUserId();
      const { data: planner, error } = await supabase.from("planners").insert({ name, category, subcategory: sub, emoji, owner_id, mode }).select("id").single();
      if (error) throw error;
      const missing: string[] = [];
      for (const p of mode === "team" ? crew : []) {
        const ins = await supabase.from("planner_members").insert({ planner_id: planner.id, user_id: p.id });
        if (ins.error) missing.push(p.username);
      }
      if (missing.length) toast.warning(`Couldn't add: ${missing.map((u) => "@" + u).join(", ")}. You can add crew later on the planner page.`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["planners"] });
      toast.success("Planner launched! 🚀");
      setOpen(false);
      setName(""); setCrew([]); setMode("solo");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-full bg-gradient-primary shadow-soft"><Plus className="h-4 w-4" /> New planner</Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogHeader><DialogTitle className="font-display">New planner</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="pname">Name</Label>
            <Input id="pname" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Tokyo adventure" />
          </div>
          <div className="space-y-1.5">
            <Label>Who's flying?</Label>
            <div className="grid grid-cols-2 gap-2">
              {([["solo", "🧑‍🚀", "Solo mission", "Just you"], ["team", "👩‍🚀👨‍🚀", "Team takeoff", "Plan with your crew + grow a garden"]] as const).map(([k, e, l, d]) => (
                <button type="button" key={k} aria-pressed={mode === k} onClick={() => setMode(k)} className={cn("rounded-2xl border-2 p-3 text-sm font-semibold transition-all", mode === k ? "border-primary bg-accent" : "border-border")}>
                  <span className="block text-2xl">{e}</span>{l}<span className="block text-xs font-normal text-muted-foreground">{d}</span>
                </button>
              ))}
            </div>
          </div>
          {mode === "team" && (
            <div className="animate-pop space-y-1.5">
              <Label>Add crew members</Label>
              {crew.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {crew.map((p) => <button type="button" key={p.id} onClick={() => setCrew(crew.filter((c) => c.id !== p.id))} aria-label={`Remove ${p.username}`} className="rounded-full bg-mint px-2.5 py-0.5 text-sm">{p.avatar} @{p.username} ✕</button>)}
                </div>
              )}
              <CrewPicker exclude={crew.map((c) => c.id)} onPick={(p) => setCrew([...crew, p])} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>What is it for?</Label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(CATEGORIES) as CategoryKey[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  aria-pressed={category === k}
                  onClick={() => {
                    setCategory(k);
                    setSub(CATEGORIES[k].subs[0]);
                  }}
                  className={cn("rounded-2xl border-2 p-3 text-sm font-semibold transition-all", category === k ? "border-primary bg-accent" : "border-border")}
                >
                  <span className="block text-2xl">{CATEGORIES[k].emoji}</span>
                  {CATEGORIES[k].label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES[category].subs.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setSub(s)}
                  aria-pressed={sub === s}
                  className={cn("rounded-full px-3 py-1 text-sm", sub === s ? "bg-primary text-primary-foreground" : "bg-muted")}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-1">
              {EMOJIS.map((em) => (
                <button type="button" key={em} onClick={() => setEmoji(em)} aria-label={`Icon ${em}`} aria-pressed={emoji === em} className={cn("h-10 w-10 rounded-xl text-xl", emoji === em ? "bg-accent ring-2 ring-primary" : "hover:bg-muted")}>{em}</button>
              ))}
            </div>
          </div>
          <Button type="submit" disabled={create.isPending} className="w-full rounded-full bg-gradient-primary">Create planner</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
