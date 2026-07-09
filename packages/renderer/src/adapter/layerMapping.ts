import type { FilterSpec, LayerId, RenderLayer } from "@sfn-ink-suite/contracts";
import type { FlatGlLayer } from "../flatgl/types";

export interface LayerRecord {
  readonly legacyLayer: FlatGlLayer;
  readonly renderLayer: RenderLayer;
}

function legacyLayerId(legacyLayer: FlatGlLayer, fallbackId: LayerId): LayerId {
  return legacyLayer.uuid ?? fallbackId;
}

export function createRenderLayer(
  legacyLayer: FlatGlLayer,
  fallbackId: LayerId,
  filters: FilterSpec[] = [],
): RenderLayer {
  return {
    id: legacyLayerId(legacyLayer, fallbackId),
    name: legacyLayer.name,
    visible: legacyLayer.visible,
    zIndex: legacyLayer.zIndex,
    blendMode: legacyLayer.blendMode === undefined ? undefined : "linear-burn",
    filters: [...filters],
  };
}

export function syncRenderLayer(renderLayer: RenderLayer, legacyLayer: FlatGlLayer, filters?: FilterSpec[]): void {
  renderLayer.name = legacyLayer.name;
  renderLayer.visible = legacyLayer.visible;
  renderLayer.zIndex = legacyLayer.zIndex;
  renderLayer.blendMode = legacyLayer.blendMode === undefined ? undefined : "linear-burn";
  if (filters) {
    renderLayer.filters = [...filters];
  }
}
