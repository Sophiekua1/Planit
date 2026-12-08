import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BellRing, CalendarDays, Trash2, UserPlus, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { membersQuery, plannerQuery, profileQuery, tasksQuery } from "@/lib/planit-queries";
import { CATEGORIES, PRIORITIES, SIZES, isCategory } from "@/lib/levels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { fmtReminder } from "@/components/planit/Upcoming";
import { Moon } from "@/components/planit/Space";
import { Board, Itinerary, PrioritySizeFilters, Week, subtaskMap } from "@/components/planit/TaskViews";
import { weekLength, type Status } from "@/lib/task-views";
import { KanbanSquare, GanttChart } from "lucide-react";
import { cn } from "@/lib/utils";
import { CrewPicker } from "@/components/planit/CrewPicker";
import { TaskDetails } from "@/components/planit/TaskDetails";
import { Garden } from "@/components/planit/Garden";

export const Route = createFileRoute("/_authenticated/planners/$plannerId")({
  head: () => ({
    meta: [
      { title: "Planner — planit" },
      { name: "description", content: "Tasks and crew for this planner." },
      { property: "og:title", content: "Planner — planit" },
      { property: "og:description", content: "Tasks and crew for this planner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PlannerPage,
});

type Member = { id: string; username: string; display_name: string; avatar: string };

function PlannerPage() {
  const { plannerId } = Route.useParams();
  const { data: planner, isLoading } = useQuery(plannerQuery(plannerId));
  const { data: members = [] } = useQuery(membersQuery(plannerId));
  const { data: tasks = [] } = useQuery(tasksQuery(plannerId));
  const { data: me } = useQuery(profileQuery);
  const [statusFilter, setStatusFilter] = useState<"" | "todo" | "in_progress" | "open">("");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const [view, setView] = useState<"board" | "week">("board");
  const [prioFilter, setPrioFilter] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["tasks", plannerId] });
    void qc.invalidateQueries({ queryKey: ["planners"] });
    void qc.invalidateQueries({ queryKey: ["tasks", "upcoming"] });
  };

  const move = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("tasks").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      refresh();
      void qc.invalidateQueries({ queryKey: ["profile"] });
    },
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

  const deletePlanner = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("planners").delete().eq("id", plannerId);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["planners"] });
      toast("Planner deleted 🌠");
      void navigate({ to: "/planners" });
    },
    onError: (e) => toast.error(e.message),
  });

  const complete = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("complete_planner", { _planner: plannerId });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["planners"] });
      void qc.invalidateQueries({ queryKey: ["plants-grown"] });
      toast.success(planner?.mode === "team" ? "Mission complete! Your plant is saved in Plants grown 🌱" : "Mission complete! 🎉");
      void navigate({ to: "/planners" });
    },
    onError: (e) => toast.error(e.message),
  });

  const lastLocal = useRef(0);
  useEffect(() => {
    const ch = supabase
      .channel(`tasks-${plannerId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `planner_id=eq.${plannerId}` }, (payload) => {
        void qc.invalidateQueries({ queryKey: ["tasks", plannerId] });
        if (Date.now() - lastLocal.current < 3000) return;
        const t = payload.new as { title?: string; completed?: boolean };
        if (payload.eventType === "INSERT") toast(`🛰️ Crew update: new task "${t.title}"`);
        else if (payload.eventType === "UPDATE") toast(`🛰️ Crew update: "${t.title}" ${t.completed ? "was completed ✅" : "was changed"}`);
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [plannerId, qc]);
  useEffect(() => qc.getMutationCache().subscribe((e) => { if (e.type === "updated") lastLocal.current = Date.now(); }), [qc]);

  const leave = useMutation({
    mutationFn: async () => {
      if (!me) return;
      const { error } = await supabase.from("planner_members").delete().eq("planner_id", plannerId).eq("user_id", me.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["planners"] });
      void navigate({ to: "/planners" });
    },
  });

  if (isLoading) return <p className="mt-10 text-center text-muted-foreground">Loading orbit…</p>;
  if (!planner)
    return (
      <div className="mt-16 text-center">
        <Moon className="mx-auto h-24 w-24" />
        <h1 className="mt-4 text-2xl font-semibold">This planner is out of reach</h1>
        <p className="text-muted-foreground">It doesn't exist or you're not part of its crew.</p>
        <Link to="/planners" className="mt-4 inline-block font-semibold text-primary">Back to planners</Link>
      </div>
    );

  const isOwner = me?.id === planner.owner_id;
  const cat = isCategory(planner.category) ? planner.category : "daily";
  const byId = new Map<string, Member>(members.map((m) => [m.id, m]));
  const subs = subtaskMap(tasks);
  const shown = tasks.filter((t) => !t.parent_id && (!statusFilter || (statusFilter === "open" ? !t.completed : t.status === statusFilter)) && (filter !== "mine" || planner.mode !== "team" || t.assignee_id === me?.id) && (!prioFilter || t.priority === prioFilter) && (!sizeFilter || t.size === sizeFilter));
  const done = tasks.filter((t) => t.completed).length;

  return (
    <div className="mt-2">
      <Link to="/planners" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> All planners</Link>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="animate-float flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-mint text-3xl">{planner.emoji}</span>
          <div className="min-w-0">
            <h1 className="truncate text-3xl font-semibold">{planner.name}</h1>
            <p className="text-sm text-muted-foreground">{CATEGORIES[cat].emoji} {CATEGORIES[cat].label}{planner.subcategory ? ` · ${planner.subcategory}` : ""} · {done}/{tasks.length} done</p>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-1">
        {isOwner && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="rounded-full"><CheckCircle2 className="h-4 w-4" /> Complete</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Complete this mission?</AlertDialogTitle>
                <AlertDialogDescription>
                  The planner closes for everyone and is removed.{planner.mode === "team" ? " Every crew member keeps the plant you grew in their Plants grown." : ""}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Not yet</AlertDialogCancel>
                <AlertDialogAction onClick={() => complete.mutate()}>Complete 🎉</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="text-destructive">{isOwner ? <><Trash2 className="h-4 w-4" /> Delete</> : "Leave"}</Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-3xl">
            <AlertDialogHeader>
              <AlertDialogTitle>{isOwner ? "Delete this planner?" : "Leave this planner?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {isOwner ? "All its tasks will float off into space for everyone in the crew. This can't be undone." : "You won't see its tasks anymore unless the owner adds you again."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => (isOwner ? deletePlanner.mutate() : leave.mutate())} className="bg-destructive text-destructive-foreground">
                {isOwner ? "Delete" : "Leave"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="space-y-4">
          <AddTask plannerId={plannerId} members={members} onDone={refresh} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {planner.mode === "team" && (["all", "mine"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cn("rounded-full px-3 py-1 text-sm font-semibold", filter === f ? "bg-primary text-primary-foreground" : "bg-card")}>
                  {f === "mine" ? "Assigned to me" : "All users"}
                </button>
              ))}
            </div>
            {planner.category !== "travel" && <div className="flex rounded-full bg-card p-1 shadow-soft" role="group" aria-label="View">
              <button onClick={() => setView("board")} aria-pressed={view === "board"} className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold", view === "board" && "bg-primary text-primary-foreground")}><KanbanSquare className="h-4 w-4" />Board</button>
              <button onClick={() => setView("week")} aria-pressed={view === "week"} className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold", view === "week" && "bg-primary text-primary-foreground")}><GanttChart className="h-4 w-4" />Workweek</button>
            </div>}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
            {([["", "Any status"], ["todo", "📝 To do"], ["in_progress", "🚀 In progress"], ["open", "⏳ Not completed"]] as const).map(([k, label]) => (
              <button key={k} onClick={() => setStatusFilter(k)} aria-pressed={statusFilter === k} className={cn("rounded-full px-3 py-1 text-sm font-semibold", statusFilter === k ? "bg-primary text-primary-foreground" : "bg-card")}>{label}</button>
            ))}
          </div>
          <PrioritySizeFilters priority={prioFilter} size={sizeFilter} onPriority={setPrioFilter} onSize={setSizeFilter} />
          {planner.category === "travel"
            ? <Itinerary tasks={shown} subtasks={subs} members={byId} onMove={(id, status) => move.mutate({ id, status })} onDelete={(id) => del.mutate(id)} onOpen={setOpenId} onReschedule={(id, dates) => reschedule.mutate({ id, dates })} />
            : view === "board"
            ? <Board tasks={shown} subtasks={subs} members={byId} onMove={(id, status) => move.mutate({ id, status })} onDelete={(id) => del.mutate(id)} onOpen={setOpenId} />
            : <Week tasks={shown} subtasks={subs} members={byId} onMove={(id, status) => move.mutate({ id, status })} onDelete={(id) => del.mutate(id)} onOpen={setOpenId} onReschedule={(id, dates) => reschedule.mutate({ id, dates })} length={weekLength(planner.category)} />}
        </section>
        <TaskDetails task={tasks.find((t) => t.id === openId) ?? null} members={members} onClose={() => setOpenId(null)} onSaved={refresh} onDelete={(id) => del.mutate(id)} />
        <div className="space-y-6">
        {planner.mode === "team" && <Garden tasks={tasks} type={planner.plant_type} />}
        <Crew plannerId={plannerId} members={members} ownerId={planner.owner_id} isOwner={isOwner} />
        </div>
      </div>
    </div>
  );
}

function AddTask({ plannerId, members, onDone }: { plannerId: string; members: Member[]; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [due, setDue] = useState("");
  const [start, setStart] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("");
  const [size, setSize] = useState("");
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tasks").insert({
        planner_id: plannerId, title, notes, due_date: due || null, start_date: start || null, assignee_id: assignee || null,
        priority, size,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle(""); setNotes(""); setDue(""); setStart(""); setAssignee(""); setPriority(""); setSize("");
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <form
      className="space-y-2 rounded-3xl bg-card p-4 shadow-soft"
      onSubmit={(e) => { e.preventDefault(); if (title.trim()) add.mutate(); }}
    >
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task or activity…" aria-label="Task title" className="border-0 bg-muted text-base" />
      <div className="flex flex-wrap gap-2">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" aria-label="Notes" className="min-w-40 flex-1" />
        <label className="flex items-center gap-1 text-xs text-muted-foreground">Start<Input type="date" value={start} max={due || undefined} onChange={(e) => setStart(e.target.value)} aria-label="Start date" className="w-36" /></label>
        <label className="flex items-center gap-1 text-xs text-muted-foreground">Due<Input type="date" value={due} min={start || undefined} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className="w-36" /></label>
        <select value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Assign to" className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">Unassigned</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.avatar} {m.display_name || m.username}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority" className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">No priority</option>
          {PRIORITIES.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.label} priority</option>)}
        </select>
        <select value={size} onChange={(e) => setSize(e.target.value)} aria-label="Task size" className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">No size</option>
          {SIZES.map((g) => <option key={g.id} value={g.id}>{g.emoji} {g.label}</option>)}
        </select>
        <Button type="submit" disabled={add.isPending} className="rounded-full bg-gradient-primary">Add</Button>
      </div>
    </form>
  );
}

function Crew({ plannerId, members, ownerId, isOwner }: { plannerId: string; members: Member[]; ownerId: string; isOwner: boolean }) {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["members", plannerId] });
    void qc.invalidateQueries({ queryKey: ["planners"] });
  };
  const add = useMutation({
    mutationFn: async (userId: string) => {
      const ins = await supabase.from("planner_members").insert({ planner_id: plannerId, user_id: userId });
      if (ins.error) throw new Error(ins.error.code === "23505" ? "Already in the crew" : ins.error.message);
    },
    onSuccess: () => { refresh(); toast.success("Welcome aboard! 👩‍🚀"); },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("planner_members").delete().eq("planner_id", plannerId).eq("user_id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  return (
    <aside className="h-fit space-y-3 rounded-3xl bg-card p-5 shadow-soft">
      <h2 className="text-lg font-semibold">Crew 🛸</h2>
      <p className="text-xs text-muted-foreground">Only crew members can see this planner.</p>
      <ul className="space-y-2">
        {members.map((m) => (
          <li key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky text-lg">{m.avatar}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{m.display_name || m.username}</p>
              <p className="truncate text-xs text-muted-foreground">@{m.username}{m.id === ownerId ? " · captain" : ""}</p>
            </div>
            {isOwner && m.id !== ownerId && (
              <Button variant="ghost" size="icon" onClick={() => remove.mutate(m.id)} aria-label={`Remove ${m.username}`}><X className="h-4 w-4" /></Button>
            )}
          </li>
        ))}
      </ul>
      {isOwner && (
        <CrewPicker exclude={members.map((m) => m.id)} disabled={add.isPending} onPick={(p) => add.mutate(p.id)} />
      )}
    </aside>
  );
}
