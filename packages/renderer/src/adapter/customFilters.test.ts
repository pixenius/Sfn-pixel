import { describe, expect, it } from "vitest";
import { bandInkRef, luminanceRef } from "./customFilters";

// NaN gate alternative (Phase 3 review note): validate the GLSL shader formula
// in pure TypeScript on a synthetic gradient.  GPU rendering is deferred to
// the browser harness in Phase 6/8.

const T1 = 0.25;
const T2 = 0.5;
const T3 = 0.75;

const BANDS = [
  { name: "Black", lower: 0,  upper: T1    },
  { name: "Gray2", lower: T1, upper: T2    },
  { name: "Gray1", lower: T2, upper: T3    },
  { name: "White", lower: T3, upper: 1.001 },
] as const;

describe("luminanceRef — Rec.601 formula", () => {
  it("returns correct values for pure RGB primaries (normalized 0..1 inputs)", () => {
    expect(luminanceRef(1, 0, 0)).toBeCloseTo(0.299, 5);
    expect(luminanceRef(0, 1, 0)).toBeCloseTo(0.587, 5);
    expect(luminanceRef(0, 0, 1)).toBeCloseTo(0.114, 5);
  });

  it("returns 0 for black and ~1 for white (Rec.601 weights sum to 0.9999...)", () => {
    expect(luminanceRef(0, 0, 0)).toBe(0);
    expect(luminanceRef(1, 1, 1)).toBeCloseTo(1, 10);
  });
});

describe("bandInkRef — hard mode (softness=0)", () => {
  it("pure red (v≈0.299) falls in Gray2 band [0.25, 0.5)", () => {
    const v = luminanceRef(1, 0, 0); // ≈ 0.299
    expect(bandInkRef(v, T1, T2, 0)).toBe(1);   // Gray2 → ink
    expect(bandInkRef(v, 0,  T1, 0)).toBe(0);   // Black → no ink
    expect(bandInkRef(v, T2, T3, 0)).toBe(0);   // Gray1 → no ink
    expect(bandInkRef(v, T3, 1.001, 0)).toBe(0); // White → no ink
  });

  it("pure green (v≈0.587) falls in Gray1 band [0.5, 0.75)", () => {
    const v = luminanceRef(0, 1, 0); // ≈ 0.587
    expect(bandInkRef(v, T2, T3, 0)).toBe(1);
    expect(bandInkRef(v, T1, T2, 0)).toBe(0);
  });

  it("pure blue (v≈0.114) falls in Black band [0, 0.25)", () => {
    const v = luminanceRef(0, 0, 1); // ≈ 0.114
    expect(bandInkRef(v, 0, T1, 0)).toBe(1);
    expect(bandInkRef(v, T1, T2, 0)).toBe(0);
  });

  it("bands are mutually exclusive and cover [0,1] for 256 luminance steps", () => {
    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      const sum = BANDS.reduce((acc, b) => acc + bandInkRef(v, b.lower, b.upper, 0), 0);
      expect(sum).toBe(1);
    }
  });

  it("produces no NaN or Infinity for all 256 luminance steps (NaN gate)", () => {
    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      for (const band of BANDS) {
        const ink = bandInkRef(v, band.lower, band.upper, 0);
        expect(Number.isFinite(ink)).toBe(true);
      }
    }
  });
});

describe("bandInkRef — soft mode (softness=0.05)", () => {
  it("returns values in [0,1] for all 256 luminance steps", () => {
    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      for (const band of BANDS) {
        const ink = bandInkRef(v, band.lower, band.upper, 0.05);
        expect(ink).toBeGreaterThanOrEqual(0);
        expect(ink).toBeLessThanOrEqual(1);
        expect(Number.isFinite(ink)).toBe(true);
      }
    }
  });
});
