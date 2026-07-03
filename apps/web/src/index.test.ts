import { describe, expect, it } from "vitest";
import type { CoreEngine } from "@sfn-ink-suite/contracts";
import { createCommandExecutor, telemetryService } from "./index";

describe("Phase 4A stub", () => {
  it("telemetryService.trackExport never throws (Decision 4)", () => {
    expect(() => telemetryService.trackExport({ projectId: "p1", layerCount: 9, colors: 12 })).not.toThrow();
  });

  it("domain executor throws not-implemented until Phase 9", async () => {
    const executor = createCommandExecutor({} as CoreEngine);
    await expect(executor.execute({ type: "resetSeparation" })).rejects.toThrow(/not implemented/i);
  });
});
