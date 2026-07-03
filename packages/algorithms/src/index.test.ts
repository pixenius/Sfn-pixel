import { describe, expect, it } from "vitest";
import { histogramService, linearInterpolate, separationPlanner } from "./index";

describe("Phase 5 - Algorithms", () => {
  it("HistogramService.calculate processes pixel data", () => {
    const pixels = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255]);
    const hist = histogramService.calculate(pixels);
    expect(hist).toHaveProperty("white");
    expect(hist).toHaveProperty("black");
    expect(hist).toHaveProperty("hueDegrees");
    expect(hist.hueDegrees).toBeInstanceOf(Float32Array);
    expect(hist.hueDegrees.length).toBe(360);
  });

  it("SeparationPlanner.plan generates plates", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "layer-1",
      histogram: {
        white: 0,
        black: 0,
        gray: 0,
        transparent: 0,
        hueDegrees: new Float32Array(360),
        sixHueSplits: [0, 0, 0, 0, 0, 0],
        twelveHueSplits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
      settings: {
        colors: 6,
        includeGray: false,
        smartMerge: false,
        smartMergeThreshold: 2,
        twoTone: false,
        tritoneDesaturate: false,
        toneThresholds: [0.25, 0.5, 0.75],
      },
    });
    expect(plan.plates.length).toBeGreaterThan(0);
    expect(plan.plates[0]).toHaveProperty("name");
    expect(plan.plates[0]).toHaveProperty("filter");
  });

  it("linearInterpolate creates 256-entry lookup", () => {
    const lut = linearInterpolate([[0, 0], [1, 1]]);
    expect(lut.length).toBe(256);
    expect(lut[0]).toBe(0);
    expect(lut[255]).toBeCloseTo(255, 0);
  });
});
