# Architectural Decision Records (ADRs)

All major architectural decisions for SFN Ink-Suite project.

---

## ADR-001: Pixel Parity Requirement

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
Zero tolerance for output differences between reimplementation and live app. Every pixel, hash, and byte must match the original.

### Reason
The original app's source code (@flat-gl/core) is unrecoverable. The only source of truth is the live app's output. Any mismatch signals a bug in our reimplementation, not a "good enough" alternative.

### Alternatives Considered
1. **Allow float tolerance** (rejected) - Would hide systematic errors
2. **Only test sample cases** (rejected) - Could pass on tested cases but fail on edge cases
3. **Visual inspection** (rejected) - Too subjective; doesn't catch byte-level issues

### Consequences
- Testing is rigorous: hash comparison, not visual inspection
- No "close enough" approximations
- Phase 4B (golden fixtures) is critical path blocker
- Phase 6+ work is strictly validated against M0 golden data
- Development slower but output guaranteed accurate

### Validation Method
All phases 6+ validated against tests/golden/**/png-hashes.json using sha256 hashing.

---

## ADR-002: No Halftoning in Scope

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
Halftoning algorithms explicitly excluded from scope. Reimplementation focuses on separation, not rendering halftone patterns.

### Reason
Halftoning is a complex post-processing step used for print output. Original app may have halftoning, but separation math (getting the right ink mix) is the core algorithm. Halftoning is decorative/format-specific.

### Alternatives Considered
1. **Include halftoning** (rejected) - Adds 2+ weeks of work for lower priority feature
2. **Implement basic halftoning** (rejected) - Would be incomplete; better to do it right later
3. **Defer to post-launch** (accepted) - Separation works without it; can add later

### Consequences
- Simpler separation engine
- Export output may look slightly different (no halftone patterns)
- Easier to achieve pixel parity without this variable
- Can revisit if users request halftoning support

---

## ADR-003: Renderer Adapter Strategy

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
Don't port @flat-gl/core rendering logic. Instead, create a thin typed wrapper around the existing minified dist files. @flat-gl/core stays as a black box.

### Reason
@flat-gl/core source is unrecoverable. Porting would be impossible. The minified dist is available and working. Only barrier is lack of TypeScript types.

### Alternatives Considered
1. **Reimplement WebGL** (rejected) - Months of work; risky for accuracy
2. **Find @flat-gl/core source** (rejected) - Source doesn't exist or is lost
3. **Wrap minified code** (accepted) - Wrapper provides types; leaves original untouched

### Consequences
- Phase 7 focused on creating TypeScript interface, not reimplementing WebGL
- Wrapper layer allows unit testing of our code separately from renderer
- @flat-gl/core treated as trusted black box
- Easier to maintain than a full port

### Technical Details
- packages/renderer/src/flatgl/ - Minimal wrapper with type definitions
- packages/renderer/src/adapter/ - Renderer implementation using wrapper
- Allows contract testing without modifying original library

---

## ADR-004: Fire-and-Forget Telemetry

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
TelemetryService.trackExport() must never throw or block. All telemetry is fire-and-forget; export always succeeds regardless of telemetry status.

### Reason
Telemetry is observability, not critical path. Users should never experience export failures due to analytics problems. Network issues, service outages, etc. should not affect application availability.

### Alternatives Considered
1. **Wait for telemetry response** (rejected) - Could block exports on network issues
2. **Throw on telemetry failure** (rejected) - Would cause export failures
3. **Fire-and-forget with logging** (accepted) - Best practice for non-critical systems

### Consequences
- telemetryService.trackExport() is defined as no-op in Phase 11
- Export always completes successfully
- Telemetry failures are logged but not surfaced to user
- Phase 11 services layer handles async fire-and-forget

### Implementation
```typescript
// Never throws, never blocks
export const telemetryService = {
  trackExport(data): void {
    // Send request in background, ignore response
    fetch('/telemetry', { method: 'POST', body: JSON.stringify(data) })
      .catch(() => {}) // Silently ignore errors
  }
}
```

---

## ADR-005: Contracts-First Architecture

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
All packages implement typed interfaces from packages/contracts. Contract definitions come first; implementations follow. packages/contracts has zero dependencies on other packages.

### Reason
Contracts provide the "shape" of what each system should do, independent of how it does it. This enables:
- Parallel development (teams can implement packages independently)
- Easy testing (mock implementations for testing)
- Clear interfaces (no ambiguity about what each package does)
- Dependency direction (only contracts ← implementations, never cycles)

### Alternatives Considered
1. **Shared interface definitions scattered** (rejected) - Creates circular dependencies
2. **packages/contracts depends on implementations** (rejected) - Violates dependency graph
3. **No contracts layer** (rejected) - Leads to ambiguity and coupling

