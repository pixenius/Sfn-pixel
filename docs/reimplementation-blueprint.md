# Phase 3 — Reimplementation Blueprint

> Revision 3 (2026-06-20): adds `packages/contracts` as the single type-of-record package, an Anti-God-Object rule for splitting the original `Layer` class, splits Phase 4 into 4A (Bootstrap) / 4B (Fixture Extraction Harness) with `tools/fixture-extractor`, and adds per-package `src/` layouts. See Section 11 for the full revision log.

## Relationship to Other Documents

- `modernization-plan.md` Phases 1-8 define *what* changes (domain model, state, rendering boundary, algorithms, UI, tests, deployment).
- `reconstruction-plan.md` is a first draft of package boundaries, interfaces, and a high-level migration flow.
- This document is the load-bearing one: it freezes the interfaces, fixes the order code gets written in, and adds milestones, a test plan, a migration strategy, resolved decisions, and a phase-numbering map. Nothing below should be implemented out of order.

## 1. Phase Numbering Map

| Execution Phase (use this to direct Codex) | What happens | Maps to Milestone | Maps to `modernization-plan.md` |
|---|---|---|---|
| Phase 1 | Discovery/specification (`core-api.md`, `core-events.md`, `filter-system.md`, `separation-engine.md`, `export-engine.md`, `algorithms.md`, etc.) | — done | Phase 1 (partial) |
| Phase 2 | Package/interface draft (`reconstruction-plan.md`) | — done | Phase 2-4 (draft) |
| Phase 3 | This blueprint: final interfaces, build order, milestones, tests, migration, decisions | — done | Phase 2-7 (finalized) |
| Phase 4A | **Bootstrap Repository** — monorepo, folders, boundaries, stub interfaces. Zero business logic. | precedes M0 | — |
| Phase 4B | **Fixture Extraction Harness** — `tools/fixture-extractor` that drives the *live* app and captures golden output automatically. | produces M0 | — |
| Phase 5 | `packages/contracts` + `packages/shared` + `packages/algorithms` | M1 | Phase 2, 5 |
| Phase 6 | `packages/export` | M2 | Phase 5 |
| Phase 7 | `packages/renderer` (adapter over `@flat-gl/core`) | M3 | Phase 4 |
| Phase 8 | `packages/core` orchestration (+ optional `packages/workers` wiring) | M4 | Phase 2-4 |
| Phase 9 | `packages/history` + `apps/web/domain` | M5 | Phase 3 |
| Phase 10 | `apps/web/ui` | M6 | Phase 6 |
| Phase 11 | `apps/web/services` + deployment/security | M7 | Phase 8 |

Strict ordering rule: **Phase 4A → Phase 4B → M0 → Phase 5 (M1)**. Algorithms must never be written before the golden fixtures they are validated against exist, because the only ground truth for this rebuild is the live app's output (`risks.md`: `@flat-gl/core` original source is unrecoverable). Writing M1 before M0 risks producing a clean implementation that quietly disagrees with the real app.

## 2. Final Package Boundaries

```text
SFN Ink-Suite/
apps/
  web/
    domain/      # reducer + settings store; wires core to history via a thin executor adapter
    services/    # authApi, exportApi, telemetryService (HTTP) — depends on contracts
    ui/          # routes, panels, components — depends on domain + services only
packages/
  contracts/     # ALL shared types/interfaces. Zero runtime logic, zero dependencies on any other package.
  shared/        # color math, id generation — implements contracts' primitives. Depends on contracts only.
  algorithms/    # histogram, separation planning, curves/levels math — pure functions. Depends on contracts, shared.
  export/        # PNG encoding + pixel extraction. Depends on contracts.
  renderer/      # WebGL/Canvas backend behind the Renderer contract. Depends on contracts.
  workers/        # Web Worker proxies implementing algorithms/export contracts. Depends on contracts, algorithms, export.
  history/       # command pattern + undo/redo stack. Depends on contracts only.
  core/          # project/layer orchestration, event emission. Depends on contracts, shared, algorithms, renderer, export, optionally workers.
tools/
  fixture-extractor/  # drives the live app headlessly and writes tests/golden/* automatically (Phase 4B)
  scripts/
tests/
  fixtures/      # input images
  golden/        # expected histograms, layer names, PNG bytes, ZIP structure, produced by tools/fixture-extractor
```

