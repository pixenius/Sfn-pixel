# SFN Ink-Suite - Changelog

All notable changes to this project will be documented in this file.

---

## 2026-07-03 - Coming Soon Modes Phase 5 Browser Harness

### Added
- Added `apps/harness` as a Vite browser verification app for modes `3`, `3+twoTone`, and `4`.
- Added recovered @flat-gl/core runtime loader for the harness using `app.inkseps.com/static/js/2.f71ca327.chunk.js.map`.
- Added live harness controls for fixtures, mode selection, tri-tone desaturation, and tone threshold sliders.
- Added source preview, plate previews, histogram summary, and `twelveHueSplits` readout.
- Added browser gate script `tools/scripts/harness-smoke.cjs` and `npm run smoke:harness`.
- Added browser-safe harness aliases:
  - `packages/shared/src/browser.ts`
  - `packages/renderer/src/browser.ts`
- Added `docs/ui-requirements-modes-3-4.md`.
- Added ADR-014 and Risk 16 documenting the Phase 5 harness scope.

### Changed
- Added `apps/harness` to TypeScript project references.
- Added `apps/harness` as an app-layer ESLint boundary.
- Exported renderer custom filter helpers through the renderer package surface.

### Verification
- `npm run build` ✅
- `npm run lint` ✅
- `npm test` ✅ 118/118 tests, 13 test files
- `npm run smoke:harness` ✅
  - fixtures: `rgb-small`, `pure-red`, `transparent`
  - modes: Grayscale, 2-Tone, Tri-tone
  - recovered runtime: internal Pixi `Filter/defaultVertex` reachable
- `npm run smoke:visual` ✅
  - `/separate` status: 200
  - ZIP: `rgb-small.png-separation.zip`, 2194 bytes

### Files Modified
- `apps/harness/*`
- `tools/scripts/harness-smoke.cjs`
- `packages/shared/src/browser.ts`
- `packages/renderer/src/browser.ts`
- `packages/renderer/src/index.ts`
- `eslint.config.js`
- `package.json`
- `tsconfig.json`
- `docs/ui-requirements-modes-3-4.md`
- `docs/project/PROJECT_STATUS.md`
- `docs/project/CHANGELOG.md`
- `docs/project/DAILY_LOG.md`
- `docs/project/TESTING_STATUS.md`
- `docs/project/RISKS.md`
- `docs/project/DECISIONS.md`

### Reason
Deliver Phase 5 as a browser/runtime harness because the rebuilt product UI does not exist yet and the recovered legacy bundle must not be patched for extension-mode innovation.

### Expected Impact
- Modes 3/3+twoTone/4 can now be visually and mechanically inspected in a real browser runtime.
- Phase 6 extension-golden review can be prepared with explicit human approval artifacts.
- Full pixel parity remains reserved for Phase 8 renderer/core validation.

---

## 2026-07-02 - Phase 7 Renderer Adapter

### Added
- Added `packages/renderer/src/flatgl` typed black-box wrapper layer for recovered @flat-gl/core.
- Added `FlatGlRendererAdapter` implementing the `Renderer` contract.
- Added filter and layer mapping helpers for legacy @flat-gl/core names.
- Added renderer contract tests covering construction, surface lifecycle, layer creation, visibility, filters, pixel extraction, clone, merge, removal, and destroy.

### Changed
- Replaced the Phase 4 renderer stub with a typed adapter boundary.
- `packages/renderer/src/index.ts` now exports the adapter and flatgl wrapper modules.

### Verification
- `npm run build` ✅
- `npm run lint` ✅
- `npm test` ✅ 43/43 tests, 11 test files
- `npm run smoke:visual` ✅
  - `/separate` status: 200
  - ZIP: `rgb-small.png-separation.zip`, 2194 bytes

