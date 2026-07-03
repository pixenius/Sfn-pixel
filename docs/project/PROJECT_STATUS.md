# SFN Ink-Suite - Project Status

**Last Updated:** 2026-07-03  
**Session:** feature/coming-soon-modes Phase 5 browser harness

---

## Current State

| Metric | Status |
|--------|--------|
| **Phase** | Coming Soon Modes Phase 5 - Browser Harness |
| **Milestone** | Browser harness/dev UI complete for modes 3, 3+twoTone, and 4 |
| **Build** | ✅ PASS |
| **Tests** | ✅ PASS (118/118) |
| **Lint** | ✅ PASS |
| **Golden Fixtures** | ✅ 24/24 fixture sets; 120/120 byte-identical PNG re-encodes |
| **Browser Smokes** | ✅ `smoke:harness` + ✅ `smoke:visual` |

---

## Overall Progress: 64%

### Package Completion

```
contracts ........................... 100% ✅
shared ............................. 100% ✅
algorithms .......................... 100% ✅
export ............................. 100% ✅
renderer ............................ 70% 🟡
workers .............................. 0% ⏳
history .............................. 0% ⏳
core ................................. 0% ⏳
apps/web ............................. 0% ⏳
apps/harness ....................... 100% ✅
tools/fixture-extractor ........... 100% ✅
apps/api ........................... 65% 🟡
```

---

## Phase Timeline

| Phase | Status | Milestone | Completion |
|-------|--------|-----------|------------|
| 4A | ✅ Complete | Bootstrap | 100% |
| 4B | ✅ Complete | M0 Fixtures | 100% (24/24) |
| 5 | ✅ Complete | M1 Algorithms | 100% |
| 6 | ✅ Complete | M2 PNG Encoder | 120/120 byte-identical PNG hashes |
| 7 | ✅ Complete | M3 Renderer Adapter | Contract wrapper complete; live GL golden checks deferred to Phase 8/browser harness |
| 8 | ⏳ Planned | M4 Core | 0% |
| 9 | ⏳ Planned | M5 History/Domain | 0% |
| 10 | ⏳ Planned | M6 UI | 0% |
| 11 | ⏳ Planned | M7 Deployment | 0% |

---

## feature/coming-soon-modes Status

| Phase | Status | Scope |
|-------|--------|-------|
| −1 | ✅ Complete | Baseline gates and branch discipline |
| 0 | ✅ Complete | Target discovery and constraints |
| 1 | ✅ Complete | Settings/contracts only |
| 2 | ✅ Complete | Planner only |
| 3 | ✅ Complete | Shader/filter mapping proof |
| 4 | ✅ Complete | Planning orchestration only: plan → `LayerModel` |
| 5 | ✅ Complete | Browser harness/dev UI in `apps/harness` |

**Important scope note:** Phase 4 did not implement full rendering orchestration. Phase 5 delivers the browser harness that proves mode plans can be inspected with real recovered-runtime filter construction. Product UI remains deferred until Phase 10 or a deliberate reconstructed UI target decision.

---

## What's Been Built ✅

### Phase 4A - Bootstrap (Complete)
- ✅ npm workspaces monorepo
- ✅ TypeScript project references (10 packages)
- ✅ ESLint v9 boundaries enforcement (8 packages + 3 app layers)
- ✅ Vitest test framework
- ✅ CI/CD pipeline (GitHub Actions)
- ✅ All stubs compile, lint, and test

### Phase 4B - Fixture Extraction (Complete)
- ✅ 6 test fixture PNG images generated
- ✅ Playwright harness driving sfn-suite.neocities.org
- ✅ 24/24 golden fixture sets captured
- ✅ Non-empty `export.zip` artifacts and PNG SHA-256 manifests exist for every fixture/settings pair
- ⏳ Histogram JSON files exist, but semantic accuracy is still deferred to Phase 8 validation

### Phase 5 - Algorithms (Complete)
- ✅ **packages/contracts**: Full type definitions
  - Primitives (RGBA, HSLA, HSVA, CWBA, Point, Size)
  - Events, histogram, separation, renderer, export, project types
  - Comprehensive interfaces for all domains
- ✅ **packages/shared**: Color conversions working
  - RGBA ↔ HSLA bidirectional
  - RGBA ↔ HSVA bidirectional
  - RGB → Hue extraction
  - RGBA → CWBA (CMY + White + Black)
  - ID generation (hex-based)
  - Constants (BLEND_MODE, OverlayColors)
- ✅ **packages/algorithms**: Core math implemented
  - Histogram calculation (6-hue and 12-hue splits)
  - Separation planner (6-color, 12-color, gray, smart-merge modes)
  - Linear + spline curve interpolation
  - Levels adjustment (input/gamma/output)

