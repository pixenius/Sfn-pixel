import { describe, expect, it } from "vitest";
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