### 2.1 Per-Package Source Layout

```text
packages/contracts/src/
  primitives.ts    # RGBA, HSLA, Point, Size, BlendMode, ProjectId, LayerId, FilterId
  events.ts        # CoreEvent
  histogram.ts      # Histogram, HistogramService, HueName, SIX/TWELVE_HUE_NAMES
  separation.ts     # SeparationSettings, FilterSpec, PlatePlan, MergePlan, SeparationPlan, SeparationPlanner
  renderer.ts       # RendererSurface, RenderLayer, Renderer
  export.ts         # ImageExportOptions, PngEncoder, LayerExporter
  project.ts        # Project, LayerModel, CoreEngine
  history.ts        # HistoryCommand, CommandExecutor, HistoryStore
  workers.ts        # WorkerTask, AlgorithmWorkerApi
  services.ts       # TelemetryService, ExportApi
  index.ts

packages/shared/src/
  ids.ts
  color.ts          # rgbaToHsla, hslaToRgba, rgbaToHsva, hsvaToRgba, rgbToHue, rgbaToCwba
  constants.ts       # BLEND_MODE, OverlayColors
  errors.ts

packages/algorithms/src/
  histogram/
  separation/
  curves/
  levels/

packages/export/src/
  png/              # encodePng, chunk writers (IHDR/pHYs/IDAT/IEND)
  pixels/           # pixel extraction helpers

packages/renderer/src/
  adapter/          # Renderer implementation over @flat-gl/core
  flatgl/           # thin typed wrapper around the existing minified @flat-gl/core dist
  contracts-tests/  # the contract test suite from Section 8, run against this adapter

packages/workers/src/
  histogram.worker.ts
  separation.worker.ts
  png.worker.ts
  proxies/

packages/history/src/
  commands/
  executor/
  snapshots/
  undo/

packages/core/src/
  engine/
  project/
  layer/
  events/
  adapters/         # CommandExecutor adapter consumed by apps/web/domain
```

### 2.2 Boundary Rules

- **No package other than `contracts` may declare a type that more than one other package needs.** If `renderer` and `core` both need a shape, it is defined once in `contracts` and both import it from there — never from each other. This is what eliminates the cross-package type duplication and circular-import risk that the draft version of this blueprint still had (e.g. `core` importing `FilterSpec` from `algorithms`, `renderer` importing it too).
- `contracts` has no runtime code and no dependencies — it cannot accidentally pull in Pixi, WebGL, or React, so any package can depend on it safely.
- `algorithms`, `shared`, `export`, `history`, and `contracts` must stay framework-free and runnable in Node — this is what makes Phase 5/6/9 testable before any renderer exists.
- `renderer` is the only package allowed to import a GPU/canvas library. Swapping `@flat-gl/core` for anything else later means rewriting only this package and its `adapter/` folder.
- `workers` introduces no new method signatures — it implements `HistogramService`, `SeparationPlanner`, and `PngEncoder` (all defined in `contracts`) behind `postMessage`, so `core` can swap an in-process call for a worker-backed one without changing call sites.
- `history` knows nothing about `core` or the DOM — it operates against the `CommandExecutor` contract. `apps/web/domain` is the only place that adapts a real `CoreEngine` to that contract.
- `core` never touches the DOM directly and never imports React.
- **Allowed dependency chain for the UI:** `React (ui) → domain → core → renderer`. **Forbidden:** `React (ui) → renderer` directly, and `React (ui) → core` directly without going through `domain`. This was the exact failure mode in the current app (`risks.md`: mutable engine objects mirrored into React state, listeners registered inside render).

## 3. Final Interfaces

All of the following live in `packages/contracts`. Every other package provides a runtime implementation against one or more of these — packages do not declare their own copies.

