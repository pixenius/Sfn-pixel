import { describe, expect, it } from "vitest";
import type { CommandExecutor } from "@sfn-ink-suite/contracts";
import { createHistoryStore } from "./index";

const noopExecutor: CommandExecutor = {
  async execute() {},
  snapshot() {
    return undefined;
  },
  async restore() {},
};

describe("Phase 4A stub", () => {
  it("has nothing to undo/redo before any command is applied", () => {
    const store = createHistoryStore(noopExecutor);
    expect(store.canUndo()).toBe(false);
    expect(store.canRedo()).toBe(false);
  });

  it("apply throws not-implemented until Phase 9", async () => {
    const store = createHistoryStore(noopExecutor);
    await expect(store.apply({ type: "resetSeparation" })).rejects.toThrow(/not implemented/i);
  });
});
