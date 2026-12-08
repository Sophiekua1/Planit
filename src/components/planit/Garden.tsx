import { plantState, plantType, PLANT_STAGES } from "@/lib/levels";
import { localDay } from "@/lib/reminders";
import { cn } from "@/lib/utils";

export function Garden({ tasks, type }: { tasks: { completed: boolean; due_date: string | null }[]; type: number }) {
  const kind = plantType(type);
  const today = localDay();
  const done = tasks.filter((t) => t.completed).length;
  const overdue = tasks.filter((t) => !t.completed && t.due_date && t.due_date < today).length;
  const p = plantState(done, overdue);
  return (
    <section aria-label="Team garden" className="rounded-3xl bg-linear-to-b from-sky/60 to-mint/70 p-4 text-center shadow-soft">
      <h2 className="text-sm font-bold">🧑‍🚀 Crew garden</h2>
      <p className="text-xs text-muted-foreground">Growing a {kind.emoji} {kind.name} to take to the Moon</p>
      <div className="relative mx-auto mt-3 flex h-28 w-28 items-end justify-center">
        <span className="absolute right-1 top-0 text-lg animate-float">🌙</span>
        <span key={p.stage} className={cn("text-6xl transition-all", p.withering ? "rotate-12 grayscale-[70%] saturate-50" : "animate-pop animate-float")}>{p.stage >= 4 ? kind.emoji : p.emoji}</span>
        <span className="absolute -bottom-1 h-3 w-20 rounded-full bg-amber-900/30" aria-hidden />
      </div>
      <p className="mt-2 font-semibold">{p.label}</p>
      <div className="mt-2 flex justify-center gap-1" aria-label={`Stage ${p.stage + 1} of ${PLANT_STAGES.length}`}>
        {PLANT_STAGES.map((_, i) => <span key={i} className={cn("h-1.5 w-5 rounded-full", i <= p.stage ? "bg-primary" : "bg-card")} />)}
      </div>
      <p className="mt-2 text-xs">{p.maxed ? "Fully grown — what a crew! 🚀" : `${p.toNext} more task${p.toNext === 1 ? "" : "s"} to grow`}</p>
      {overdue > 0 && <p className={cn("mt-1 text-xs font-semibold", p.withering ? "text-destructive" : "text-muted-foreground")}>{p.withering ? "🥀 Wilting from " : "⚠️ "}{overdue} overdue task{overdue === 1 ? "" : "s"}{p.withering ? "" : " — 3 will make it wither"}</p>}
    </section>
  );
}
