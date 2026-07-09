import type { BlendMode, LayerId, RGBA, Size } from "./primitives";
import type { FilterSpec } from "./separation";

export interface RendererSurface {
  readonly element: HTMLCanvasElement;
  readonly size: Size;
  setContainer(element: HTMLElement): void;
  unsetContainer(): void;
  resize(size: Size): void;
  readPixels(x: number, y: number, width?: number, height?: number): Uint8Array;
  destroy(): void;
}

// Intentionally minimal — see the Anti-God-Object rule (blueprint Section 4)
// for what this must never grow to include (History, Project, Selection,
// UI/settings state).
export interface RenderLayer {
  id: LayerId;
  name: string;
  visible: boolean;
  zIndex: number;
  blendMode?: BlendMode;
  filters: FilterSpec[];
}

export interface Renderer {
  createSurface(options: { container?: HTMLElement; size?: Size }): RendererSurface;
  createLayer(source: File | string | RGBA): Promise<RenderLayer>;
  applyFilters(layer: RenderLayer, filters: FilterSpec[]): Promise<void>;
  renameLayer(layer: RenderLayer, name: string): void;
  setVisibility(layer: RenderLayer, visible: boolean): void;
  setBlendMode(layer: RenderLayer, blendMode?: BlendMode): void;
  setZIndex(layer: RenderLayer, zIndex: number): void;
  merge(source: RenderLayer, target: RenderLayer, blendMode?: BlendMode): Promise<void>;
  clone(layer: RenderLayer): Promise<RenderLayer>;
  extractPixels(layer: RenderLayer, size?: Size): Uint8Array;
  removeLayer(layer: RenderLayer): void;
  destroy(): void;
}
