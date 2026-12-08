import { cn } from "@/lib/utils";

export function Planet({ className, ring = true }: { className?: string; ring?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className={cn("animate-float", className)} aria-hidden>
      <circle cx="60" cy="60" r="34" className="fill-mint" />
      <circle cx="48" cy="50" r="7" className="fill-teal" opacity=".35" />
      <circle cx="70" cy="72" r="5" className="fill-teal" opacity=".3" />
      <circle cx="74" cy="46" r="3" className="fill-teal" opacity=".3" />
      <circle cx="50" cy="66" r="2.5" className="fill-foreground" />
      <circle cx="68" cy="62" r="2.5" className="fill-foreground" />
      <path d="M54 72 q5 5 10 0" className="stroke-foreground" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="45" cy="72" r="3.5" className="fill-peach" />
      <circle cx="74" cy="68" r="3.5" className="fill-peach" />
      {ring && <ellipse cx="60" cy="62" rx="56" ry="12" className="stroke-sky" strokeWidth="6" fill="none" transform="rotate(-15 60 60)" />}
    </svg>
  );
}

export function Moon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={cn("animate-float", className)} aria-hidden style={{ animationDelay: "1.5s" }}>
      <circle cx="30" cy="30" r="22" className="fill-lilac" />
      <circle cx="22" cy="24" r="4" className="fill-card" opacity=".6" />
      <circle cx="36" cy="36" r="3" className="fill-card" opacity=".6" />
    </svg>
  );
}

export function Stars({ count = 14 }: { count?: number }) {
  const pts = Array.from({ length: count }, (_, i) => ({
    left: (i * 37) % 100,
    top: (i * 53) % 100,
    delay: (i % 5) * 0.6,
    size: 6 + (i % 3) * 4,
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pts.map((p, i) => (
        <svg
          key={i}
          viewBox="0 0 10 10"
          className="animate-twinkle absolute fill-sun"
          style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s` }}
        >
          <path d="M5 0 L6.2 3.8 L10 5 L6.2 6.2 L5 10 L3.8 6.2 L0 5 L3.8 3.8 Z" />
        </svg>
      ))}
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-2xl font-semibold text-foreground", className)}>
      <Planet className="h-9 w-9 animate-none" />
      <span>plan<span className="text-primary">it</span></span>
    </span>
  );
}
