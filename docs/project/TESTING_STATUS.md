# Testing Status Report

Current test coverage, results, and testing strategy.

---

## Summary

| Category | Pass | Fail | Coverage |
|----------|------|------|----------|
| Unit Tests | 118 | 0 | ~70% |
| Golden Tests | 24 fixture sets / 120 PNG byte hashes | 0 | 100% fixture availability |
| Contract Tests | 11 renderer adapter tests | 0 | Renderer contract scope |
| Integration Tests | — | — | 0% (Phase 8+) |
| E2E/Smoke Tests | 2 | 0 | Auth/download visual flow + extension harness |

**Overall**: ✅ **118/118 tests passing + visual smoke + harness smoke passing**

---

## Unit Tests (Phase 5)

### packages/shared
- **File**: packages/shared/src/index.test.ts
- **Tests**: 7 passing
- **Coverage**:
  - RGBA ↔ HSLA round-trip conversion
  - RGBA ↔ HSVA round-trip conversion
  - RGB → Hue extraction
  - ID generation uniqueness
- **Status**: ✅ All passing

### packages/algorithms
- **File**: packages/algorithms/src/index.test.ts
- **Tests**: 33 passing
- **Coverage**:
  - Histogram calculation produces correct Histogram struct
  - Separation planner generates plates for all modes
  - Curve interpolation produces 256-entry LUTs
  - Levels adjustment calculates correctly
- **Status**: ✅ All passing

### packages/contracts
- **File**: packages/contracts/src/index.test.ts
- **Tests**: 7 passing
- **Coverage**:
  - SIX_HUE_NAMES constant (length = 6)
  - TWELVE_HUE_NAMES constant (length = 12)
  - Type definitions compile without errors
- **Status**: ✅ All passing

### packages/export
- **File**: packages/export/src/index.test.ts
- **Tests**: 8 passing
- **Coverage**:
  - PNG chunk writer
  - CRC32
  - pHYs densities `2835` and `11811`
  - 1x1 RGBA PNG structure
  - Deterministic output
  - Grayscale+alpha color type 4 scanlines
  - Golden ZIP byte-hash validation
- **Status**: ✅ All passing

### packages/renderer
- **Files**:
  - packages/renderer/src/adapter/customFilters.test.ts
  - packages/renderer/src/contracts-tests/rendererContract.test.ts
- **Tests**: 26 passing
- **Coverage**:
  - Luminance and tone-band shader reference math
  - Recovered @flat-gl/core distribution locator
  - Loader failure mode when no installed/injected runtime is available
  - Adapter construction
  - Surface create/destroy
  - Layer creation from fixture data URL
  - Visibility toggle
  - Filter application mapping
  - Pixel extraction as `Uint8Array`
  - Clone behavior
  - Merge behavior: source removal plus target mutation
  - Destroy/lifecycle cleanup
- **Status**: ✅ Contract scope passing
- **Golden renderer status**: ⚠️ Not feasible in Node yet. The recovered @flat-gl/core is present in a browser webpack source map, but it is not installed as a directly importable runtime package. Phase 8 must validate renderer/core-generated pixels through a browser/runtime harness.

### All Other Packages
- **Tests**: 37 passing
  - tools/fixture-extractor: 2 tests
  - apps/api: 3 tests
  - packages/workers: 1 test (smoke)
  - packages/history: 2 tests (smoke)
  - packages/core: 23 tests
  - apps/web: 2 tests (smoke)
  - apps/harness: 4 tests
- **Status**: ✅ All passing (stubs throw "not implemented")

---

## Browser Smoke Tests

### Coming Soon Modes Harness Smoke

- **Command**: `npm run smoke:harness`
- **Tooling**: Vite + Playwright Chromium
- **Status**: ✅ Passing
- **Runtime findings**:
  - recovered dist module format: CJS wrapper around an invoked webpack module factory
  - top-level `Filter/defaultVertex`: unavailable
  - internal Pixi `Filter/defaultVertex`: reachable
  - Pixi dependency surface: embedded, not peer
