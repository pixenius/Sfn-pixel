/**
 * Fixture-histogram gate.
 *
 * Verifies that histogramService.calculate() produces the exact values used as
 * seeds in the Phase 6 extension goldens (feature/coming-soon-modes), when fed
 * real fixture pixels decoded by sharp when the native module is available.
 * This closes the loop between:
 *
 *   Phase 6 seeds  ← browser Canvas 2D (harness capture)
 *   This test       ← Node sharp decode (independent path)
 *
 * If both paths agree, the seeds are proven correct from two independent
 * sources, not just transcribed.
 *
 * pure-red uses synthetic pixels (all R=255,G=0,B=0,A=255) rather than a
 * fixture file: the assertion is about histogram math (does pure red go to
 * twelveHueSplits[0]?), not about file decoding.
 */
import path from "path";
import { describe, expect, it } from "vitest";
import { histogramService } from "./index";

const FIXTURES = path.join(__dirname, "../../../tests/fixtures");
const SHARP_SKIP_REASON =
  "sharp native module unavailable or blocked by local policy; fixture histogram image-decode test skipped locally.";

let sharp: typeof import("sharp")["default"] | undefined;
let sharpUnavailableReason = "";

try {
  sharp = (await import("sharp")).default;
} catch (error) {
  sharpUnavailableReason = error instanceof Error ? error.message : String(error);
}

function itWithSharp(name: string, fn: () => Promise<void>): void {
  if (sharp) {
    it(name, fn);
    return;
  }
  it.skip(`${name} — ${SHARP_SKIP_REASON}`, fn);
}

async function decodePixels(filename: string): Promise<Uint8Array> {
  const decoder = sharp;
  expect(decoder, `${SHARP_SKIP_REASON} ${sharpUnavailableReason}`).toBeDefined();
  const { data } = await decoder!(path.join(FIXTURES, filename))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
}

describe("fixture-histogram gate — Phase 6 seed verification", () => {
  itWithSharp("rgb-small: white=9997, twelveHueSplits[0]=3 (mostly white + 3 red pixels)", async () => {
    const pixels = await decodePixels("rgb-small.png");
    const h = histogramService.calculate(pixels);
    expect(h.white).toBe(9997);
    expect(h.twelveHueSplits[0]).toBe(3);
    expect(h.twelveHueSplits.slice(1).every((v) => v === 0)).toBe(true);
    expect(h.transparent).toBe(0);
  });

  it("pure-red (96×96 synthetic): twelveHueSplits[0]=9216, all other buckets zero", () => {
    // Synthetic 96×96 image: every pixel R=255 G=0 B=0 A=255.
    // Avoids adding a fixture to tests/fixtures/ (which the Phase 4B extractor
    // tracks with golden data). The assertion is about histogram math only.
    const pixels = new Uint8Array(96 * 96 * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 255; pixels[i + 1] = 0; pixels[i + 2] = 0; pixels[i + 3] = 255;
    }
    const h = histogramService.calculate(pixels);
    expect(h.twelveHueSplits[0]).toBe(9216);
    expect(h.twelveHueSplits.slice(1).every((v) => v === 0)).toBe(true);
    expect(h.white).toBe(0);
    expect(h.transparent).toBe(0);
  });

  itWithSharp("transparent (100×100): all pixels transparent, all histogram fields zero", async () => {
    const pixels = await decodePixels("transparent.png");
    const h = histogramService.calculate(pixels);
    expect(h.transparent).toBe(10000);
    expect(h.white).toBe(0);
    expect(h.black).toBe(0);
    expect(h.gray).toBe(0);
    expect(h.twelveHueSplits.every((v) => v === 0)).toBe(true);
  });
});
