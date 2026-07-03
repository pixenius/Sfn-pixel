# SFN Ink-Suite - System Architecture

---

## Overview

SFN Ink-Suite is a reimplementation of the InkSeps color separation engine. It separates full-color images into separate plates for each ink color (CMYK + optional extras).

**Core principle**: Pixel parity with the live app. Every output pixel, hash, and byte must match.

---

## Monorepo Structure

```
SFN Ink-Suite/
├── packages/
│   ├── contracts/       ← Type definitions (zero dependencies)
│   ├── shared/          ← Color math, ID gen, constants
│   ├── algorithms/      ← Histogram, separation planning, curves, levels
│   ├── export/          ← PNG encoding (Phase 6)
│   ├── renderer/        ← WebGL adapter (Phase 7)
│   ├── workers/         ← Web Worker proxies (Phase 9+)
│   ├── history/         ← Undo/redo (Phase 9)
│   └── core/            ← Orchestration engine (Phase 8)
├── apps/
│   └── web/             ← React web application (Phase 10+)
│       ├── domain/      ← Redux/reducer pattern
│       ├── services/    ← API clients, auth, telemetry
│       └── ui/          ← React components
├── tools/
│   ├── fixture-extractor/  ← Automation tool for Phase 4B
│   └── scripts/            ← One-off maintenance scripts
├── tests/
│   ├── fixtures/        ← Test input images
│   └── golden/          ← Expected output from live app
└── docs/
    ├── project/         ← This folder (living documentation)
    ├── reimplementation-blueprint.md
    ├── separation-engine.md
    ├── core-api.md
    ├── core-events.md
    ├── filter-system.md
    ├── export-engine.md
    └── reconstruction-plan.md
```

---

## Package Dependencies

### Dependency Graph

```
contracts (zero deps)
   ↑
   ├── shared (→ contracts only)
   ├── algorithms (→ contracts, shared)
   ├── export (→ contracts)
   ├── renderer (→ contracts)
   ├── workers (→ contracts, algorithms, export)
   ├── history (→ contracts)
   └── core (→ contracts, shared, algorithms, renderer, export, workers)

apps/web/
   ├── domain (→ contracts, core, history)
   ├── services (→ contracts)
   └── ui (→ domain, services, contracts)
```

**Enforced by**: ESLint no-restricted-imports rules (see eslint.config.js)

---

## Data Flow

### Image Separation Pipeline

```
Input Image (PNG)
    ↓
[Shared] Load → Parse into RGBA pixels
    ↓
[Algorithms] Histogram → Calculate color distribution
    ↓
[Algorithms] Separation Planner → Plan which inks to separate
    ↓
[Renderer] Render separated layers → WebGL output per ink
    ↓
[Export] PNG Encoder → Encode each layer to PNG format
    ↓
Output (Separated layer PNGs)
```

### State Management Flow (UI)

```
User Action
    ↓
[Domain] Command Executor
    ↓
[History] HistoryStore (tracks changes for undo/redo)
    ↓
[Core] CoreEngine (processes command)
    ↓
Event (CoreEvent)
    ↓
[Domain] Reducer (updates UI state)
    ↓
UI Re-render
```

---

## Key Architectural Concepts

### 1. Contracts-First Design

All packages implement interfaces defined in `packages/contracts/`:

```typescript
// contracts/src/histogram.ts
export interface HistogramService {
  calculate(pixels: Uint8Array, width: number, height: number): Histogram;
}

// algorithms/src/histogram.ts
export const histogramService: HistogramService = {
  calculate(pixels) {
    // Implementation
  }
}
```

**Benefits**:
- Clear interface contracts
- Enables mocking for testing
- Decouples interface from implementation
- Supports multiple implementations

### 2. Package Layering

**Core layer** (algorithmic work):
- packages/contracts (types)
- packages/shared (color math)
- packages/algorithms (histogram, separation)

**Rendering layer** (visual output):
- packages/renderer (WebGL interface)
- packages/export (PNG encoding)

**Application layer** (user interaction):
- packages/core (orchestration)
- packages/history (undo/redo)
- packages/workers (concurrency)
- apps/web (UI)

### 3. Strict Boundary Enforcement

