# Risk Assessment & Mitigation

All known risks and mitigation strategies.

---

## Critical Risks 🔴

### Risk 1: Golden Fixtures Drift
**Severity**: MEDIUM  
**Likelihood**: MEDIUM

**Issue**: Golden fixtures are now complete, but they can drift if the legacy visual app, fixture extractor, or fixture images change.

**Impact**:
- Pixel-parity tests could compare against stale expectations
- PNG/export validation could pass against outdated fixtures

**Current Status**: ✅ 24/24 fixture/settings combinations captured

**Mitigation**:
1. Keep `tools/fixture-extractor` as the only writer for `tests/golden`
2. Run fixture completeness tests after regeneration
3. Treat golden changes as review-worthy behavior changes

**Resolution Path**:
- Phase 6+: validate export/renderer/core against the full 24-set matrix

**Owner**: Fixture/golden validation

---

### Risk 2: @flat-gl/core Source Unrecoverable
**Severity**: HIGH  
**Likelihood**: CERTAIN (design constraint)

**Issue**: Original renderer library source code doesn't exist or is lost. Only minified dist available.

**Impact**:
- Cannot port WebGL logic
- Cannot understand rendering decisions
- Stuck with original library as black box

**Current Status**: Phase 7 adapter wrapper implemented; live renderer runtime still depends on installed/injected @flat-gl/core or browser harness

**Mitigation**:
1. **Renderer Adapter Strategy** (ADR-003): Wrap recovered @flat-gl/core behavior
   - Create thin TypeScript wrapper around the recovered distribution/runtime
   - Treat as black box; don't try to port logic
   - Interface via Renderer contract
2. Loader supports explicit injection, global runtime, installed package, and recovered source-map probing
3. Minimize custom rendering code (use library as-is)
4. Comprehensive contract testing validates the wrapper boundary

**Resolution Path**:
- Phase 7: ✅ Implement wrapper + tests
- Phase 8: Verify wrapper/core pipeline produces pixel-identical output vs live app through browser/runtime harness

**Owner**: Phase 7 implementation

---

### Risk 3: Histogram Accuracy Unknown
**Severity**: MEDIUM  
**Likelihood**: MEDIUM

**Issue**: Phase 4B golden fixtures include histogram JSON, but the values are placeholder/low-confidence metadata rather than validated live histogram percentages.

**Impact**:
- Cannot validate histogram calculation accuracy
- Phase 5 M1 exit criteria technically met but not validated
- May discover histogram bugs during Phase 8+ integration testing

**Current Status**: Algorithms produce real histograms; not validated against live app

**Mitigation**:
1. Implement histogram capture in Phase 4B (optional)
2. Validate during Phase 8 when core pipeline runs end-to-end
3. Compare live app histogram vs our calculation for all 24 fixture/settings combinations
4. Fix any discrepancies before Phase 9

**Resolution Path**:
- Phase 8: Run pipeline end-to-end, capture live app output
- Cross-validate histogram against golden metadata
- Fix if divergence found

**Owner**: Phase 8 validation

---

## High Risks 🟠

### Risk 4: WebGL Rendering Complexity
**Severity**: HIGH  
**Likelihood**: MEDIUM

**Issue**: WebGL rendering is complex; even with @flat-gl/core library, wrapping it might have subtle bugs.

**Impact**:
- Pixel output diverges from live app
- Difficult to debug (WebGL state is complex)
- May need to reverse-engineer original rendering logic

**Current Status**: Phase 7 contract adapter complete; actual WebGL pixel output not yet validated

**Mitigation**:
1. Comprehensive unit tests for Renderer interface
2. Contract test suite validates adapter lifecycle and mappings
3. Pixel-by-pixel comparison against golden fixtures during Phase 8
4. Side-by-side/browser rendering with live app during Phase 8

**Resolution Path**:
- Phase 7: ✅ Implement adapter with contract testing
- Phase 8: Validate pixel output during integration testing
- Fix rendering bugs before Phase 9

**Owner**: Phase 7 implementation

---

### Risk 5: Performance with Large Images
**Severity**: HIGH  
**Likelihood**: MEDIUM (depends on image size)