### SFN Ink-Suite Backend & Visual Smoke (Current)
- ✅ `apps/api` first-party backend added under project control
- ✅ Safe API port: `4310` (`4190` avoided because browser Fetch blocks it)
- ✅ Auth endpoints: `/register`, `/login`, `/me`
- ✅ Export gate endpoint: `/separate`
- ✅ Local JSON storage under `.sfn-ink-suite/api-data`
- ✅ Visual app server on `4180` rewrites only the API URL, preserving legacy bundle internals
- ✅ Auth DOM selectors inspected and fixed in browser smoke flow
- ✅ Auth selector fallbacks prefer `name`/`id`/`type`, then label text, then positional selectors
- ✅ Known Chromium `compute-pressure` Permissions Policy console noise is ignored without masking other browser errors
- ✅ `npm run smoke:visual` passes:
  - upload `rgb-small.png`
  - click Download
  - redirect to `/auth/login`
  - register new account
  - return to `/editor`
  - call `/separate`
  - verify ZIP download starts

### Phase 6 - PNG Encoder (Complete)
- ✅ PNG signature writer
- ✅ IHDR chunk writer
- ✅ pHYs density chunk writer (`2835` and `11811` tested)
- ✅ IDAT chunk writer with pako legacy deflate parity
- ✅ IEND chunk writer
- ✅ CRC32 implementation
- ✅ RGBA color type 6 scanlines
- ✅ Grayscale+alpha color type 4 scanlines using recovered legacy average grayscale behavior
- ✅ Deterministic 1x1 and multi-pixel output tests
- ✅ Golden ZIP validation:
  - 24/24 fixture/settings directories read
  - 120/120 PNG hashes verified against `png-hashes.json`
  - 120/120 PNGs re-encoded byte-for-byte to the recorded SHA-256 hash
- ✅ Phase 6B confirmed pako exists in the legacy vendor bundle and added `pako` as the export compressor dependency

### Phase 7 - Renderer Adapter (Current)
- ✅ Located recovered @flat-gl/core distribution in `app.inkseps.com/static/js/2.f71ca327.chunk.js.map`
- ✅ Confirmed source-map entry `../node_modules/@flat-gl/core/dist/flat-gl.min.js`
- ✅ Added typed black-box contracts for Canvas, Surface, Layer, filters, effects, blend modes, and image export options
- ✅ Added loader support for explicit injection, global runtime, installed `@flat-gl/core`, and recovered source-map probing
- ✅ Implemented `FlatGlRendererAdapter` against the `Renderer` contract:
  - `createSurface()`
  - `createLayer()`
  - `applyFilters()`
  - `setVisibility()`
  - `merge()`
  - `clone()`
  - `extractPixels()`
  - `removeLayer()`
  - `destroy()`
- ✅ Mapped recovered filter names:
  - overlay, saturation, levels, curves
  - separate hue filters
  - separate black/gray/white/whitebase
  - linear-burn blend mode
- ✅ Renderer contract tests added and passing: 17/17
- ⚠️ Golden renderer hash checks are documented as not feasible in Node yet because @flat-gl/core is not installed as an importable package and the recovered browser/WebGL bundle remains a black box. Phase 8 must validate generated pixels through a browser/runtime harness.

### Coming Soon Modes Phase 5 - Browser Harness (Current Feature Branch)
- ✅ Added `apps/harness` Vite browser app.
- ✅ Loads recovered @flat-gl/core from `app.inkseps.com/static/js/2.f71ca327.chunk.js.map` without modifying the legacy bundle.
- ✅ Recovered runtime findings:
  - module format: CJS wrapper around an invoked webpack module factory
  - top-level `Filter/defaultVertex`: not exported
  - internal Pixi hook: `Filter/defaultVertex` reachable
  - Pixi is embedded, not expected as an external peer
- ✅ Displays source preview, plate previews, histogram summary, and `twelveHueSplits`.
- ✅ Covers `rgb-small`, `pure-red`, and `transparent` fixtures.
- ✅ Covers Grayscale, 2-Tone, and Tri-tone modes.
- ✅ Threshold sliders trigger live re-separation.
- ✅ `npm run smoke:harness` validates the browser gate.
- ⚠️ Harness preview is not the pixel-parity oracle; extension goldens still require human approval artifacts.

---

## What's Being Built 🟡

**None currently.** Coming Soon Modes Phase 5 browser harness exit criteria are complete.

---

## What Remains ⏳

### Phase 8 - Core Orchestration (M4)
- CoreEngine pipeline orchestration
- Event emission (CoreEvent)
- Layer model management
- Undo/redo integration
- Project state management

