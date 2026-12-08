import { describe, expect, it } from "vitest";
import { RARITIES, priceFitsRarity } from "@/lib/levels";

// Rule from the user: rarer store items cost more.
describe("store rarity pricing", () => {
  it("orders tiers so each rarer tier starts above the previous tier's highest price", () => {
    for (let i = 1; i < RARITIES.length; i++) expect(RARITIES[i]!.min).toBeGreaterThan(RARITIES[i - 1]!.max);
  });
  it("rejects a legendary item priced like a common one", () => {
    expect(priceFitsRarity("legendary", 6)).toBe(false);
    expect(priceFitsRarity("legendary", 60)).toBe(true);
    expect(priceFitsRarity("common", 5)).toBe(true);
    expect(priceFitsRarity("common", 25)).toBe(false);
  });
});
