# InkSeps 2 — Coming-Soon Modes Implementation Report

**Branch:** `feature/coming-soon-modes`  
**Directive:** DIRECTIVE v1.1 (coming-soon separation modes)  
**Phases completed:** 0 – 6  
**Date:** 2026-07-04  
**Status:** Ready for review / merge decision. Production path requires Phase 8 on `main`.

---

## 1. DIRECTIVE History

### v1.0 → v1.1 Corrections

The DIRECTIVE was not executed blindly. It went through two substantive corrections before the first shader landed:

**Shader correction (v1.1 — Phase 3).**  
The original v1.0 DIRECTIVE specified `smoothstep()` unconditionally for tone-band isolation. During Phase 3 review it was identified that GLSL ES leaves `smoothstep(a, b, x)` undefined when `a >= b`. The `uSoftness=0` (hard-band) case hit exactly this condition. v1.1 changed the branch to:

```glsl
if (uSoftness <= 0.0) {
    ink = step(uLower, v) * (1.0 - step(uUpper, v));
}
```

This is not a preference change — it is a correctness fix that prevents GPU-undefined output on hard-band plates.

**MemberBadge policy.**  
v1.0 implied MemberBadge could carry behavioral gating. v1.1 clarified: MemberBadge is visual-only. No separation logic reads it. The gate was removed; export is local-only, telemetry is fire-and-forget, and neither ever blocks export.

**Git baseline.**  
Established at `d091da8` ("baseline after Phase 7 renderer adapter"). All phase commits on this branch are on top of that baseline.

### ADR-014: Phase 5 Redefined as Browser Harness

The original Phase 5 plan called for patching the legacy minified bundle to inject new separation logic. During planning review, this approach was rejected for two reasons:
1. Minified-bundle surgery is fragile and unauditable.
2. It could not answer the open question about `Filter`/`defaultVertex` reachability.

ADR-014 replaced Phase 5 with a **Browser Harness** (`apps/harness/`) that:
- Definitively answers the `Filter`/`defaultVertex` export surface question empirically.
- Renders Canvas 2D algorithmic previews using `luminanceRef`/`bandInkRef` from `@sfn-ink-suite/renderer`.
- Serves as the golden-fixture generator for Phase 6.
- Is a real dev tool, not a temporary shim.

---

## 2. Design Decisions Applied

### Decisions from the DIRECTIVE

| Decision | Value | Rationale |
|---|---|---|
| Luminance formula | Rec.601: `0.299r + 0.587g + 0.114b` | Matches all 16 recovered `@flat-gl/core` shaders |
| Gray plate in modes 3/4 | Fixed plate, `quadtone=false` | Gray is a tone band, not a color channel |
| Default tone thresholds | `[0.25, 0.5, 0.75]` | Variant B (equal-interval); produces 4 bands in tritone, 3 in grayscale |
| Soft-band default | `uSoftness=0` (hard band) | Hard bands are the correct production default; soft bands are user-configurable |
| House-style UB | `if (pixel.a == 0.0) { return; }` copied verbatim | Intentional: matches all 16 recovered shaders; diverging would change behavior on transparent pixels |
| `filters[]` source of truth | `plate.filters`; `plate.filter` is `@deprecated` compat alias = `filters[0]` | Contracts design; filter chains are always arrays |
| Filter order | `[...plate.filters, overlay?]` | Separation first, color overlay last — proven via harness inspection |
| `blendMode` channel | Derived from `plate.blendMode` inside orchestrator, never injected | Keeps planner output clean; orchestrator owns the derivation |
| `completeSeparation` mirror | Original layer hidden, `zIndex = plates.length` | Matches legacy behavior; original is always the last layer |

### Discovery: Export Surface Correction

This is the most significant non-DIRECTIVE finding of this implementation cycle.

The Phase 0 discovery report stated that `Filter` and `defaultVertex` were top-level exports from `@flat-gl/core` (the recovered bundle). **This was incorrect.**

The browser harness (Phase 5) proved empirically:

```
hasTopLevelFilter  = false
hasHookedFilter    = true
pixiEmbedded       = true
```

