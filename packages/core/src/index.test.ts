import { describe, expect, it } from "vitest";
import { createCoreEngine } from "./index";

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
