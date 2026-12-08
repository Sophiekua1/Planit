import { describe, expect, it } from "vitest";
import { LEVELS, STICKERS, levelFor, unlockedStickers } from "@/lib/levels";

describe("space journey", () => {
  it("starts on Earth building a rocket", () => {
    const l = levelFor(0);
    expect(l.current.name).toBe("Earth");
    expect(l.built).toBe(0);
  });
  it("each task (10 pts) builds one rocket part", () => expect(levelFor(30).built).toBe(3));
  it("finishing the rocket travels to the Moon", () => {
    expect(levelFor(60).level).toBe(1);
    expect(levelFor(70).current.name).toBe("The Moon");
    expect(levelFor(70).built).toBe(0);
  });
  it("final world has no next", () => {
    const last = LEVELS[LEVELS.length - 1]!;
    const l = levelFor(last.max + 500);
    expect(l.next).toBeUndefined();
    expect(l.complete).toBe(true);
  });
  it("unlocks stickers by completed tasks", () => {
    expect(unlockedStickers(0)).toHaveLength(0);
    expect(unlockedStickers(5).map((s) => s.id)).toEqual(["launch", "star"]);
  });
});

describe("coins", () => {
  it("world thresholds match the coin trigger (70,150,240,340,450)", () => {
    expect(LEVELS.slice(1).map((l) => l.min)).toEqual([70, 150, 240, 340, 450]);
  });
  it("sticker thresholds match the coin trigger", () => {
    expect(STICKERS.map((s) => s.need)).toEqual([1, 5, 10, 25, 50, 75, 100, 200]);
  });
});