- **Flow covered**:
  1. Open `apps/harness` on `4215`
  2. Verify recovered @flat-gl/core runtime readout
  3. Render `rgb-small`, `pure-red`, and `transparent`
  4. Exercise Grayscale, 2-Tone, and Tri-tone mode selections
  5. Verify pure-red Tri-tone exposes a `Red` accent plate
  6. Verify `transparent.png` reports transparent pixels
  7. Move all three threshold sliders and verify a fresh render
  8. Verify filter construction failures remain `0`

### SFN Ink-Suite Auth/Download Smoke

- **Command**: `npm run smoke:visual`
- **Tooling**: Playwright Chromium
- **Status**: ✅ Passing
- **Latest result**: `/separate` returned 200 and `rgb-small.png-separation.zip` downloaded with 2194 bytes.
- **Flow covered**:
  1. Open local visual app on `4180`
  2. Upload `tests/fixtures/rgb-small.png`
  3. Click Download
  4. Confirm redirect to `/auth/login`
  5. Assert login selectors
  6. Navigate to registration
  7. Register a new account through local API on `4310`
  8. Return to `/editor`
  9. Click Download again
  10. Assert `/separate` returns 200
  11. Assert ZIP download is non-empty

### Auth Selectors

Selectors are resolved with the primary selector first, then `id`/`type` variants and label text where available, with positional selectors used only as a final fallback.

| Control | Primary Selector |
|---|---|
| Registration full name | `input[name="name"]` |
| Registration email | `input[name="email"]` |
| Registration password | `input[name="password"]` |
| Registration confirm password | `input[name="password_confirmation"]` |
| Terms checkbox | `input[name="acceptTerms"]` |
| Register button | `button[type="submit"]` filtered by text `Register` |
| Login email | `input[name="email"]` |
| Login password | `input[name="password"]` |
| Login button | `button[type="submit"]` |

## Golden Tests (Fixture Availability Complete; Algorithm Validation Phase 6+)

### Test Strategy

For each package (6-8), validate output against golden fixtures:

**Phase 6 (PNG Encoder)**:
- Input: Pixel data (RGBA)
- Process: PNG encoding
- Output: PNG bytes
- Validation: SHA256 hash matches tests/golden/<fixture>/png-hashes.json
- Fixtures: 24/24 available (100%)
- Current result: 120/120 golden PNG source hashes match manifests and 120/120 re-encoded PNG byte hashes match exactly using pako legacy deflate.

**Phase 7 (Renderer)**:
- Input: Separated layers
- Process: WebGL rendering
- Output: Rendered pixels
- Validation: Pixel hash matches golden
- Fixtures: 24/24 available
- Current result: Renderer adapter contract tests pass. Direct golden renderer hash comparison is deferred to Phase 8 because @flat-gl/core is available only as recovered browser/source-map evidence in this repository, not as an installed Node-importable renderer runtime.

**Phase 8 (Core)**:
- Input: Image
- Process: Full pipeline (histogram → planner → render → export)
- Output: Separated PNGs
- Validation: All output hashes match golden
- Fixtures: 24/24 available

### Golden Fixture Status

```
Total Fixtures: 24 combinations (6 images × 4 settings)

Captured:
✅ artwork (4/4)
✅ grayscale (4/4)
✅ rgb-small (4/4)
✅ tall (4/4)
✅ transparent (4/4)
✅ wide (4/4)

Completion: 24/24 (100%)
```

### Golden Fixture Contents

Each fixture directory contains:
- `metadata.json` - Image properties + settings
- `histogram.json` - Current placeholder/low-confidence histogram metadata; semantic validation is deferred to Phase 8
- `layer-order.json` - Plate names
- `png-hashes.json` - Expected SHA256 hashes
- `export.zip` - Raw export from live app

---

## Contract Tests (Phase 7+)

### Strategy

Create a test suite that validates all implementations against their contracts:

```typescript
// All implementations must satisfy their interfaces
describe("HistogramService contract", () => {
  it("calculate returns proper Histogram struct", () => {
    const result = histogramService.calculate(pixels);
    expect(result).toHaveProperty("white");
    expect(result).toHaveProperty("black");
    expect(result.hueDegrees).toBeInstanceOf(Float32Array);
  });
});
```

### Coverage Map

