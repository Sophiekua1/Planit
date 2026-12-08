import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { GanttChart, KanbanSquare } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { combinedQuery, profileQuery } from "@/lib/planit-queries";
import { CATEGORIES } from "@/lib/levels";
import { weekLength, type Status } from "@/lib/task-views";
import { TaskDetails } from "@/components/planit/TaskDetails";
import { Board, PrioritySizeFilters, Week, subtaskMap, type ViewTask } from "@/components/planit/TaskViews";
import { COMBINED_TYPES, filterCombined, groupByPlanner } from "@/lib/combined";
import { cn } from "@/lib/utils";

type Search = { type: string; view: string; priority: string; size: string; status: string; mine: boolean };

export const Route = createFileRoute("/_authenticated/combined")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    type: s["type"] === "daily" ? "daily" : "work",
    view: s["view"] === "week" ? "week" : "board",
    priority: typeof s["priority"] === "string" ? s["priority"] : "",
    size: typeof s["size"] === "string" ? s["size"] : "",
    status: typeof s["status"] === "string" ? s["status"] : "open",
    mine: s["mine"] === true || s["mine"] === "true",
  }),
  head: () => ({
    meta: [
      { title: "Overview — planit" },
      { name: "description", content: "All your work and daily life tasks in one place." },
      { property: "og:title", content: "Overview — planit" },
      { property: "og:description", content: "All your work and daily life tasks in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CombinedPage,
});

const chip = (on: boolean) => cn("rounded-full px-3 py-1 text-sm font-semibold transition-all", on ? "bg-primary text-primary-foreground shadow-soft" : "bg-card hover:bg-muted");

function CombinedPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Partial<Search>) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
  const { data: tasks = [], isLoading } = useQuery(combinedQuery);
  const { data: me } = useQuery(profileQuery);
  const qc = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["tasks"] });
    void qc.invalidateQueries({ queryKey: ["planners"] });
    void qc.invalidateQueries({ queryKey: ["profile"] });
  };
  const move = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const reschedule = useMutation({
    mutationFn: async ({ id, dates }: { id: string; dates: { start_date: string | null; due_date: string | null } }) => {
      const { error } = await supabase.from("tasks").update(dates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Task moved 🚀"); refresh(); },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const subs = subtaskMap(tasks.map((t) => ({ ...t, notes: t.notes ?? "" })));
  const shown = filterCombined(tasks.filter((t) => !t.parent_id), { ...search, status: "all" }, me?.id);
  const groups = groupByPlanner(shown);
  const viewTasks: ViewTask[] = shown.map((t) => ({ ...t, notes: t.notes ?? "", source: `${t.planners?.emoji ?? "🪐"} ${t.planners?.name ?? ""}` }));
  const byId = new Map(me ? [[me.id, me]] : []);

  return (
    <div className="mt-4">
      <Link to="/planners" className="text-sm text-muted-foreground hover:text-primary">← All planners</Link>
      <h1 className="mt-2 text-3xl font-semibold">{search.type === "work" ? "💼 Work overview" : "🌱 Daily life overview"}</h1>
      <p className="text-muted-foreground">Every task from your {search.type === "work" ? "work" : "daily life"} planners, on one board.</p>

      <div className="mt-5 space-y-2 rounded-3xl bg-card p-4 shadow-soft">
        <div className="flex flex-wrap gap-2" aria-label="Planner type">
          {COMBINED_TYPES.map((k) => <button key={k} onClick={() => set({ type: k })} aria-pressed={search.type === k} className={chip(search.type === k)}>{CATEGORIES[k].emoji} {CATEGORIES[k].label}</button>)}
          <span className="mx-1 w-px bg-border" aria-hidden />
          <button onClick={() => set({ mine: !search.mine })} aria-pressed={search.mine} className={chip(search.mine)}>Assigned to me</button>
        </div>
        <PrioritySizeFilters priority={search.priority} size={search.size} onPriority={(priority) => set({ priority })} onSize={(size) => set({ size })} base="bg-muted" />
      </div>

      <div className="mt-6 flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{tasks.length >= 1000 && "Showing your first 1,000 tasks · "}{shown.length} task{shown.length === 1 ? "" : "s"} across {groups.length} planner{groups.length === 1 ? "" : "s"}</p>
        <div className="flex rounded-full bg-card p-1 shadow-soft" role="group" aria-label="View">
          <button onClick={() => set({ view: "board" })} aria-pressed={search.view === "board"} className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold", search.view === "board" && "bg-primary text-primary-foreground")}><KanbanSquare className="h-4 w-4" />Board</button>
          <button onClick={() => set({ view: "week" })} aria-pressed={search.view === "week"} className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold", search.view === "week" && "bg-primary text-primary-foreground")}><GanttChart className="h-4 w-4" />{search.type === "work" ? "Workweek" : "Week"}</button>
        </div>
      </div>
      <div className="mt-3">
        {isLoading ? <p className="mt-10 text-center text-muted-foreground">Gathering your orbits…</p>
          : search.view === "board"
            ? <Board subtasks={subs} tasks={viewTasks} members={byId} onMove={(id, status) => move.mutate({ id, status })} onDelete={(id) => del.mutate(id)} onOpen={setOpenId} />
            : <Week subtasks={subs} key={search.type} tasks={viewTasks} members={byId} onMove={(id, status) => move.mutate({ id, status })} onDelete={(id) => del.mutate(id)} onOpen={setOpenId} onReschedule={(id, dates) => reschedule.mutate({ id, dates })} length={weekLength(search.type)} />}
      </div>
      <TaskDetails task={viewTasks.find((t) => t.id === openId) ?? null} members={me ? [me] : []} onClose={() => setOpenId(null)} onSaved={refresh} onDelete={(id) => del.mutate(id)} />
    </div>
  );
}