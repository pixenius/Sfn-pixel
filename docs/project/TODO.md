# Active Tasks - TODO

Current work in progress and immediate next steps.

---

## Phase 6 (PNG Encoder) - Next Up

### Core Implementation
- [ ] Implement IHDR chunk (image header: width, height, bit depth, color type)
- [ ] Implement IDAT chunk (deflate-compressed pixel data)
- [ ] Implement pHYs chunk (physical dimensions / DPI metadata)
- [ ] Implement IEND chunk (end marker)
- [ ] Scanline encoding (grayscale+alpha and RGBA formats)
- [ ] Deflate compression using Node.js zlib

### Validation
- [ ] Test PNG output produces sha256 hashes matching golden/png-hashes.json
- [ ] Validate all 17 golden fixture combinations
- [ ] Byte-level hash comparison (no tolerance)

### Tests
- [ ] PNG round-trip: encode → hash matches golden
- [ ] Metadata validation (IHDR values correct)
- [ ] Scanline packing (pixel data integrity)

**Estimated Effort**: 2-3 days  
**Blocker**: None (all dependencies ready)

---

## Phase 4B Completion (Optional)

### Missing Fixtures
- [ ] Complete remaining 7/24 golden fixture combinations
  - wide.png: all 4 settings
  - transparent.png: 12c-gray-merge
  - Some artwork/grayscale combinations
- [ ] Handle browser crash recovery in Playwright harness

### Histogram Capture
- [ ] Implement real histogram capture from live app (not placeholder zeros)
- [ ] Extract actual color distribution data
- [ ] Validate against Phase 5 histogram calculator

**Estimated Effort**: 1-2 days  
**Blocker**: Browser resource management (crashes on wide.png)  
**Priority**: Low (71% sufficient for Phase 6; can complete later)

---

## Phase 5 Validation

### Cross-Validation
- [ ] Compare our histogram outputs to live app via Phase 4B golden data
- [ ] Validate separation planner plate names match live app output
- [ ] Verify color conversions are bidirectionally correct

**Status**: All tests passing; validation ready once Phase 4B histogram capture works

---

## Ongoing Documentation

### Living Documentation Maintenance
- [ ] Update PROJECT_STATUS.md after each phase
- [ ] Update CHANGELOG.md for every code change
- [ ] Track work sessions in DAILY_LOG.md
- [ ] Keep ROADMAP.md in sync with actual progress

**Frequency**: End of each work session

---

## Known Issues to Address

### Phase 4B - Fixture Extraction
- Browser crashes after ~17 fixtures (resource exhaustion?)
- Solution: Restart browser between batches or increase memory limits

### Type Safety - Histogram Tuple Indexing
- Float32Array and typed tuples require safe access patterns
- ✅ Fixed in Phase 5 implementation

### Path Resolution - Fixture Extractor
- ✅ Fixed: Changed from `../../tests/fixtures` to `../../../tests/fixtures`

---

## Post-Phase-11 Roadmap

### Phase 12 - AI Integration (Future)
- [ ] AI-assisted region segmentation
- [ ] AI color clustering suggestions
- [ ] AI automatic ink recommendations

### Phase 13 - Vectorization (Future)
- [ ] SVG export
- [ ] EPS export
- [ ] PDF vector export
- [ ] Bitmap tracing

### Phase 14 - Optimization (Future)
- [ ] WebGPU support
- [ ] Performance profiling for large images
- [ ] Caching strategies

---

## Process Checklist for Each Phase

When starting a new phase:
- [ ] Read ROADMAP.md for phase-specific exit criteria
- [ ] Review DECISIONS.md for architectural constraints
- [ ] Check PROJECT_STATUS.md for current blockers
- [ ] Review RISKS.md for known issues
- [ ] Start DAILY_LOG.md entry

When completing a phase:
- [ ] All tests passing
- [ ] All lint rules passing
- [ ] Update PROJECT_STATUS.md with new completion percentage
- [ ] Add CHANGELOG.md entry with all files modified
- [ ] Update DAILY_LOG.md with summary

---

## Reference

- **Current Phase**: Phase 5 (COMPLETE), Phase 6 (NEXT)
- **Current Milestone**: M1 (COMPLETE), M2 (NEXT)
- **Overall Progress**: 42% (10 packages)
- **Build Status**: ✅ PASS (0 errors)
- **Test Status**: ✅ PASS (24/24)
- **Lint Status**: ✅ PASS (0 errors)

Last updated: 2026-06-20 14:30
