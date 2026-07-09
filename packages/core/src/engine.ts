import { histogramService, separationPlanner } from "@sfn-ink-suite/algorithms";
import type {
  BlendMode,
  CoreEngine,
  CoreEvent,
  FilterSpec,
  HistogramService,
  ImageDecoder,
  ImageExportOptions,
  ImageRepresentation,
  LayerId,
  LayerModel,
  MergePlan,
  PlatePlan,
  Project,
  RenderLayer,
  Renderer,
  SeparationPlanner,
  SeparationSettings,
} from "@sfn-ink-suite/contracts";
import { generateId } from "@sfn-ink-suite/shared";

const NOT_IMPLEMENTED = (fn: string): never => {
  throw new Error(`@sfn-ink-suite/core: CoreEngine.${fn} is not implemented yet (Phase 8).`);
};

const PROJECT_NAME_FALLBACK = "SFN Ink-Suite Project";

function isLegacyMode(value: number): value is 6 | 12 {
  return value === 6 || value === 12;
}

function makeOverlayFilter(overlay: PlatePlan["overlay"]): FilterSpec[] {
  if (overlay === false || overlay === undefined) {
    return [];
  }
  return [{ kind: "overlay", rgba: overlay }];
}

function buildExecutionFilters(plate: PlatePlan): FilterSpec[] {
  return [...(plate.filters ?? (plate.filter ? [plate.filter] : [])), ...makeOverlayFilter(plate.overlay)];
}

function cloneSettings(settings: SeparationSettings): SeparationSettings {
  return {
    ...settings,
    toneThresholds: [...settings.toneThresholds] as [number, number, number],
  };
}

export interface CoreEngineOptions {
  decoder?: ImageDecoder;
  renderer?: Renderer;
  planner?: SeparationPlanner;
  histogramService?: HistogramService;
}

export class FlatGlCoreEngine implements CoreEngine {
  private readonly _decoder: ImageDecoder | null;
  private readonly _renderer: Renderer | null;
  private readonly _planner: SeparationPlanner;
  private readonly _histogramService: HistogramService;
  private _representation: ImageRepresentation | null = null;
  private _sourceFile: File | null = null;
  private _project: Project | null = null;
  private readonly _renderLayers = new Map<LayerId, RenderLayer>();

  constructor(opts: CoreEngineOptions = {}) {
    this._decoder = opts.decoder ?? null;
    this._renderer = opts.renderer ?? null;
    this._planner = opts.planner ?? separationPlanner;
    this._histogramService = opts.histogramService ?? histogramService;
  }

  async open(source: File): Promise<ImageRepresentation> {
    if (!this._decoder) {
      throw new Error(
        "@sfn-ink-suite/core: CoreEngine.open — no ImageDecoder injected. " +
          "Pass a decoder via CoreEngineOptions (browser: CanvasImageDecoder; tests: fake decoder).",
      );
    }
    this._sourceFile = source;
    this._representation = await this._decoder.decode(source);
    return this._representation;
  }

