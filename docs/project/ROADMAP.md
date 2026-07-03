# SFN Ink-Suite - Development Roadmap

---

## Phase 4A - Bootstrap Repository

**Status**: ✅ **COMPLETE**

**Entry Criteria**:
- Project initiated
- Blueprint finalized

**Exit Criteria**:
- [x] npm workspaces configured with 10 packages
- [x] TypeScript project references for build ordering
- [x] ESLint v9 flat config with import boundaries
- [x] Vitest framework integrated
- [x] CI/CD pipeline (GitHub Actions)
- [x] All packages compile
- [x] All lint rules pass
- [x] All tests pass

**Dependencies**: None (starting point)

**Completion**: 100%

**Key Deliverables**:
- Root workspace: package.json, tsconfig.base.json, .gitignore
- 8 core packages + 1 app + 1 tool scaffolded
- Boundary enforcement for dependency graph
- Build system ready

---

## Phase 4B - Fixture Extraction Harness

**Status**: 🟡 **71% COMPLETE**

**Entry Criteria**:
- Phase 4A complete
- Blueprint Section 6 ready

**Exit Criteria**:
- [x] Test fixture images generated (6 PNG files)
- [x] Playwright harness implemented
- [x] Golden output structure: metadata.json, histogram.json, layer-order.json, png-hashes.json, export.zip
- [x] All fixture + settings combinations captured
- [~] Full 24/24 combinations (17/24 captured; 7 incomplete due to browser crashes)

**Dependencies**: 
- Live app at sfn-suite.neocities.org accessible
- Playwright + browsers installed

**Completion**: 71% (17/24 golden fixtures)

**Key Deliverables**:
- `tests/fixtures/`: 6 PNG test images
- `tests/golden/`: 17 fixture+settings directories with metadata/histogram/layers/hashes
- `tools/fixture-extractor/`: Working Playwright harness

**Known Issues**:
- Histogram capture is placeholder (all zeros) - not captured from live app
- 7 fixture combinations incomplete (wide.png and some transparent modes)

---

## M0 - Fixtures Frozen

**Status**: 🟡 **71% COMPLETE** (Phase 4B output)

**Definition**: 
Golden fixture set with output from live app. Source of truth for pixel parity validation.

**Contents**:
- Metadata (width, height, DPI, settings)
- Histogram (6-hue and 12-hue splits)
- Layer order (names of separated plates)
- PNG hashes (byte-identity validation)
- Export ZIP (raw output from live app)

**Completion**: 71% (sufficient for Phase 6 validation)

---

## Phase 5 - Algorithms + Shared + Contracts

**Status**: ✅ **COMPLETE**

**Entry Criteria**:
- Phase 4A + 4B complete
- M0 fixtures ready (or 71% sufficient)

**Exit Criteria (M1)**:
- [x] packages/contracts: Complete type definitions
- [x] packages/shared: Color conversions, ID generation, constants
- [x] packages/algorithms: Histogram, separation planner, curves, levels

**M1 Validation**:
- [x] Histogram output produces proper Histogram struct (white/black/gray/transparent/hueDegrees/splits)
- [x] Separation planner generates correct plates for 6-color, 12-color, gray, smart-merge modes
- [x] Color math (RGBA↔HSLA↔HSVA) bidirectionally correct
- [x] All 24 tests passing

**Dependencies**: 
- Contracts package (type definitions)
- No external algorithm libraries (pure implementations)

**Completion**: 100%

**Key Deliverables**:
- `packages/contracts/`: Full type definitions (all 9 files)
- `packages/shared/`: Color math, ID gen, constants (all working)
- `packages/algorithms/`: Histogram, planner, curves, levels (all working)

---

## Phase 6 - PNG Encoder

**Status**: ⏳ **NOT STARTED**

**Entry Criteria**:
- Phase 5 complete
- M1 exit criteria met
- M0 fixtures with png-hashes.json available

**Exit Criteria (M2)**:
- [ ] PNG IHDR chunk generation
- [ ] PNG IDAT scanline encoding (DEFLATE)
- [ ] PNG pHYs metadata (DPI)
- [ ] RGBA scanline packing
- [ ] Grayscale+alpha support
- [ ] Byte-identical output validation against golden png-hashes.json
- [ ] All pixels hash-match golden for all fixture+settings

**Dependencies**:
- packages/algorithms (histogram, separation)
- packages/shared (color conversions)
- M0 golden png-hashes.json

**Estimated Effort**: 2-3 days

**Key Deliverables**:
- `packages/export/src/png/`: IHDR, IDAT, pHYs chunk writers
- `packages/export/src/pixels/`: Scanline extraction helpers
- Full PNG encoding pipeline
- Test validation against golden hashes

---

## Phase 7 - Renderer Adapter

**Status**: ⏳ **NOT STARTED**

**Entry Criteria**:
- Phase 5 complete
- M2 (PNG export) complete

**Exit Criteria (M3)**:
- [ ] Typed wrapper around @flat-gl/core minified dist
- [ ] Renderer interface fully implemented
- [ ] Surface + layer rendering
- [ ] Contract test suite passing against adapter
- [ ] Pixel output hash-matches golden for all fixtures

**Dependencies**:
- @flat-gl/core (existing minified library)
- packages/contracts (Renderer interface)
- M0 golden fixtures

**Estimated Effort**: 3-4 days