### contracts/primitives.ts, events.ts

```ts
export type ProjectId = string;
export type LayerId = string;
export type FilterId = string;

export type RGBA = [number, number, number, number]; // normalized 0..1
export type HSLA = [number, number, number, number];
export type Point = [number, number];

export interface Size { width: number; height: number; }

export type BlendMode = "normal" | "linear-burn";

export type CoreEvent =
  | { type: "layer.added"; layerId: LayerId }
  | { type: "layer.removed"; layerId: LayerId }
  | { type: "layers.updated" }
  | { type: "layers.moved"; layerIds: [LayerId, LayerId] }
  | { type: "effect.applied"; effect: "separate" | "toggle-gray" }
  | { type: "project.opened"; projectId: ProjectId }
  | { type: "project.cleared"; projectId: ProjectId }
  | { type: "project.destroyed"; projectId: ProjectId };
```

`effect.applied` carries a closed string union instead of an opaque id, since only two effects exist (`core-events.md`, `separation-engine.md`).

### contracts/histogram.ts, separation.ts

```ts
export interface Histogram {
  white: number;
  black: number;
  gray: number;
  transparent: number;
  hueDegrees: Float32Array; // 360 buckets, alpha-weighted, degree 360 folded into 0
  sixHueSplits: [number, number, number, number, number, number];
  twelveHueSplits: [number, number, number, number, number, number, number, number, number, number, number, number];
}

export interface HistogramService {
  calculate(pixels: Uint8Array, width: number, height: number): Histogram;
}

export type HueName =
  | "Red" | "Orange" | "Yellow" | "Lime" | "Green" | "Mint"
  | "Cyan" | "Azure" | "Blue" | "Violet" | "Magenta" | "Rose";

export const SIX_HUE_NAMES: HueName[] = ["Red", "Yellow", "Green", "Cyan", "Blue", "Magenta"];
export const TWELVE_HUE_NAMES: HueName[] = [
  "Red", "Orange", "Yellow", "Lime", "Green", "Mint",
  "Cyan", "Azure", "Blue", "Violet", "Magenta", "Rose"
];

export interface SeparationSettings {
  colors: 6 | 12;
  includeGray: boolean;
  smartMerge: boolean;
  smartMergeThreshold: number; // default 2
}

export type FilterSpec =
  | { kind: "overlay"; rgba: RGBA }
  | { kind: "saturation"; value: number } // -1..1, UI maps -100..100 by /100
  | { kind: "levels"; minInput: number; gamma: number; maxInput: number; minOutput: number; maxOutput: number }
  | { kind: "curves"; nodes: Point[]; linear: boolean }
  | { kind: "separate-hue"; hue: HueName; arc: 30 | 60; quadtone: boolean }
  | { kind: "separate-black" | "separate-gray" | "separate-white" | "separate-whitebase"; quadtone: boolean }
  | { kind: "blend"; mode: BlendMode };

export interface PlatePlan {
  id: LayerId;
  name: string;
  filter: FilterSpec;
  overlay?: RGBA;
  visible: boolean;
  blendMode?: BlendMode;
}

export interface MergePlan { sourceName: string; targetName: string; }

export interface SeparationPlan {
  sourceLayerId: LayerId;
  plates: PlatePlan[];
  merges: MergePlan[];
}

export interface SeparationPlanner {
  plan(input: { sourceLayerId: LayerId; histogram: Histogram; settings: SeparationSettings }): SeparationPlan;
}
```

`FilterSpec` is closed and serializable, reconciled with `filter-system.md`. `SeparationPlanner.plan` is pure — merge *execution* belongs to `core`. Halftoning is intentionally absent (Decision 2, Section 10).

### contracts/export.ts

```ts
export interface ImageExportOptions {
  mimeType: "image/png" | null;
  bitDepth: 8;
  colorType: 4 | 6;
  xPPU: number; // 11811 for app plate export, 2835 default
  yPPU: number;
  width?: number;
  height?: number;
}

export interface PngEncoder {
  encode(input: { pixels: Uint8Array; width: number; height: number; options: ImageExportOptions }): Uint8Array;
}

export interface LayerExporter {
  exportLayer(layer: RenderLayer, options: ImageExportOptions): Promise<Uint8Array>;
}
```