  async separate(settings: SeparationSettings): Promise<Project> {
    const representation = this.requireRepresentation();
    const sourceFile = this.requireSourceFile();
    const renderer = this.requireRenderer();

    if (!isLegacyMode(settings.colors)) {
      throw new Error(
        `@sfn-ink-suite/core: CoreEngine.separate on feature/phase-8 supports only legacy 6 or 12 modes; received ${settings.colors}.`,
      );
    }

    this.disposeRenderLayers();

    const histogram = this._histogramService.calculate(
      representation.pixels,
      representation.size.width,
      representation.size.height,
    );
    const plan = this._planner.plan({
      sourceLayerId: "source",
      histogram,
      settings,
    });

    const sourceLayer = await renderer.createLayer(sourceFile);
    this._renderLayers.set(sourceLayer.id, sourceLayer);

    const createdLayerIds: LayerId[] = [];
    const projectLayers: LayerModel[] = [];

    for (const [index, plate] of plan.plates.entries()) {
      const renderLayer = plate.name === "Original" ? sourceLayer : await renderer.clone(sourceLayer);
      this._renderLayers.set(renderLayer.id, renderLayer);
      createdLayerIds.push(renderLayer.id);

      renderer.renameLayer(renderLayer, plate.name);
      renderer.setZIndex(renderLayer, index);

      const executionFilters = buildExecutionFilters(plate);
      await renderer.applyFilters(renderLayer, executionFilters);
      renderer.setBlendMode(renderLayer, plate.blendMode);
      renderer.setVisibility(renderLayer, plate.visible);

      projectLayers.push({
        id: renderLayer.id,
        name: plate.name,
        visible: plate.visible,
        zIndex: index,
        blendMode: plate.blendMode,
        filters: executionFilters,
        sourceKind: plate.name === "Original" ? "original" : "plate",
        overlay: plate.overlay,
      });
    }

    await this.executeMergePlan(plan.merges, projectLayers);

    const project: Project = {
      id: generateId(),
      name: representation.meta?.filename ?? sourceFile.name ?? PROJECT_NAME_FALLBACK,
      size: representation.size,
      layers: [...projectLayers].sort((left, right) => left.zIndex - right.zIndex),
      settings: cloneSettings(settings),
      separation: {
        plan,
        createdLayerIds,
        mergeOperations: [...plan.merges],
        warnings: [...(plan.warnings ?? [])],
      },
    };

    this._project = project;
    return project;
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
    this.disposeRenderLayers();
    this._renderer?.destroy();
    this._project = null;
    this._representation = null;
    this._sourceFile = null;
  }

  on(_listener: (event: CoreEvent) => void): () => void {
    return NOT_IMPLEMENTED("on");
  }

  private requireRepresentation(): ImageRepresentation {
    if (!this._representation) {
      throw new Error("@sfn-ink-suite/core: CoreEngine.separate requires open() before separation.");
    }
    return this._representation;
  }

  private requireSourceFile(): File {
    if (!this._sourceFile) {
      throw new Error("@sfn-ink-suite/core: CoreEngine.separate requires an opened source file.");
    }
    return this._sourceFile;
  }

  private requireRenderer(): Renderer {
    if (!this._renderer) {
      throw new Error(
        "@sfn-ink-suite/core: CoreEngine.separate — no Renderer injected. " +
          "Pass a renderer via CoreEngineOptions (browser: FlatGlRendererAdapter; tests: fake renderer).",
      );
    }
    return this._renderer;
  }

  private async executeMergePlan(merges: MergePlan[], layers: LayerModel[]): Promise<void> {
    if (!this._renderer || merges.length === 0) {
      return;
    }

    for (const merge of merges) {
      const sourceIndex = layers.findIndex((layer) => layer.name === merge.sourceName);
      const targetIndex = layers.findIndex((layer) => layer.name === merge.targetName);
      if (sourceIndex === -1 || targetIndex === -1) {
        continue;
      }

      const sourceModel = layers[sourceIndex]!;
      const targetModel = layers[targetIndex]!;
      const sourceRenderLayer = this._renderLayers.get(sourceModel.id);
      const targetRenderLayer = this._renderLayers.get(targetModel.id);
      if (!sourceRenderLayer || !targetRenderLayer) {
        continue;
      }

      await this._renderer.merge(sourceRenderLayer, targetRenderLayer, sourceModel.blendMode ?? "linear-burn");
      this._renderer.renameLayer(targetRenderLayer, targetModel.name);
      targetModel.sourceKind = "merged";
      this._renderLayers.delete(sourceModel.id);
      layers.splice(sourceIndex, 1);
    }
  }

  private disposeRenderLayers(): void {
    if (!this._renderer || this._renderLayers.size === 0) {
      this._renderLayers.clear();
      return;
    }

    for (const renderLayer of this._renderLayers.values()) {
      try {
        this._renderer.removeLayer(renderLayer);
      } catch {
        // Best-effort cleanup only; stale test doubles should not block a fresh separation.
      }
    }
    this._renderLayers.clear();
  }
}

export function createCoreEngine(opts?: CoreEngineOptions): CoreEngine {
  return new FlatGlCoreEngine(opts);
}
