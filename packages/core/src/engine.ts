import type {
  BlendMode,
  CoreEngine,
  CoreEvent,
  FilterSpec,
  Histogram,
  ImageExportOptions,
  LayerId,
  LayerModel,
  Project,
  SeparationPlan,
  SeparationSettings,
} from "@sfn-ink-suite/contracts";
import { separationPlanner } from "@sfn-ink-suite/algorithms";
import { generateId } from "@sfn-ink-suite/shared";

const NOT_IMPLEMENTED = (fn: string): never => {
  throw new Error(`@sfn-ink-suite/core: CoreEngine.${fn} is not implemented yet (Phase 8).`);
};

const EMPTY_HISTOGRAM: Histogram = {
  white: 0,
  black: 0,
  gray: 0,
  transparent: 0,
  hueDegrees: new Float32Array(360),
  sixHueSplits: [0, 0, 0, 0, 0, 0],
  twelveHueSplits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

/** Test-seeding options — production always goes through open(). */
export interface CoreEngineOptions {
  sourceLayerId?: string;
  histogram?: Histogram;
}

function planToProject(
  sourceLayerId: string,
  plan: SeparationPlan,
  settings: SeparationSettings,
): Project {
  const plates: LayerModel[] = plan.plates.map((plate, i) => ({
    id: plate.id,
    name: plate.name,
    visible: plate.visible,
    zIndex: i,
    blendMode: plate.blendMode,
    // Filter chain order [PROVEN]: separation filters first, overlay last.
    // The {kind:"blend"} spec is derived FROM plate.blendMode here in the orchestrator
    // and never injected from outside; the renderer reads blendMode directly.
    filters: [
      ...(plate.filters ?? (plate.filter ? [plate.filter] : [])),
      ...(plate.overlay ? [{ kind: "overlay" as const, rgba: plate.overlay }] : []),
    ],
    sourceKind: "plate" as const,
    overlay: plate.overlay,
  }));

  // Mirror completeSeparation: original hidden and moved to last position.
  const sourceLayer: LayerModel = {
    id: sourceLayerId,
    name: "Original",
    visible: false,
    zIndex: plates.length,
    filters: [],
    sourceKind: "original",
  };

  return {
    id: generateId(),
    name: "Separation",
    // Real canvas dimensions come from open() in Phase 8.
    size: { width: 0, height: 0 },
    layers: [...plates, sourceLayer],
    settings,
  };
}

export class FlatGlCoreEngine implements CoreEngine {
  private readonly _sourceLayerId: string | null;
  private readonly _seedHistogram: Histogram;
  private _project: Project | null = null;
  private _currentSettings: SeparationSettings | null = null;

  constructor(opts: CoreEngineOptions = {}) {
    this._sourceLayerId = opts.sourceLayerId ?? null;
    this._seedHistogram = opts.histogram ?? EMPTY_HISTOGRAM;
  }

  async open(_source: File): Promise<Project> {
    return NOT_IMPLEMENTED("open");
  }

  async separate(settings: SeparationSettings): Promise<Project> {
    // Legacy modes deferred to Phase 8.
    if (settings.colors === 6 || settings.colors === 12) {
      return NOT_IMPLEMENTED("separate");
    }

    const srcId = this._sourceLayerId;
    if (!srcId) {
      throw new Error(
        "@sfn-ink-suite/core: CoreEngine.separate — no source layer loaded; call open() first.",
      );
    }

    const plan = separationPlanner.plan({
      sourceLayerId: srcId,
      histogram: this._seedHistogram,
      settings,
    });

    this._currentSettings = settings;
    this._project = planToProject(srcId, plan, settings);
    return this._project;
  }

  async toggleGray(_enabled: boolean): Promise<Project> {
    const mode = this._currentSettings?.colors;
    if (mode === 3 || mode === 4) {
      throw new Error(
        `@sfn-ink-suite/core: CoreEngine.toggleGray is not applicable in mode ${mode} ` +
          "(gray is a fixed plate — use separate() to change mode settings).",
      );
    }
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

export function createCoreEngine(opts?: CoreEngineOptions): CoreEngine {
  return new FlatGlCoreEngine(opts);
}
