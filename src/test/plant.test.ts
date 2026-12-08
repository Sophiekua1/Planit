import { describe, expect, it } from "vitest";
import { plantState } from "@/lib/levels";

describe("team garden", () => {
  it("grows one stage every 3 completed tasks", () => {
    expect(plantState(2, 0).stage).toBe(0);
    expect(plantState(3, 0).stage).toBe(1);
    expect(plantState(9, 0).stage).toBe(3);
  });
  it("withers one stage every 3 overdue tasks", () => {
    expect(plantState(9, 2)).toMatchObject({ stage: 3, withering: false });
    expect(plantState(9, 3)).toMatchObject({ stage: 2, withering: true });
    expect(plantState(3, 6).stage).toBe(0);
  });
});
