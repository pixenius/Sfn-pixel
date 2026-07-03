import { describe, expect, it } from "vitest";
import {
  BLEND_MODE,
  DEFAULT_LUMINANCE_WEIGHTS,
  DEFAULT_SEPARATION_MODE,
  DEFAULT_SEPARATION_SETTINGS,
  DEFAULT_TONE_THRESHOLDS,
  DEFAULT_TRITONE_DESATURATE,
  DEFAULT_TWO_TONE,
  OverlayColors,
  generateId,
  hslaToRgba,
  hsvaToRgba,
  rgbaToHsla,
  rgbaToHsva,
  rgbToHue,
} from "./index";

describe("constants", () => {
  it("freezes the recovered linear-burn blend mode value", () => {
    expect(BLEND_MODE.LINEAR_BURN).toBe(100);
  });

  it("has no overlay color for White/WhiteBase", () => {
    expect(OverlayColors.White).toBe(false);
    expect(OverlayColors.WhiteBase).toBe(false);
  });

  it("defines backward-compatible default separation settings", () => {
    expect(DEFAULT_SEPARATION_MODE).toBe(6);
    expect(DEFAULT_TWO_TONE).toBe(false);
    expect(DEFAULT_TRITONE_DESATURATE).toBe(false);
    expect(DEFAULT_TONE_THRESHOLDS).toEqual([0.25, 0.5, 0.75]);
    expect(DEFAULT_LUMINANCE_WEIGHTS).toBe("rec601");
    expect(DEFAULT_SEPARATION_SETTINGS).toEqual({
      colors: 6,
      includeGray: false,
      smartMerge: false,
      smartMergeThreshold: 2,
      twoTone: false,
      tritoneDesaturate: false,
      toneThresholds: [0.25, 0.5, 0.75],
    });
  });
});

describe("Phase 5 - Color conversions", () => {
  it("converts RGBA to HSLA and back", () => {
    const red: [number, number, number, number] = [255, 0, 0, 255];
    const hsla = rgbaToHsla(red);
    expect(hsla[0]).toBeCloseTo(0, 1); // Hue red
    expect(hsla[1]).toBeCloseTo(1, 1); // Full saturation
    const back = hslaToRgba(hsla);
    expect(back[0]).toBeCloseTo(red[0], -1);
    expect(back[1]).toBeCloseTo(red[1], -1);
    expect(back[2]).toBeCloseTo(red[2], -1);
  });

  it("converts RGBA to HSVA and back", () => {
    const green: [number, number, number, number] = [0, 255, 0, 255];
    const hsva = rgbaToHsva(green);
    expect(hsva[0]).toBeCloseTo(1 / 3, 1); // Hue green
    expect(hsva[1]).toBeCloseTo(1, 1); // Full saturation
    expect(hsva[2]).toBeCloseTo(1, 1); // Full value
    const back = hsvaToRgba(hsva);
    expect(back[0]).toBeCloseTo(green[0], -1);
    expect(back[1]).toBeCloseTo(green[1], -1);
    expect(back[2]).toBeCloseTo(green[2], -1);
  });

  it("generates unique IDs", () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).toBeDefined();
    expect(id2).toBeDefined();
    expect(id1).not.toBe(id2);
    expect(id1.length).toBeGreaterThan(0);
  });

  it("extracts hue from RGB", () => {
    const hueRed = rgbToHue([255, 0, 0]);
    const hueGreen = rgbToHue([0, 255, 0]);
    const hueBlue = rgbToHue([0, 0, 255]);
    expect(hueRed).toBeCloseTo(0, 1);
    expect(hueGreen).toBeCloseTo(1 / 3, 1);
    expect(hueBlue).toBeCloseTo(2 / 3, 1);
  });
});
