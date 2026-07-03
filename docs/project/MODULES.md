# Module Documentation

Detailed documentation for each package in the monorepo.

---

## packages/contracts

**Purpose**: Type definitions and interfaces (zero dependencies)

**Status**: ✅ 100% Complete

**Contents**:
- primitives.ts: ProjectId, LayerId, RGBA, HSLA, HSVA, CWBA, Point, Size, BlendMode
- events.ts: CoreEvent discriminated union (8 types)
- histogram.ts: Histogram, HistogramService, HueName, SIX/TWELVE_HUE_NAMES
- separation.ts: SeparationSettings, FilterSpec, PlatePlan, MergePlan, SeparationPlan, SeparationPlanner
- renderer.ts: RendererSurface, RenderLayer, Renderer
- export.ts: ImageExportOptions, PngEncoder, LayerExporter
- workers.ts: WorkerTask, AlgorithmWorkerApi
- history.ts: HistoryCommand (8 types), CommandExecutor, HistoryStore
- project.ts: Project, LayerModel, CoreEngine
- services.ts: TelemetryService, ExportApi

**Exports**: Interfaces only (no implementations)

**Dependents**: All other packages

**Testing**: Compile-only validation

---

## packages/shared

**Purpose**: Color math, ID generation, constants

**Status**: ✅ 100% Complete

**Public API**:
- `rgbaToHsla(rgba): hsla` - RGB to HSL conversion
- `hslaToRgba(hsla): rgba` - HSL to RGB conversion
- `rgbaToHsva(rgba): hsva` - RGB to HSV conversion
- `hsvaToRgba(hsva): rgba` - HSV to RGB conversion
- `rgbToHue(rgb): hue` - Extract hue from RGB
- `rgbaToCwba(rgba, precision): cwba` - RGB to CMYK with white/black channels
- `generateId(): string` - Generate hexadecimal IDs
- `BLEND_MODE`: BlendMode constant (LINEAR_BURN)
- `OverlayColors`: Color palette for UI

**Depends On**: contracts

**Dependents**: algorithms, core

**Tests**: 8 test cases (color conversions, ID generation)

**Internal Files**:
- color.ts - Color conversion functions
- ids.ts - ID generation
- constants.ts - Exported constants

**Technical Debt**: None

**Performance**: O(1) for all color conversions

---

## packages/algorithms

**Purpose**: Histogram calculation, separation planning, curves, levels

**Status**: ✅ 100% Complete

**Public API**:
- `histogramService.calculate(pixels, width, height): Histogram` - Analyze pixel distribution
- `separationPlanner.plan(input): SeparationPlan` - Generate separation plates
- `linearInterpolate(nodes): number[]` - 256-entry linear interpolation LUT
- `splineInterpolate(nodes): number[]` - 256-entry spline interpolation LUT
- `applyLevels(pixel, levels): number` - Apply levels adjustment

**Depends On**: contracts, shared

**Dependents**: export, workers, core

**Tests**: 5 test cases (histogram, planner, curves)

**Internal Files**:
- histogram.ts - Histogram calculation
- separation.ts - Separation planner
- curves.ts - Curve interpolation
- levels.ts - Levels adjustment

**Technical Debt**: None

**Performance**:
- Histogram: O(n) where n = pixel count
- Planner: O(1) (fixed output size)
- Curves: O(1) lookup (256 entries)
- Levels: O(1) per pixel

---

## packages/export

**Purpose**: PNG encoding (Phase 6)

**Status**: ⏳ 0% (Not Started)

**Planned API**:
- `pngEncoder.encode(pixels, width, height, options): Uint8Array` - Encode PNG
- `layerExporter.exportLayer(layer): Promise<Uint8Array>` - Export single layer

**Depends On**: contracts

**Dependents**: core

**Internal Structure** (Planned):
- png/: IHDR/IDAT/pHYs chunk writers, deflate compression
- pixels/: Scanline extraction, RGBA/grayscale packing

**Exit Criteria (M2)**:
- [ ] PNG output byte-identical to golden png-hashes.json
- [ ] All 17 golden fixtures pass hash validation

---

## packages/renderer

**Purpose**: WebGL rendering adapter (Phase 7)

**Status**: ⏳ 0% (Not Started)

