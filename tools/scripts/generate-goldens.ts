/**
 * Phase 6 — Golden Generator
 *
 * Calls FlatGlCoreEngine.separate() for each approved scenario and writes
 * layer-order.json files to tests/golden-extensions/.
 *
 * Run via: node tools/scripts/generate-goldens.cjs   (after esbuild bundle)
 */
import fs   from "node:fs";
import path from "node:path";
import { createCoreEngine } from "../../packages/core/src/index";
import type { Histogram, SeparationSettings } from "../../packages/contracts/src/index";

const REPO = path.resolve(__dirname, "../..");
const OUT  = path.join(REPO, "tests", "golden-extensions");

const APPROVAL_DATE = "2026-07-04";

// ── Histogram helpers ────────────────────────────────────────────────────────

function emptyHistogram(): Histogram {
  return {
    white: 0, black: 0, gray: 0, transparent: 0,
    hueDegrees: new Float32Array(360),
    sixHueSplits:   [0, 0, 0, 0, 0, 0],
    twelveHueSplits:[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

// pure-red: 96×96 = 9216 fully-red pixels. Captured from histogramService 2026-07-04.
function pureRedHistogram(): Histogram {
  const h = emptyHistogram();
  h.twelveHueSplits = [9216, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  return h;
}

// rgb-small: 100×100 mostly-white with 3 red pixels. Captured from histogramService 2026-07-04.
// white=9997, Red hue split=3, all others=0.
function rgbSmallHistogram(): Histogram {
  const h = emptyHistogram();
  h.white = 9997;
  h.twelveHueSplits = [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  return h;
}

// transparent: all pixels are transparent → histogram is all zero → tritone fallback.
function transparentHistogram(): Histogram {
  return emptyHistogram();
}

// ── Base settings ────────────────────────────────────────────────────────────

const BASE: SeparationSettings = {
  colors: 3,
  includeGray: false,
  smartMerge: false,
  smartMergeThreshold: 2,
  twoTone: false,
  tritoneDesaturate: false,
  toneThresholds: [0.25, 0.5, 0.75],
};

// ── Scenario definitions ─────────────────────────────────────────────────────

interface Scenario {
  fixture:   string;
  modeDir:   string;
  settings:  SeparationSettings;
  histogram: Histogram;
  fallback?: { kind: string; reason: string };
}

const SCENARIOS: Scenario[] = [
  { fixture: "rgb-small",   modeDir: "grayscale",          settings: { ...BASE, colors: 3 },                        histogram: rgbSmallHistogram() },
  { fixture: "rgb-small",   modeDir: "2-tone",             settings: { ...BASE, colors: 3, twoTone: true },          histogram: rgbSmallHistogram() },
  { fixture: "rgb-small",   modeDir: "tritone",            settings: { ...BASE, colors: 4 },                        histogram: rgbSmallHistogram() },
  { fixture: "pure-red",    modeDir: "grayscale",          settings: { ...BASE, colors: 3 },                        histogram: pureRedHistogram() },
  { fixture: "pure-red",    modeDir: "2-tone",             settings: { ...BASE, colors: 3, twoTone: true },          histogram: pureRedHistogram() },
  { fixture: "pure-red",    modeDir: "tritone",            settings: { ...BASE, colors: 4 },                        histogram: pureRedHistogram() },
  { fixture: "transparent", modeDir: "grayscale",          settings: { ...BASE, colors: 3 },                        histogram: transparentHistogram() },
  { fixture: "transparent", modeDir: "2-tone",             settings: { ...BASE, colors: 3, twoTone: true },          histogram: transparentHistogram() },
  { fixture: "transparent", modeDir: "tritone",            settings: { ...BASE, colors: 4 },                        histogram: transparentHistogram(),
    fallback: { kind: "grayscale", reason: "all-zero-histogram-achromatic" } },
  { fixture: "pure-red",    modeDir: "tritone-desaturate", settings: { ...BASE, colors: 4, tritoneDesaturate: true }, histogram: pureRedHistogram() },
];

// ── Golden writer ────────────────────────────────────────────────────────────

function filterChainStr(filters: Array<{ kind: string }>): string {
  return filters.map(f => f.kind).join(" -> ");
}

async function generateAll(): Promise<void> {
  let written = 0;
  for (const sc of SCENARIOS) {
    const engine  = createCoreEngine({ sourceLayerId: `golden-${sc.fixture}`, histogram: sc.histogram });
    const project = await engine.separate(sc.settings);

    const layerRecords = project.layers.map(layer => ({
      name:        layer.name,
      sourceKind:  layer.sourceKind,
      visible:     layer.visible,
      blendMode:   layer.blendMode ?? null,
      filterChain: filterChainStr(layer.filters),
    }));

    const golden: Record<string, unknown> = {
      _meta: {
        source:         "Canvas 2D reference math (luminanceRef/bandInkRef)",
        gpu_confirmed:  false,
        pending:        "Phase 8 WebGL validation",
        approved_by:    `human review ${APPROVAL_DATE}`,
        approval_scope: "plate logic and math, not pixel-GPU truth",
      },
      fixture:  sc.fixture,
      mode:     sc.modeDir,
      layers:   layerRecords,
    };

    if (sc.fallback) {
      golden.fallback        = sc.fallback.kind;
      golden.fallback_reason = sc.fallback.reason;
    }

    const dir = path.join(OUT, sc.fixture, sc.modeDir);
    fs.mkdirSync(dir, { recursive: true });
    const outFile = path.join(dir, "layer-order.json");
    fs.writeFileSync(outFile, JSON.stringify(golden, null, 2) + "\n");
    console.log(`  wrote ${path.relative(REPO, outFile)}`);
    written++;
  }
  console.log(`\nDone. ${written} goldens written to tests/golden-extensions/`);
}

generateAll().catch(err => { console.error(err); process.exitCode = 1; });
