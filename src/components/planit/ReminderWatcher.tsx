import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { upcomingQuery } from "@/lib/planit-queries";
import { dueToday, gardenAlerts, localDay } from "@/lib/reminders";

const KEY = "planit-reminded";

// Automatically reminds about each open task once on the day it is due, while the app is open.
export function ReminderWatcher() {
  const { data = [] } = useQuery(upcomingQuery);
  useEffect(() => {
    const check = () => {
      const seen = new Set<string>(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
      const today = localDay();
      for (const t of dueToday(data, today)) {
        const id = `${t.id}@${today}`;
        if (seen.has(id)) continue;
        seen.add(id);
        toast(`⏰ Due today: ${t.title}`, { description: t.planners?.name ?? "", duration: 10000 });
      }
      for (const g of gardenAlerts(data, today)) {
        const id = `garden:${g.planner_id}@${today}`;
        if (seen.has(id)) continue;
        seen.add(id);
        toast(g.wilting ? `🥀 The ${g.name} garden is dying!` : `🌱 The ${g.name} garden is drooping`, { description: `${g.overdue} overdue task${g.overdue === 1 ? "" : "s"} — help your crew save the plant`, duration: 12000 });
      }
      localStorage.setItem(KEY, JSON.stringify([...seen].slice(-200)));
    };
    check();
    const i = setInterval(check, 60_000);
    return () => clearInterval(i);
  }, [data]);
  return null;
}