### contracts/renderer.ts

```ts
export interface RendererSurface {
  readonly element: HTMLCanvasElement;
  readonly size: Size;
  setContainer(element: HTMLElement): void;
  unsetContainer(): void;
  resize(size: Size): void;
  readPixels(x: number, y: number, width?: number, height?: number): Uint8Array;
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
  createSurface(options: { container?: HTMLElement; size?: Size }): RendererSurface;
  createLayer(source: File | string | RGBA): Promise<RenderLayer>;
  applyFilters(layer: RenderLayer, filters: FilterSpec[]): Promise<void>;
  setVisibility(layer: RenderLayer, visible: boolean): void;
  merge(source: RenderLayer, target: RenderLayer, blendMode?: BlendMode): Promise<void>;
  clone(layer: RenderLayer): Promise<RenderLayer>;
  extractPixels(layer: RenderLayer, size?: Size): Uint8Array;
  removeLayer(layer: RenderLayer): void;
  destroy(): void;
}
```

`RenderLayer` is intentionally minimal — see the Anti-God-Object rule (Section 4) for what it must never grow to include. Through Phase 7 and beyond, the only implementation is an adapter over `@flat-gl/core`'s existing minified distribution (Decision 3).

### contracts/workers.ts

```ts
export interface WorkerTask<TInput, TOutput> {
  run(input: TInput): Promise<TOutput>;
}

export interface AlgorithmWorkerApi {
  calculateHistogram: WorkerTask<{ pixels: Uint8Array; width: number; height: number }, Histogram>;
  planSeparation: WorkerTask<{ sourceLayerId: LayerId; histogram: Histogram; settings: SeparationSettings }, SeparationPlan>;
  encodePng: WorkerTask<{ pixels: Uint8Array; width: number; height: number; options: ImageExportOptions }, Uint8Array>;
}
```

### contracts/history.ts

```ts
export type HistoryCommand =
  | { type: "setOverlay"; layerId: LayerId; rgba: RGBA }
  | { type: "setVisibility"; layerId: LayerId; visible: boolean }
  | { type: "setSaturation"; layerId: LayerId; value: number }
  | { type: "setLevels"; layerId: LayerId; levels: [number, number, number, number, number] }
  | { type: "setCurves"; layerId: LayerId; nodes: Point[]; linear: boolean }
  | { type: "mergeLayers"; sourceId: LayerId; targetId: LayerId }
  | { type: "removeLayer"; layerId: LayerId }
  | { type: "resetSeparation" };

export interface CommandExecutor {
  execute(command: HistoryCommand): Promise<void>;
  snapshot(): unknown;
  restore(snapshot: unknown): Promise<void>;
}

export interface HistoryStore {
  apply(command: HistoryCommand): Promise<void>;
  undo(): Promise<void>;
  redo(): Promise<void>;
  canUndo(): boolean;
  canRedo(): boolean;
}
```

### contracts/project.ts

```ts
export interface Project {
  id: ProjectId;
  name: string;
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
  open(source: File): Promise<Project>;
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
```

`LayerModel` is intentionally minimal — see Section 4. `separate`/`toggleGray`/`reset` return the updated `Project` snapshot directly rather than forcing callers to learn the result via events (removes the duplicate-listener risk in `risks.md`/`core-events.md`). `removeFilter` takes a `kind`, matching `getFilterByType` in the recovered app.

### contracts/services.ts

```ts
export interface TelemetryService {
  // fire-and-forget: never blocks export, never throws into the caller
  trackExport(input: { projectId: ProjectId; layerCount: number; colors: 6 | 12 }): void;
}

export interface ExportApi {
  // local export only — no network round trip required before producing output (Decision 4)
  exportProject(layers: { name: string; bytes: Uint8Array }[]): Promise<Blob>;
}
```

### Implementation Map

