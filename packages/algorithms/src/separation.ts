import type {
  FilterSpec,
  Histogram,
  HueName,
  RGBA,
  SeparationPlan,
  SeparationPlanner,
  SeparationSettings,
  PlatePlan,
} from "@sfn-ink-suite/contracts";
import { TWELVE_HUE_NAMES } from "@sfn-ink-suite/contracts";
import { generateId, OverlayColors } from "@sfn-ink-suite/shared";

// ──────────────────────────────────────────────────────────────────────────────
// Shared helpers
// ──────────────────────────────────────────────────────────────────────────────

const LUMINANCE: FilterSpec = { kind: "luminance", weights: "rec601" };

type BlendRole = "ink" | "base";

function makePlate(
  name: string,
  filterChain: FilterSpec[],
  opts: { overlay?: RGBA; visible?: boolean; role?: BlendRole } = {},
): PlatePlan {
  return {
    id: generateId(),
    name,
    // filters[] is source of truth; filter is the backward-compat first-filter alias.
    filters: filterChain,
    filter: filterChain[0],
    overlay: opts.overlay,
    visible: opts.visible ?? true,
    // Ink plates use LINEAR_BURN; White/WhiteBase (base role) use normal.
    blendMode: opts.role === "base" ? "normal" : "linear-burn",
  };
}

function hueOverlay(hue: HueName): RGBA | undefined {
  const color = (OverlayColors as Record<string, RGBA | false>)[hue];
  return color === false || color === undefined ? undefined : color;
}

// ──────────────────────────────────────────────────────────────────────────────
// Mode 3 — Grayscale continuous  [DESIGN — SFN Ink-Suite, not legacy oracle]
// ──────────────────────────────────────────────────────────────────────────────