### Files Modified
- `packages/renderer/src/flatgl/types.ts`
- `packages/renderer/src/flatgl/loader.ts`
- `packages/renderer/src/flatgl/wrappers.ts`
- `packages/renderer/src/flatgl/index.ts`
- `packages/renderer/src/adapter/FlatGlRendererAdapter.ts`
- `packages/renderer/src/adapter/filterMapping.ts`
- `packages/renderer/src/adapter/layerMapping.ts`
- `packages/renderer/src/adapter/index.ts`
- `packages/renderer/src/contracts-tests/rendererContract.test.ts`
- `packages/renderer/src/index.ts`
- `docs/project/PROJECT_STATUS.md`
- `docs/project/CHANGELOG.md`
- `docs/project/DAILY_LOG.md`
- `docs/project/TESTING_STATUS.md`
- `docs/project/RISKS.md`

### Reason
Complete Phase 7 by trapping the recovered @flat-gl/core behavior behind a typed renderer interface without rewriting rendering logic.

### Expected Impact
- Phase 8 can orchestrate rendering through a stable interface instead of depending directly on minified @flat-gl/core.
- Live renderer pixel parity remains unclaimed until Phase 8 validates generated pixels through a browser/runtime harness.

---

## 2026-07-02 - Phase 6B Deflate Parity Decision

### Added
- Added `pako` as the `@sfn-ink-suite/export` PNG compressor dependency.
- Added pako legacy deflate path matching the recovered legacy app compressor behavior.
- Added ADR-013 documenting pako legacy deflate as the required PNG byte-stream parity path.

### Changed
- `packages/export/src/png.ts` now compresses `IDAT` with `new Deflate({ chunkSize: 16384, legacyHash: true })`.
- Golden PNG validation is now strict 120/120 byte-identical re-encoding.
- Phase 6 M2 is marked complete for PNG encoder scope.

### Fixed
- Resolved the previous 6/120 golden PNG byte-stream gaps caused by Node zlib output differing from the legacy pako stream.

### Verification
- `npx vitest run packages/export/src/index.test.ts` ✅ 8/8 tests
- `npm run build` ✅
- `npm run lint` ✅
- `npm test` ✅ 33/33 tests, 11 test files
- `npm run smoke:visual` ✅
  - `/separate` status: 200
  - ZIP: `rgb-small.png-separation.zip`, 2194 bytes

### Files Modified
- `packages/export/package.json`
- `package-lock.json`
- `packages/export/src/png.ts`
- `packages/export/src/index.test.ts`
- `docs/project/PROJECT_STATUS.md`
- `docs/project/CHANGELOG.md`
- `docs/project/DAILY_LOG.md`
- `docs/project/TESTING_STATUS.md`
- `docs/project/RISKS.md`
- `docs/project/DECISIONS.md`

### Reason
The legacy app is ground truth. Source-map inspection showed legacy PNG export uses pako-style deflate, and pako legacy hashing reproduces all golden IDAT byte streams.

### Expected Impact
- Phase 6 PNG encoder now meets byte-for-byte M2 golden hash parity.
- Phase 7 can start with export compressor parity locked.
- Full application pixel parity still waits for renderer/core validation in Phases 7/8.

---

## 2026-07-02 - Phase 6 PNG Encoder

> Superseded later the same day by Phase 6B, which replaced Node zlib with pako legacy deflate and reached 120/120 byte-identical golden PNG re-encodes.

### Added
- Implemented `packages/export` PNG encoder.
- Added PNG chunk helpers for `IHDR`, `pHYs`, `IDAT`, and `IEND`.
- Added CRC32 and big-endian UInt32 writers.
- Added RGBA color type 6 scanline encoding.
- Added grayscale+alpha color type 4 scanline encoding using recovered legacy average grayscale behavior.
- Added golden ZIP validation tests over all existing `tests/golden/*/*/export.zip` artifacts.

### Changed
- `pngEncoder.encode()` now returns deterministic PNG bytes instead of throwing the Phase 6 stub error.
- `packages/export` unit tests now cover real encoder behavior instead of stub behavior.

### Fixed
- Recovered the legacy color type 4 grayscale rule from source-map evidence: `(R + G + B) / 3`, truncated to one byte.

### Verification
- `npm run build` ✅
- `npm run lint` ✅
- `npm test` ✅ 33/33 tests, 11 test files
- `npm run smoke:visual` ✅
  - `/separate` status: 200
  - ZIP: `rgb-small.png-separation.zip`, 2194 bytes
