# PHASE0-REPORT - Coming Soon Separation Modes

Date: 2026-07-03  
Branch: `feature/coming-soon-modes`  
Directive: v1.1, Phase 0 only

## Executive Summary

Target detected: **Target A - SFN Ink-Suite monorepo**.

Evidence:

- Root `package.json` is an npm workspaces monorepo with `packages/*`, `apps/*`, and `tools/fixture-extractor`.
- `packages/contracts`, `packages/shared`, `packages/algorithms`, `packages/renderer`, `packages/export`, `packages/core`, `packages/history`, and `apps/web` exist.
- `packages/renderer/src/adapter/FlatGlRendererAdapter.ts` and `packages/renderer/src/adapter/filterMapping.ts` exist from Phase 7.
- Recovered legacy bundle evidence exists at `app.inkseps.com/static/js/2.f71ca327.chunk.js.map`.

Important documentation note:

- `docs/project/PROJECT_STATUS.md` and `docs/project/CHANGELOG.md` are the current source of truth for project state.
- `docs/project/TODO.md` and `docs/project/ROADMAP.md` are stale snapshots from 2026-06-20 and still claim Phase 6/7 are not started. Do not treat their phase or percentage claims as current.

## Phase -1 Baseline Hygiene

Before Phase 0, runtime API data was removed from Git tracking because `npm run smoke:visual` writes new local accounts under `.sfn-ink-suite/api-data`.

Current baseline:

- `main` contains:
  - `d091da8 chore: baseline after Phase 7 renderer adapter`
  - `e0bad4e chore: ignore runtime api-data`
- `.sfn-ink-suite/` is ignored.
- `feature/coming-soon-modes` points at the updated `main`.
- Smoke still passes and leaves the working tree clean.

Authorship note:

- The root baseline commit was authored as `Codex <codex@sfn.local>` because no local Git identity existed. This was not amended because the human's preferred name/email was not provided.

## Current API Surface To Extend

### Contracts

File: `packages/contracts/src/separation.ts`

Current `SeparationSettings`:

```ts
export interface SeparationSettings {
  colors: 6 | 12;
  includeGray: boolean;
  smartMerge: boolean;
  smartMergeThreshold: number;
}
```

Current `FilterSpec` union:

```ts
export type FilterSpec =
  | { kind: "overlay"; rgba: RGBA }
  | { kind: "saturation"; value: number }
  | { kind: "levels"; minInput: number; gamma: number; maxInput: number; minOutput: number; maxOutput: number }
  | { kind: "curves"; nodes: Point[]; linear: boolean }
  | { kind: "separate-hue"; hue: HueName; arc: 30 | 60; quadtone: boolean }
  | { kind: "separate-black" | "separate-gray" | "separate-white" | "separate-whitebase"; quadtone: boolean }
  | { kind: "blend"; mode: BlendMode };
```

Current `PlatePlan` supports only one `filter: FilterSpec`, not a chain. Phase 1/2 will need to extend this to support tonal prepass chains such as `[luminance, separate-gray]` and tone-band filters.

File: `packages/contracts/src/histogram.ts`

- `HueName` already covers 12 hue names.
- `Histogram` already exposes `sixHueSplits` and `twelveHueSplits`.
- Tritone accent selection can use `Histogram.twelveHueSplits` without new histogram fields.

File: `packages/contracts/src/renderer.ts`

Current `Renderer` contract already exposes the required lifecycle primitives:

- `createSurface()`
- `createLayer()`
- `applyFilters()`
- `setVisibility()`
- `merge()`
- `clone()`
- `extractPixels()`
- `removeLayer()`
- `destroy()`

`applyFilters(layer, filters: FilterSpec[])` already accepts filter chains at the renderer boundary.

### Algorithms

File: `packages/algorithms/src/separation.ts`

Current planner is a simple Phase 5 implementation and does not match all recovered legacy layer-stack details yet:

- It supports only `settings.colors === 6 ? 6 : 12`.
- It does not create `WhiteBase`.
- It uses a CMYK-ish 6-color list (`Cyan`, `Magenta`, `Yellow`, `Black`, `White`) rather than the recovered 6-color stack from the directive.
- It appends `Original`.
- It returns hard-coded smart-merge examples.

This file is the right place for Phase 2 new-mode planning, but Phase 8 parity risk remains for legacy 6/12 planner behavior.

