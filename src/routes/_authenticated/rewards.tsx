import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { profileQuery } from "@/lib/planit-queries";
import { PLANT_STICKERS, STICKERS, unlockedPlantStickers } from "@/lib/levels";
import { useQuery as usePlantsQuery } from "@tanstack/react-query";
import { plantsGrownQuery } from "@/lib/planit-queries";
import { LevelSummary } from "@/components/planit/LevelProgress";
import { JourneyMap, WorldScene } from "@/components/planit/Journey";
import { cn } from "@/lib/utils";
import { Leaderboard } from "@/components/planit/Leaderboard";

export const Route = createFileRoute("/_authenticated/rewards")({
  head: () => ({
    meta: [
      { title: "Rewards — planit" },
      { name: "description", content: "Your level, points and sticker collection." },
      { property: "og:title", content: "Rewards — planit" },
      { property: "og:description", content: "Your level, points and sticker collection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Rewards,
});

function Rewards() {
  const { data: p } = useQuery(profileQuery);
  const points = p?.points ?? 0;
  const done = p?.tasks_completed ?? 0;

  const { data: plants = [] } = usePlantsQuery(plantsGrownQuery);
  const gotPlants = new Set<string>(unlockedPlantStickers(plants).map((x) => x.id));
  return (
    <div className="mt-4 space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Your space journey</h1>
        <p className="text-muted-foreground">Every task you finish builds something new. Complete a world to travel to the next one!</p>
      </div>
      <WorldScene points={points} />
      <section className="rounded-3xl bg-card p-5 shadow-soft">
        <LevelSummary points={points} tasksDone={done} />
      </section>
      <Leaderboard />
      <section>
        <h2 className="text-xl font-semibold">Journey map</h2>
        <JourneyMap points={points} />
      </section>

      <section>
        <h2 className="text-xl font-semibold">Sticker book</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STICKERS.map((s, i) => {
            const got = done >= s.need;
            return (
              <div key={s.id} className="animate-pop rounded-3xl bg-card p-4 text-center shadow-soft" style={{ animationDelay: `${i * 0.06}s` }}>
                <div className={cn("mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-dashed text-4xl transition-transform", got ? cn(s.tint, "border-card hover:rotate-12 hover:scale-110") : "border-border bg-muted grayscale opacity-40")}>
                  {got ? s.emoji : "?"}
                </div>
                <p className="mt-2 font-semibold">{s.name}</p>
                <p className="text-xs text-muted-foreground">{got ? "Unlocked!" : `Complete ${s.need} tasks`}</p>
              </div>
            );
          })}
          {PLANT_STICKERS.map((s, i) => {
            const got = gotPlants.has(s.id);
            return (
              <div key={s.id} className="animate-pop rounded-3xl bg-card p-4 text-center shadow-soft" style={{ animationDelay: `${(i + STICKERS.length) * 0.06}s` }}>
                <div className={cn("mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-dashed text-4xl transition-transform", got ? cn(s.tint, "border-card hover:rotate-12 hover:scale-110") : "border-border bg-muted grayscale opacity-40")}>
                  {got ? s.emoji : "?"}
                </div>
                <p className="mt-2 font-semibold">{s.name}</p>
                <p className="text-xs text-muted-foreground">{got ? "Unlocked!" : PLANT_HINTS[s.id]}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

const PLANT_HINTS: Record<string, string> = {"first-harvest": "Complete a team planner", "moon-ready": "Fully grow a crew plant", "green-crew": "Grow 3 plants", "botanist": "Grow 10 plants", "all-types": "Grow all 5 plant types"};