- Golden validation:
  - 24/24 fixture/settings directories read
  - 120/120 PNG files verified against `png-hashes.json`
  - 114/120 PNGs re-encoded to the recorded SHA-256 byte hash
  - 6/120 known compressor byte-stream gaps documented as pako-vs-Node zlib differences

### Files Modified
- `packages/export/src/png.ts`
- `packages/export/src/index.test.ts`
- `docs/project/PROJECT_STATUS.md`
- `docs/project/CHANGELOG.md`
- `docs/project/DAILY_LOG.md`
- `docs/project/TESTING_STATUS.md`
- `docs/project/RISKS.md`

### Reason
Complete Phase 6 PNG encoder scope without touching backend, visual smoke, renderer, core, history, or UI.

### Expected Impact
- Export package can now produce valid PNG bytes from RGBA pixels.
- Golden fixtures are executable checks for PNG structure and locally reproducible byte hashes.
- Full pixel parity remains a Phase 7/8 renderer/core validation concern.

---

## 2026-07-02

### Added
- `tools/scripts/visual-smoke.cjs` browser smoke flow.
- `npm run smoke:visual` script.
- First-party `apps/api` backend smoke coverage for auth/export gate was already wired and is now verified through the visual app.

### Changed
- `tools/scripts/serve-built-app.cjs` now safely serves auth routes and rewrites only the API URL for the legacy visual bundle.
- Preserved the legacy webpack JSONP namespace inside built chunks to avoid breaking React bundle loading.
- Normalized `/auth/static/*`, `/auth/static/css/*`, `/media/*`, and `/css/*` asset routing for deep auth URLs.
- `tools/scripts/visual-smoke.cjs` now uses layered auth selector fallbacks: `name`/`id`/`type`, then labels, then positional selectors as the final fallback.

### Fixed
- Browser auth routes were blank because relative auth-route assets were not served correctly.
- A previous broad branding rewrite changed the webpack chunk namespace and prevented the app from mounting.
- The smoke test no longer fails on the known Chromium `compute-pressure` Permissions Policy console message while still failing on real browser errors.
- Full visual smoke now passes: upload fixture → download redirect → registration → editor → `/separate` → ZIP download.

### Verification
- `npm run smoke:visual` ✅
  - `/separate` status: 200
  - ZIP: `rgb-small.png-separation.zip`, 2194 bytes
- `npm run build` ✅
- `npm run lint` ✅
- `npm test` ✅ 27/27 tests, 11 test files

### Files Modified
- `tools/scripts/serve-built-app.cjs`
- `tools/scripts/visual-smoke.cjs`
- `package.json`
- `docs/project/PROJECT_STATUS.md`
- `docs/project/CHANGELOG.md`
- `docs/project/DAILY_LOG.md`
- `docs/project/TESTING_STATUS.md`
- `docs/project/RISKS.md`

### Reason
Make the local SFN Ink-Suite backend downloadable through the current visual app and lock the full auth/download flow behind an executable Playwright smoke test.

### Expected Impact
- Developers can test registration/login/download locally without the original InkSeps backend.
- Future auth or static-serving regressions are caught by `npm run smoke:visual`.

---

## 2026-06-20 14:30

### Added
- Complete living project documentation system (docs/project/)
- PROJECT_STATUS.md - Current project state dashboard
- ROADMAP.md - Phase-by-phase development timeline
- CHANGELOG.md - This file
- ARCHITECTURE.md - Technical architecture decisions
- MODULES.md - Package-level documentation
- FEATURES.md - Feature tracking matrix
- TESTING_STATUS.md - Test coverage and results
- DECISIONS.md - Architectural decision records
- RISKS.md - Risk assessment and mitigation
- DAILY_LOG.md - Work session tracking
- TODO.md - Active task list
- AI_IDEAS.md - Future AI integration opportunities
- VECTORIZATION_IDEAS.md - Vector export possibilities
- PERFORMANCE_NOTES.md - Performance optimization notes

