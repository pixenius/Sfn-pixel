import type { LayerExporter, RenderLayer } from "@sfn-ink-suite/contracts";

// Layer.export() pipeline per export-engine.md: force-visible, resize,
// extract, restore. Real implementation lands in Phase 6/8 alongside the
// renderer adapter.
export const layerExporter: LayerExporter = {
  async exportLayer(_layer: RenderLayer, _options) {
    throw new Error("@sfn-ink-suite/export: LayerExporter.exportLayer is not implemented yet (Phase 6).");
  },
};
