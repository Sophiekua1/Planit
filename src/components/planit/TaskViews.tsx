import type React from "react";
import { useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PRIORITIES, SIZES, priorityFor, sizeFor } from "@/lib/levels";
import { STATUSES, onDay, rescheduleTo, weekSpan, workweek, type Status } from "@/lib/task-views";
import { localDay } from "@/lib/reminders";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ViewTask = {
  id: string; title: string; notes: string; status: string; completed: boolean; priority: string; size: string;
  due_date: string | null; start_date: string | null; assignee_id: string | null; jira_key: string | null; jira_url: string | null;
  source?: string; planner_id?: string; parent_id?: string | null;
};
type Member = { id: string; avatar: string; display_name: string; username: string };
type Props = { tasks: ViewTask[]; members: Map<string, Member>; onMove: (id: string, status: Status) => void; onDelete: (id: string) => void; onOpen: (id: string) => void; onReschedule?: (id: string, dates: { start_date: string | null; due_date: string | null }) => void; subtasks?: Map<string, ViewTask[]> };

const fmt = (d: string) => new Date(d + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
const COLUMN_TINT: Record<Status, string> = { todo: "bg-sky/50", in_progress: "bg-lilac/50", done: "bg-mint/50" };

function Card({ t, members, onMove, onDelete, onOpen, compact, itinerary, subtasks }: Props & { t: ViewTask; compact?: boolean; itinerary?: boolean }) {
  const tag = priorityFor(t.priority);
  const sz = sizeFor(t.size);
  const a = t.assignee_id ? members.get(t.assignee_id) : undefined;
  const idx = STATUSES.findIndex((s) => s.id === t.status);
  const prev = STATUSES[idx - 1], next = STATUSES[idx + 1];
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
      onClick={(e) => { if (!(e.target as HTMLElement).closest("button, a")) onOpen(t.id); }}
      className={cn("animate-pop group relative z-10 cursor-grab rounded-xl bg-card p-2.5 text-left shadow-soft active:cursor-grabbing", t.status === "done" && "opacity-70")}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
        <button type="button" onClick={() => onOpen(t.id)} aria-label={`Open ${t.title}`} className={cn("break-words text-left text-sm font-semibold leading-snug hover:text-primary", t.status === "done" && "line-through")}>{t.title}</button>
        <button onClick={() => onDelete(t.id)} aria-label={`Delete ${t.title}`} className="rounded p-0.5 text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
        {tag && <span className={cn("rounded-full px-1.5 py-0.5 text-foreground", tag.tint)}>{tag.emoji}{compact ? "" : ` ${tag.label}`}</span>}
        {sz && <span title={`${sz.label} task`} className={cn("rounded-full px-1.5 py-0.5 text-foreground", sz.tint)}>{sz.emoji}{compact ? "" : ` ${sz.label}`}</span>}
        {!compact && t.due_date && <span className="inline-flex items-center gap-0.5 rounded-full bg-secondary px-1.5 py-0.5 text-secondary-foreground"><CalendarDays className="h-3 w-3" />{fmt(t.due_date)}</span>}
        {t.jira_url && t.jira_key && <a href={t.jira_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">{t.jira_key}</a>}
        {t.source && <span className="max-w-full truncate rounded-full bg-muted px-1.5 py-0.5">{t.source}</span>}
        {a && <span title={a.display_name || a.username} className="ml-auto">{a.avatar}</span>}
      </div>
      {!itinerary && <div className="mt-1.5 flex justify-between">
        {prev ? <button onClick={() => onMove(t.id, prev.id)} aria-label={`Move ${t.title} to ${prev.label}`} className="rounded-full px-1 text-xs text-muted-foreground hover:bg-muted">← {compact ? "" : prev.label}</button> : <span />}
        {next && <button onClick={() => onMove(t.id, next.id)} aria-label={`Move ${t.title} to ${next.label}`} className="rounded-full px-1 text-xs font-semibold text-primary hover:bg-muted">{compact ? "" : next.label} →</button>}
      </div>}
      {subtasks && <Subtasks parent={t} items={subtasks.get(t.id) ?? []} members={members} />}
    </div>
  );
}

export function Board(props: Props) {
  const [over, setOver] = useState<Status | null>(null);
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {STATUSES.map((s) => {
        const items = props.tasks.filter((t) => t.status === s.id);
        return (
          <section
            key={s.id}
            aria-label={s.label}
            onDragOver={(e) => { e.preventDefault(); setOver(s.id); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id) props.onMove(id, s.id); }}
            className={cn("min-h-40 rounded-2xl p-3 transition-shadow", COLUMN_TINT[s.id], over === s.id && "ring-2 ring-primary")}
          >
            <h3 className="mb-2 flex items-center justify-between text-sm font-bold">{s.emoji} {s.label}<span className="rounded-full bg-card px-2 text-xs">{items.length}</span></h3>
            <div className="space-y-2">
              {items.map((t) => <Card key={t.id} t={t} {...props} />)}
              {!items.length && <p className="py-4 text-center text-xs text-muted-foreground">Drop tasks here ✨</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function Week({ length = 5, ...props }: Props & { length?: 5 | 7 }) {
  const [offset, setOffset] = useState(0);
  const today = localDay();
  const days = workweek(today, offset, length);
  const [overDay, setOverDay] = useState<number | null>(null);
  const dayAt = (e: React.DragEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); return Math.min(length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * length))); };
  const cols = { gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` };
  const rows = props.tasks.flatMap((t) => { const span = weekSpan(t, days); return span ? [{ t, span }] : []; });
  const undated = props.tasks.filter((t) => !t.start_date && !t.due_date).length;
  return (
    <div className="rounded-2xl bg-card p-3 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => setOffset(offset - 1)} aria-label="Previous week"><ChevronLeft /></Button>
        <button onClick={() => setOffset(0)} className="text-sm font-semibold">{fmt(days[0]!)} – {fmt(days[days.length - 1]!)}{offset !== 0 && <span className="ml-2 text-xs text-primary">Back to this week</span>}</button>
        <Button variant="ghost" size="icon" onClick={() => setOffset(offset + 1)} aria-label="Next week"><ChevronRight /></Button>
      </div>
      <div className="overflow-x-auto">
        <div
          onDragOver={(e) => { e.preventDefault(); setOverDay(dayAt(e)); }}
          onDragLeave={() => setOverDay(null)}
          onDrop={(e) => { e.preventDefault(); setOverDay(null); const id = e.dataTransfer.getData("text/plain"); const t = props.tasks.find((x) => x.id === id); if (t && props.onReschedule) props.onReschedule(id, rescheduleTo(t, days[dayAt(e)]!)); }}
          className={cn("relative min-h-40", length === 7 ? "min-w-[840px]" : "min-w-[640px]")}>
          <div className="grid gap-1" style={cols}>
            {days.map((d) => (
              <div key={d} className={cn("rounded-lg py-1 text-center text-xs font-bold", d === today ? "bg-primary text-primary-foreground" : "bg-muted")}>
                {new Date(d + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 top-8 grid gap-1" style={cols} aria-hidden>
            {days.map((d, i) => <div key={d} className={cn("rounded-lg transition-colors", overDay === i ? "bg-primary/15 ring-2 ring-primary" : d === today ? "bg-primary/5" : "")} />)}
          </div>
          <ul className="relative mt-2 space-y-2">
            {rows.map(({ t, span }) => (
              <li key={t.id} className="grid items-center gap-1" style={cols}>
                <div style={{ gridColumn: `${span.from + 1} / span 1` }}>
                  {span.startsBefore ? <p className="truncate rounded-xl bg-muted px-2 py-1 text-xs">↤ {t.title}</p> : <Card t={t} compact {...props} />}
                </div>
                {span.to > span.from && (
                  <div style={{ gridColumn: `${span.from + 2} / ${span.to + 2}` }} className="relative flex h-6 items-center" aria-label={`${t.title} due ${t.due_date ? fmt(t.due_date) : ""}`}>
                    <div className="h-1.5 w-full rounded-full border-t border-dashed border-primary/40 bg-linear-to-r from-transparent via-sun/60 to-peach" />
                    {span.endsAfter ? <span className="absolute -right-1 text-base opacity-50">↦</span> : <span aria-hidden className="absolute -right-1 inline-block rotate-45 animate-bounce text-lg">🚀</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {!rows.length && <p className="py-8 text-center text-sm text-muted-foreground">No tasks this week 🌌 Add a start or due date, or drag a card onto a day.</p>}
        </div>
      </div>
      {undated > 0 && <p className="mt-3 text-xs text-muted-foreground">{undated} task{undated === 1 ? "" : "s"} without dates {undated === 1 ? "is" : "are"} only on the board.</p>}
    </div>
  );
}
export function PrioritySizeFilters({ priority, size, onPriority, onSize, base = "bg-card" }: { priority: string; size: string; onPriority: (v: string) => void; onSize: (v: string) => void; base?: string }) {
  const chip = "rounded-full px-2.5 py-0.5 text-xs font-semibold";
  const row = (label: string, value: string, set: (v: string) => void, items: readonly { id: string; label: string; emoji: string; tint: string }[]) => (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
      <span className="w-14 shrink-0 text-xs font-semibold text-muted-foreground">{label}</span>
      <button onClick={() => set("")} aria-pressed={!value} className={cn(chip, !value ? "bg-foreground text-background" : base)}>Any</button>
      {items.map((g) => <button key={g.id} onClick={() => set(value === g.id ? "" : g.id)} aria-pressed={value === g.id} className={cn(chip, value === g.id ? cn(g.tint, "ring-2 ring-primary") : base)}>{g.emoji} {g.label}</button>)}
    </div>
  );
  return <div className="space-y-1.5">{row("Priority", priority, onPriority, PRIORITIES)}{row("Size", size, onSize, SIZES)}</div>;
}

/** Travel planners: a day-by-day itinerary instead of a to-do board. */
export function Itinerary(props: Props) {
  const [offset, setOffset] = useState(0);
  const [over, setOver] = useState<string | null>(null);
  const today = localDay();
  const days = workweek(today, offset, 7);
  const unscheduled = props.tasks.filter((t) => !t.start_date && !t.due_date);
  const drop = (e: React.DragEvent, day: string) => {
    e.preventDefault(); setOver(null);
    const id = e.dataTransfer.getData("text/plain"); const t = props.tasks.find((x) => x.id === id);
    if (t && props.onReschedule) props.onReschedule(id, rescheduleTo(t, day));
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-2xl bg-card p-2 shadow-soft">
        <Button variant="ghost" size="icon" onClick={() => setOffset(offset - 1)} aria-label="Previous week"><ChevronLeft /></Button>
        <button onClick={() => setOffset(0)} className="text-sm font-semibold">🧳 {fmt(days[0]!)} – {fmt(days[6]!)}{offset !== 0 && <span className="ml-2 text-xs text-primary">Back to this week</span>}</button>
        <Button variant="ghost" size="icon" onClick={() => setOffset(offset + 1)} aria-label="Next week"><ChevronRight /></Button>
      </div>
      <ol className="space-y-2">
        {days.map((d, i) => {
          const stops = props.tasks.filter((t) => onDay(t, d));
          return (
            <li key={d} onDragOver={(e) => { e.preventDefault(); setOver(d); }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(e, d)}
              className={cn("grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 rounded-2xl bg-card p-3 shadow-soft transition-shadow", d === today && "bg-mint/40", over === d && "ring-2 ring-primary")}>
              <div className="text-center">
                <p className="text-xs font-bold uppercase text-muted-foreground">Day {i + 1}</p>
                <p className="text-sm font-semibold">{new Date(d + "T00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</p>
              </div>
              <div className="relative space-y-2 border-l-2 border-dashed border-primary/30 pl-3">
                {stops.map((t) => <Card key={t.id} t={t} {...props} itinerary />)}
                {!stops.length && <p className="py-2 text-xs text-muted-foreground">Free day 🌌 drop a stop here</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {unscheduled.length > 0 && (
        <section aria-label="Unscheduled ideas" className="rounded-2xl bg-lilac/40 p-3">
          <h3 className="mb-2 text-sm font-bold">💡 Ideas without a day — drag onto the itinerary</h3>
          <div className="grid gap-2 sm:grid-cols-2">{unscheduled.map((t) => <Card key={t.id} t={t} {...props} itinerary />)}</div>
        </section>
      )}
    </div>
  );
}

/** Collapsible mini-cards for a task's sub-tasks: title, due date, assignee. */
function Subtasks({ parent, items, members }: { parent: ViewTask; items: ViewTask[]; members: Map<string, Member> }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [who, setWho] = useState("");
  const qc = useQueryClient();
  const refresh = () => { for (const k of ["tasks", "profile", "planners"]) void qc.invalidateQueries({ queryKey: [k] }); };
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await p; if (error) toast.error(error.message); refresh(); };
  const done = items.filter((s) => s.completed).length;
  const add = async () => {
    if (!title.trim() || !parent.planner_id) return;
    await run(supabase.from("tasks").insert({ planner_id: parent.planner_id, parent_id: parent.id, title: title.trim(), due_date: due || null, assignee_id: who || null }));
    setTitle(""); setDue(""); setWho("");
  };
  return (
    <div className="mt-1.5 border-t border-dashed border-border pt-1">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary">
        <ChevronDown className={cn("h-3 w-3 transition-transform", !open && "-rotate-90")} />
        {items.length ? `${done}/${items.length} sub-tasks` : "Sub-tasks"}
        {items.length > 0 && <span className="ml-1 h-1 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full bg-primary" style={{ width: `${(done / items.length) * 100}%` }} /></span>}
      </button>
      {open && (
        <div className="mt-1 space-y-1">
          {items.map((s) => {
            const a = s.assignee_id ? members.get(s.assignee_id) : undefined;
            return (
              <div key={s.id} className="animate-pop grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-1.5 rounded-lg bg-muted/60 px-1.5 py-1 text-[11px]">
                <input type="checkbox" checked={s.completed} onChange={() => void run(supabase.from("tasks").update({ status: s.completed ? "todo" : "done" }).eq("id", s.id))} aria-label={`Mark ${s.title} done`} className="h-3.5 w-3.5 accent-primary" />
                <span className={cn("truncate", s.completed && "text-muted-foreground line-through")}>{s.title}{s.due_date && <span className="ml-1 text-muted-foreground">· {fmt(s.due_date)}</span>}</span>
                <span title={a ? a.display_name || a.username : "Unassigned"}>{a?.avatar ?? ""}</span>
                <button type="button" onClick={() => void run(supabase.from("tasks").delete().eq("id", s.id))} aria-label={`Delete ${s.title}`} className="text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>
              </div>
            );
          })}
          {parent.planner_id && (
            <form className="space-y-1" onSubmit={(e) => { e.preventDefault(); void add(); }}>
              <div className="flex gap-1">
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a sub-task" aria-label="Sub-task title" className="min-w-0 flex-1 rounded-lg bg-muted/60 px-1.5 py-1 text-[11px] outline-hidden focus:ring-1 focus:ring-primary" />
                <button type="submit" aria-label="Add sub-task" className="rounded-lg bg-primary px-1.5 text-primary-foreground"><Plus className="h-3 w-3" /></button>
              </div>
              {title && (
                <div className="flex gap-1">
                  <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Sub-task due date" className="min-w-0 flex-1 rounded-lg bg-muted/60 px-1 py-0.5 text-[11px]" />
                  {members.size > 1 && (
                    <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Sub-task assignee" className="min-w-0 flex-1 rounded-lg bg-muted/60 px-1 py-0.5 text-[11px]">
                      <option value="">Anyone</option>
                      {[...members.values()].map((m) => <option key={m.id} value={m.id}>{m.avatar} {m.display_name || m.username}</option>)}
                    </select>
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function subtaskMap<T extends { parent_id?: string | null }>(tasks: T[]) {
  const m = new Map<string, T[]>();
  for (const t of tasks) if (t.parent_id) m.set(t.parent_id, [...(m.get(t.parent_id) ?? []), t]);
  return m;
}
