import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo, Moon, Planet, Stars } from "@/components/planit/Space";
import { CATEGORIES } from "@/lib/levels";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "planit — your cosmic little planner" },
      { name: "description", content: "Plan work, daily life and travel with friends. Earn points, level up and collect space stickers." },
      { property: "og:title", content: "planit — your cosmic little planner" },
      { property: "og:description", content: "Plan work, daily life and travel with friends. Earn points and collect space stickers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Stars count={20} />
      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
        <Logo />
        <Link to="/auth" className="rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft hover:scale-105 transition-transform">Sign in</Link>
      </header>
      <main>
      <section className="relative z-10 mx-auto grid max-w-5xl items-center gap-10 px-4 pt-10 md:grid-cols-2">
        <div className="animate-pop">
          <p className="inline-block rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">🌱 small steps, big orbits</p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight md:text-6xl">Put your day <span className="text-primary">in orbit.</span></h1>
          <p className="mt-4 text-lg text-muted-foreground">planit keeps your work, life and travels tidy — share planners with friends, tick off tasks, earn points and collect adorable space stickers.</p>
          <Link to="/planners" className="mt-8 inline-flex rounded-full bg-gradient-primary px-7 py-3 font-semibold text-primary-foreground shadow-soft transition-transform hover:scale-105">Start planning 🚀</Link>
        </div>
        <div className="relative mx-auto h-80 w-80">
          <div className="absolute inset-0 animate-spin-slow rounded-full border-2 border-dashed border-sky" />
          <Planet className="absolute inset-12" />
          <Moon className="absolute -right-2 top-4 h-16 w-16" />
        </div>
      </section>
      <section className="relative z-10 mx-auto grid max-w-5xl gap-4 px-4 py-16 sm:grid-cols-3">
        {Object.entries(CATEGORIES).map(([k, c], i) => (
          <div key={k} className="animate-pop rounded-3xl bg-card p-6 shadow-soft" style={{ animationDelay: `${i * 0.1}s` }}>
            <p className="text-3xl">{c.emoji}</p>
            <h2 className="mt-2 text-xl font-semibold">{c.label}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{c.subs.join(" · ")}</p>
          </div>
        ))}
      </section>
      </main>
    </div>
  );
}
