import type { RGBA } from "@sfn-ink-suite/contracts";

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
