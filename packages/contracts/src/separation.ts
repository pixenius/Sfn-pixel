import type { BlendMode, LayerId, Point, RGBA } from "./primitives";
import type { Histogram, HueName } from "./histogram";

export type SeparationMode = 6 | 12 | 3 | 4;

export type LuminanceWeights = "rec601" | "rec709" | "average";

export interface SeparationSettings {
  colors: SeparationMode;
  includeGray: boolean;
  smartMerge: boolean;
  smartMergeThreshold: number; // default 2
  twoTone: boolean;
  tritoneDesaturate: boolean;
  toneThresholds: [number, number, number];
  accentHue?: HueName;
}

// Closed, serializable union reconciled with filter-system.md.
// Halftoning is intentionally absent (Decision 2, blueprint Section 10).
export type FilterSpec =
  | { kind: "overlay"; rgba: RGBA }
  | { kind: "saturation"; value: number } // -1..1, UI maps -100..100 by /100
  | { kind: "levels"; minInput: number; gamma: number; maxInput: number; minOutput: number; maxOutput: number }
  | { kind: "curves"; nodes: Point[]; linear: boolean }
  | { kind: "luminance"; weights?: LuminanceWeights }
  | { kind: "separate-hue"; hue: HueName; arc: 30 | 60; quadtone: boolean }
  | { kind: "separate-tone-band"; lower: number; upper: number; softness: number }
  | { kind: "separate-black" | "separate-gray" | "separate-white" | "separate-whitebase"; quadtone: boolean }
  | { kind: "blend"; mode: BlendMode };

export interface PlatePlan {
  id: LayerId;
  name: string;
  /**
   * @deprecated Use `filters[]` as the source of truth. This field holds
   * `filters[0]` for backward compatibility only. On plates with a luminance
   * prepass (modes 3 and 4), `filter` is the LuminanceFilter — not the
   * separation filter. Phase 4+ must consume `filters[]` exclusively.
   */
  filter?: FilterSpec;
  filters?: FilterSpec[];
  overlay?: RGBA | false;
  visible: boolean;
  blendMode?: BlendMode;
}

export interface MergePlan {
  sourceName: string;
  targetName: string;
}

export interface SeparationPlan {
  sourceLayerId: LayerId;
  plates: PlatePlan[];
  merges: MergePlan[];
  warnings?: string[];
}

// Pure: takes a histogram and produces a plan but does not merge layers
// itself. Merge *execution* belongs to core, because it requires real
// layer objects.
export interface SeparationPlanner {
  plan(input: {
    sourceLayerId: LayerId;
    histogram: Histogram;
    settings: SeparationSettings;
  }): SeparationPlan;
}