| Contract | Implemented by | Consumed (type-only) by |
|---|---|---|
| `RGBA`, `HSLA`, `Point`, `Size`, `BlendMode`, ids | `shared` (color math) | algorithms, renderer, export, core, history, domain |
| `CoreEvent` | `core` (emits) | domain (listens) |
| `Histogram`, `HistogramService` | `algorithms` | workers (proxy), core |
| `SeparationSettings`, `FilterSpec`, `SeparationPlan`, `SeparationPlanner` | `algorithms` | workers (proxy), renderer, core |
| `RendererSurface`, `RenderLayer`, `Renderer` | `renderer` (adapter over `@flat-gl/core`) | core |
| `ImageExportOptions`, `PngEncoder`, `LayerExporter` | `export` | workers (proxy), core |
| `WorkerTask`, `AlgorithmWorkerApi` | `workers` | core (optional wiring) |
| `HistoryCommand`, `CommandExecutor`, `HistoryStore` | `history` | domain |
| `Project`, `LayerModel`, `CoreEngine` | `core` | domain |
| `TelemetryService`, `ExportApi` | `apps/web/services` | apps/web/ui |

## 4. Anti-God-Object Rule: Splitting the Original `Layer`

The recovered `Layer` class (`core-api.md`, `domain-model.md`) is a god object: one instance owns `sprite`, `texture`, `thumbnail`, `filters`, `histogram`, plus `export()`, `mergeInto()`, `render()`, `cloneToSurface()`. The rebuild deliberately splits this by responsibility, and the split is enforced by package boundaries, not just convention:

| Original `Layer` responsibility | Lives in (this blueprint) | Must never reference |
|---|---|---|
| name, visible, zIndex, blendMode, filters, sourceKind, overlay | `LayerModel` (`contracts`, owned by `core`) | Pixi, Sprite, Texture, HTMLCanvasElement, WebGL, export internals |
| sprite, texture, thumbnail, render, cloneToSurface, filter baking | `RenderLayer` (`contracts`, owned by `renderer`) | History, Project, Selection, settings, undo/redo |
| `getHistogram()` | `HistogramService.calculate` (`algorithms`) | sprite/texture, UI state |
| `export()` | `LayerExporter` (`export`) | History, UI |
| `mergeInto()` | `Renderer.merge` (mechanics) + `CoreEngine.mergeLayers` (orchestration + history recording) | UI state directly |

Working rule for every future change: if adding a field or method to `LayerModel` would require importing from `renderer`, or adding one to `RenderLayer` would require importing from `history`/`domain`, that is a signal the change belongs in a different package — it is never a reason to bend the boundary. This single rule is what keeps the codebase clean as later features (halftoning, multi-project tabs, save/load, WebGPU, collaboration) get added.

## 5. Build Order

```mermaid
flowchart TD
  Z1["Phase 4A: bootstrap repo — folders, tsconfig, lint boundaries, stub contracts"] --> Z2["Phase 4B: tools/fixture-extractor drives the live app"]
  Z2 --> M0["M0: golden fixtures captured"]
  M0 --> A["Phase 5: contracts + shared + algorithms"]
  A --> B["Phase 6: export — PNG encoder"]
  B --> C["Phase 7: renderer adapter over @flat-gl/core"]
  C --> D["Phase 8: core orchestration"]
  D --> Wk["(optional, non-blocking) workers proxy over algorithms/export"]
  D --> E["Phase 9: history + domain wiring"]
  E --> F["Phase 10: ui panels"]
  F --> G["Phase 11: services (auth/export HTTP/telemetry) + deployment"]
```

Rationale:

- Phase 4B exists because manual fixture capture does not scale and is error-prone; an automated harness can be re-run any time the golden set needs to grow (more fixtures) or be re-validated (did the live app change?).
- `contracts` is written first within Phase 5, before any other code, since every later package imports from it.
- Phase 5-6 require no browser, no WebGL, no `@flat-gl/core` — testable in Node from day one.
- Phase 7 is deliberately an adapter over the existing `@flat-gl/core`, not a rewritten renderer (Decision 3).
- Phase 8 is where pixel-for-pixel parity against the current production app becomes testable end-to-end.
- UI (Phase 9-10) is last among engine work — no recovered algorithm risk, only layout/UX risk.
- Auth/export HTTP/telemetry (Phase 11) is last because it is the least domain-critical.

