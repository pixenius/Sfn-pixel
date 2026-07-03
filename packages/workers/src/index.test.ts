import { describe, expect, it } from "vitest";
import { algorithmWorkerApi } from "./index";

describe("Phase 4A stub", () => {
  it("worker proxies throw not-implemented until they are wired up", async () => {
    await expect(algorithmWorkerApi.calculateHistogram.run({ pixels: new Uint8Array(), width: 0, height: 0 })).rejects.toThrow(
      /not implemented/i,
    );
  });
});