`Filter` and `defaultVertex` are only reachable via `webpackRequire(1)` — an embedded PIXI module at webpack chunk index 1. The harness recovers them by:
1. Fetching `/recovered/flat-gl-core.js`
2. Patching the source to expose `__webpack_require__` globally
3. Injecting babel class helpers
4. Calling `webpackRequire(1)` to reach the pixi module

The Phase 0 report was wrong. The harness is the authority. All `DEFERRED_MSG` strings in `customFilters.ts` and all `_meta.pending` fields in the golden fixtures reflect the corrected understanding.

---

## 3. Risks

### Risk 15 — Legacy 6/12 Planner Stack Mismatch (HIGH)

**Status: Open. Lives on this branch only. Must reach `main` before Phase 8.**

The legacy separation planner (modes 6 and 12) produces CMYK plates. The [PROVEN] filter-order stack (`[...plate.filters, overlay?]`) was established for modes 3/4 with luminance + tone-band filters.

When Phase 8 runs layer-order comparison tests against modes 6/12, the golden comparisons will fail because the CMYK plate structure is different from the modes 3/4 structure. This is not a runtime crash — it is a test-suite failure that will surface during Phase 8 work.

**Required action before Phase 8:** The engine scaffold on this branch must land on `main` (via cherry-pick or merge), and the Phase 8 implementation must account for the CMYK plate structure when constructing layer-order goldens for modes 6/12.

### Risk 16 — Core Package Merge Collision (MEDIUM)

**Status: Open. Strategy corrected 2026-07-04.**

`packages/core/src/engine.ts` on this branch is a partial implementation: `open()`, `setFilter()`, `exportLayer()`, and most other methods throw `NOT_IMPLEMENTED`. The Phase 8 implementation will need to fully implement this engine on `main`.

**Cherry-pick strategy is non-viable.** The engine scaffold commit (`ccf98a2`) imports contracts that only exist on this branch — `twoTone`, `toneThresholds`, `tritoneDesaturate` in `SeparationSettings` (Phase 1), and the updated `separationPlanner.plan()` signature (Phase 2). A cherry-pick of `ccf98a2` alone does not compile on `main`. Making it compile requires cherry-picking the full Phase 1–4 spine (`e0f7363` + `4536c53` + `fb11209` + `ccf98a2`), which is a de facto partial merge and violates ADR-015's spirit.

**Required action:** Phase 8 re-implements the engine on `main` from the documented design in §2 of this report (`planToProject` pattern, state model, `blendMode` derivation, filter order, `completeSeparation` mirror, seeding options). The design is fully specified here — there is no implementation knowledge on this branch that is not captured in this document.

**Merge acceptance criterion:** when this branch eventually merges to `main` (post Phase 8), the merge conflict in `engine.ts` is expected and bounded. Acceptance = both golden suites pass after conflict resolution: legacy 6/12 goldens (Phase 8, `main`) and extension goldens (Phase 6, this branch).

### Risk W1 — `webpackRequire(1)` Magic Number Fragility (LOW)

**Status: Open. Documented, not blocking.**

The harness resolves `Filter`/`defaultVertex` by calling `webpackRequire(1)` — hardcoded webpack module index 1. This index is the embedded PIXI module position in the current build of the recovered bundle.

If `@flat-gl/core` is ever rebuilt or the bundle's chunk order changes, index 1 may no longer be the PIXI module, causing silent filter constructor failures (`data-filter-failures > 0` in the harness).

**Recommendation:** Replace the hardcoded `webpackRequire(1)` with a registry scan — iterate module indices until finding one that exports both `Filter` and `defaultVertex`. This is more resilient to re-bundling.

---

## 4. Scope: Phase 4 = Planning Orchestration, Not Rendering Orchestration

This distinction matters and should not be read as a gap.

**Phase 4 (`packages/core`)** implements:
- `separationPlanner.plan()` call with histogram seeding
- `planToProject()` — converts `SeparationPlan → Project` with correct filter chains
- `FlatGlCoreEngine.separate()` for modes 3/4
- Guards for legacy modes (NOT_IMPLEMENTED) and missing `sourceLayerId`

**Phase 4 does NOT implement:**
- Actual WebGL filter execution
- Canvas pixel output
- GPU confirmation of shader behavior