## 6. Phase 4 — Bootstrap & Fixture Harness

### Phase 4A — Bootstrap Repository

Scope is strictly scaffolding. No business logic, no algorithm code, no renderer code.

Deliverables:

- Monorepo workspace setup (e.g. pnpm/npm workspaces) with `packages/*`, `apps/web`, and `tools/*` as listed in Section 2.
- `tsconfig` project references that physically enforce the dependency arrows in Section 2 — a package cannot compile if it imports something outside its allowed dependency list.
- Lint rule enforcing import boundaries (e.g. an import-boundaries ESLint rule) so a violation fails CI, not just code review.
- Every interface from Section 3 created as real `.ts` files inside `packages/contracts/src/`, organized exactly as in Section 2.1.
- Stub implementations of each contract in their owning package (e.g. functions that `throw new Error("not implemented")`) so the workspace type-checks and builds end to end.
- `tests/fixtures/` and `tests/golden/` directory skeletons, empty except for placeholders.
- CI pipeline wired to run install, build, lint, and the (currently empty) test suite.

Exit criteria: `install && build && lint && test` all succeed against stub code; every package's public surface is readable from `packages/contracts/src` without opening any implementation file; no package violates another's boundary.

### Phase 4B — Fixture Extraction Harness

`tools/fixture-extractor` is a script (Playwright-driven, against the live app) that, for each image in `tests/fixtures/`, automatically performs:

```text
open image -> separate (6-color, 12-color, with/without gray, with/without smart merge) -> export
```

and writes, per fixture and per settings combination, into `tests/golden/<fixture>/<settings-id>/`:

```text
metadata.json       # { width, height, dpi, hues, includeGray, smartMerge }
histogram.json       # Histogram as captured from the live app
layer-order.json     # ["WhiteBase", "Red", "Yellow", ..., "Black", "White", "Original"]
png-hashes.json      # { "Red.png": "sha256:...", "Yellow.png": "sha256:...", ... }
export.zip           # the raw ZIP the live app produces, kept for byte-level diffing
```

Why hashes instead of raw PNGs committed everywhere: keeps the golden set diffable and light in git while still being a strict byte-identity check (Decision 1) — `export.zip` is kept as the one raw artifact per fixture/settings combination for cases where a hash mismatch needs visual inspection.

Exit criteria: running the harness against every fixture in `tests/fixtures/`, for at least 6-color/no-gray, 12-color/no-gray, 12-color/with-gray, and 12-color/with-gray/smart-merge, produces a complete `tests/golden/` tree with no manual steps. This is M0.

## 7. Milestones

| Milestone | Phase | Scope | Exit Criteria |
|---|---|---|---|
| M0 — Fixtures frozen | 4B output | Run `tools/fixture-extractor` against the live app for every fixture and settings combination. | `tests/golden/` fully populated per Section 6, Phase 4B. |
| M1 — Contracts + shared + algorithms | Phase 5 | `packages/contracts`, `packages/shared`, color conversions, histogram calculation, separation planner. | Histogram output matches M0 golden JSON within float tolerance for all fixtures; planner produces correct plate/merge lists for 6-color, 12-color, includeGray, smartMerge, and zero-split-pruning cases. |
| M2 — Export | Phase 6 | PNG encoder (`IHDR`/`pHYs`/`IDAT`/`IEND`), grayscale+alpha and RGBA scanline paths. | Byte-identical PNG output (hash match against M0 `png-hashes.json`) for every fixture, every color type, both `xPPU/yPPU` values — no tolerance (Decision 1). |
| M3 — Renderer adapter | Phase 7 | `packages/renderer` wrapping `@flat-gl/core`. | A scripted separation run through the adapter reproduces M0 golden layer order and hash-identical pixel output for all fixtures — no tolerance. |
| M4 — Core orchestration | Phase 8 | `packages/core` `CoreEngine` using M1-M3. | Full processing pipeline reproduced headlessly for every fixture, hash-identical to golden output; event sequence matches `core-events.md`. |
| M5 — History + domain | Phase 9 | `packages/history`, `apps/web/domain`. | Undo/redo round-trips correctly for each of the 8 command types; reducer snapshot tests pass; no direct mutation of engine objects from outside `domain`. |
| M6 — UI | Phase 10 | Import, layers, inspector, preview, export panels. | Manual + Playwright walkthrough matches current app behavior. Export has no blocking pre-flight network call (Decision 4). |
| M7 — Services + deployment | Phase 11 | `authApi`, `exportApi`, `telemetryService`, env config, source map policy. | Auth flow works against the real backend; export works fully offline/local; no public source maps unless opted in; `trackExport` is fire-and-forget. |