### Changed
- Updated eslint.config.js to exclude fixture-generator directory
- Fixed fixture-extractor path references (3 levels deep from src)

### Fixed
- Fixture-extractor test path now correctly resolves ../../../tests/fixtures
- TypeScript errors in curves.ts and histogram.ts (array access safety)
- Tuple indexing in histogram calculations

### Files Modified
- docs/project/PROJECT_STATUS.md (new)
- docs/project/ROADMAP.md (new)
- docs/project/CHANGELOG.md (new)
- docs/project/ARCHITECTURE.md (new)
- docs/project/MODULES.md (new)
- docs/project/FEATURES.md (new)
- docs/project/TESTING_STATUS.md (new)
- docs/project/DECISIONS.md (new)
- docs/project/RISKS.md (new)
- docs/project/TODO.md (new)
- docs/project/DAILY_LOG.md (new)
- docs/project/AI_IDEAS.md (new)
- docs/project/VECTORIZATION_IDEAS.md (new)
- docs/project/PERFORMANCE_NOTES.md (new)

### Reason
Establish single source of truth for project state. Living documentation enables rapid context recovery and team alignment. All future changes will update these docs automatically.

### Expected Impact
- Faster onboarding for new team members
- Clear visibility into project health and progress
- Reduced context switching overhead
- Better decision tracking and rationale preservation

---

## 2026-06-20 14:15

### Added
- Phase 5 algorithm implementations complete
  - Histogram calculation with 6-hue and 12-hue splits
  - Separation planner for 6-color, 12-color, gray, smart-merge modes
  - Curve interpolation (linear and spline)
  - Levels adjustment (input/gamma/output)

### Changed
- packages/algorithms/src/histogram.ts - Full implementation
- packages/algorithms/src/separation.ts - Full implementation
- packages/algorithms/src/curves.ts - Full implementation
- packages/algorithms/src/levels.ts - Full implementation
- packages/algorithms/src/index.test.ts - Tests updated for real implementations
- packages/shared/src/index.test.ts - Color conversion tests added

### Fixed
- TypeScript tuple indexing errors in histogram and curves
- Null safety in array access patterns