**Rendering orchestration landed in Phase 5 (Browser Harness)** via `apps/harness/src/plate-viewer.ts`:
- Pure Canvas 2D loop applying `luminanceRef`/`bandInkRef` per pixel
- NOT WebGL — this is algorithmic reference rendering only
- Used to generate Phase 6 visual contact sheet and golden fixtures

The production rendering path (WebGL, `@flat-gl/core` filter execution, actual GPU output) is Phase 8.

---

## 5. Known Limitations

### Algorithmic Goldens Are Not GPU-Confirmed

All 11 `layer-order.json` golden fixtures carry:

```json
"_meta": {
  "source": "Canvas 2D reference math (luminanceRef/bandInkRef)",
  "gpu_confirmed": false,
  "pending": "Phase 8 WebGL validation"
}
```

The goldens validate:
- Layer count and order
- Layer names and `sourceKind`
- Visibility flags
- `blendMode` per plate
- Filter chain structure (kinds joined as `"luminance -> separate-gray -> overlay"`)

The goldens do **not** validate:
- Actual pixel output from the GLSL shaders on a real GPU
- Whether `Filter`/`defaultVertex` injection into `@flat-gl/core` produces correct WebGL render output
- Whether the Rec.601 desaturation in GLSL matches `luminanceRef` on real GPU hardware (precision differences)

### House-Style UB Is Unconfirmed on WebGL

The transparent-pixel early return:
```glsl
if (pixel.a == 0.0) { return; }
```
is GLSL ES undefined behavior (no `gl_FragColor` write). It works on all production GPU drivers used by the original `@flat-gl/core` shaders. However, this behavior has not been validated on the Phase 8 rendering path with injected filters. If a driver treats the missing write as a black pixel rather than a no-op, transparent areas will render black instead of transparent.

### Modes 3/4: Planned + Orchestrated + Harness-Inspectable, Not End-to-End Pixel-Validated

The current state of modes 3 (Grayscale / 2-Tone) and 4 (Tritone):

| Layer | Status |
|---|---|
| Separation planning (`separationPlanner`) | ✅ Unit tested (Phase 2/3) |
| Filter math (TS reference: `luminanceRef`, `bandInkRef`) | ✅ Unit tested (Phase 3) |
| GLSL shaders (`LUMINANCE_FRAG`, `TONE_BAND_FRAG`) | ✅ Written, math verified by TS mirror |
| Filter factory (`createLuminanceFilter`, `createToneBandFilter`) | ✅ Constructor-tested in harness |
| Engine orchestration (plan → project layer order) | ✅ Unit tested + golden fixtures (Phase 4/6) |
| WebGL GPU render output | ❌ Not validated — Phase 8 |

This is not a silent gap — it is the defined scope of Phases 0–6. "Export parity ≠ full pixel parity" has been the explicit framing since Phase 5.

---

## 6. Path to Production

**This branch is not on the production critical path.**

It is an extension feature. It must not merge to `main` until:

1. Phase 8 completes WebGL validation on `main` — confirming GPU render output matches the algorithmic goldens.
2. Risk 15 is addressed — legacy 6/12 planner layer-order goldens are written and verified on `main`.
3. The `open()` method is implemented — actual image loading, canvas size, and histogram computation from a real source file.
4. Human explicitly approves the merge.

The branch is **ready for review and the merge decision**. The implementation is internally consistent, all 130 tests pass, and the scope boundaries are documented. What remains is Phase 8 production work on `main`, not additional work on this branch.

---

## Appendix: Phase Commit Log

| Commit | Phase | Summary |
|---|---|---|
| `bfad08c` | 0 | Target discovery |
| `e0f7363` | 1 | Settings and contracts |
| `4536c53` | 2 | Extension separation plans |
| `fb11209` | 2.1 | Review fixes |
| `eefc430` | 3 | Shaders and filters |
| `36f4edc` | 3.1 | Boundary test fix + soft-mode conservation test |
| `ccf98a2` | 4 | Orchestration (FlatGlCoreEngine) |
| `78bfd10` | 5 | Browser harness |
| `8a94100` | 6 | Extension golden fixtures |

*Phase 7 = this document.*
