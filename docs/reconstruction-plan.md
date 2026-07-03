# Reconstruction Plan

## Target Packages

```text
packages/
  shared/
  algorithms/
  renderer/
  export/
  core/
```

## Package Responsibilities

```mermaid
flowchart TD
  shared[packages/shared: types, IDs, events, color models]
  algorithms[packages/algorithms: histogram, separation, curves, levels math]
  renderer[packages/renderer: WebGL/Canvas rendering backend]
  exportpkg[packages/export: PNG, ZIP-independent layer export]
  core[packages/core: project/layer orchestration]

  shared --> algorithms
  shared --> renderer
  shared --> exportpkg
  algorithms --> core
  renderer --> core
  exportpkg --> core
```

## `packages/shared`

```ts
export type ProjectId = string;
export type LayerId = string;
export type EffectId = string;
export type FilterId = string;

export type RGBA = [number, number, number, number];
export type HSLA = [number, number, number, number];
export type Point = [number, number];

export interface Size { width: number; height: number; }
export interface Rect { x: number; y: number; width: number; height: number; }

export type CoreEvent =
  | { type: "layer.added"; layerId: LayerId }
  | { type: "layer.removed"; layerId: LayerId }
  | { type: "layers.updated" }
  | { type: "layers.moved"; layerIds: [LayerId, LayerId] }
  | { type: "effect.applied"; effectId: EffectId }
  | { type: "project.opened"; projectId: ProjectId }
  | { type: "project.cleared"; projectId: ProjectId }
  | { type: "project.destroyed"; projectId: ProjectId };
```

## `packages/algorithms`

```ts
export interface Histogram {
  white: number;
  black: number;
  gray: number;
  transparent: number;
  hueDegrees: Float32Array; // 360 buckets
  sixHueSplits: number[];
  twelveHueSplits: number[];
}

export interface HistogramService {
  calculate(pixels: Uint8Array, width: number, height: number): Histogram;
}

export interface SeparationSettings {
  colors: 6 | 12;
  includeGray: boolean;
  smartMerge: boolean;
  smartMergeThreshold: number;
}

export interface SeparationPlan {
  sourceLayerId: LayerId;
  plates: PlatePlan[];
  merges: MergePlan[];
}

export interface PlatePlan {
  id: LayerId;
  name: string;
  filter: FilterSpec;
  overlay?: RGBA;
  visible: boolean;
  blendMode?: "linear-burn";
}

export interface SeparationPlanner {
  plan(input: {
    sourceLayerId: LayerId;
    histogram: Histogram;
    settings: SeparationSettings;
  }): SeparationPlan;
}
```

## `packages/renderer`

```ts
export interface RendererSurface {
  readonly element: HTMLCanvasElement;
  readonly size: Size;
  setContainer(element: HTMLElement): void;
  unsetContainer(): void;
  resize(size: Size): void;
  setViewport(viewport: Viewport): void;
  readPixels(rect: Rect): Uint8Array;
  destroy(): void;
}

export interface RenderLayer {
  id: LayerId;
  name: string;
  visible: boolean;
  zIndex: number;
  blendMode?: BlendMode;
  filters: FilterSpec[];
}

export interface Renderer {
  createSurface(options: RendererSurfaceOptions): RendererSurface;
  createLayer(source: LayerSource): Promise<RenderLayer>;
  render(surface: RendererSurface, layers: RenderLayer[]): void;
  bakeFilters(layer: RenderLayer, filters: FilterSpec[]): Promise<void>;
  merge(source: RenderLayer, target: RenderLayer, blendMode?: BlendMode): Promise<void>;
  clone(layer: RenderLayer): Promise<RenderLayer>;
  extract(layer: RenderLayer, options?: ExportSize): Uint8Array;
}
```

## `packages/export`

```ts
export interface ImageExportOptions {
  mimeType: "image/png" | null;
  returnType: "bytes" | "blob";
  bitDepth: 8;
  colorType: 4 | 6;
  xPPU: number;
  yPPU: number;
  width?: number;
  height?: number;
}

export interface PngEncoder {
  encode(pixels: Uint8Array, size: Size, options: ImageExportOptions): Uint8Array;
}

export interface LayerExporter {
  exportLayer(layer: RenderLayer, options: ImageExportOptions): Promise<Uint8Array | Blob>;
}
```

## `packages/core`

```ts
export interface Project {
  id: ProjectId;
  name: string;
  source?: SourceImage;
  size: Size;
  layers: LayerModel[];
  settings: SeparationSettings;
}

export interface LayerModel {
  id: LayerId;
  name: string;
  visible: boolean;
  zIndex: number;
  blendMode?: BlendMode;
  filters: FilterSpec[];
  sourceKind: "original" | "plate" | "merged" | "solid";
  overlay?: RGBA;
}

export interface CoreEngine {
  open(source: File | Blob | string): Promise<Project>;
  separate(settings: SeparationSettings): Promise<SeparationPlan>;
  applyFilter(layerId: LayerId, filter: FilterSpec): Promise<void>;
  removeFilter(layerId: LayerId, filterId: FilterId): Promise<void>;
  setLayerVisibility(layerId: LayerId, visible: boolean): void;
  mergeLayers(sourceId: LayerId, targetId: LayerId, blendMode?: BlendMode): Promise<void>;
  removeLayer(layerId: LayerId): Promise<void>;
  exportLayer(layerId: LayerId, options: ImageExportOptions): Promise<Uint8Array | Blob>;
  clear(): void;
  destroy(): void;
  on(listener: (event: CoreEvent) => void): () => void;
}
```

## Migration Strategy

```mermaid
flowchart TD
  A[Freeze current behavior with fixtures] --> B[Define shared types]
  B --> C[Implement PNG encoder tests]
  C --> D[Implement histogram tests]
  D --> E[Implement separation planner]
  E --> F[Build renderer adapter]
  F --> G[Implement core orchestration]
  G --> H[Compare exported plates against current build]
```

## Non-Goals For This Phase

- No React UI.
- No package installation.
- No application rewrite.
- No speculative features beyond documenting and specifying the current engine behavior.

