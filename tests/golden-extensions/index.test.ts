/**
 * Phase 6 — Extension Mode Layer-Order Golden Tests
 *
 * Validates that FlatGlCoreEngine.separate() produces the exact layer structure
 * approved by human review on 2026-07-04.
 *
 * These are ALGORITHMIC goldens — Canvas 2D reference math, NOT WebGL output.
 * GPU behavior is pending Phase 8 confirmation. See each layer-order.json _meta
 * for the full approval scope statement.
 */
import fs   from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCoreEngine } from "@sfn-ink-suite/core";
import type { Histogram, SeparationSettings } from "@sfn-ink-suite/contracts";

// ── Histogram seeds (captured from histogramService 2026-07-04) ────────────

function emptyHistogram(): Histogram {
  return {
    white: 0, black: 0, gray: 0, transparent: 0,
    hueDegrees: new Float32Array(360),
    sixHueSplits:    [0, 0, 0, 0, 0, 0],
    twelveHueSplits: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

const HISTOGRAMS: Record<string, Histogram> = {
  "rgb-small": { ...emptyHistogram(), white: 9997, twelveHueSplits: [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  "pure-red":  { ...emptyHistogram(), twelveHueSplits: [9216, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  "transparent": emptyHistogram(),
};

// ── Settings map ──────────────────────────────────────────────────────────

const BASE: SeparationSettings = {
  colors: 3, includeGray: false, smartMerge: false, smartMergeThreshold: 2,
  twoTone: false, tritoneDesaturate: false, toneThresholds: [0.25, 0.5, 0.75],
};

const SETTINGS: Record<string, SeparationSettings> = {
  "grayscale":          { ...BASE, colors: 3 },
  "2-tone":             { ...BASE, colors: 3, twoTone: true },
  "tritone":            { ...BASE, colors: 4 },
  "tritone-desaturate": { ...BASE, colors: 4, tritoneDesaturate: true },
};

// ── Golden loader ─────────────────────────────────────────────────────────

const GOLDENS_DIR = path.join(__dirname);

interface GoldenLayer {
  name: string;
  sourceKind: string;
  visible: boolean;
  blendMode: string | null;
  filterChain: string;
}

interface GoldenFile {
  _meta:  Record<string, unknown>;
  fixture: string;
  mode:    string;
  layers:  GoldenLayer[];
  fallback?: string;
  fallback_reason?: string;
}

function loadGolden(fixture: string, modeDir: string): GoldenFile {
  const file = path.join(GOLDENS_DIR, fixture, modeDir, "layer-order.json");
  return JSON.parse(fs.readFileSync(file, "utf8")) as GoldenFile;
}

// ── Test helper ───────────────────────────────────────────────────────────

async function runAndCompare(fixture: string, modeDir: string): Promise<void> {
  const golden   = loadGolden(fixture, modeDir);
  const settings = SETTINGS[modeDir];
  const histogram = HISTOGRAMS[fixture];

  if (!settings)  throw new Error(`No settings mapping for modeDir="${modeDir}"`);
  if (!histogram) throw new Error(`No histogram for fixture="${fixture}"`);

  const engine  = createCoreEngine({ sourceLayerId: `test-${fixture}`, histogram });
  const project = await engine.separate(settings);

  expect(
    project.layers.length,
    `layer count for ${fixture}/${modeDir}`,
  ).toBe(golden.layers.length);

  for (let i = 0; i < golden.layers.length; i++) {
    const actual = project.layers[i]!;
    const g      = golden.layers[i]!;
    const ctx    = `${fixture}/${modeDir} layer[${i}] "${g.name}"`;

    expect(actual.name,       `name at ${ctx}`).toBe(g.name);
    expect(actual.sourceKind, `sourceKind at ${ctx}`).toBe(g.sourceKind);
    expect(actual.visible,    `visible at ${ctx}`).toBe(g.visible);
    expect(actual.blendMode ?? null, `blendMode at ${ctx}`).toBe(g.blendMode);

    const chain = actual.filters.map(f => f.kind).join(" -> ");
    expect(chain, `filterChain at ${ctx}`).toBe(g.filterChain);
  }
}

// ── Test suite ────────────────────────────────────────────────────────────

describe("Extension mode goldens — layer order and filter chains", () => {
  describe("rgb-small", () => {
    it("grayscale",   () => runAndCompare("rgb-small", "grayscale"));
    it("2-tone",      () => runAndCompare("rgb-small", "2-tone"));
    it("tritone",     () => runAndCompare("rgb-small", "tritone"));
  });

  describe("pure-red", () => {
    it("grayscale",            () => runAndCompare("pure-red", "grayscale"));
    it("2-tone (⚑ Gray2 band [0.25,0.5), v≈0.299)", () => runAndCompare("pure-red", "2-tone"));
    it("tritone",              () => runAndCompare("pure-red", "tritone"));
    it("tritone-desaturate",   () => runAndCompare("pure-red", "tritone-desaturate"));
  });

  describe("transparent", () => {
    it("grayscale",                          () => runAndCompare("transparent", "grayscale"));
    it("2-tone",                             () => runAndCompare("transparent", "2-tone"));
    it("tritone (fallback: all-zero → grayscale)", () => runAndCompare("transparent", "tritone"));
  });

  it("goldens carry required _meta fields", () => {
    const golden = loadGolden("pure-red", "2-tone");
    expect(golden._meta.source).toContain("Canvas 2D");
    expect(golden._meta.gpu_confirmed).toBe(false);
    expect(golden._meta.pending).toContain("Phase 8");
  });

  it("transparent/tritone fallback is documented in golden", () => {
    const golden = loadGolden("transparent", "tritone");
    expect(golden.fallback).toBe("grayscale");
    expect(golden.fallback_reason).toBe("all-zero-histogram-achromatic");
  });
});