### Files Modified
- packages/algorithms/src/*.ts (4 files)
- packages/shared/src/index.test.ts
- packages/algorithms/src/index.test.ts

### Reason
Complete Phase 5 (M1) requirements: working algorithms matching contract interfaces.

### Expected Impact
- All 24 tests passing
- Histogram output produces proper Float32Array histograms
- Separation planner generates correct plates for all modes
- Ready for Phase 6 PNG encoder implementation

---

## 2026-06-20 14:00

### Added
- Phase 5 shared package implementations
  - Bidirectional RGBA ↔ HSLA conversions
  - Bidirectional RGBA ↔ HSVA conversions
  - RGB → Hue extraction
  - RGBA → CWBA (CMY with white/black channels)
  - Hexadecimal ID generation
  - Color constants (BLEND_MODE, OverlayColors)

### Changed
- packages/shared/src/color.ts - All 6 color functions implemented
- packages/shared/src/ids.ts - generateId() working
- packages/shared/src/index.test.ts - Tests for real implementations
- tools/fixture-extractor/src/index.test.ts - Path corrections

### Fixed
- Fixture-extractor path from 2 levels to 3 levels deep
- Color conversion rounding and bounds checking
- CWBA tuple structure (6-tuple colors + white + black + alpha)

### Files Modified
- packages/shared/src/color.ts
- packages/shared/src/ids.ts
- packages/shared/src/index.test.ts
- tools/fixture-extractor/src/index.test.ts

### Reason
Phase 5 (M1) deliverable: implement shared color math and ID generation.

### Expected Impact
- All color conversions work bidirectionally
- HSLA↔HSVA round-trips lossless
- 24 tests passing (up from 22)
- Ready for algorithm implementations

---

## 2026-06-20 13:30

### Added
- Phase 4B fixture-extractor Playwright harness implementation
  - Connects to sfn-suite.neocities.org live app
  - Drives image upload and separation with configurable settings
  - Captures metadata, histogram, layer order, PNG hashes, export ZIP
  - 4 settings combinations: 6c-no-gray, 12c-no-gray, 12c-gray, 12c-gray-merge
  - Successfully processes 17/24 fixture+settings combinations

### Changed
- tools/fixture-extractor/src/index.ts - Full Playwright harness (Phase 4B work)
- tools/fixture-extractor/tsconfig.json - Added DOM lib for browser context
- tools/fixture-extractor/src/index.test.ts - Updated for real implementation
- eslint.config.js - Ignore fixture-generator directory

### Fixed
- Radio button clicks: radio buttons readonly; solution is to use JavaScript to dispatch change/click events
- Settings application: moved from after upload to before upload (controls disappear after image loads)
- Download handling: fallback for non-file-download exports

### Files Modified
- tools/fixture-extractor/src/index.ts
- tools/fixture-extractor/tsconfig.json
- tools/fixture-extractor/src/index.test.ts
- eslint.config.js

### Reason
Implement Phase 4B: automated fixture extraction from live app to produce golden output.

### Expected Impact
- 17/24 golden fixture sets generated (71%)
- tests/golden/ directory populated with metadata/histogram/layers/hashes
- Phase 5 can validate algorithms against golden data
- Missing fixtures: wide.png + partial transparent due to browser resource exhaustion

---

## 2026-06-20 13:00

### Added
- Test fixture images (6 PNG files generated)
  - rgb-small.png (100x100)
  - grayscale.png (200x200 gradient)
  - artwork.png (300x300 with detail)
  - wide.png (600x200)
  - tall.png (200x600)
  - transparent.png (100x100 with alpha)

### Changed
- tests/fixtures/ - Now populated with test images
- tests/golden/ - Prepared for golden output

### Files Added
- tests/fixtures/rgb-small.png
- tests/fixtures/grayscale.png
- tests/fixtures/artwork.png
- tests/fixtures/wide.png
- tests/fixtures/tall.png
- tests/fixtures/transparent.png

### Reason
Provide test images for Phase 4B fixture extraction harness.

### Expected Impact
- Fixture-extractor has images to process
- Golden fixtures can be generated for all modes

---

## 2026-06-20 12:30

### Added
- Phase 4A complete: full monorepo bootstrap
  - npm workspaces with 10 packages (8 core + 1 app + 1 tool)
  - TypeScript project references for build ordering
  - ESLint v9 flat config with strict import boundaries
  - Vitest test framework integrated
  - GitHub Actions CI/CD pipeline
  - All stubs implemented to throw "not implemented" during their respective phases

### Changed
- ESLint boundaries: packages/contracts has zero internal dependencies
- Build validation: tsc -b successfully orders and compiles all 10 packages
- Test coverage: 21 smoke tests across all packages

### Files Added
- All files in Phase 4A bootstrap (see git history)

### Reason
Establish monorepo infrastructure with strict architectural boundaries.

### Expected Impact
- Build system ready for Phases 5+
- Dependency graph enforced by linter
- Clear package structure
- All build/lint/test infrastructure in place

---

## Project Initialization

### Added
- docs/reimplementation-blueprint.md - Complete architecture blueprint
- docs/separation-engine.md - Separation algorithm specification
- docs/core-api.md - CoreEngine interface definition
- docs/core-events.md - Event types and flow
- docs/filter-system.md - Filter specifications
- docs/export-engine.md - PNG export specification
- docs/reconstruction-plan.md - Initial package structure

### Reason
Specification and planning for SFN Ink-Suite reimplementation project.

### Expected Impact
- Clear technical direction established
- All packages and phases defined
- Contracts and interfaces frozen

---

## How to Use This Changelog

Every code change appends an entry here using this format:

```
## YYYY-MM-DD HH:mm

### Added
- What was added

### Changed
- What was modified

### Fixed
- What was fixed

### Removed
- What was deleted

### Files Modified
- file1
- file2

### Reason
Why this change was made

### Expected Impact
What this enables or improves
```

Entries are reverse-chronological (newest first). This file is the single source of truth for all changes.
