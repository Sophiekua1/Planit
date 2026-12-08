import { levelFor } from "@/lib/levels";
import { cn } from "@/lib/utils";

export function ProgressBar({ value, className, label }: { value: number; className?: string; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={cn("relative h-3 overflow-hidden rounded-full bg-muted", className)}>
      <div className="h-full rounded-full bg-gradient-primary transition-all duration-700" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function LevelSummary({ points, tasksDone }: { points: number; tasksDone: number }) {
  const lvl = levelFor(points);
  return (
    <>
      <div className="mt-5 flex justify-between text-sm font-semibold">
        <span>{lvl.current.emoji} Lv {lvl.level} · {lvl.current.name}</span>
        <span className="text-muted-foreground">{lvl.built}/{lvl.current.items.length} built</span>
      </div>
      <ProgressBar value={lvl.progress} className="mt-1" label="Progress to next level" />
      <p className="mt-2 text-sm text-muted-foreground">
        {lvl.next ? `${lvl.next.min - points} points until you can travel to ${lvl.next.emoji} ${lvl.next.name}` : "Final world — build it all! 🌌"} · {points} pts · {tasksDone} tasks done
      </p>
    </>
  );
}