**Issue**: Large images (4K, 8K) may cause memory issues or timeouts.

**Impact**:
- Algorithm may timeout on large images
- PNG encoding may crash (deflate compression)
- Web Workers needed for UI responsiveness

**Current Status**: Test fixtures are small; risk not yet validated

**Mitigation**:
1. Phase 8: Profile with progressively larger images
2. Phase 9: Implement Web Workers for background processing
3. Consider tiling or downsampling strategies if needed
4. Set reasonable size limits with user feedback

**Resolution Path**:
- Phase 8: Test with 2K/4K images; identify bottlenecks
- Phase 9: Implement workers if needed
- Phase 10: Set UI limits and user guidance

**Owner**: Phase 8+ profiling

---

## Medium Risks 🟡

### Risk 6: PNG Compressor Parity Regression
**Severity**: LOW  
**Likelihood**: LOW

**Issue**: The recovered legacy PNG encoder uses pako `Deflate({ chunkSize: 16384 })`. Phase 6B resolved Node zlib byte-stream differences by adding `pako` and using `Deflate({ chunkSize: 16384, legacyHash: true })`.

**Impact**:
- If this compressor path changes, PNG bytes can drift even when decoded pixels are equivalent
- Full renderer/core pixel parity still must not be reported until Phases 7/8 validate generated pixels

**Current Status**: ✅ Mitigated and test-locked

**Current parity**:
- 120/120 golden PNG source hashes match manifests
- 120/120 re-encoded PNG byte hashes match manifests

**Mitigation**:
1. Keep `pako` pinned through `package-lock.json`
2. Keep Phase 6 golden test strict at 120/120
3. Do not replace pako with Node zlib unless the golden byte hashes still pass
4. Reserve full pixel-parity claims for Phase 7/8 renderer/core validation

**Owner**: Phase 6 export compatibility

---

### Risk 7: Legacy Visual Bundle Rewrite Fragility
**Severity**: MEDIUM  
**Likelihood**: MEDIUM

**Issue**: The current visual shell is still the recovered legacy bundle. Local serving rewrites its API URL at response time so it can talk to the SFN Ink-Suite backend.

**Impact**:
- Over-broad string replacement can break webpack runtime globals
- Deep auth routes can request `/auth/static/*` assets instead of `/static/*`
- Browser smoke tests can fail before reaching business logic

**Current Status**: ✅ Mitigated

**Mitigation**:
1. Rewrite only the API URL inside JS responses
2. Do not rewrite webpack namespace strings such as `@northshore404/inkseps`
3. Normalize deep-route asset paths before SPA fallback
4. Keep `npm run smoke:visual` as the regression test
5. Ignore only the known Chromium `compute-pressure` Permissions Policy console message; all other browser errors still fail the smoke test

**Owner**: Local visual compatibility layer

### Risk 8: Dependency Updates Break Compatibility
**Severity**: MEDIUM  
**Likelihood**: LOW (dev dependencies are stable)

**Issue**: npm packages update; breaking changes could require code changes.

**Impact**:
- Build could break after npm update
- Tests could fail due to new tooling behavior
- CI/CD pipeline could fail

**Current Status**: Using pinned versions in package-lock.json

**Mitigation**:
1. Lock dependency versions (package-lock.json tracked)
2. Periodic updates planned (not every change)
3. CI/CD catches breaking changes immediately
4. Node.js version constraint: >=20

**Resolution Path**:
- Post-Phase-11: Plan dependency update cycle
- Monitor for security updates

**Owner**: DevOps/maintenance (future)

---

### Risk 9: Build Time Increases with Package Count
**Severity**: MEDIUM  
**Likelihood**: LOW

**Issue**: As more packages are added, TypeScript compilation time increases.

**Impact**:
- Developer feedback loop slows
- CI/CD times increase
- Eventually noticeable but not blocking

**Current Status**: 10 packages compile in <1 second; not a current issue

**Mitigation**:
1. Monitor build times as work progresses
2. Use tsc -b incremental builds (already in place)
3. Consider Nx or Turbo if times exceed 10 seconds
4. Profile and optimize package dependencies if needed

**Resolution Path**:
- Post-Phase-8: Measure build times
- Phase 11+: Optimize if needed

