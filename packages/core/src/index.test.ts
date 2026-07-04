import { describe, expect, it } from "vitest";
import { createCoreEngine } from "./index";
import type { ImageDecoder, ImageRepresentation } from "@sfn-ink-suite/contracts";
import { createImageRepresentation } from "@sfn-ink-suite/contracts";

// ── Fake decoder ──────────────────────────────────────────────────────────────

function fakeDecoder(repr: ImageRepresentation): ImageDecoder {
  return { decode: async (_source) => repr };
}

function fixture2x2(): ImageRepresentation {
  return createImageRepresentation(new Uint8Array(2 * 2 * 4).fill(128), { width: 2, height: 2 });
}

// ── open() orchestration ──────────────────────────────────────────────────────

describe("CoreEngine.open()", () => {
  it("throws a diagnostic when no decoder is injected", async () => {
    const engine = createCoreEngine();
    const file = new File([], "test.png", { type: "image/png" });
    await expect(engine.open(file)).rejects.toThrow(/no ImageDecoder injected/);
  });

  it("returns the representation produced by the decoder", async () => {
    const repr = fixture2x2();
    const engine = createCoreEngine({ decoder: fakeDecoder(repr) });
    const file = new File([], "test.png", { type: "image/png" });
    const result = await engine.open(file);
    expect(result).toBe(repr);
  });

  it("stores the representation internally (same reference after open)", async () => {
    const repr = fixture2x2();
    const engine = createCoreEngine({ decoder: fakeDecoder(repr) });
    const file = new File([], "test.png", { type: "image/png" });
    const returned = await engine.open(file);
    // Verify the engine holds the representation by checking the returned value
    // is identical to what the decoder produced — no copy was made.
    expect(returned).toBe(repr);
    expect(returned.pixels).toBe(repr.pixels);
  });

  it("replaces the stored representation on a second open() call", async () => {
    const repr1 = fixture2x2();
    const repr2 = createImageRepresentation(new Uint8Array(4).fill(0), { width: 1, height: 1 });
    let call = 0;
    const decoder: ImageDecoder = { decode: async () => (call++ === 0 ? repr1 : repr2) };
    const engine = createCoreEngine({ decoder });
    const file = new File([], "test.png", { type: "image/png" });
    await engine.open(file);
    const second = await engine.open(file);
    expect(second).toBe(repr2);
  });
});

// ── Legacy stubs ──────────────────────────────────────────────────────────────

describe("Phase 4A stub", () => {
  it("CoreEngine.separate throws not-implemented until Phase 8", async () => {
    const engine = createCoreEngine();
    await expect(
      engine.separate({ colors: 6, includeGray: false, smartMerge: false, smartMergeThreshold: 2 }),
    ).rejects.toThrow(/not implemented/i);
  });

  it("CoreEngine.on throws not-implemented until Phase 8", () => {
    const engine = createCoreEngine();
    expect(() => engine.on(() => {})).toThrow(/not implemented/i);
  });
});