### Phase 9 - History & Domain (M5)
- HistoryStore + HistoryCommand union (8 command types)
- CommandExecutor for apps/web
- Undo/redo stack with snapshot support
- apps/web/domain reducer

### Phase 10 - UI (M6)
- React components (domain, services, ui layers)
- Image import panel
- Layer inspector
- Preview canvas
- Export dialog

### Phase 11 - Services & Deployment (M7)
- AuthApi integration
- ExportApi (HTTP + local fallback)
- TelemetryService (fire-and-forget)
- Environment config
- Source map policy

---

## Current Blockers 🚨

No active blockers. Full pixel parity remains unclaimed. Histogram accuracy and live renderer/core output parity still belong to Phase 8/mainline validation.

---

## Current Goals 🎯

1. **Short-term (Next Session)**: Do not start Phase 6 extension goldens without human approval
   - Review the Phase 5 harness visually
   - Produce contact sheets/ZIPs/layer orders/hashes only in the extension-golden area
   - Keep `tests/golden` reserved for legacy parity fixtures
   - Do not call full application pixel parity complete until Phase 8 validates generated pixels

2. **Medium-term**: Complete Phases 7-8 (Renderer + Core)
   - Have a working headless separation engine
   - Can accept image → output separated PNG layers

3. **Long-term**: Phases 9-11 (History, UI, Deployment)
   - Full web application
   - User-facing UI
   - Live app migration

---

## Build Health 📊

- **Compilation**: ✅ Clean
- **Lint**: ✅ 0 errors (ESLint boundaries enforced)
- **Tests**: ✅ 118/118 passing
  - 13 test files
  - All smoke tests + integration tests passing
  - Color conversion tests validating correctness
  - Algorithm initialization tests passing
  - Renderer adapter contract tests passing
  - Harness state tests passing
- **Browser smokes**:
  - ✅ `npm run smoke:harness`
  - ✅ `npm run smoke:visual` (`/separate` 200, ZIP 2194 bytes)
- **Dependencies**: ✅ 184 audited packages, 0 vulnerabilities after adding `pako`

---

## Architectural Decisions Applied 💡

1. **Contracts-First**: All packages implement typed interfaces from packages/contracts
2. **Anti-God-Object**: Separated LayerModel (state) from RenderLayer (rendering)
3. **Zero Internal Dependencies**: packages/contracts has zero dependencies on other packages
4. **Boundary Enforcement**: ESLint prevents cross-package boundary violations
5. **Pixel Parity**: Decision 1 - Zero tolerance for output differences vs live app
6. **No Halftoning**: Decision 2 - Out of scope; focus on separation math only
7. **Fire-and-Forget Telemetry**: Decision 4 - Never block exports

---

## Risk Assessment 🔴

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Legacy visual server route rewriting | Low | Fixed by preserving webpack namespace and normalizing `/auth/static/*` assets |
| Histogram accuracy unknown | Medium | Will validate Phase 8 against live app |
| @flat-gl/core source unrecoverable | High | Adapter strategy implemented; source-map distribution located; runtime injection/import still required for live GL |
| WebGL rendering complexity | High | Phase 7 contract wrapper complete; Phase 8 must validate actual generated pixels |
| Performance with large images | Medium | Phase 8+ will profile; workers available Phase 9+ |

---

## Next Immediate Actions 📋

1. Keep `npm run smoke:harness` as the extension-mode browser gate.
2. Keep `npm run smoke:visual` as the auth/download regression gate.
3. Keep full pixel parity claims reserved for Phase 8 renderer/core output validation.

---

## Dates & Milestones 📅

- **2026-06-20**: Phase 5 (M1) completed
- **Planned Phase 6**: 2026-06-21 (PNG encoder)
- **Planned Phase 8**: 2026-06-23 (Core orchestration working)
- **Target MVP**: 2026-06-25 (Headless engine functional)

---

## Key Files Modified This Session

- `apps/harness/*` - Browser harness for modes 3/3+twoTone/4
- `tools/scripts/harness-smoke.cjs` - Playwright harness gate
- `packages/shared/src/browser.ts` - Browser-safe shared alias for harness runtime
- `packages/renderer/src/browser.ts` - Browser-safe renderer export surface for harness runtime
- `docs/ui-requirements-modes-3-4.md` - Harness requirements and approval artifacts
- `docs/project/*` - Living project documentation updates

---

## Contact & Questions

For detailed decisions, see `DECISIONS.md`  
For future work, see `ROADMAP.md` and `TODO.md`  
For architectural notes, see `ARCHITECTURE.md`