**Owner**: DevOps (future consideration)

---

### Risk 10: ESLint Boundary Rules Too Strict
**Severity**: MEDIUM  
**Likelihood**: LOW

**Issue**: Boundary rules could prevent legitimate code sharing.

**Impact**:
- Developers frustrated by false-positive lint errors
- Temptation to work around rules (bad for architecture)
- May need to re-evaluate boundaries

**Current Status**: Boundaries enforced; no violations yet

**Mitigation**:
1. Boundaries reviewed and finalized before Phase 5
2. If violation found, re-evaluate whether boundary is correct
3. Document exceptional cases in DECISIONS.md
4. Consider shared utilities package if patterns emerge

**Resolution Path**:
- Phases 6-11: Monitor for friction
- Post-launch: Refine boundaries based on experience

**Owner**: Architecture (ongoing review)

---

## Low Risks 💚

### Risk 11: Test Coverage Gaps
**Severity**: LOW  
**Likelihood**: MEDIUM

**Issue**: Some code paths may not be tested (particularly error paths).

**Impact**:
- Bugs in error handling paths
- Runtime crashes on edge cases
- Quality issues in production

**Current Status**: 118 tests passing; auth/download visual smoke and extension harness smoke coverage good

**Mitigation**:
1. Phase 5+: Add tests for edge cases (large histograms, empty images)
2. Phase 8+: Integration testing catches many issues
3. Golden fixture testing provides validation
4. Consider code coverage metrics post-Phase-8

**Resolution Path**:
- Phases 6-8: Add edge-case tests as needed
- Phase 11: Aim for 80%+ code coverage

**Owner**: QA/testing (ongoing)

---

### Risk 12: Documentation Falls Out of Sync
**Severity**: LOW  
**Likelihood**: MEDIUM

**Issue**: Docs could become outdated as code changes.

**Impact**:
- Onboarding difficulty
- Decisions lost or confused
- Architecture misunderstood

**Current Status**: Living documentation system just established

**Mitigation**:
1. Update docs with every commit (automated via system rules)
2. CHANGELOG.md entry for every code change
3. PROJECT_STATUS.md updated weekly
4. Quarterly architecture review

**Resolution Path**:
- Maintain discipline: docs first, code follows
- Automated checks in CI (verify CHANGELOG.md updated)

**Owner**: Documentation owner (Claude) + developer discipline

---

---

### Risk 15: Legacy 6/12 Separation Planner Does Not Match [PROVEN] Stacks **[feature/coming-soon-modes discovery]**
**Severity**: HIGH  
**Likelihood**: CERTAIN (will fail first golden layer-order comparison)

**Issue**: The current `packages/algorithms/src/separation.ts` legacy planner (modes 6 and 12) is a placeholder that does not match the [PROVEN] recovered layer stacks:
- 6-color uses 5 CMYK plates (Cyan/Magenta/Yellow/Black/White) instead of WhiteBase + [Red,Yellow,Green,Cyan,Blue,Magenta] + Black + White
- 12-color uses 8 plates instead of 14
- `arc` is always 60 even for 12-color (should be 30)
- Black and White use `separate-hue` instead of `separate-black`/`separate-white`
- Smart merge is hardcoded instead of histogram-driven with zero-split removal
- "Original" plate is appended as an overlay instead of being the hidden source layer

**Impact**: Will fail the first golden `layer-order.json` comparison in Phase 8 parity validation.

**Current Status**: Intentional placeholder — Phase 8 is the scheduled rewrite on `main`. Extension modes (3/4) are unaffected (they have correct stacks).

**Mitigation**: Do not claim Phase 5 algorithms as "complete" in status docs. Rewrite during Phase 8 after golden layer-order fixtures are validated.

**Resolution Path**: Phase 8 on `main`.

**Owner**: Phase 8 parity rewrite

---

### Risk 16: Phase 5 Harness Can Be Mistaken for Product UI or Pixel Parity **[feature/coming-soon-modes]**
**Severity**: MEDIUM  
**Likelihood**: MEDIUM

