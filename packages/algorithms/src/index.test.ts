import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Histogram, SeparationSettings } from "@sfn-ink-suite/contracts";
import { histogramService, linearInterpolate, separationPlanner } from "./index";

function makeHistogram(overrides: Partial<Histogram> = {}): Histogram {
  return {
    white: 0,
    black: 0,
    gray: 0,
    transparent: 0,
    hueDegrees: new Float32Array(360),
    sixHueSplits: [5, 5, 5, 5, 5, 5],
    twelveHueSplits: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    ...overrides,
  };
}

const BASE: SeparationSettings = {
  colors: 6,
  includeGray: false,
  smartMerge: false,
  smartMergeThreshold: 2,
  twoTone: false,
  tritoneDesaturate: false,
  toneThresholds: [0.25, 0.5, 0.75],
};

describe("Phase 8A - Algorithms baseline", () => {
  it("HistogramService.calculate processes pixel data", () => {
    const pixels = new Uint8Array([
      255, 0, 0, 255,
      0, 255, 0, 255,
      0, 0, 255, 255,
    ]);
    const hist = histogramService.calculate(pixels, 3, 1);
    expect(hist).toHaveProperty("white");
    expect(hist).toHaveProperty("black");
    expect(hist).toHaveProperty("hueDegrees");
    expect(hist.hueDegrees).toBeInstanceOf(Float32Array);
    expect(hist.hueDegrees.length).toBe(360);
  });

  it("linearInterpolate creates 256-entry lookup", () => {
    const lut = linearInterpolate([[0, 0], [1, 1]]);
    expect(lut.length).toBe(256);
    expect(lut[0]).toBe(0);
    expect(lut[255]).toBeCloseTo(255, 0);
  });
});

describe("Phase 8A - legacy 6-color planner parity", () => {
  const plan = separationPlanner.plan({
    sourceLayerId: "src",
    histogram: makeHistogram(),
    settings: { ...BASE, colors: 6 },
  });

  it("produces the exact legacy default stack order", () => {
    expect(plan.plates.map((plate) => plate.name)).toEqual([
      "WhiteBase",
      "Red",
      "Yellow",
      "Green",
      "Cyan",
      "Blue",
      "Magenta",
      "Black",
      "White",
      "Original",
    ]);
  });

  it("keeps WhiteBase first and Original hidden last", () => {
    expect(plan.plates[0]?.name).toBe("WhiteBase");
    expect(plan.plates.at(-1)?.name).toBe("Original");
    expect(plan.plates.at(-1)?.visible).toBe(false);
  });

  it("uses the recovered overlay colors", () => {
    expect(plan.plates.find((plate) => plate.name === "Red")?.overlay).toEqual([1, 0, 0, 1]);
    expect(plan.plates.find((plate) => plate.name === "Yellow")?.overlay).toEqual([1, 1, 0, 1]);
    expect(plan.plates.find((plate) => plate.name === "Cyan")?.overlay).toEqual([0, 1, 1, 1]);
    expect(plan.plates.find((plate) => plate.name === "Black")?.overlay).toEqual([0, 0, 0, 1]);
  });

  it("stores false overlay on White and WhiteBase", () => {
    expect(plan.plates.find((plate) => plate.name === "White")?.overlay).toBe(false);
    expect(plan.plates.find((plate) => plate.name === "WhiteBase")?.overlay).toBe(false);
  });

  it("uses arc=60 on 6-color hue plates", () => {
    const red = plan.plates.find((plate) => plate.name === "Red");
    expect(red?.filters?.[0]).toMatchObject({ kind: "separate-hue", hue: "Red", arc: 60, quadtone: false });
  });

  it("applies includeGray as the quadtone flag for WhiteBase and Black", () => {
    const withGray = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram(),
      settings: { ...BASE, colors: 6, includeGray: true },
    });

    expect(withGray.plates.map((plate) => plate.name)).toEqual([
      "WhiteBase",
      "Red",
      "Yellow",
      "Green",
      "Cyan",
      "Blue",
      "Magenta",
      "Gray",
      "Black",
      "White",
      "Original",
    ]);
    expect(withGray.plates.find((plate) => plate.name === "WhiteBase")?.filters?.[0]).toMatchObject({
      kind: "separate-whitebase",
      quadtone: true,
    });
    expect(withGray.plates.find((plate) => plate.name === "Black")?.filters?.[0]).toMatchObject({
      kind: "separate-black",
      quadtone: true,
    });
  });
});