Strict ordering: 4A and 4B in parallel are the only things allowed to start immediately. M1 cannot start until both 4A and M0 are done. M3 needs M0. M4 needs M1-M3 individually green.

## 8. Test Plan

| Package | Test type | Tooling | What it catches |
|---|---|---|---|
| `contracts` | Compile-only | `tsc --noEmit` per consuming package | A package fails to compile if it does not structurally satisfy the contracts it claims to implement. |
| `shared` | Unit | Vitest | Color conversion round-trips, `rgbaToCwba` sum-to-100 correction. |
| `algorithms` | Unit + golden | Vitest | Histogram math vs `tests/golden`; separation planner branches from `separation-engine.md`. |
| `export` | Golden, byte-level | Vitest | PNG encoder byte-for-byte (hash match) vs golden fixtures. |
| `workers` | Contract | Vitest (worker shim) | Worker-backed contracts produce identical output to their in-process counterparts. |
| `renderer` | Contract | Vitest + Playwright | Same contract suite run against the `@flat-gl/core` adapter now, and against any future renderer later. |
| `core` | Integration | Vitest + Playwright | Full pipeline per fixture, hash-identical to golden data. |
| `history` | Unit | Vitest | Apply/undo/redo for every `HistoryCommand`, including snapshot-restore after destructive commands. |
| `domain` | Snapshot | Vitest | Reducer transitions for every `HistoryCommand` routed through `CommandExecutor`. |
| `ui` | E2E | Playwright | Import/edit/merge/reset/export flows; large-image and WebGL-context-loss stress cases (`risks.md`). |
| `tools/fixture-extractor` | Smoke | Run against one fixture in CI | Harness itself doesn't silently produce empty/corrupt golden output. |

## 9. Migration Strategy

```mermaid
flowchart TD
  A[M0: fixture-extractor freezes live-app output] --> B[M1: contracts+shared+algorithms pass golden tests]
  B --> C[M2: export encoder hash-identical]
  C --> D[M3: renderer adapter over @flat-gl/core reproduces fixtures hash-identical]
  D --> E[M4: core engine reproduces full pipeline headlessly, hash-identical]
  E --> F{Pixel-parity gate — strict, no tolerance}
  F -->|pass| G[M5: history/domain wraps core]
  F -->|fail| D
  G --> H[M6: new UI consumes domain, old app stays live]
  H --> I[Side-by-side comparison: new UI vs production for QA fixtures]
  I -->|matches| J[M7: cut auth/export traffic to new app, drop /separate gate, add fire-and-forget telemetry]
  I -->|mismatch| G
  J --> K[Decommission old React/Metronic app]
```

- The old app keeps running in production through M0-M6; nothing user-facing changes until M6 is built and verified.
- `@flat-gl/core` is reused as-is inside the `renderer` adapter through M3 and indefinitely after (Decision 3).
- The pixel-parity gate after M4 is a hard stop, zero tolerance (Decision 1).
- The `/separate` network gate is removed during M7, not before — until then the old app's behavior is the reference for fixture comparison.

## 10. Decisions (Resolved 2026-06-20)

