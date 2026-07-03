import type { CommandExecutor, CoreEngine } from "@sfn-ink-suite/contracts";

// Adapts a real CoreEngine to the CommandExecutor contract expected by
// @sfn-ink-suite/history's HistoryStore. This is the one place allowed to wire
// core + history together (blueprint Section 2.2). Real command dispatch
// and snapshot/restore land in Phase 9.
export function createCommandExecutor(_engine: CoreEngine): CommandExecutor {
  return {
    async execute(_command) {
      throw new Error("@sfn-ink-suite/web domain: CommandExecutor.execute is not implemented yet (Phase 9).");
    },
    snapshot() {
      throw new Error("@sfn-ink-suite/web domain: CommandExecutor.snapshot is not implemented yet (Phase 9).");
    },
    async restore(_snapshot) {
      throw new Error("@sfn-ink-suite/web domain: CommandExecutor.restore is not implemented yet (Phase 9).");
    },
  };
}