function planGrayscale(sourceLayerId: string): SeparationPlan {
  return {
    sourceLayerId,
    plates: [
      makePlate("WhiteBase", [LUMINANCE, { kind: "separate-whitebase", quadtone: true }],  { visible: false, role: "base" }),
      makePlate("Gray",      [LUMINANCE, { kind: "separate-gray",      quadtone: false }], { overlay: [0.5, 0.5, 0.5, 1] }),
      makePlate("Black",     [LUMINANCE, { kind: "separate-black",     quadtone: true }],  { overlay: [0, 0, 0, 1] }),
      makePlate("White",     [LUMINANCE, { kind: "separate-white",     quadtone: false }], { visible: false, role: "base" }),
    ],
    merges: [],
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Mode 3+twoTone — 2-Tone (posterized)  [DESIGN — SFN Ink-Suite, not legacy oracle]
// ──────────────────────────────────────────────────────────────────────────────

function planTwoTone(sourceLayerId: string, toneThresholds: [number, number, number]): SeparationPlan {
  // Sort thresholds to protect against out-of-order slider values.
  const [t1, t2, t3] = [...toneThresholds].sort((a, b) => a - b) as [number, number, number];
  const band = (lower: number, upper: number): FilterSpec =>
    ({ kind: "separate-tone-band", lower, upper, softness: 0 });

  return {
    sourceLayerId,
    plates: [
      // WhiteBase keeps the continuous quadtone base (no hard band).
      makePlate("WhiteBase", [LUMINANCE, { kind: "separate-whitebase", quadtone: true }], { visible: false, role: "base" }),
      // Band plates compute luminance internally — no prepass needed.
      makePlate("Gray1",     [band(t2, t3)],    { overlay: [0.66, 0.66, 0.66, 1] }),
      makePlate("Gray2",     [band(t1, t2)],    { overlay: [0.33, 0.33, 0.33, 1] }),
      makePlate("Black",     [band(0,  t1)],    { overlay: [0, 0, 0, 1] }),
      makePlate("White",     [band(t3, 1.001)], { visible: false, role: "base" }),
    ],
    merges: [],
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Mode 4 — Tri-tone Color  [DESIGN — SFN Ink-Suite, not legacy oracle behavior]
// ──────────────────────────────────────────────────────────────────────────────

function argmaxHue(twelveHueSplits: Histogram["twelveHueSplits"]): HueName {
  let maxVal = -1;
  let maxIdx = 0;
  for (let i = 0; i < twelveHueSplits.length; i++) {
    const v = twelveHueSplits[i] ?? 0;
    // Strict > preserves tie-break: lower index wins when values are equal.
    if (v > maxVal) { maxVal = v; maxIdx = i; }
  }
  return TWELVE_HUE_NAMES[maxIdx] as HueName;
}

function planTritone(
  sourceLayerId: string,
  histogram: Histogram,
  settings: SeparationSettings,
): SeparationPlan {
  const { twelveHueSplits } = histogram;
  const { accentHue, tritoneDesaturate } = settings;

  // All-zero → achromatic input; fall back to Grayscale and warn.
  if (twelveHueSplits.every((v) => v === 0)) {
    return {
      ...planGrayscale(sourceLayerId),
      warnings: [
        "Tritone: all hue splits are zero — input is achromatic. Falling back to Grayscale continuous plan.",
      ],
    };
  }

  const accent = accentHue ?? argmaxHue(twelveHueSplits);

  // Tonal trio: luminance prepass only when tritoneDesaturate=true.
  const tonal = (f: FilterSpec): FilterSpec[] =>
    tritoneDesaturate ? [LUMINANCE, f] : [f];

  return {
    sourceLayerId,
    plates: [
      makePlate("WhiteBase", tonal({ kind: "separate-whitebase", quadtone: true }),  { visible: false, role: "base" }),
      makePlate(accent,      [{ kind: "separate-hue", hue: accent, arc: 30, quadtone: false }], { overlay: hueOverlay(accent) }),
      makePlate("Gray",      tonal({ kind: "separate-gray",      quadtone: false }), { overlay: [0.5, 0.5, 0.5, 1] }),
      makePlate("Black",     tonal({ kind: "separate-black",     quadtone: true }),  { overlay: [0, 0, 0, 1] }),
      makePlate("White",     tonal({ kind: "separate-white",     quadtone: false }), { visible: false, role: "base" }),
    ],
    merges: [],
  };
}

// ──────────────────────────────────────────────────────────────────────────────
// Legacy 6-color and 12-color (unchanged in Phase 2)
// ──────────────────────────────────────────────────────────────────────────────

const CMYK_PLATES_6: Array<{ name: string; hue: string; rgba: [number, number, number, number] }> = [
  { name: "Cyan", hue: "Cyan", rgba: [0, 1, 1, 1] },
  { name: "Magenta", hue: "Magenta", rgba: [1, 0, 1, 1] },
  { name: "Yellow", hue: "Yellow", rgba: [1, 1, 0, 1] },
  { name: "Black", hue: "Black", rgba: [0, 0, 0, 1] },
  { name: "White", hue: "White", rgba: [1, 1, 1, 1] },
];

const CMYK_PLATES_12: Array<{ name: string; hue: string; rgba: [number, number, number, number] }> = [
  { name: "Red", hue: "Red", rgba: [1, 0, 0, 1] },
  { name: "Yellow", hue: "Yellow", rgba: [1, 1, 0, 1] },
  { name: "Green", hue: "Green", rgba: [0, 1, 0, 1] },
  { name: "Cyan", hue: "Cyan", rgba: [0, 1, 1, 1] },
  { name: "Blue", hue: "Blue", rgba: [0, 0, 1, 1] },
  { name: "Magenta", hue: "Magenta", rgba: [1, 0, 1, 1] },
  { name: "Black", hue: "Black", rgba: [0, 0, 0, 1] },
  { name: "White", hue: "White", rgba: [1, 1, 1, 1] },
];

export const separationPlanner: SeparationPlanner = {
  plan(input): SeparationPlan {
    const { sourceLayerId, settings, histogram } = input;

    // Extension modes — SFN Ink-Suite design, not legacy oracle behavior.
    if (settings.colors === 3) {
      return settings.twoTone
        ? planTwoTone(sourceLayerId, settings.toneThresholds)
        : planGrayscale(sourceLayerId);
    }
    if (settings.colors === 4) {
      return planTritone(sourceLayerId, histogram, settings);
    }

    // Legacy 6/12 path — not modified in Phase 2 (parity fix deferred to Phase 8).
    const colorPlates = settings.colors === 12 ? CMYK_PLATES_12 : CMYK_PLATES_6;
    const plates: PlatePlan[] = [];

    for (const color of colorPlates) {
      plates.push({
        id: generateId(),
        name: color.name,
        filter: {
          kind: "separate-hue",
          hue: color.hue as HueName,
          arc: 60,
          quadtone: false,
        },
        overlay: color.rgba,
        visible: true,
        blendMode: "normal",
      });
    }

    if (settings.includeGray) {
      plates.push({
        id: generateId(),
        name: "Gray",
        filter: { kind: "separate-gray", quadtone: false },
        visible: true,
        blendMode: "normal",
      });
    }

    plates.push({
      id: generateId(),
      name: "Original",
      filter: { kind: "overlay", rgba: [1, 1, 1, 1] },
      visible: true,
    });

    return {
      sourceLayerId,
      plates,
      merges: settings.smartMerge
        ? [
            { sourceName: "Red", targetName: "Magenta" },
            { sourceName: "Green", targetName: "Cyan" },
            { sourceName: "Blue", targetName: "Magenta" },
          ]
        : [],
    };
  },
};