1. **Pixel-for-pixel parity: required, no tolerance.** This is a screen-printing/serigraphy tool — a small per-channel difference can change trapping, registration, opacity, or ink amount and produce a physically different printed result. M2-M4 exit criteria are hash/byte-identical comparisons.
2. **Halftoning: out of scope, permanently for this rebuild.** Not implemented in the current build (`algorithms.md`); stays absent from `FilterSpec`/`SeparationPlan`. Any future halftoning work is its own blueprint.
3. **`@flat-gl/core` replacement: deferred indefinitely, not scheduled.** Kept behind the `Renderer` contract through Phase 7 and beyond. Its edge cases, shaders, and engine-specific hacks are only partially recovered (`risks.md`); replacing it now is high-risk with no near-term benefit. Isolated behind one contract, so it remains possible later.
4. **`/separate` pre-export gate: removed.** Export becomes purely local. Export analytics, if wanted, go through `TelemetryService.trackExport`, fire-and-forget, called after export completes, never able to block or fail the export flow.

## 11. Future Extension Points (AI & Vectorization) — Deferred by Design

A request came up to make the rebuild "AI-ready" and to support a future vectorized (SVG/PDF/EPS) export path alongside raster plates. Both are reasonable long-term directions, but neither has a golden fixture, a recovered behavior, or a chosen model/library behind it — the same situation Decisions 2 and 3 (Section 10) already covered. They get the same treatment: **named and located, not designed or scheduled.**

What is deliberately *not* happening in Phases 4A-11:

- No `packages/ai` or `packages/vectorization` are created.
- No `AIImageAnalyzer` / `AISegmentationService` / `AIVectorizationService` / `AIEnhancementService` / `AIModelAdapter` / `VectorizationService` / `VectorPathModel` / etc. are added to `packages/contracts`.
- `packages/core` is not restructured into a staged pipeline (`normalization → histogram → separation → AI → vectorization → export`). The frozen `CoreEngine` (Section 3) stays imperative, matching the recovered app's actual behavior.

Why deferring is the higher-freedom choice, not a lower-ambition one: any interface written today for an unchosen AI provider or vectorization library will almost certainly be wrong in a way that costs more to unwind than to have waited. The anti-god-object split (Section 4) already buys the option for free — `RenderLayer.extractPixels()` returns plain `Uint8Array` pixel data with no Pixi/UI coupling, which is the only thing either future feature would actually need from the engine.

Where each would attach, when its own blueprint gets written:

- **AI stage**: an optional step consuming `Project`/`LayerModel` + raw pixels (via `RenderLayer.extractPixels()`) and producing either adjusted `FilterSpec`s or new plate suggestions — attaches *between* `SeparationPlanner.plan()` and `Renderer` execution, behind a feature flag in `core`, never required by the base flow.
- **Vectorization**: a new export path, sibling to `packages/export`, consuming the same per-layer pixel data that PNG export already reads — not a replacement for raster, not a modification of `LayerExporter`.

When there is a real fixture, a chosen model/library, and a stakeholder decision to actually build either: write a dedicated follow-up blueprint the same way this document was written, informed by what's actually needed rather than guessed in advance.

## 12. Revision Log

- **Revision 1**: initial blueprint — package boundaries, interfaces, milestones, test plan, migration strategy, open decisions.
- **Revision 2**: resolved the four open decisions; added `packages/history` and `packages/workers`; added the Phase Numbering Map; added Phase 4 (Bootstrap Repository).
- **Revision 3**: added `packages/contracts` as the single type-of-record package with an Implementation Map; added the Anti-God-Object rule for splitting the original `Layer` class; split Phase 4 into 4A (Bootstrap) and 4B (Fixture Extraction Harness via `tools/fixture-extractor`), with strict 4A → 4B → M0 → Phase 5 ordering; added per-package `src/` source layouts.
- **Revision 4** (this one): added Section 11, recording AI-assistance and vectorization as explicitly deferred extension points — named and located, but not designed, scheduled, or added to `packages/contracts`, to keep the option open without committing to an unchosen model/library ahead of need.
