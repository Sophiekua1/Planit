import { useEffect } from "react";
import { LEVELS, levelFor, type Level } from "@/lib/levels";
import { cn } from "@/lib/utils";
import { Stars } from "./Space";

const TINTS = ["bg-mint", "bg-lilac", "bg-peach", "bg-sun", "bg-sky", "bg-lilac"];
export const worldTint = (i: number) => TINTS[i] ?? "bg-mint";

/** The current world: built items appear on the ground, unbuilt ones wait as dashed slots. */
export function WorldScene({ points }: { points: number }) {
  const lvl = levelFor(points);
  const idx = lvl.level - 1;
  const isRocket = idx === 0;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-primary p-6 shadow-soft">
      <Stars count={12} />
      <div className="relative z-10 flex items-start justify-between gap-4 text-primary-foreground">
        <div className="min-w-0">
          <p className="text-sm font-semibold opacity-90">Stop {lvl.level} of {LEVELS.length}</p>
          <h2 className="truncate text-3xl font-semibold">{lvl.current.emoji} {lvl.current.name}</h2>
          <p className="font-semibold">{lvl.current.goal} · {lvl.built}/{lvl.current.items.length}</p>
        </div>
        <div className={cn("animate-float flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-6xl", worldTint(idx))} aria-hidden>
          <span className={cn(isRocket && "transition-all duration-700")} style={isRocket ? { opacity: 0.25 + lvl.progress * 0.75, filter: `grayscale(${1 - lvl.progress})` } : undefined}>
            {isRocket ? "🚀" : lvl.current.emoji}
          </span>
        </div>
      </div>
      <div className={cn("relative z-10 mt-6 rounded-[2rem] p-4", worldTint(idx))}>
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6">
          {lvl.current.items.map((it, i) => {
            const got = i < lvl.built;
            return (
              <li key={it.name} className="flex flex-col items-center text-center">
                <span
                  className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-2xl text-3xl",
                    got ? "animate-pop bg-card shadow-soft" : "border-2 border-dashed border-foreground/20 opacity-40 grayscale",
                  )}
                  style={got ? { animationDelay: `${i * 0.05}s` } : undefined}
                >
                  <span className={got ? "animate-wiggle inline-block" : undefined} style={{ animationDelay: `${i * 0.3}s` }}>{got ? it.emoji : "?"}</span>
                </span>
                <span className="mt-1 text-[11px] font-semibold leading-tight text-foreground">{got ? it.name : "???"}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="relative z-10 mt-4 text-sm font-semibold text-primary-foreground">
        {lvl.complete
          ? "You've built the whole universe! 🌌 Keep going for bragging rights."
          : lvl.next
            ? `Finish ${lvl.current.items.length - lvl.built} more task${lvl.current.items.length - lvl.built === 1 ? "" : "s"} to travel to ${lvl.next.emoji} ${lvl.next.name}`
            : `Finish ${lvl.current.items.length - lvl.built} more tasks to complete your journey`}
      </p>
    </div>
  );
}

/** Horizontal map of every stop on the journey. */
export function JourneyMap({ points }: { points: number }) {
  const lvl = levelFor(points);
  return (
    <ol className="mt-3 flex items-center gap-2 overflow-x-auto pb-2">
      {LEVELS.map((l, i) => {
        const reached = i < lvl.level;
        const here = i === lvl.level - 1;
        return (
          <li key={l.name} className="flex shrink-0 items-center gap-2">
            <div className={cn("w-28 rounded-2xl p-3 text-center", reached ? "bg-card shadow-soft" : "bg-muted opacity-60", here && "ring-2 ring-primary")}>
              <p className={cn("text-3xl", here && "animate-float")}>{reached ? l.emoji : "🔒"}</p>
              <p className="mt-1 truncate text-xs font-semibold">{l.name}</p>
              <p className="text-[11px] text-muted-foreground">{here ? "You are here 🚀" : reached ? "Visited ✓" : `${l.min} pts`}</p>
            </div>
            {i < LEVELS.length - 1 && <span className="text-muted-foreground" aria-hidden>┈┈</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Full-screen blast-off animation when the user travels to a new world. */
export function LevelUpCelebration({ world, onClose }: { world: Level; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [onClose]);
  const idx = LEVELS.findIndex((l) => l.name === world.name);
  const bits = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return { dx: `${Math.cos(a) * 180}px`, dy: `${Math.sin(a) * 180}px`, e: ["⭐", "✨", "💫", "🌟"][i % 4] };
  });
  return (
    <div role="dialog" aria-modal="true" aria-label={`Level up: you reached ${world.name}`} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }} className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-foreground/60 backdrop-blur-sm" onClick={onClose}>
      <Stars count={30} />
      <span className="animate-launch pointer-events-none absolute text-7xl" aria-hidden>🚀</span>
      <div className="relative flex flex-col items-center text-center">
        <div className="relative">
          {bits.map((b, i) => (
            <span key={i} className="animate-burst absolute left-1/2 top-1/2 text-2xl" style={{ ["--dx" as string]: b.dx, ["--dy" as string]: b.dy, animationDelay: "2.2s" }} aria-hidden>{b.e}</span>
          ))}
          <div className={cn("animate-arrive flex h-40 w-40 items-center justify-center rounded-full text-8xl shadow-soft", worldTint(idx))}>{world.emoji}</div>
        </div>
        <div className="animate-arrive mt-6 rounded-3xl bg-card px-8 py-5 shadow-soft" style={{ animationDelay: ".3s" }}>
          <p className="text-sm font-bold uppercase tracking-widest text-primary">Level {idx + 1} · Blast off!</p>
          <h2 className="mt-1 text-3xl font-semibold">Welcome to {world.name}</h2>
          <p className="mt-1 text-muted-foreground">Next mission: {world.goal.toLowerCase()} {world.items[0]?.emoji}</p>
          <button className="mt-4 rounded-full bg-gradient-primary px-6 py-2 font-semibold text-primary-foreground" onClick={onClose} autoFocus>Let's go!</button>
        </div>
      </div>
    </div>
  );
}