| Package | Contract | Tests |
|---------|----------|-------|
| shared | No service contract | Unit tests only |
| algorithms | HistogramService, SeparationPlanner | Contract tests (TBD) |
| export | PngEncoder, LayerExporter | Contract tests (TBD) |
| renderer | Renderer, RendererSurface | ✅ 17 adapter contract tests; browser golden checks Phase 8 |
| workers | AlgorithmWorkerApi | Contract tests (TBD) |
| history | HistoryStore | Contract tests (TBD) |
| core | CoreEngine | Integration tests (TBD) |

---

## Integration Tests (Phase 8+)

### Phase 8 Integration Test Suite

Test full pipeline with all phases 5-7 working together:

```typescript
describe("CoreEngine pipeline", () => {
  it("separates image to PNG layers", async () => {
    const engine = createCoreEngine();
    const result = await engine.process(inputImage, settings);
    expect(result.layers).toHaveLength(7); // 6 colors + original
    validatePixelHash(result.layers[0].pixels, golden.png-hashes['Cyan.png']);
  });
});
```

---

## Test Pyramid

```
      E2E (Phase 10+)
    Integration (Phase 8+)
  Golden Validation (Phase 6+)
Unit Tests (Phase 5 ✅)
```

**Current State**: Base layer and feature harness tests pass (118 tests) plus visual auth/download and harness browser smokes.

---

## Continuous Integration

### CI Pipeline (GitHub Actions)

```yaml
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - npm install
      - npm run build      # Verify compilation
      - npm run lint       # Verify boundaries
    - npm test           # Run all tests (118 tests)
```

**Status**: ✅ All checks passing

**Build Time**: ~60 seconds total

---

## Code Coverage Goals

| Phase | Target | Current | Status |
|-------|--------|---------|--------|
| 5 | 60% | ~60% | ✅ Met |
| 6-8 | 70% | TBD | ⏳ Pending |
| 9-11 | 80% | TBD | ⏳ Pending |
| Post-11 | 85% | TBD | ⏳ Goal |

---

## Known Test Gaps

### Phase 5
- ✅ Color conversion edge cases covered
- ✅ Histogram with edge cases (empty, single color)
- ✅ Separation planner all modes
- ⏳ Large histogram performance not tested

### Phase 6
- ✅ PNG chunk writer, CRC, pHYs metadata, 1x1, deterministic output
- ✅ Existing golden PNG manifests are validated
- ✅ Exact re-encoded byte hash parity is 120/120 after switching IDAT compression to pako `Deflate({ chunkSize: 16384, legacyHash: true })`

### Phase 7
- ✅ Renderer adapter contract tests cover lifecycle, layers, filters, pixels, merge, and destroy
- ⚠️ Live WebGL golden hash checks require Phase 8 browser/runtime harness
- ⏳ Renderer memory leaks
- ⏳ Large image handling (4K+)

### UI Testing (Phase 10+)
- Component rendering
- User interactions
- Keyboard accessibility
- Responsive layouts

---

## Testing Tools

| Tool | Version | Purpose |
|------|---------|---------|
| Vitest | 2.1.8 | Unit/integration test framework |
| TypeScript | 5.7.2 | Type checking + compilation |
| ESLint | 9.15.0 | Lint (indirect QA) |
| Playwright | Latest | E2E + golden fixture extraction |

---

## Test Execution

### Local Development

```bash
npm test              # Run all tests
npm run smoke:harness # Run extension-mode browser harness smoke
npm run smoke:visual  # Run visual auth/download smoke
```

**Output**: Vitest summary showing pass/fail per test file

### CI/CD

```bash
npm test             # vitest run (exit 0 if all pass)
```

**Requirement**: All 118 tests must pass for PR merge; harness smoke must pass before extension-mode changes merge; visual smoke must pass before auth/download changes merge.

---

## Next Testing Phases

1. **Phase 8**: Add browser/runtime golden validation for renderer/core output
2. **Phase 8**: Add integration tests for full pipeline
3. **Phase 9**: Add undo/redo round-trip tests
4. **Phase 10**: Add component + interaction tests
5. **Phase 11**: Add end-to-end workflow tests

---

## Test Maintenance

- Update tests whenever interfaces change
- Keep golden fixtures in sync with live app (Phase 4B rerun)
- Monitor test execution time (current full Vitest run is about 35 seconds locally)
- Aim for test code clarity over cleverness

Last updated: 2026-07-03
