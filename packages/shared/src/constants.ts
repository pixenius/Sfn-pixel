import type { LuminanceWeights, RGBA, SeparationMode, SeparationSettings } from "@sfn-ink-suite/contracts";

// Frozen recovered values — see docs/separation-engine.md and
// docs/filter-system.md. Not algorithms, just data tables, so they are
// safe to declare for real during Phase 4A.
export const BLEND_MODE = {
  LINEAR_BURN: 100,
} as const;

export const OverlayColors = {
  Red: [1, 0, 0, 1],
  Orange: [1, 0.5, 0, 1],
  Yellow: [1, 1, 0, 1],
  Lime: [0.5, 1, 0, 1],
  Green: [0, 1, 0, 1],
  Mint: [0, 1, 0.5, 1],
  Cyan: [0, 1, 1, 1],
  Azure: [0, 0.5, 1, 1],
  Blue: [0, 0, 1, 1],
  Violet: [0.5, 0, 1, 1],
  Magenta: [1, 0, 1, 1],
  Rose: [1, 0, 0.5, 1],
  Black: [0, 0, 0, 1],
  Gray: [0.5, 0.5, 0.5, 1],
  White: false,
  WhiteBase: false,
} satisfies Record<string, RGBA | false>;

export const DEFAULT_SEPARATION_MODE: SeparationMode = 6;

export const DEFAULT_TWO_TONE = false;

export const DEFAULT_TRITONE_DESATURATE = false;

export const DEFAULT_TONE_THRESHOLDS: [number, number, number] = [0.25, 0.5, 0.75];

export const DEFAULT_LUMINANCE_WEIGHTS: LuminanceWeights = "rec601";

export const DEFAULT_SEPARATION_SETTINGS: SeparationSettings = {
  colors: DEFAULT_SEPARATION_MODE,
  includeGray: false,
  smartMerge: false,
  smartMergeThreshold: 2,
  twoTone: DEFAULT_TWO_TONE,
  tritoneDesaturate: DEFAULT_TRITONE_DESATURATE,
  toneThresholds: [...DEFAULT_TONE_THRESHOLDS],
};
