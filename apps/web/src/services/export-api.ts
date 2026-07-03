import type { ExportApi } from "@sfn-ink-suite/contracts";

// Local export only — no network round trip required before producing
// output (Decision 4). Real ZIP packaging lands in Phase 11.
export const exportApi: ExportApi = {
  async exportProject(_layers) {
    throw new Error("@sfn-ink-suite/web services: ExportApi.exportProject is not implemented yet (Phase 11).");
  },
};