### Consequences
- packages/contracts is always deployed first
- All other packages depend on contracts
- contracts package is small, stable, and low-churn
- Easy to preview what a package should do before implementation

### Validation
ESLint enforces: packages/contracts imports only @types and standard library.

---

## ADR-006: Anti-God-Object - Layer Separation

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
Split the original "Layer" class into two separate concepts:
- **LayerModel** (packages/core): State representation of a layer
- **RenderLayer** (packages/renderer): Rendering representation of a layer

### Reason
The original app likely had a God Object combining state + rendering. This makes it hard to:
- Unit test state independently from rendering
- Swap renderers (Web vs. Node vs. other)
- Optimize rendering separately from state management

### Alternatives Considered
1. **Keep single Layer class** (rejected) - Creates tight coupling
2. **Full separation with no overlap** (rejected) - Requires lots of conversion code
3. **LayerModel + RenderLayer with minimal converter** (accepted) - Clean separation with practical interop

### Consequences
- Clear separation of concerns
- Can test logic without WebGL
- Can swap renderers by changing RenderLayer implementation
- Requires converter code (minimal cost)

### Technical Details
- packages/core exports LayerModel
- packages/renderer exports RenderLayer
- apps/web layer adapts between them as needed

---

## ADR-007: No Undo/Redo Outside packages/history

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE

### Decision
All undo/redo logic lives in packages/history. No undo/redo logic in CoreEngine, layers, or other packages. History is pluggable.