### Renderer Adapter

File: `packages/renderer/src/adapter/FlatGlRendererAdapter.ts`

Implemented methods:

- `createSurface(options)`
- `createLayer(source)`
- `applyFilters(layer, filters)`
- `setVisibility(layer, visible)`
- `merge(source, target, blendMode?)`
- `clone(layer)`
- `extractPixels(layer, size?)`
- `removeLayer(layer)`
- `destroy()`

Important behavior:

- `applyFilters()` converts the whole `FilterSpec[]` array through `createLegacyFilters()`.
- Blend filters set legacy layer `blendMode`.
- `merge()` delegates to legacy `source.mergeInto(target, legacyBlendMode)` and removes source from adapter registry.
- `extractPixels()` currently calls `legacyLayer.export()` with color type 6 and 72 DPI-ish `xPPU/yPPU = 2835`.

File: `packages/renderer/src/adapter/filterMapping.ts`

Current mappings:

- `overlay -> OverlayFilter`
- `saturation -> SaturationFilter`
- `levels -> LevelsFilter`
- `curves -> CurvesFilter`
- `separate-hue -> Separate*Filter`
- `separate-black -> SeparateBlackFilter`
- `separate-gray -> SeparateGrayFilter`
- `separate-white -> SeparateWhiteFilter`
- `separate-whitebase -> SeparateWhiteBaseFilter`
- `blend linear-burn -> core.BLEND_MODE.LINEAR_BURN ?? 100`

Phase 3 will need to add mappings for:

- `luminance`
- `separate-tone-band`

### FlatGL Wrapper Types

File: `packages/renderer/src/flatgl/types.ts`

Current `FlatGlCoreModule` includes all recovered public constructors needed for existing modes:

- `Surface`
- `Canvas`
- `Layer`
- `OverlayFilter`
- `SaturationFilter`
- `LevelsFilter`
- `CurvesFilter`
- all 12 hue filters
- `SeparateBlackFilter`
- `SeparateGrayFilter`
- `SeparateWhiteFilter`
- `SeparateWhiteBaseFilter`
- `BLEND_MODE.LINEAR_BURN`

It does not currently type `Filter` or `defaultVertex`. Phase 3 may need optional access to those if raw shader filters must be constructed outside recovered @flat-gl/core classes.

## Recovered @flat-gl/core Export Surface

Recovered source map:

```text
app.inkseps.com/static/js/2.f71ca327.chunk.js.map
source: ../node_modules/@flat-gl/core/dist/flat-gl.min.js
```

Package-entry barrel evidence:

```text
__exportStar(r(193), t)
__exportStar(r(157), t)
__exportStar(r(247), t)
__exportStar(r(123), t)
__exportStar(r(304), t)
```

Filter barrel evidence:

```text
__exportStar(r(250), t)
__exportStar(r(253), t)
__exportStar(r(256), t)
__exportStar(r(259), t)
__exportStar(r(262), t)
__exportStar(r(265), t)
__exportStar(r(268), t)
__exportStar(r(271), t)
__exportStar(r(274), t)
__exportStar(r(277), t)
__exportStar(r(280), t)
__exportStar(r(283), t)
__exportStar(r(286), t)
__exportStar(r(288), t)
__exportStar(r(290), t)
__exportStar(r(292), t)
```

All 16 `Separate*Filter` classes are present in the recovered dist and are reachable through the recovered filter barrel:

```text
SeparateRoseFilter
SeparateMagentaFilter
SeparateVioletFilter
SeparateBlueFilter
SeparateAzureFilter
SeparateCyanFilter
SeparateMintFilter
SeparateGreenFilter
SeparateLimeFilter
SeparateYellowFilter
SeparateOrangeFilter
SeparateRedFilter
SeparateBlackFilter
SeparateGrayFilter
SeparateWhiteFilter
SeparateWhiteBaseFilter
```

Other recovered public assignments found:

```text
Canvas
Surface
Layer
OverlayFilter
SaturationFilter
LevelsFilter
CurvesFilter
SeparateCanvasEffect
SeparateLayerEffect
ToggleGraySeparationEffect
CanvasEffect
BLEND_MODE
DefaultImageExportOptions
```

Runtime caveat:

- The recovered source-map distribution exists, but `@flat-gl/core` is not installed as a normal importable Node package in this repository.
- Current `loadFlatGlCore()` correctly requires an installed or injected runtime for live rendering.
- Contract tests use an injected fake core.

## SeparateLayerEffect And Filter Chains

Recovered `SeparateLayerEffect` behavior:

```js
layer.applyFilters([e.filter])
if (e.hue) layer.name = e.hue
if (e.overlayRgba instanceof Array) layer.filters.push(new OverlayFilter(e.overlayRgba))
if (e.filter instanceof SeparateWhiteBaseFilter || e.filter instanceof SeparateWhiteFilter) {
  layer.visible = false
} else {
  layer.blendMode = BLEND_MODE.LINEAR_BURN
}
```

Recovered `Layer.applyFilters(e)` accepts a filter array:

```js
value: function applyFilters(e) {
  var t = this;
  void 0 === e && (e = this.filters.filter(function (e, r) {
    return 0 !== r && t._blendModeIsFilter || !t._blendModeIsFilter;
  }));
  var r = this.filters.filter(function (t) {
    return e && -1 === e.indexOf(t) ? 1 : 0;
  });
  this.filters = e;
  ...
  this.filters = r;
  return this;
}
```

Conclusion:

- A filter chain of length >= 2 is compatible with the recovered layer API.
- The current adapter already passes arrays to `legacyLayer.applyFilters(legacyFilters)`.
- Phase 1/2 should extend `PlatePlan` to express filter chains explicitly.

## SeparateWhiteFilter GLSL

Extracted from `app.inkseps.com/static/js/2.f71ca327.chunk.js.map`, source `../node_modules/@flat-gl/core/dist/flat-gl.min.js`, immediately after the `SeparateWhiteFilter` module.

Verbatim recovered GLSL string, formatted only by decoding `\n` escapes:

```glsl
varying vec2 vTextureCoord;

uniform sampler2D uSampler;
uniform bool uQuadtone;

void main(void)
{
    vec4 pixel = texture2D(uSampler, vTextureCoord);
    if (pixel.a == 0.0) {
        return;
    }

    // invert
    pixel.rgb = 1.0 - pixel.rgb;

    // desaturate (https://stackoverflow.com/a/28873770)
    pixel.rgb = vec3((min(pixel.r, min(pixel.g, pixel.b)) + max(pixel.r, max(pixel.g, pixel.b))) * 0.5);

    // apply gray divide blend mode, twice
    vec3 gray = vec3(0.5);
    pixel.rgb = pixel.rgb / gray.rgb;
    pixel.rgb = pixel.rgb / gray.rgb;
   
    gl_FragColor = pixel;
}
```

Constructor evidence:

```js
new SeparateWhiteFilter(quadtone = false)
```

The constructor sets uniform `uQuadtone`, but the recovered shader above does not branch on it.

## Golden Fixture Path Plan

Current legacy convention:

```text
tests/golden/<fixture>/<settings-id>/
  metadata.json
  histogram.json
  layer-order.json
  png-hashes.json
  export.zip
```

Current fixture images:

```text
tests/fixtures/artwork.png
tests/fixtures/grayscale.png
tests/fixtures/rgb-small.png
tests/fixtures/tall.png
tests/fixtures/transparent.png
tests/fixtures/wide.png
```

Phase 6 extension convention:

```text
tests/golden/              # existing legacy oracle, untouched
tests/golden-extensions/
  grayscale/
  grayscale-2tone/
  tritone/
```

The directive's `tests/golden/legacy` migration is not used here because legacy goldens already exist directly under `tests/golden`. The separation principle will be preserved by keeping extension product-approval fixtures outside `tests/golden`.

Phase 6 human-approval packet must include:

- contact sheet PNG/PDF per fixture/mode
- `export.zip` per mode
- `layer-order.json`
- `png-hashes.json`
- screenshots
- short visual notes

Per directive, Phase 6 must hard STOP before committing `tests/golden-extensions` or hash-comparison tests.

## Target-Specific Constraints

### UI Source Constraint

`apps/web` is currently a service/domain shell, not a reconstructed React UI:

- `apps/web/src/index.ts` exports domain/services only.
- `apps/web/src/ui/README.md` exists, but no actual UI components exist.
- The currently tested visual app is the recovered static bundle under `app.inkseps.com`, served through `tools/scripts/serve-built-app.cjs`.

