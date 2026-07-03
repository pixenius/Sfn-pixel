import type { CommandExecutor, HistoryStore } from "@sfn-ink-suite/contracts";

// Built against CommandExecutor, not against CoreEngine directly —
// apps/web/domain is the only place that adapts a real CoreEngine to this
// contract (blueprint Section 2.2). Apply/undo/redo land in Phase 9; an
// empty stack correctly has nothing to undo/redo, so canUndo/canRedo are
// real (not stubbed) here.
export function createHistoryStore(_executor: CommandExecutor): HistoryStore {
  return {
    async apply(_command) {
      throw new Error("@sfn-ink-suite/history: HistoryStore.apply is not implemented yet (Phase 9).");
    },
    async undo() {
      throw new Error("@sfn-ink-suite/history: HistoryStore.undo is not implemented yet (Phase 9).");
    },
    async redo() {
      throw new Error("@sfn-ink-suite/history: HistoryStore.redo is not implemented yet (Phase 9).");
    },
    canUndo() {
      return false;
    },
    canRedo() {
      return false;
    },
  };
}