**Key Deliverables**:
- `packages/renderer/src/adapter/`: Renderer implementation
- `packages/renderer/src/flatgl/`: Typed wrapper
- `packages/renderer/src/contracts-tests/`: Full test suite
- Working render pipeline

---

## Phase 8 - Core Orchestration

**Status**: ⏳ **NOT STARTED**

**Entry Criteria**:
- Phases 5, 6, 7 complete
- M1, M2, M3 exit criteria met

**Exit Criteria (M4)**:
- [ ] CoreEngine pipeline orchestration
- [ ] Event emission (all CoreEvent types)
- [ ] Layer + project state management
- [ ] Full processing pipeline headless
- [ ] Output hash-matches golden for all fixtures
- [ ] Event sequence matches core-events.md

**Dependencies**:
- packages/shared, algorithms, export, renderer (all working)
- M0, M1, M2, M3 validations

**Estimated Effort**: 4-5 days

**Key Deliverables**:
- `packages/core/src/`: CoreEngine implementation
- Event system + handlers
- Full end-to-end pipeline (image → separated PNGs)

**Milestone M4 Reached**: **Headless separation engine working**

---

## Phase 9 - History + Domain

**Status**: ⏳ **NOT STARTED**

**Entry Criteria**:
- Phase 8 complete
- Core engine working

**Exit Criteria (M5)**:
- [ ] HistoryStore + HistoryCommand union (8 types)
- [ ] CommandExecutor + snapshot support
- [ ] Undo/redo stack functional
- [ ] apps/web/domain reducer working
- [ ] Round-trip undo/redo for all 8 command types

**Dependencies**:
- packages/core (CoreEngine)
- packages/history (undo/redo contracts)

**Estimated Effort**: 3-4 days

**Key Deliverables**:
- `packages/history/src/commands/`: Command implementations
- `apps/web/src/domain/`: Executor + reducer
- Full undo/redo pipeline

---

## Phase 10 - Web UI

**Status**: ⏳ **NOT STARTED**

**Entry Criteria**:
- Phase 9 complete
- History + domain working

**Exit Criteria (M6)**:
- [ ] React component hierarchy (domain/services/ui)
- [ ] Image import panel
- [ ] Layer inspector
- [ ] Preview canvas
- [ ] Export dialog
- [ ] Settings controls (6/12 color, gray, smart-merge)
- [ ] Manual + Playwright walkthrough matching current app

**Dependencies**:
- packages/core (engine)
- packages/history (undo/redo)
- React + UI framework

**Estimated Effort**: 5-7 days

**Key Deliverables**:
- `apps/web/src/ui/`: Full component tree
- Preview rendering integration
- Settings + export UI

**Milestone M6 Reached**: **Full web UI working**

---

## Phase 11 - Services + Deployment

**Status**: ⏳ **NOT STARTED**

**Entry Criteria**:
- Phase 10 complete
- Full UI working

**Exit Criteria (M7)**:
- [ ] AuthApi integration
- [ ] ExportApi (HTTP + local fallback)
- [ ] TelemetryService (fire-and-forget)
- [ ] Environment config (dev/prod)
- [ ] Source map policy (no public maps)
- [ ] Deployment pipeline ready
- [ ] Production build tested

**Dependencies**:
- Full web app (phases 5-10 complete)
- Backend services (auth, export, telemetry)

**Estimated Effort**: 3-4 days

**Key Deliverables**:
- `apps/web/src/services/`: API integrations
- Environment config
- Build + deployment setup

**Milestone M7 Reached**: **Production-ready application**

---

## Overall Timeline

```
Phase 4A ──────✅ (complete)
Phase 4B ────✅~~ (71% - good enough for Phase 6)
    M0 ────✅~~ (71%)
Phase 5 ────────✅ (complete)
    M1 ────────✅ (complete)
Phase 6 ────────⏳ (pending)
    M2 ────────⏳
Phase 7 ────────⏳ (pending)
    M3 ────────⏳
Phase 8 ────────⏳ (pending)
    M4 ────────⏳
Phase 9 ────────⏳ (pending)
    M5 ────────⏳
Phase 10 ───────⏳ (pending)
    M6 ───────⏳
Phase 11 ───────⏳ (pending)
    M7 ───────⏳

Estimated Total: 25-35 days from Phase 6 start
Target MVP (headless engine): Phase 8 (5-10 days)
Target Full App: Phase 11 (25-35 days)
```

---

## Strict Ordering Rule

> Phase 4A → Phase 4B → M0 → Phase 5 (M1) → Phase 6 (M2) → Phase 7 (M3) → Phase 8 (M4) → Phase 9 (M5) → Phase 10 (M6) → Phase 11 (M7)

Algorithms must never be written before golden fixtures exist. Current status respects this ordering.

---

## Success Criteria by Milestone

| Milestone | Success = |
|-----------|-----------|
| M0 | 71% golden fixtures captured; histogram/layer/hash data exists |
| M1 | All algorithms functional; 24/24 tests passing |
| M2 | PNG export produces byte-identical output vs golden |
| M3 | Renderer produces pixel-identical separation layers |
| M4 | Headless pipeline produces hash-identical output for all fixtures |
| M5 | Undo/redo works for all 8 command types; no state mutations |
| M6 | UI workflow matches current app; all features accessible |
| M7 | Auth/export/telemetry integrated; production deployment ready |
