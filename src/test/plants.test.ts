import { describe, expect, it } from "vitest";
import { PLANT_TYPES, unlockedPlantStickers } from "@/lib/levels";

const ids = (p: { stage: number; plant_type: number }[]) => unlockedPlantStickers(p).map((s) => s.id);
describe("plant stickers", () => {
  it("there are 5 plant types", () => expect(PLANT_TYPES).toHaveLength(5));
  it("none before any plant", () => expect(ids([])).toEqual([]));
  it("first plant earns First Harvest", () => expect(ids([{ stage: 2, plant_type: 0 }])).toEqual(["first-harvest"]));
  it("fully grown plant earns Moon Gardener", () => expect(ids([{ stage: 6, plant_type: 0 }])).toContain("moon-ready"));
  it("all 5 types earns Cosmic Collector", () => expect(ids([0, 1, 2, 3, 4].map((t) => ({ stage: 1, plant_type: t })))).toEqual(expect.arrayContaining(["green-crew", "all-types"])));
});
