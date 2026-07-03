import { describe, expect, it } from "vitest";
import type { Histogram, SeparationSettings } from "@sfn-ink-suite/contracts";
import { histogramService, linearInterpolate, separationPlanner } from "./index";

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────

function makeHistogram(twelveHueSplits?: number[]): Histogram {
  const splits = twelveHueSplits ?? new Array(12).fill(0);
  return {
    white: 0, black: 0, gray: 0, transparent: 0,
    hueDegrees: new Float32Array(360),
    sixHueSplits:    [0, 0, 0, 0, 0, 0],
    twelveHueSplits: splits as Histogram["twelveHueSplits"],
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

// ──────────────────────────────────────────────────────────────────────────────
// Legacy tests (must stay green — unchanged in Phase 2)
// ──────────────────────────────────────────────────────────────────────────────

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
      histogram: makeHistogram(),
      settings: { ...BASE, colors: 6 },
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

// ──────────────────────────────────────────────────────────────────────────────
// Mode 3 — Grayscale continuous
// ──────────────────────────────────────────────────────────────────────────────

describe("Mode 3 — Grayscale continuous", () => {
  const plan = separationPlanner.plan({
    sourceLayerId: "src",
    histogram: makeHistogram(),
    settings: { ...BASE, colors: 3 },
  });

  it("produces exactly four plates in the correct order", () => {
    expect(plan.plates.map((p) => p.name)).toEqual(["WhiteBase", "Gray", "Black", "White"]);
  });

  it("hides WhiteBase and White by default", () => {
    expect(plan.plates.find((p) => p.name === "WhiteBase")!.visible).toBe(false);
    expect(plan.plates.find((p) => p.name === "White")!.visible).toBe(false);
  });

  it("keeps Gray and Black visible", () => {
    expect(plan.plates.find((p) => p.name === "Gray")!.visible).toBe(true);
    expect(plan.plates.find((p) => p.name === "Black")!.visible).toBe(true);
  });

  it("applies luminance prepass to all plates", () => {
    for (const p of plan.plates) {
      expect(p.filters).toBeDefined();
      expect(p.filters![0]).toMatchObject({ kind: "luminance", weights: "rec601" });
    }
  });

  it("applies correct second filter per plate (quadtone: false for Gray per [PROVEN])", () => {
    const wb = plan.plates.find((p) => p.name === "WhiteBase")!;
    const gr = plan.plates.find((p) => p.name === "Gray")!;
    const bl = plan.plates.find((p) => p.name === "Black")!;
    const wh = plan.plates.find((p) => p.name === "White")!;
    expect(wb.filters![1]).toMatchObject({ kind: "separate-whitebase", quadtone: true });
    expect(gr.filters![1]).toMatchObject({ kind: "separate-gray",      quadtone: false });
    expect(bl.filters![1]).toMatchObject({ kind: "separate-black",     quadtone: true });
    expect(wh.filters![1]).toMatchObject({ kind: "separate-white",     quadtone: false });
  });

  it("sets Gray overlay to [0.5,0.5,0.5,1] and Black overlay to [0,0,0,1]", () => {
    expect(plan.plates.find((p) => p.name === "Gray")!.overlay).toEqual([0.5, 0.5, 0.5, 1]);
    expect(plan.plates.find((p) => p.name === "Black")!.overlay).toEqual([0, 0, 0, 1]);
  });

  it("sets linear-burn on ink plates and normal on base plates", () => {
    expect(plan.plates.find((p) => p.name === "Gray")!.blendMode).toBe("linear-burn");
    expect(plan.plates.find((p) => p.name === "Black")!.blendMode).toBe("linear-burn");
    expect(plan.plates.find((p) => p.name === "White")!.blendMode).toBe("normal");
    expect(plan.plates.find((p) => p.name === "WhiteBase")!.blendMode).toBe("normal");
  });

  it("produces no merges", () => {
    expect(plan.merges).toHaveLength(0);
  });

  it("every plate has filters[] and filter = filters[0]", () => {
    for (const p of plan.plates) {
      expect(p.filters).toBeDefined();
      expect(p.filters!.length).toBeGreaterThan(0);
      expect(p.filter).toBe(p.filters![0]);
    }
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// Mode 3+twoTone — 2-Tone
// ──────────────────────────────────────────────────────────────────────────────

describe("Mode 3+twoTone — 2-Tone", () => {
  const plan = separationPlanner.plan({
    sourceLayerId: "src",
    histogram: makeHistogram(),
    settings: { ...BASE, colors: 3, twoTone: true },
  });

  it("produces five plates in the correct order", () => {
    expect(plan.plates.map((p) => p.name)).toEqual(["WhiteBase", "Gray1", "Gray2", "Black", "White"]);
  });

  it("uses default thresholds [0.25, 0.5, 0.75] for band filters", () => {
    const gray1 = plan.plates.find((p) => p.name === "Gray1")!.filters![0];
    const gray2 = plan.plates.find((p) => p.name === "Gray2")!.filters![0];
    const black = plan.plates.find((p) => p.name === "Black")!.filters![0];
    const white = plan.plates.find((p) => p.name === "White")!.filters![0];
    expect(gray1).toMatchObject({ kind: "separate-tone-band", lower: 0.5,  upper: 0.75  });
    expect(gray2).toMatchObject({ kind: "separate-tone-band", lower: 0.25, upper: 0.5   });
    expect(black).toMatchObject({ kind: "separate-tone-band", lower: 0,    upper: 0.25  });
    expect(white).toMatchObject({ kind: "separate-tone-band", lower: 0.75, upper: 1.001 });
  });

  it("respects custom thresholds", () => {
    const custom = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram(),
      settings: { ...BASE, colors: 3, twoTone: true, toneThresholds: [0.1, 0.4, 0.8] },
    });
    const black = custom.plates.find((p) => p.name === "Black")!.filters![0];
    expect(black).toMatchObject({ kind: "separate-tone-band", lower: 0, upper: 0.1 });
    const gray1 = custom.plates.find((p) => p.name === "Gray1")!.filters![0];
    expect(gray1).toMatchObject({ kind: "separate-tone-band", lower: 0.4, upper: 0.8 });
  });

  it("sorts out-of-order toneThresholds silently", () => {
    // [0.75, 0.25, 0.5] is out of order; after sort should behave like [0.25, 0.5, 0.75].
    const unordered = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram(),
      settings: { ...BASE, colors: 3, twoTone: true, toneThresholds: [0.75, 0.25, 0.5] },
    });
    const black = unordered.plates.find((p) => p.name === "Black")!.filters![0];
    expect(black).toMatchObject({ kind: "separate-tone-band", lower: 0, upper: 0.25 });
    const gray2 = unordered.plates.find((p) => p.name === "Gray2")!.filters![0];
    expect(gray2).toMatchObject({ kind: "separate-tone-band", lower: 0.25, upper: 0.5 });
  });

  it("sets overlay colors for Gray1, Gray2, Black", () => {
    expect(plan.plates.find((p) => p.name === "Gray1")!.overlay).toEqual([0.66, 0.66, 0.66, 1]);
    expect(plan.plates.find((p) => p.name === "Gray2")!.overlay).toEqual([0.33, 0.33, 0.33, 1]);
    expect(plan.plates.find((p) => p.name === "Black")!.overlay).toEqual([0, 0, 0, 1]);
  });

  it("keeps WhiteBase continuous (luminance prepass)", () => {
    const wb = plan.plates.find((p) => p.name === "WhiteBase")!;
    expect(wb.filters![0]).toMatchObject({ kind: "luminance" });
    expect(wb.filters![1]).toMatchObject({ kind: "separate-whitebase", quadtone: true });
  });

  it("hides WhiteBase and White", () => {
    expect(plan.plates.find((p) => p.name === "WhiteBase")!.visible).toBe(false);
    expect(plan.plates.find((p) => p.name === "White")!.visible).toBe(false);
  });

  it("band plates use hard mode (softness=0)", () => {
    for (const name of ["Gray1", "Gray2", "Black", "White"]) {
      const f = plan.plates.find((p) => p.name === name)!.filters![0];
      expect(f).toMatchObject({ softness: 0 });
    }
  });

  it("sets linear-burn on ink plates and normal on base plates", () => {
    for (const name of ["Gray1", "Gray2", "Black"]) {
      expect(plan.plates.find((p) => p.name === name)!.blendMode).toBe("linear-burn");
    }
    expect(plan.plates.find((p) => p.name === "White")!.blendMode).toBe("normal");
    expect(plan.plates.find((p) => p.name === "WhiteBase")!.blendMode).toBe("normal");
  });

  it("every plate has filters[] and filter = filters[0]", () => {
    for (const p of plan.plates) {
      expect(p.filters).toBeDefined();
      expect(p.filters!.length).toBeGreaterThan(0);
      expect(p.filter).toBe(p.filters![0]);
    }
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// Mode 4 — Tri-tone Color
// ──────────────────────────────────────────────────────────────────────────────

describe("Mode 4 — Tri-tone", () => {
  it("selects the dominant hue from twelveHueSplits", () => {
    // Index 4 = Green
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([0, 0, 0, 0, 100, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4 },
    });
    expect(plan.plates[1]!.name).toBe("Green");
  });

  it("breaks ties by selecting the lower index", () => {
    // Index 2 = Yellow (50), Index 5 = Mint (50) — Yellow wins
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([0, 0, 50, 0, 0, 50, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4 },
    });
    expect(plan.plates[1]!.name).toBe("Yellow");
  });

  it("uses accentHue from settings when provided", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4, accentHue: "Blue" },
    });
    expect(plan.plates[1]!.name).toBe("Blue");
  });

  it("produces the correct layer order", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), // Red
      settings: { ...BASE, colors: 4 },
    });
    expect(plan.plates.map((p) => p.name)).toEqual(["WhiteBase", "Red", "Gray", "Black", "White"]);
  });

  it("falls back to Grayscale and adds a warning when all hue splits are zero", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4 },
    });
    expect(plan.plates.map((p) => p.name)).toEqual(["WhiteBase", "Gray", "Black", "White"]);
    expect(plan.warnings).toBeDefined();
    expect(plan.warnings![0]).toMatch(/achromatic/);
  });

  it("tritoneDesaturate=false — tonal trio has no luminance prepass", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4, tritoneDesaturate: false },
    });
    for (const name of ["WhiteBase", "Gray", "Black", "White"]) {
      const p = plan.plates.find((pl) => pl.name === name)!;
      expect(p.filters![0]).not.toMatchObject({ kind: "luminance" });
    }
  });

  it("tritoneDesaturate=true — tonal trio gets luminance prepass", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4, tritoneDesaturate: true },
    });
    for (const name of ["WhiteBase", "Gray", "Black", "White"]) {
      const p = plan.plates.find((pl) => pl.name === name)!;
      expect(p.filters![0]).toMatchObject({ kind: "luminance" });
    }
    // Accent plate must NOT have luminance prepass
    expect(plan.plates.find((p) => p.name === "Red")!.filters![0]).not.toMatchObject({ kind: "luminance" });
  });

  it("accent plate uses separate-hue arc=30 quadtone=false", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4 },
    });
    expect(plan.plates.find((p) => p.name === "Red")!.filters![0])
      .toMatchObject({ kind: "separate-hue", hue: "Red", arc: 30, quadtone: false });
  });

  it("produces no merges (smartMerge ignored)", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4, smartMerge: true },
    });
    expect(plan.merges).toHaveLength(0);
  });

  it("sets linear-burn on ink plates and normal on base plates", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4 },
    });
    expect(plan.plates.find((p) => p.name === "Red")!.blendMode).toBe("linear-burn");
    expect(plan.plates.find((p) => p.name === "Gray")!.blendMode).toBe("linear-burn");
    expect(plan.plates.find((p) => p.name === "Black")!.blendMode).toBe("linear-burn");
    expect(plan.plates.find((p) => p.name === "White")!.blendMode).toBe("normal");
    expect(plan.plates.find((p) => p.name === "WhiteBase")!.blendMode).toBe("normal");
  });

  it("every plate has filters[] and filter = filters[0]", () => {
    const plan = separationPlanner.plan({
      sourceLayerId: "src",
      histogram: makeHistogram([100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      settings: { ...BASE, colors: 4 },
    });
    for (const p of plan.plates) {
      expect(p.filters).toBeDefined();
      expect(p.filters!.length).toBeGreaterThan(0);
      expect(p.filter).toBe(p.filters![0]);
    }
  });
});
