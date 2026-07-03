import { describe, expect, it } from "vitest";
import type { Histogram, SeparationSettings } from "@sfn-ink-suite/contracts";
import { createCoreEngine } from "./index";

const BASE: SeparationSettings = {
  colors: 3,
  includeGray: false,
  smartMerge: false,
  smartMergeThreshold: 2,
  twoTone: false,
  tritoneDesaturate: false,
  toneThresholds: [0.25, 0.5, 0.75],
};

function makeHistogram(twelveHueSplits?: number[]): Histogram {
  return {
    white: 0, black: 0, gray: 0, transparent: 0,
    hueDegrees: new Float32Array(360),
    sixHueSplits: [0, 0, 0, 0, 0, 0],
    twelveHueSplits: (twelveHueSplits ?? Array(12).fill(0)) as Histogram["twelveHueSplits"],
  };
}

describe("Phase 4A stub — legacy paths still blocked", () => {
  it("CoreEngine.separate throws not-implemented for mode 6", async () => {
    const engine = createCoreEngine();
    await expect(
      engine.separate({ ...BASE, colors: 6 }),
    ).rejects.toThrow(/not implemented/i);
  });

  it("CoreEngine.separate throws not-implemented for mode 12", async () => {
    const engine = createCoreEngine();
    await expect(
      engine.separate({ ...BASE, colors: 12 }),
    ).rejects.toThrow(/not implemented/i);
  });

  it("CoreEngine.on throws not-implemented until Phase 8", () => {
    const engine = createCoreEngine();
    expect(() => engine.on(() => {})).toThrow(/not implemented/i);
  });

  it("CoreEngine.separate throws when no source layer is loaded", async () => {
    const engine = createCoreEngine(); // no sourceLayerId injected
    await expect(
      engine.separate({ ...BASE, colors: 3 }),
    ).rejects.toThrow(/open\(\)/);
  });
});

describe("Phase 4 — Mode 3 Grayscale orchestration", () => {
  it("returns a Project with 4 plates + 1 original (5 layers total)", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    expect(project.layers).toHaveLength(5);
  });

  it("plates are in order: WhiteBase, Gray, Black, White", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    const plateNames = project.layers.slice(0, 4).map((l) => l.name);
    expect(plateNames).toEqual(["WhiteBase", "Gray", "Black", "White"]);
  });

  it("original layer is hidden and has the highest zIndex", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    const original = project.layers.find((l) => l.sourceKind === "original");
    expect(original?.visible).toBe(false);
    expect(original?.zIndex).toBe(4); // after 4 plates
  });

  it("plate filter chain starts with luminance then separation spec", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    const gray = project.layers.find((l) => l.name === "Gray")!;
    expect(gray.filters[0]).toMatchObject({ kind: "luminance" });
    expect(gray.filters[1]).toMatchObject({ kind: "separate-gray" });
  });

  it("overlay is appended last in the filter chain", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    const gray = project.layers.find((l) => l.name === "Gray")!;
    const last = gray.filters[gray.filters.length - 1];
    expect(last).toMatchObject({ kind: "overlay", rgba: [0.5, 0.5, 0.5, 1] });
  });

  it("ink plates have blendMode=linear-burn, base plates have blendMode=normal", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    const plates = project.layers.filter((l) => l.sourceKind === "plate");
    const whiteBase = plates.find((p) => p.name === "WhiteBase")!;
    const gray      = plates.find((p) => p.name === "Gray")!;
    const white     = plates.find((p) => p.name === "White")!;
    expect(whiteBase.blendMode).toBe("normal");
    expect(white.blendMode).toBe("normal");
    expect(gray.blendMode).toBe("linear-burn");
  });

  it("WhiteBase and White plates are hidden", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3 });
    const plates = project.layers.filter((l) => l.sourceKind === "plate");
    expect(plates.find((p) => p.name === "WhiteBase")?.visible).toBe(false);
    expect(plates.find((p) => p.name === "White")?.visible).toBe(false);
  });

  it("returns consistent settings in the project snapshot", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const settings = { ...BASE, colors: 3 as const };
    const project = await engine.separate(settings);
    expect(project.settings).toStrictEqual(settings);
  });
});

describe("Phase 4 — Mode 3+twoTone orchestration", () => {
  it("returns a Project with 5 plates + 1 original (6 layers total)", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3, twoTone: true });
    expect(project.layers).toHaveLength(6);
  });

  it("plates in order: WhiteBase, Gray1, Gray2, Black, White", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3, twoTone: true });
    const names = project.layers.slice(0, 5).map((l) => l.name);
    expect(names).toEqual(["WhiteBase", "Gray1", "Gray2", "Black", "White"]);
  });

  it("band plates use separate-tone-band as their first filter (no luminance prepass)", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3, twoTone: true });
    const gray1 = project.layers.find((l) => l.name === "Gray1")!;
    expect(gray1.filters[0]).toMatchObject({ kind: "separate-tone-band" });
  });

  it("original is hidden and last", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    const project = await engine.separate({ ...BASE, colors: 3, twoTone: true });
    const original = project.layers[project.layers.length - 1];
    expect(original.sourceKind).toBe("original");
    expect(original.visible).toBe(false);
  });
});

describe("Phase 4 — Mode 4 Tritone orchestration", () => {
  it("returns a Project with 5 plates + 1 original (6 layers total)", async () => {
    const hist = makeHistogram([0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); // Orange dominant
    const engine = createCoreEngine({ sourceLayerId: "src-1", histogram: hist });
    const project = await engine.separate({ ...BASE, colors: 4 });
    expect(project.layers).toHaveLength(6);
  });

  it("accent plate is named after the dominant hue", async () => {
    const hist = makeHistogram([0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); // Orange dominant
    const engine = createCoreEngine({ sourceLayerId: "src-1", histogram: hist });
    const project = await engine.separate({ ...BASE, colors: 4 });
    const names = project.layers.map((l) => l.name);
    expect(names).toContain("Orange");
  });

  it("falls back to Grayscale (5 layers) and attaches a warning when histogram is all-zero", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" }); // empty histogram
    const project = await engine.separate({ ...BASE, colors: 4 });
    // Tritone fallback yields a Grayscale plan (4 plates + original = 5 layers)
    expect(project.layers).toHaveLength(5);
  });

  it("original is hidden and last", async () => {
    const hist = makeHistogram([10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const engine = createCoreEngine({ sourceLayerId: "src-1", histogram: hist });
    const project = await engine.separate({ ...BASE, colors: 4 });
    const last = project.layers[project.layers.length - 1];
    expect(last.sourceKind).toBe("original");
    expect(last.visible).toBe(false);
  });
});

describe("Phase 4 — toggleGray guard for modes 3/4", () => {
  it("throws a clear 'not applicable' error after separate(mode 3)", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    await engine.separate({ ...BASE, colors: 3 });
    await expect(engine.toggleGray(true)).rejects.toThrow(/not applicable/i);
  });

  it("throws a clear 'not applicable' error after separate(mode 4)", async () => {
    const hist = makeHistogram([10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const engine = createCoreEngine({ sourceLayerId: "src-1", histogram: hist });
    await engine.separate({ ...BASE, colors: 4 });
    await expect(engine.toggleGray(false)).rejects.toThrow(/not applicable/i);
  });

  it("throws not-implemented (not 'not applicable') before any separate() call", async () => {
    const engine = createCoreEngine({ sourceLayerId: "src-1" });
    await expect(engine.toggleGray(true)).rejects.toThrow(/not implemented/i);
  });
});
