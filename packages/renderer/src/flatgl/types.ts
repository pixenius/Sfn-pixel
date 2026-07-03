import type { RGBA } from "@sfn-ink-suite/contracts";

export type FlatGlConstructor<T> = new (...args: unknown[]) => T;

export interface FlatGlFilter {
  enabled?: boolean;
  uniforms?: Record<string, unknown>;
  blendMode?: number;
  quadtone?: boolean;
}

export interface FlatGlSurface {
  element?: HTMLCanvasElement;
  width?: number;
  height?: number;
  setContainer?(element: HTMLElement): unknown;
  unsetContainer?(): unknown;
  resize?(width: number, height: number): unknown;
  readPixels?(x: number, y: number, width?: number, height?: number): Uint8Array;
  destroy?(): unknown;
  _destroy?(): unknown;
}

export interface FlatGlLayer {
  name: string;
  visible: boolean;
  zIndex: number;
  blendMode?: number;
  filters: FlatGlFilter[];
  uuid?: string;
  width?: number;
  height?: number;
  parent?: FlatGlCanvas;
  setFilter?<T extends FlatGlFilter>(FilterCtor: FlatGlConstructor<T>, args?: unknown[]): T[];
  applyFilters?(filters?: FlatGlFilter[]): FlatGlLayer;
  mergeInto?(target: FlatGlLayer, blendMode?: number): FlatGlLayer;
  clone?(addToStage?: boolean): FlatGlLayer;
  export?(options?: Record<string, unknown>): Uint8Array | Blob;
  remove?(destroy?: boolean): void;
  destroy?(): void;
}

export interface FlatGlCanvas extends FlatGlSurface {
  layers: FlatGlLayer[];
  addLayer(source?: string | RGBA | File, beforeLayer?: FlatGlLayer): Promise<FlatGlLayer> | FlatGlLayer;
  removeLayer?(layer: FlatGlLayer): FlatGlCanvas;
  clear?(): void;
}

export interface FlatGlCoreModule {
  Surface: FlatGlConstructor<FlatGlSurface>;
  Canvas: FlatGlConstructor<FlatGlCanvas>;
  Layer?: FlatGlConstructor<FlatGlLayer>;
  OverlayFilter: FlatGlConstructor<FlatGlFilter>;
  SaturationFilter: FlatGlConstructor<FlatGlFilter>;
  LevelsFilter: FlatGlConstructor<FlatGlFilter>;
  CurvesFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateRedFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateOrangeFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateYellowFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateLimeFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateGreenFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateMintFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateCyanFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateAzureFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateBlueFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateVioletFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateMagentaFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateRoseFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateBlackFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateGrayFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateWhiteFilter: FlatGlConstructor<FlatGlFilter>;
  SeparateWhiteBaseFilter: FlatGlConstructor<FlatGlFilter>;
  BLEND_MODE?: {
    LINEAR_BURN?: number;
  };
  // Raw PIXI.Filter constructor and default vertex shader — needed to construct
  // LuminanceFilter and SeparateToneBandFilter (Phase 3). Not confirmed as
  // top-level @flat-gl/core exports (see PHASE0-REPORT §5 "Raw Shader Filter
  // Constraint"). Inject from a browser harness or custom runtime hook if absent.
  Filter?: new (vertexSrc: string, fragmentSrc: string, uniforms?: Record<string, unknown>) => FlatGlFilter;
  defaultVertex?: string;
}

export interface FlatGlDistributionInfo {
  available: boolean;
  sourceMapPath: string;
  sourceName: string;
  exports: string[];
}
