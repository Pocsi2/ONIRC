import { describe, expect, it } from "vitest";
import { motionDurations, motionEasings, motionSprings, transitions } from "@/lib/motion/tokens";
import { motionVariants } from "@/lib/motion/variants";

describe("sistema semántico de movimiento", () => {
  it("mantiene una progresión temporal quieta y legible", () => {
    expect(motionDurations.instant).toBeLessThan(motionDurations.fast);
    expect(motionDurations.fast).toBeLessThan(motionDurations.standard);
    expect(motionDurations.standard).toBeLessThan(motionDurations.expressive);
    expect(motionDurations.expressive).toBeLessThan(motionDurations.dream);
    expect(motionDurations.dream).toBeLessThanOrEqual(1);
  });

  it("expone nombres de intención para los estados principales", () => {
    expect(Object.keys(motionVariants)).toEqual(expect.arrayContaining([
      "pageEnter",
      "pageExit",
      "softReveal",
      "dreamReveal",
      "pearlHover",
      "pearlSelected",
      "memoryReturn",
      "ambientFloat",
    ]));
    expect(motionVariants.dreamReveal.hidden).toMatchObject({ opacity: 0 });
    expect(motionVariants.dreamReveal.visible).toMatchObject({ opacity: 1 });
  });

  it("conserva springs suaves y easings centralizados", () => {
    expect(motionSprings.pearl).toMatchObject({ type: "spring", damping: expect.any(Number) });
    expect(motionEasings.dream).toHaveLength(4);
    expect(transitions.dream.duration).toBe(motionDurations.dream);
  });
});