**Planned API**:
- `createFlatGlRenderer(canvas): Renderer` - Create renderer instance
- Renderer implementation with createSurface, createLayer, render methods

**Depends On**: contracts

**Dependents**: core

**Internal Structure** (Planned):
- adapter/: Renderer interface implementation
- flatgl/: Typed wrapper around @flat-gl/core minified dist
- contracts-tests/: Full test suite

**Exit Criteria (M3)**:
- [ ] Pixel output hash-identical to golden fixtures
- [ ] All contract tests passing

---

## packages/workers (Phase 9+)

**Purpose**: Web Worker proxies for background processing

**Status**: ⏳ 0% (Not Started)

**Planned API**:
- `algorithmWorkerApi`: Worker task handlers for histogram, separation, export

**Depends On**: contracts, algorithms, export

**Dependents**: core

**Internal Structure** (Planned):
- histogram.worker.ts, separation.worker.ts, png.worker.ts
- proxies/: Client-side worker communication

---

## packages/history (Phase 9)

**Purpose**: Undo/redo and command execution

**Status**: ⏳ 0% (Not Started)

**Planned API**:
- `createHistoryStore(executor): HistoryStore` - Create undo/redo store
- HistoryCommand implementations (8 types)

**Depends On**: contracts

**Dependents**: core, apps/web

**Internal Structure** (Planned):
- commands/: Command implementations
- Store implementation with apply/undo/redo

**Exit Criteria (M5)**:
- [ ] Undo/redo works for all 8 command types
- [ ] No direct state mutations outside history

---

## packages/core (Phase 8)

**Purpose**: Orchestration engine combining all algorithms + rendering

**Status**: ⏳ 0% (Not Started)

**Planned API**:
- `createCoreEngine(): CoreEngine` - Create engine instance
- CoreEngine with full image separation pipeline

**Depends On**: contracts, shared, algorithms, renderer, export, workers

**Dependents**: apps/web

**Internal Structure** (Planned):
- CoreEngine implementation with event emission
- Integration of all phases 5-7

**Exit Criteria (M4)**:
- [ ] Full pipeline works headlessly
- [ ] Output hash-identical to golden for all fixtures
- [ ] Event sequence matches core-events.md

---

## apps/web (Phases 10-11)

**Purpose**: React web application

**Status**: ⏳ 0% (Not Started)

**Structure**:
- **domain/**: Redux reducer, state management, command executor
- **services/**: API clients (auth, export, telemetry)
- **ui/**: React components (import, layers, preview, export panels)

**Depends On**: contracts, core, history

**Exit Criteria**:
- **M6 (Phase 10)**: UI workflow matches live app
- **M7 (Phase 11)**: Auth/export/telemetry integrated, deployment ready

---

## tools/fixture-extractor (Phase 4B)

**Purpose**: Automate golden fixture capture from live app

**Status**: 🟡 71% Complete (17/24 fixtures)

**Public API**:
- `run(): Promise<void>` - Extract all fixtures from live app

**Dependencies**: Playwright, sfn-suite.neocities.org accessibility

**Output**: tests/golden/<fixture>/<settings-id>/ directories

**Technical Debt**:
- Histogram capture is placeholder (all zeros)
- Browser crashes after ~17 fixtures (resource exhaustion)
- Mitigation: Restart between batches or increase memory

**Future Work**:
- Real histogram capture from live app
- Browser resource management improvement
- Complete remaining 7 fixtures

---

## Summary

| Package | Status | Completion | Dependencies | Tests |
|---------|--------|-----------|--------------|-------|
| contracts | ✅ Done | 100% | None | Compile-only |
| shared | ✅ Done | 100% | contracts | 8 tests |
| algorithms | ✅ Done | 100% | contracts, shared | 5 tests |
| export | ⏳ Next | 0% | contracts | — |
| renderer | ⏳ Planned | 0% | contracts | — |
| workers | ⏳ Planned | 0% | contracts, algorithms, export | — |
| history | ⏳ Planned | 0% | contracts | — |
| core | ⏳ Planned | 0% | all of above | — |
| apps/web | ⏳ Planned | 0% | contracts, core, history | — |
| fixture-extractor | 🟡 Partial | 71% | Playwright | 2 tests |

**Overall Package Completion**: 42%