ESLint prevents:
- Cross-package imports via deep paths (must use @sfn-ink-suite/package)
- Boundary violations (defined in each package's allowed dependencies)
- Circular dependencies

Example violation:
```typescript
// ❌ NOT ALLOWED
import { foo } from "../../../other-package/src/utils";

// ✅ ALLOWED
import { foo } from "@sfn-ink-suite/other-package";
```

### 4. Anti-God-Object Pattern

Original app likely had a single "Layer" class doing state + rendering. We split it:

```typescript
// Core layer: state
interface LayerModel {
  id: LayerId;
  name: string;
  sourceLayerId: LayerId;
  filter: FilterSpec;
  visible: boolean;
  blendMode: BlendMode;
}

// Renderer layer: visual representation
interface RenderLayer {
  id: LayerId;
  surface: RendererSurface;
  pixels: Uint8Array;
  ready: boolean;
}
```

**Benefit**: Can test/iterate on logic without WebGL, can swap renderers.

### 5. Fire-and-Forget Telemetry

TelemetryService never blocks or throws:

```typescript
// Always succeeds, async fire-and-forget
export const telemetryService = {
  trackExport(data: ExportData): void {
    fetch('/api/telemetry', { method: 'POST', body: JSON.stringify(data) })
      .catch(() => {}) // Silently ignore all failures
  }
}
```

Export always succeeds regardless of telemetry status.

### 6. Pixel Parity Validation

Every phase 6+ is validated against golden fixtures:

```typescript
// PNG encoder output
const pngBytes = encodePng(pixels);
const hash = sha256(pngBytes);

// Compare against golden
const goldenHash = golden.pngHashes['Red.png']; // "sha256:abc123..."
assert(hash === goldenHash.slice(7)); // Strip "sha256:" prefix
```

No "close enough" - bytes must match exactly.

---

## Build System

### TypeScript Project References

Each package's `tsconfig.json` lists dependencies:

```json
{
  "references": [
    { "path": "../../packages/contracts" },
    { "path": "../../packages/shared" }
  ]
}
```

**Build**: `npm run build` → `tsc -b` (incremental, respects dependencies)

### ESLint Boundaries

Root `eslint.config.js` defines:
- 8 core packages with specific allowed dependencies
- 3 app layers (domain, services, ui) with their allowed dependencies
- Prevents deep path imports (enforce public API)

**Lint**: `npm run lint` → `eslint .` (catches boundary violations immediately)

### Testing

Vitest discovers and runs all `.test.ts` files:

```
packages/*/src/**/*.test.ts
apps/*/src/**/*.test.ts
tools/*/src/**/*.test.ts
```

**Test**: `npm test` → `vitest run` (all tests in CI mode)

---

## Phases & Milestones

| Phase | What | Milestone | When |
|-------|------|-----------|------|
| 4A | Bootstrap monorepo | — | ✅ Done |
| 4B | Golden fixtures | M0 | ✅ 71% Done |
| 5 | Algorithms (contracts, shared, algorithms) | M1 | ✅ Done |
| 6 | PNG encoder | M2 | ⏳ Next |
| 7 | Renderer adapter | M3 | ⏳ Planned |
| 8 | Core orchestration | M4 | ⏳ Planned |
| 9 | History + domain | M5 | ⏳ Planned |
| 10 | React UI | M6 | ⏳ Planned |
| 11 | Services + deploy | M7 | ⏳ Planned |

**Critical path**: 4A → 4B → 5 → 6 → 7 → 8 (get working engine before UI)

---

## Testing Strategy

### Unit Tests (per package)

- Color conversions round-trip correctly
- Histogram produces proper output
- Separation planner generates valid plates
- Curves/levels produce expected lookups

**Framework**: Vitest  
**Command**: `npm test`

### Golden Tests (Phase 6+)

- PNG encoder output matches golden hashes
- Renderer output matches golden pixels
- Core pipeline produces byte-identical results

**Validation**: SHA256 hash comparison vs tests/golden/**/*.json

### Contract Tests

- All implementations satisfy their interface contracts
- Mocks work for testing
- Swappable implementations work

**Approach**: Type-level validation (TypeScript) + runtime smoke tests

---

## Development Workflow

### Adding a Feature

1. Add type definition to `packages/contracts/`
2. Implement in the appropriate package
3. Write tests using the interface
4. Validate against golden fixtures (phases 6+)
5. Update documentation

### Running Locally

```bash
# Install
npm install

# Build all packages
npm run build

# Lint with boundary checking
npm run lint

# Run tests
npm test

# Clean build artifacts
npm run clean
```

### CI/CD Pipeline

GitHub Actions runs on every push:
1. `npm install` (verify dependencies)
2. `npm run build` (verify TypeScript)
3. `npm run lint` (verify boundaries)
4. `npm test` (verify correctness)

All four steps must pass to merge.

---

## Performance Considerations

### Current (Phases 4-5)

- Algorithms are pure functions (stateless)
- No caching needed (simple operations)
- Histogram is O(n) scan of pixels
- Separation planning is O(1) (fixed output size)

### Future Considerations (Phase 8+)

- Large images (4K, 8K) may need workers
- Phase 9: Web Workers for background processing
- Phase 7: WebGL is GPU-accelerated
- Potential Phase 12+ WebGPU support

### Bottlenecks to Watch

1. PNG encoding (phase 6) - deflate compression is CPU-bound
2. Renderer (phase 7) - large texture uploads
3. Large image handling - consider tiling or downsampling

---

## Debugging & Troubleshooting

### Build Fails

```bash
npm run clean  # Clear artifacts
npm run build  # Rebuild from scratch
```

### Lint Errors

Check `eslint.config.js` for boundary rules. Common issues:
- Importing via relative path instead of @sfn-ink-suite/package
- Package depending on something not in its allowed list
- Deep path imports (use public API)

### Test Failures

```bash
npm test -- --reporter=verbose  # See which tests fail
```

Most Phase 5+ failures are algorithm correctness issues.

---

## Appendix: Package Purposes

| Package | Purpose | Depends On | Exports |
|---------|---------|-----------|---------|
| contracts | Type definitions | Nothing | Interfaces only |
| shared | Color math, IDs | contracts | Functions, constants |
| algorithms | Histogram, planning | contracts, shared | Services (implementations) |
| export | PNG encoding | contracts | Encoder functions |
| renderer | WebGL wrapper | contracts | Renderer interface impl |
| workers | Web Worker proxies | contracts, algorithms, export | Worker APIs |
| history | Undo/redo | contracts | HistoryStore factory |
| core | Orchestration | all of above | CoreEngine factory, events |
| apps/web | React app | core, history, contracts | UI entry point |

See `MODULES.md` for detailed breakdown.
