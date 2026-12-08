import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import { upcomingQuery } from "@/lib/planit-queries";
import { priorityFor } from "@/lib/levels";
import { cn } from "@/lib/utils";

import { dueToday, gardenAlerts, localDay } from "@/lib/reminders";

export function fmtReminder(iso: string) {
  return new Date(iso).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" });
}

export function Upcoming() {
  const { data = [] } = useQuery(upcomingQuery);
  const today = localDay();
  const week = localDay(7);
  const reminders = dueToday(data, today);
  const gardens = gardenAlerts(data, today);
  const groups = [
    { title: "Overdue", emoji: "🌋", items: data.filter((t) => t.due_date && t.due_date < today) },
    { title: "Today", emoji: "☀️", items: data.filter((t) => t.due_date === today) },
    { title: "This week", emoji: "🗓️", items: data.filter((t) => t.due_date && t.due_date > today && t.due_date <= week) },
  ].filter((g) => g.items.length);

  return (
    <section className="mt-6 grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="rounded-3xl bg-card p-5 shadow-soft">
        <h2 className="text-lg font-semibold">Upcoming 🛰️</h2>
        {groups.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nothing due this week — clear skies! ✨</p>
        ) : (
          <div className="mt-3 space-y-4">
            {groups.map((g) => (
              <div key={g.title}>
                <p className={cn("text-xs font-bold uppercase tracking-wide", g.title === "Overdue" ? "text-destructive" : "text-muted-foreground")}>{g.emoji} {g.title}</p>
                <ul className="mt-1 space-y-1">
                  {g.items.map((t) => <Row key={t.id} t={t} sub={t.due_date ? new Date(t.due_date + "T00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : ""} />)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="rounded-3xl bg-card p-5 shadow-soft">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><BellRing className="h-4 w-4 text-primary" /> Reminders</h2>
        {gardens.length > 0 && (
          <ul className="mt-3 space-y-1" aria-label="Crew garden alerts">
            {gardens.map((g) => (
              <li key={g.planner_id}>
                <Link to="/planners/$plannerId" params={{ plannerId: g.planner_id }} className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-xl p-2", g.wilting ? "bg-peach/60 animate-pulse" : "bg-sun/50")}>
                  <span className="text-xl">{g.wilting ? "🥀" : "🌱"}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{g.wilting ? "Your crew's plant is dying!" : "Your crew's plant is drooping"}</span>
                    <span className="block truncate text-xs text-muted-foreground">{g.emoji} {g.name} · {g.overdue} overdue</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {reminders.length === 0 && gardens.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nothing due today — you’ll be reminded automatically on due days.</p>
        ) : (
          <ul className="mt-3 space-y-1">
            {reminders.map((t) => <Row key={t.id} t={t} sub="⏰ Due today" />)}
          </ul>
        )}
      </div>
    </section>
  );
}

type Item = { id: string; title: string; priority: string; planner_id: string; planners: { name: string; emoji: string } | null };

function Row({ t, sub, late }: { t: Item; sub: string; late?: boolean }) {
  const tag = priorityFor(t.priority);
  return (
    <li>
      <Link to="/planners/$plannerId" params={{ plannerId: t.planner_id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl p-2 hover:bg-muted">
        <span className="text-lg">{t.planners?.emoji ?? "🪐"}</span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{tag ? `${tag.emoji} ` : ""}{t.title}</span>
          <span className="block truncate text-xs text-muted-foreground">{t.planners?.name}</span>
        </span>
        <span className={cn("shrink-0 text-xs", late ? "font-semibold text-destructive" : "text-muted-foreground")}>{sub}</span>
      </Link>
    </li>
  );
}