**Issue**: Phase 5 now delivers a browser verification harness, not the rebuilt user-facing UI and not a golden-approved renderer/core parity milestone. The harness intentionally uses an app-layer surface and CPU plate previews for visual inspection while probing the recovered @flat-gl/core runtime for filter construction.

**Impact**:
- The branch could be misread as completing legacy UI requirements.
- Extension modes could be promoted without human-approved contact sheets and extension goldens.
- The harness could create false confidence if its CPU preview is treated as the pixel oracle.

**Current Status**: Mitigated by ADR-014 and `apps/harness`; `npm run smoke:harness` validates browser mounting, runtime hook access, fixtures, modes, threshold sliders, and filter construction. Pixel parity remains unclaimed.

**Mitigation**:
1. Keep harness under `apps/harness`, not `packages/*`.
2. Keep legacy UI work deferred until Phase 10 or a deliberate Target B reconstructed UI decision.
3. Require human approval artifacts before extension goldens are accepted: contact sheets, per-mode ZIPs, layer-order JSON, PNG hashes, screenshots, and short visual notes.
4. Keep extension goldens outside `tests/golden` until the STOP gate passes.
5. Continue displaying `twelveHueSplits` in the harness beside plates to audit histogram-driven accent selection.

**Resolution Path**: Phase 6 extension review/golden proposal after Phase 5 harness stays green.

**Owner**: feature/coming-soon-modes Phase 5/6 owner

---

## Deferred Risks (Post-Launch)

### Risk 13: Scaling to Multiple Users
**Severity**: MEDIUM (future)  
**Likelihood**: HIGH (if successful)

**Issue**: Current architecture assumes single user. Multi-user support requires auth, concurrency control, etc.

**Mitigation**: Phase 11 adds AuthApi; subsequent phases add backend

---

### Risk 14: Accessibility Compliance
**Severity**: MEDIUM (future)  
**Likelihood**: MEDIUM

**Issue**: Web UI may not meet WCAG 2.1 standards.

**Mitigation**: Phase 10 component design; Phase 11+ accessibility review

---

## Risk Summary Table

| # | Risk | Severity | Likelihood | Status | Mitigation |
|---|------|----------|------------|--------|-----------|
| 1 | Golden fixture drift | MEDIUM | MEDIUM | 24/24 captured | Regenerate only via extractor |
| 2 | No @flat-gl/core source | HIGH | CERTAIN | Adapter wrapper complete | Runtime injection/browser validation |
| 3 | Histogram accuracy unknown | MEDIUM | MEDIUM | Not validated | Validate Phase 8+ |
| 4 | WebGL complexity | HIGH | MEDIUM | Contract wrapper complete | Phase 8 pixel validation |
| 5 | Large image performance | HIGH | MEDIUM | Not tested | Profile Phase 8+ |
| 6 | PNG compressor parity regression | LOW | LOW | Mitigated | pako legacy deflate + 120/120 tests |
| 7 | Legacy visual rewrite fragility | MEDIUM | MEDIUM | Mitigated | API-only rewrite + smoke test |
| 8 | Dependency updates | MEDIUM | LOW | Mitigated | Pin versions |
| 9 | Build time creep | MEDIUM | LOW | Not yet issue | Monitor; optimize if needed |
| 10 | ESLint too strict | MEDIUM | LOW | Monitor | Review boundaries |
| 11 | Test coverage gaps | LOW | MEDIUM | Good baseline | Add edge cases |
| 12 | Docs out of sync | LOW | MEDIUM | New system | Maintain discipline |
| 15 | Legacy 6/12 planner mismatch | HIGH | CERTAIN | Deferred | Rewrite in Phase 8 parity work |
| 16 | Harness mistaken for UI/parity | MEDIUM | MEDIUM | Mitigated | ADR-014 + human approval STOP gate |

---

## Owner & Escalation

**Risk Owner**: Claude (documentation + planning)  
**Technical Owner**: Development team (each phase)  
**Escalation**: If risk materializes, immediately update CHANGELOG.md and PROJECT_STATUS.md

**Review Cadence**:
- Weekly: Check golden fixture drift and smoke-test health
- Post-Phase: Assess new risks introduced by phase
- Quarterly: Full risk review and mitigation updates

Last updated: 2026-07-03
