import type {
  BlendMode,
  CoreEngine,
  CoreEvent,
  FilterSpec,
  ImageExportOptions,
  ImageRepresentation,
  LayerId,
  Project,
  SeparationSettings,
} from "@sfn-ink-suite/contracts";

const NOT_IMPLEMENTED = (fn: string): never => {
  throw new Error(`@sfn-ink-suite/core: CoreEngine.${fn} is not implemented yet (Phase 8).`);
};

// Orchestrates packages/algorithms + packages/renderer + packages/export
// behind the CoreEngine contract. Real implementation lands in Phase 8,
// after the renderer adapter (Phase 7) reproduces golden fixtures.
export class FlatGlCoreEngine implements CoreEngine {
  async open(_source: File): Promise<ImageRepresentation> {
    return NOT_IMPLEMENTED("open");
  }

  async separate(_settings: SeparationSettings): Promise<Project> {
    return NOT_IMPLEMENTED("separate");
  }

  async toggleGray(_enabled: boolean): Promise<Project> {
    return NOT_IMPLEMENTED("toggleGray");
  }

  async setFilter(_layerId: LayerId, _filter: FilterSpec): Promise<void> {
    return NOT_IMPLEMENTED("setFilter");
  }

  async removeFilter(_layerId: LayerId, _kind: FilterSpec["kind"]): Promise<void> {
    return NOT_IMPLEMENTED("removeFilter");
  }

  setLayerVisibility(_layerId: LayerId, _visible: boolean): void {
    return NOT_IMPLEMENTED("setLayerVisibility");
  }

  renameLayer(_layerId: LayerId, _name: string): void {
    return NOT_IMPLEMENTED("renameLayer");
  }

  async mergeLayers(_sourceId: LayerId, _targetId: LayerId, _blendMode?: BlendMode): Promise<void> {
    return NOT_IMPLEMENTED("mergeLayers");
  }

  async removeLayer(_layerId: LayerId): Promise<void> {
    return NOT_IMPLEMENTED("removeLayer");
  }

  async exportLayer(_layerId: LayerId, _options: ImageExportOptions): Promise<Uint8Array> {
    return NOT_IMPLEMENTED("exportLayer");
  }

  async reset(): Promise<Project> {
    return NOT_IMPLEMENTED("reset");
  }

  clear(): void {
    return NOT_IMPLEMENTED("clear");
  }

  destroy(): void {
    return NOT_IMPLEMENTED("destroy");
  }

  on(_listener: (event: CoreEvent) => void): () => void {
    return NOT_IMPLEMENTED("on");
  }
}

export function createCoreEngine(): CoreEngine {
  return new FlatGlCoreEngine();
}
