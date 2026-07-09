import type { BlendMode, LayerId, ProjectId, RGBA, Size } from "./primitives";
import type { CoreEvent } from "./events";
import type { ImageRepresentation } from "./image-representation";
import type { FilterSpec, MergePlan, SeparationPlan, SeparationSettings } from "./separation";
import type { ImageExportOptions } from "./export";

export interface Project {
  id: ProjectId;
  name: string;
  size: Size;
  layers: LayerModel[];
  settings: SeparationSettings;
  separation?: {
    plan: SeparationPlan;
    createdLayerIds: LayerId[];
    mergeOperations: MergePlan[];
    warnings: string[];
  };
}

// Intentionally minimal — see the Anti-God-Object rule (blueprint Section 4)
// for what this must never grow to include (Pixi, Sprite, Texture,
// HTMLCanvasElement, WebGL, export internals).
export interface LayerModel {
  id: LayerId;
  name: string;
  visible: boolean;
  zIndex: number;
  blendMode?: BlendMode;
  filters: FilterSpec[];
  sourceKind: "original" | "plate" | "merged" | "solid";
  overlay?: RGBA | false;
}

// separate/toggleGray/reset return the updated Project snapshot directly
// rather than forcing callers to learn the result via events (removes the
// duplicate-listener risk in risks.md / core-events.md). removeFilter takes
// a kind, matching getFilterByType in the recovered app.
export interface CoreEngine {
  /** Load a source file and return its pixel representation. Stores the representation
   *  internally; subsequent separate() calls use it without re-reading the file. */
  open(source: File): Promise<ImageRepresentation>;
  separate(settings: SeparationSettings): Promise<Project>;
  toggleGray(enabled: boolean): Promise<Project>;
  setFilter(layerId: LayerId, filter: FilterSpec): Promise<void>;
  removeFilter(layerId: LayerId, kind: FilterSpec["kind"]): Promise<void>;
  setLayerVisibility(layerId: LayerId, visible: boolean): void;
  renameLayer(layerId: LayerId, name: string): void;
  mergeLayers(sourceId: LayerId, targetId: LayerId, blendMode?: BlendMode): Promise<void>;
  removeLayer(layerId: LayerId): Promise<void>;
  exportLayer(layerId: LayerId, options: ImageExportOptions): Promise<Uint8Array>;
  reset(): Promise<Project>;
  clear(): void;
  destroy(): void;
  on(listener: (event: CoreEvent) => void): () => void;
}