### Reason
Undo/redo is a cross-cutting concern. Putting it in history layer makes it:
- Testable independently
- Replaceable (could swap for different implementation)
- Optional (headless mode doesn't need it)
- Consistent (all mutations go through history)

### Alternatives Considered
1. **Undo/redo in each package** (rejected) - Would be scattered and inconsistent
2. **Undo/redo in CoreEngine** (rejected) - Couples engine to history
3. **Centralized in packages/history** (accepted) - Clean, testable, pluggable

### Consequences
- CoreEngine is stateless about history (takes mutations, doesn't track)
- All state mutations go through CommandExecutor
- History layer mediates between UI and CoreEngine
- Easier to test engine without history complications

---

## ADR-008: npm Workspaces Over Monorepo Tools

**Date**: 2026-06-20 (Phase 4A decision)  
**Status**: ACCEPTED, ACTIVE

### Decision
Use npm workspaces (built into Node.js/npm 7+) instead of Lerna, Nx, or Yarn workspaces.

### Reason
npm workspaces are:
- Simpler (built-in, no extra tool)
- Lighter (no additional dependencies)
- Sufficient for our needs (10 packages, no build caching required)
- Easier to onboard (everyone knows npm)

### Alternatives Considered
1. **Lerna** (rejected) - More features than needed; extra complexity
2. **Nx** (rejected) - Great for large monorepos; overkill for this project
3. **Yarn workspaces** (rejected) - No particular advantage over npm; would require Yarn

### Consequences
- package.json root has "workspaces" array
- All commands run from root (npm run build, npm test)
- TypeScript project references handle build ordering
- ESLint enforces import boundaries

---

## ADR-009: TypeScript Project References for Build Ordering

**Date**: 2026-06-20 (Phase 4A decision)  
**Status**: ACCEPTED, ACTIVE

### Decision
Use TypeScript project references (tsconfig.json "references" array) to define build order. This replaces complex build tooling.

### Reason
TypeScript project references:
- Leverage tsc -b (built-in incremental builds)
- Create a dependency graph that tsc respects
- Are IDE-friendly (VS Code understands project boundaries)
- Avoid rebuilding unchanged packages

### Alternatives Considered
1. **Manual build script** (rejected) - Error-prone; hard to maintain
2. **Webpack/Rollup** (rejected) - For bundling, not monorepo build ordering
3. **tsc -b with project references** (accepted) - Simple, powerful, standard

### Consequences
- Each tsconfig.json lists dependencies via "references"
- tsc -b is the build command (not npm run build scripts in each package)
- Incremental builds respected across packages
- Changes to one package only rebuild dependent packages

---

## ADR-010: ESLint v9 Flat Config with Boundary Rules

**Date**: 2026-06-20 (Phase 4A decision)  
**Status**: ACCEPTED, ACTIVE

### Decision
Use ESLint v9 flat config (eslint.config.js) with custom boundary rules via no-restricted-imports to enforce package dependency graph.

### Reason
ESLint boundary rules prevent:
- Circular dependencies
- Cross-boundary imports
- Deep path imports (must use published package name)

Flat config is simpler than old .eslintrc.

### Alternatives Considered
1. **Publish-only validation** (rejected) - Would catch errors after the fact
2. **Husky hooks to check imports** (rejected) - Slower; less developer feedback
3. **ESLint boundary enforcement** (accepted) - Immediate feedback; prevents errors

### Consequences
- eslint.config.js defines all packages and allowed dependencies
- Import violations cause lint to fail
- Forces use of @sfn-ink-suite/* package names (not relative paths)
- Makes dependency graph explicit and enforceable

### Validation
```
npm run lint  # Catches boundary violations immediately
```

---

## ADR-011: Vitest Over Jest

**Date**: 2026-06-20 (Phase 4A decision)  
**Status**: ACCEPTED, ACTIVE

### Decision
Use Vitest instead of Jest for unit and integration testing.

### Reason
Vitest is:
- Faster (Vite-powered, multi-threading)
- Better TypeScript support (native, no type compilation)
- ESM-first (npm workspaces use ESM)
- Compatible with Jest API (easy migration if needed)

### Alternatives Considered
1. **Jest** (rejected) - Slower builds; CJS-focused
2. **Mocha** (rejected) - Requires more setup
3. **Vitest** (accepted) - Fast, modern, TypeScript-native

### Consequences
- vitest.config.ts in root
- vitest run for CI
- npm test during development
- All tests are synchronous with proper async handling

---

## ADR-012: Phase Ordering is Strict

**Date**: 2026-06-20 (Blueprint inception)  
**Status**: ACCEPTED, ACTIVE - CRITICAL CONSTRAINT

### Decision
Phases must complete in order: 4A → 4B → M0 → 5 → 6 → 7 → 8 → 9 → 10 → 11

### Reason
The reimplementation depends on the live app's output as the source of truth:
1. Phase 4B captures golden output (must happen before algorithms)
2. Phase 5 implements algorithms (must validate against golden)
3. Phases 6-8 implement rendering/export (must achieve pixel parity with golden)
4. Phases 9-11 add UI/features

Breaking this order risks:
- Writing algorithms that quietly diverge from live app
- Implementing rendering that looks right but has bugs
- Wasting effort on code that won't match live app output

### Consequences
- Strict dependency on phase completion
- Can't parallelize Phase 5 with Phase 4B without risking divergence
- Must complete Phase 4B before starting Phase 5+ validation
- Current status: phases 4A, 4B, 5, and 6 complete; Phase 7 is next

---

## ADR-013: Pako Legacy Deflate for PNG Byte-Stream Parity

**Date**: 2026-07-02 (Phase 6B)  
**Status**: ACCEPTED, ACTIVE

### Decision
Use `pako` for PNG `IDAT` compression in `packages/export`, specifically `new Deflate({ chunkSize: 16384, legacyHash: true })`.

### Reason
The legacy app is the ground truth. Source-map inspection of the recovered legacy vendor bundle showed the PNG encoder uses pako-style streaming deflate with `chunkSize: 16384`. Node `zlib.deflateSync` produced valid PNGs but only 114/120 golden PNG files re-encoded to the exact recorded SHA-256 byte hash. pako with `legacyHash: true` reproduces all 120/120 golden PNG byte streams.

### Alternatives Considered
1. **Keep Node zlib** (rejected) - Decoded pixels were equivalent, but six compressed IDAT byte streams did not match the legacy app.
2. **Vendor/copy pako from the legacy bundle** (rejected) - Higher maintenance and licensing friction than using the package directly.
3. **Add pako as a direct dependency** (accepted) - Small, typed dependency; matches the recovered legacy compressor behavior and satisfies byte-level parity.

### Consequences
- Phase 6 M2 PNG byte-stream parity is complete at 120/120 golden PNG hashes.
- `pako` is now a runtime dependency of `@sfn-ink-suite/export`.
- Replacing pako or changing deflate options is a behavior change and must pass the 120/120 golden test.
- This does not prove renderer/core pixel parity; Phases 7/8 still own generated-pixel validation.

### Validation
- `packages/export/src/index.test.ts` re-encodes every PNG in all golden `export.zip` files.
- Expected result: 120/120 re-encoded SHA-256 hashes match `png-hashes.json`.

---

## ADR-014: Phase 5 Browser Harness Instead of Legacy UI Patch

**Date**: 2026-07-03 (feature/coming-soon-modes Phase 5)  
**Status**: ACCEPTED, ACTIVE

### Decision
Implement Coming Soon mode validation as a separate browser harness app at `apps/harness`, not as a patch to the recovered legacy UI and not inside `packages/*`.

### Reason
Phase 0 proved the SFN Ink-Suite monorepo is the target and `apps/web` does not yet contain a rebuilt React UI. Patching the static legacy bundle would mix innovation with parity work and would not produce maintainable source. The harness is the right app-layer surface because it composes contracts, shared settings, algorithms, core planning orchestration, and renderer filter mapping in a real browser runtime.

### Consequences
- `apps/harness` is allowed to depend on the package stack as an app layer.
- Legacy/product UI implementation remains deferred until Phase 10, or until a reconstructed CRA Target B is explicitly chosen.
- Phase 4 is documented as planning orchestration only: plan → `LayerModel`.
- Rendering/runtime proof for modes 3/4 is delivered through the Phase 5 harness gate, not by claiming product UI completion.
- Extension goldens remain outside `tests/golden` until browser/runtime review and human approval.
- The recovered @flat-gl/core dist is loaded from `app.inkseps.com/static/js/2.f71ca327.chunk.js.map` only as a black-box runtime artifact.

### Validation
- `npm run smoke:harness` must cover `rgb-small`, `pure-red`, and `transparent` fixtures across modes `3`, `3+twoTone`, and `4`.
- The harness must display `twelveHueSplits` next to the plate previews so histogram-driven accent selection can be audited.
- The harness must prove the recovered module format, raw `Filter/defaultVertex` reachability, and Pixi dependency surface.

---

## ADR-015: Coming-Soon Modes Merge Deferred Until Phase 8

**Date**: 2026-07-04 (feature/coming-soon-modes Phase 7)  
**Status**: ACCEPTED, ACTIVE

### Decision

The `feature/coming-soon-modes` branch (modes 3/4, Phases 0–7) MUST NOT merge to `main` until Phase 8 delivers WebGL pixel validation. Extension goldens are Canvas 2D algorithmic references (`gpu_confirmed: false`); merging before GPU confirmation would ship modes whose end-to-end pixel output is unverified.

### Rationale

"Phase 6 done" means plate logic and math are correct and human-approved — not that modes are ship-ready. This distinction is the exact failure the branch's discipline (`gpu_confirmed: false` recorded 11×) was built to prevent. Merge becomes trivial once Phase 8 validates pixels on real hardware and rebuilds the legacy 6/12 planner (Risk 15) on `main`.

### Consequences

- Phase 8 re-implements the engine on `main` from the design documented in `IMPLEMENTATION-REPORT.md §2`. Cherry-pick of `ccf98a2` is non-viable: that commit depends on Phase 1/2 branch contracts that do not exist on `main` and cherry-picking the full spine is a de facto partial merge (see Risk 16 correction in IMPLEMENTATION-REPORT).
- Risk 15 (legacy 6/12 planner stack mismatch) must be resolved on `main` during Phase 8.
- Merge acceptance criterion: both golden suites pass after conflict resolution — legacy 6/12 goldens (Phase 8, `main`) and extension goldens (Phase 6, this branch).
- The merge decision does not need to be revisited until Phase 8 completes.

---

## Summary

| ADR | Title | Status | Impact |
|-----|-------|--------|--------|
| 001 | Pixel Parity Requirement | ACTIVE | Drives all testing and validation |
| 002 | No Halftoning in Scope | ACTIVE | Reduces scope, simplifies renderer |
| 003 | Renderer Adapter Strategy | ACTIVE | Enables WebGL via wrapper |
| 004 | Fire-and-Forget Telemetry | ACTIVE | Prevents telemetry from blocking exports |
| 005 | Contracts-First Architecture | ACTIVE | Enables parallel development, clear interfaces |
| 006 | Anti-God-Object Layer Separation | ACTIVE | Improves testability and modularity |
| 007 | History in Separate Package | ACTIVE | Makes undo/redo optional and testable |
| 008 | npm Workspaces | ACTIVE | Simplifies monorepo setup |
| 009 | TypeScript Project References | ACTIVE | Powers incremental builds |
| 010 | ESLint Boundary Enforcement | ACTIVE | Prevents dependency violations |
| 011 | Vitest for Testing | ACTIVE | Faster, TypeScript-native testing |
| 012 | Strict Phase Ordering | CRITICAL | Ensures algorithm accuracy and pixel parity |
| 013 | Pako Legacy Deflate | ACTIVE | Locks PNG byte-stream parity at 120/120 |
| 014 | Phase 5 Browser Harness | ACTIVE | Keeps extension validation out of legacy UI/main parity |
| 015 | Coming-Soon Modes Merge Deferred | ACTIVE | Blocks premature ship of GPU-unconfirmed modes |

All decisions remain in effect unless explicitly superseded in future ADR entries.
