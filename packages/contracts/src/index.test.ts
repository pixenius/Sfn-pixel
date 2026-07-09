import { describe, expect, it } from "vitest";
import type { FilterSpec, PlatePlan, SeparationMode, SeparationSettings } from "./index";
import { SIX_HUE_NAMES, TWELVE_HUE_NAMES, createImageRepresentation } from "./index";

describe("hue name tables", () => {
  it("has six entries for 6-color separation", () => {
    expect(SIX_HUE_NAMES).toHaveLength(6);
  });

  it("has twelve entries for 12-color separation", () => {
    expect(TWELVE_HUE_NAMES).toHaveLength(12);
  });

  it("starts both tables at Red", () => {
    expect(SIX_HUE_NAMES[0]).toBe("Red");
    expect(TWELVE_HUE_NAMES[0]).toBe("Red");
  });
});

describe("createImageRepresentation", () => {
  it("returns representation when buffer length matches width × height × 4", () => {
    const pixels = new Uint8Array(2 * 2 * 4);
    const repr = createImageRepresentation(pixels, { width: 2, height: 2 });
    expect(repr.pixels).toBe(pixels);
    expect(repr.size).toEqual({ width: 2, height: 2 });
  });

  it("throws with a diagnostic message when buffer length is wrong", () => {
    const pixels = new Uint8Array(10);
    expect(() => createImageRepresentation(pixels, { width: 2, height: 2 }))
      .toThrow("pixels.length (10) ≠ width × height × 4");
  });

  it("passes meta through unchanged", () => {
    const pixels = new Uint8Array(4);
    const meta = { filename: "test.png", mimeType: "image/png" };
    const repr = createImageRepresentation(pixels, { width: 1, height: 1 }, meta);
    expect(repr.meta).toBe(meta);
  });
});

describe("separation mode contracts", () => {
  it("allows the legacy and extension mode values", () => {
    const modes: SeparationMode[] = [6, 12, 3, 4];

    expect(modes).toEqual([6, 12, 3, 4]);
  });

  it("supports the Phase 1 settings shape", () => {
    const settings: SeparationSettings = {
      colors: 6,
      includeGray: false,
      smartMerge: false,
      smartMergeThreshold: 2,
      twoTone: false,
      tritoneDesaturate: false,
      toneThresholds: [0.25, 0.5, 0.75],
    };

    expect(settings.colors).toBe(6);
    expect(settings.toneThresholds).toEqual([0.25, 0.5, 0.75]);
  });

  it("keeps existing filters and adds extension filter specs", () => {
    const filters: FilterSpec[] = [
      { kind: "overlay", rgba: [1, 0, 0, 1] },
      { kind: "saturation", value: 0 },
      { kind: "levels", minInput: 0, gamma: 1, maxInput: 1, minOutput: 0, maxOutput: 1 },
      { kind: "curves", nodes: [[0, 0], [1, 1]], linear: true },
      { kind: "separate-hue", hue: "Red", arc: 60, quadtone: false },
      { kind: "separate-black", quadtone: false },
      { kind: "separate-gray", quadtone: true },
      { kind: "separate-white", quadtone: false },
      { kind: "separate-whitebase", quadtone: true },
      { kind: "blend", mode: "linear-burn" },
      { kind: "luminance", weights: "rec601" },
      { kind: "separate-tone-band", lower: 0, upper: 0.25, softness: 0 },
    ];

    expect(filters.map((filter) => filter.kind)).toContain("luminance");
    expect(filters.map((filter) => filter.kind)).toContain("separate-tone-band");
  });

  it("supports filter chains while keeping the legacy single-filter field", () => {
    const filter: FilterSpec = { kind: "luminance", weights: "rec601" };
    const plate: PlatePlan = {
      id: "plate-1",
      name: "Gray",
      filter,
      filters: [filter, { kind: "separate-gray", quadtone: true }],
      visible: true,
    };

    expect(plate.filter).toBe(filter);
    expect(plate.filters).toHaveLength(2);
  });

  it("allows false overlay for legacy White and WhiteBase plates", () => {
    const plate: PlatePlan = {
      id: "plate-2",
      name: "WhiteBase",
      filter: { kind: "separate-whitebase", quadtone: true },
      filters: [{ kind: "separate-whitebase", quadtone: true }],
      overlay: false,
      visible: true,
    };

    expect(plate.overlay).toBe(false);
  });
});