Implication:

- Phase 5 UI work from the directive cannot be implemented as React source changes in this Target A repo yet.
- A future choice is required:
  - implement new-mode UI later in the rebuilt `apps/web` UI when Phase 10 exists, or
  - switch to Target B by reconstructing/editing legacy CRA source from `main.bd75b0ba.chunk.js.map`.

This does not block Phase 1/2 contract and planner work, but it is a scope constraint for the UI portion of the directive.

### Raw Shader Filter Constraint

Recovered Pixi evidence exists inside the bundled @flat-gl/core source:

- `Filter` is present in the internal Pixi module.
- `defaultVertex` is present in the internal Pixi module.

However, current recovered package-entry evidence does not prove `Filter` or `defaultVertex` are top-level exports from `@flat-gl/core`.

Implication:

- Phase 3 should first try typed access if the injected/live runtime exposes `Filter` and `defaultVertex`.
- If not exposed, Phase 3 must either:
  - add a small runtime hook that exposes a raw filter factory from the recovered bundle, or
  - defer live shader construction until a browser/runtime harness can prove access.
- Existing 16 legacy separation filters are reachable and do not need this raw path.

## Files Intended To Touch In Phases 1-7

Phase 1 - Settings and contracts:

- `packages/contracts/src/separation.ts`
- `packages/contracts/src/index.test.ts`
- `packages/shared/src/constants.ts`
- `packages/shared/src/index.ts`
- `packages/shared/src/index.test.ts`

Phase 2 - Planner:

- `packages/algorithms/src/separation.ts`
- `packages/algorithms/src/index.test.ts`

Phase 3 - Shaders and filters:

- `packages/contracts/src/separation.ts`
- `packages/renderer/src/flatgl/types.ts`
- `packages/renderer/src/adapter/filterMapping.ts`
- `packages/renderer/src/contracts-tests/rendererContract.test.ts`
- potentially new `packages/renderer/src/adapter/customFilters.ts`

Phase 4 - Orchestration:

- `packages/core/src/engine.ts`
- `packages/core/src/index.test.ts`
- possibly `packages/renderer/src/adapter/FlatGlRendererAdapter.ts` if plan execution needs layer-chain ergonomics

Phase 5 - UI:

- No current Target A React UI files exist to implement this cleanly.
- If kept in Target A, UI work should wait for rebuilt `apps/web/src/ui` Phase 10 components.
- If switched to Target B, expected legacy source files would come from reconstructed `main.bd75b0ba.chunk.js.map`, especially `AsideMenuList.js` and `ComingSoon.js`.

Phase 6 - Extension goldens:

- `tests/golden-extensions/**`
- possible `tests/golden-extensions/README.md`
- possible new tool script for contact sheets/screenshots if existing visual tooling is insufficient

Phase 7 - Report:

- `IMPLEMENTATION-REPORT.md`

Project docs likely needing updates as work proceeds:

- `docs/project/PROJECT_STATUS.md`
- `docs/project/CHANGELOG.md`
- `docs/project/DAILY_LOG.md`
- `docs/project/TESTING_STATUS.md`
- `docs/project/RISKS.md`

`DECISIONS.md` should be updated only if a real new architecture decision appears.

## Phase 0 Blocker Assessment

No blocker for Phase 0 report completion.

Known constraints to carry forward:

- Full legacy parity remains Phase 8 scope and must not be mixed with extension modes.
- New extension goldens must live outside `tests/golden`.
- Live shader construction for `LuminanceFilter` and `SeparateToneBandFilter` needs Phase 3 proof of raw filter access.
- UI implementation is not currently available in Target A because `apps/web` has no rebuilt UI components.

## Recommended Phase 1 Entry

Start with contracts only:

- Extend `SeparationSettings` to include modes `6 | 12 | 3 | 4`.
- Add `twoTone`, `tritoneDesaturate`, `toneThresholds`, and optional `accentHue`.
- Extend `FilterSpec` with `luminance` and `separate-tone-band`.
- Extend `PlatePlan` from single `filter` to `filters: FilterSpec[]` or add backward-compatible `filters?: FilterSpec[]`.
- Keep existing 6/12 behavior and tests green.

Do not touch UI, backend, export, legacy goldens, or runtime shader code in Phase 1.
