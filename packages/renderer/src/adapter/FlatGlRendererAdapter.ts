import type {
  BlendMode,
  FilterSpec,
  RGBA,
  Renderer,
  RendererSurface,
  RenderLayer,
  Size,
} from "@sfn-ink-suite/contracts";
import { loadFlatGlCore } from "../flatgl/loader";
import { FlatGlSurfaceWrapper } from "../flatgl/wrappers";
import type { FlatGlCanvas, FlatGlCoreModule, FlatGlLayer, FlatGlSurface } from "../flatgl/types";
import { createLegacyFilters, toLegacyBlendMode } from "./filterMapping";
import { createRenderLayer, syncRenderLayer, type LayerRecord } from "./layerMapping";

export interface FlatGlRendererAdapterOptions {
  flatGlCore?: FlatGlCoreModule;
  coreLoader?: () => FlatGlCoreModule;
}

const DEFAULT_EXPORT_OPTIONS = {
  mimeType: null,
  bitDepth: 8,
  colorType: 6,
  xPPU: 2835,
  yPPU: 2835,
} as const;

function isPromiseLike<T>(value: Promise<T> | T): value is Promise<T> {
  return typeof (value as { then?: unknown }).then === "function";
}

export class FlatGlRendererAdapter implements Renderer {
  private readonly coreLoader: () => FlatGlCoreModule;
  private core: FlatGlCoreModule | null = null;
  private canvas: FlatGlCanvas | null = null;
  private layerCounter = 0;
  private readonly layers = new Map<string, LayerRecord>();
  private readonly surfaces = new Set<RendererSurface>();

  constructor(options: FlatGlRendererAdapterOptions = {}) {
    this.coreLoader = options.coreLoader ?? (() => loadFlatGlCore(options.flatGlCore));
  }

  createSurface(options: { container?: HTMLElement; size?: Size }): RendererSurface {
    const core = this.getCore();
    const surfaceOptions = {
      width: options.size?.width,
      height: options.size?.height,
      container: options.container,
      scaleAndPan: false,
    };
    const legacySurface = new core.Surface(surfaceOptions);
    const surface = new FlatGlSurfaceWrapper(legacySurface, options.size);
    if (options.container) {
      surface.setContainer(options.container);
    }
    this.surfaces.add(surface);
    return surface;
  }

  async createLayer(source: File | string | RGBA): Promise<RenderLayer> {
    const canvas = this.getCanvas();
    const layerResult = canvas.addLayer(source);
    const legacyLayer = isPromiseLike(layerResult) ? await layerResult : layerResult;
    return this.registerLayer(legacyLayer);
  }

  async applyFilters(layer: RenderLayer, filters: FilterSpec[]): Promise<void> {
    const record = this.requireLayer(layer);
    const legacyFilters = createLegacyFilters(this.getCore(), filters);
    record.legacyLayer.filters = legacyFilters;

    for (const filter of filters) {
      if (filter.kind === "blend") {
        record.legacyLayer.blendMode = toLegacyBlendMode(this.getCore(), filter.mode);
      }
    }

    record.legacyLayer.applyFilters?.(legacyFilters);
    syncRenderLayer(record.renderLayer, record.legacyLayer, filters);
  }

  renameLayer(layer: RenderLayer, name: string): void {
    const record = this.requireLayer(layer);
    record.legacyLayer.name = name;
    syncRenderLayer(record.renderLayer, record.legacyLayer);
  }

  setVisibility(layer: RenderLayer, visible: boolean): void {
    const record = this.requireLayer(layer);
    record.legacyLayer.visible = visible;
    syncRenderLayer(record.renderLayer, record.legacyLayer);
  }

  setBlendMode(layer: RenderLayer, blendMode?: BlendMode): void {
    const record = this.requireLayer(layer);
    record.legacyLayer.blendMode = blendMode ? toLegacyBlendMode(this.getCore(), blendMode) : undefined;
    syncRenderLayer(record.renderLayer, record.legacyLayer);
  }

  setZIndex(layer: RenderLayer, zIndex: number): void {
    const record = this.requireLayer(layer);
    record.legacyLayer.zIndex = zIndex;
    syncRenderLayer(record.renderLayer, record.legacyLayer);
  }

  async merge(source: RenderLayer, target: RenderLayer, blendMode?: BlendMode): Promise<void> {
    const sourceRecord = this.requireLayer(source);
    const targetRecord = this.requireLayer(target);
    const legacyBlendMode = blendMode ? toLegacyBlendMode(this.getCore(), blendMode) : undefined;

    sourceRecord.legacyLayer.mergeInto?.(targetRecord.legacyLayer, legacyBlendMode);
    this.layers.delete(sourceRecord.renderLayer.id);
    syncRenderLayer(targetRecord.renderLayer, targetRecord.legacyLayer);
  }

  async clone(layer: RenderLayer): Promise<RenderLayer> {
    const record = this.requireLayer(layer);
    const clonedLayer = record.legacyLayer.clone?.(true);
    if (!clonedLayer) {
      throw new Error("@sfn-ink-suite/renderer: @flat-gl/core layer does not expose clone().");
    }

    return this.registerLayer(clonedLayer, record.renderLayer.filters);
  }

  extractPixels(layer: RenderLayer, size?: Size): Uint8Array {
    const record = this.requireLayer(layer);
    const exported = record.legacyLayer.export?.({
      ...DEFAULT_EXPORT_OPTIONS,
      width: size?.width,
      height: size?.height,
    });

    if (exported instanceof Uint8Array) {
      return exported;
    }

    throw new Error("@sfn-ink-suite/renderer: @flat-gl/core layer export did not return raw pixels.");
  }

  removeLayer(layer: RenderLayer): void {
    const record = this.requireLayer(layer);
    record.legacyLayer.remove?.(true);
    this.layers.delete(record.renderLayer.id);
  }

  destroy(): void {
    for (const record of this.layers.values()) {
      record.legacyLayer.destroy?.();
    }
    this.layers.clear();

    for (const surface of this.surfaces) {
      surface.destroy();
    }
    this.surfaces.clear();

    this.canvas?.destroy?.();
    this.canvas = null;
    this.core = null;
  }

  private getCore(): FlatGlCoreModule {
    this.core ??= this.coreLoader();
    return this.core;
  }

  private getCanvas(): FlatGlCanvas {
    if (!this.canvas) {
      const CanvasCtor = this.getCore().Canvas;
      this.canvas = new CanvasCtor({ scaleAndPan: false });
    }

    return this.canvas;
  }

  private registerLayer(legacyLayer: FlatGlLayer, filters: FilterSpec[] = []): RenderLayer {
    const fallbackId = `render-layer-${++this.layerCounter}`;
    const renderLayer = createRenderLayer(legacyLayer, fallbackId, filters);
    this.layers.set(renderLayer.id, { legacyLayer, renderLayer });
    return renderLayer;
  }

  private requireLayer(layer: RenderLayer): LayerRecord {
    const record = this.layers.get(layer.id);
    if (!record) {
      throw new Error(`@sfn-ink-suite/renderer: unknown render layer ${layer.id}.`);
    }

    return record;
  }
}

export function createFlatGlRenderer(options?: FlatGlRendererAdapterOptions): Renderer {
  return new FlatGlRendererAdapter(options);
}

export type { FlatGlCanvas, FlatGlCoreModule, FlatGlLayer, FlatGlSurface };