describe("Phase 8A - legacy 12-color planner parity", () => {
  const plan = separationPlanner.plan({
    sourceLayerId: "src",
    histogram: makeHistogram(),
    settings: { ...BASE, colors: 12 },
  });

  it("produces the exact legacy default stack order", () => {
    expect(plan.plates.map((plate) => plate.name)).toEqual([
      "WhiteBase",
      "Red",
      "Orange",
      "Yellow",
      "Lime",
      "Green",
      "Mint",
      "Cyan",
      "Azure",
      "Blue",
      "Violet",
      "Magenta",
      "Rose",
      "Black",
      "White",
      "Original",
    ]);
  });

  it("inserts Gray before Black when includeGray is enabled", () => {
    const withGray = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram(),
      settings: { ...BASE, colors: 12, includeGray: true },
    });

    expect(withGray.plates.map((plate) => plate.name)).toEqual([
      "WhiteBase",
      "Red",
      "Orange",
      "Yellow",
      "Lime",
      "Green",
      "Mint",
      "Cyan",
      "Azure",
      "Blue",
      "Violet",
      "Magenta",
      "Rose",
      "Gray",
      "Black",
      "White",
      "Original",
    ]);
  });

  it("uses the recovered overlay colors and arc=30", () => {
    expect(plan.plates.find((plate) => plate.name === "Orange")?.overlay).toEqual([1, 0.5, 0, 1]);
    expect(plan.plates.find((plate) => plate.name === "Mint")?.overlay).toEqual([0, 1, 0.5, 1]);
    expect(plan.plates.find((plate) => plate.name === "Rose")?.overlay).toEqual([1, 0, 0.5, 1]);
    expect(plan.plates.find((plate) => plate.name === "Azure")?.filters?.[0]).toMatchObject({
      kind: "separate-hue",
      hue: "Azure",
      arc: 30,
      quadtone: false,
    });
  });
});

describe("Phase 8A - legacy hue removal and smart merge", () => {
  it("removes hue plates whose split is exactly zero", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram({ sixHueSplits: [4, 0, 4, 4, 4, 4] }),
      settings: { ...BASE, colors: 6 },
    });

    expect(plan.plates.map((plate) => plate.name)).toEqual([
      "WhiteBase",
      "Red",
      "Green",
      "Cyan",
      "Blue",
      "Magenta",
      "Black",
      "White",
      "Original",
    ]);
  });

  it("merges hue split 1 into the previous neighbor when threshold >= 1", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram({ sixHueSplits: [5, 1, 5, 5, 5, 5] }),
      settings: { ...BASE, colors: 6, smartMerge: true, smartMergeThreshold: 1 },
    });

    expect(plan.merges).toContainEqual({ sourceName: "Yellow", targetName: "Red" });
  });

  it("merges hue split 2 via the legacy special case even when threshold is lower", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram({ sixHueSplits: [5, 5, 5, 5, 2, 5] }),
      settings: { ...BASE, colors: 6, smartMerge: true, smartMergeThreshold: 0 },
    });

    expect(plan.merges).toContainEqual({ sourceName: "Blue", targetName: "Cyan" });
  });

  it("falls back to the next neighbor when the previous neighbor is missing", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram({ sixHueSplits: [1, 5, 5, 5, 5, 0] }),
      settings: { ...BASE, colors: 6, smartMerge: true, smartMergeThreshold: 1 },
    });

    expect(plan.merges).toContainEqual({ sourceName: "Red", targetName: "Yellow" });
  });

  it("preserves wrap behavior where applicable", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram({ sixHueSplits: [5, 5, 5, 5, 5, 1] }),
      settings: { ...BASE, colors: 6, smartMerge: true, smartMergeThreshold: 1 },
    });

    expect(plan.merges).toContainEqual({ sourceName: "Magenta", targetName: "Blue" });
  });

  it("does not remove non-hue plates even when every hue split is zero", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram({
        sixHueSplits: [0, 0, 0, 0, 0, 0],
        twelveHueSplits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      }),
      settings: { ...BASE, colors: 6, includeGray: true, smartMerge: true },
    });

    expect(plan.plates.map((plate) => plate.name)).toEqual([
      "WhiteBase",
      "Gray",
      "Black",
      "White",
      "Original",
    ]);
    expect(plan.merges).toEqual([]);
  });
});

describe("Phase 8A - regression guards", () => {
  it("rejects extension modes 3 and 4 on the legacy parity branch", () => {
    expect(() =>
      separationPlanner.plan({
        sourceLayerId: "src",
        histogram: makeHistogram(),
        settings: { ...BASE, colors: 3 },
      }),
    ).toThrow(/supports only 6 or 12 colors/);

    expect(() =>
      separationPlanner.plan({
        sourceLayerId: "src",
        histogram: makeHistogram(),
        settings: { ...BASE, colors: 4 },
      }),
    ).toThrow(/supports only 6 or 12 colors/);
  });

  it("keeps coming-soon planner symbols out of the active legacy planner and core engine", () => {
    const separationSource = readFileSync(fileURLToPath(new URL("./separation.ts", import.meta.url)), "utf8");
    const engineSource = readFileSync(fileURLToPath(new URL("../../core/src/engine.ts", import.meta.url)), "utf8");

    for (const forbidden of ["planGrayscale", "planTwoTone", "planTritone", "separate-tone-band"]) {
      expect(separationSource).not.toContain(forbidden);
      expect(engineSource).not.toContain(forbidden);
    }
  });
});
