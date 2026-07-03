# Performance Optimization Notes

Current performance characteristics and optimization opportunities.

---

## Current Performance (Phase 5)

### Build Performance
- **Total build time**: <1 second (tsc -b)
- **Clean build time**: ~2 seconds
- **Test execution**: <600ms (24 tests)
- **Lint check**: ~1-2 seconds

**Assessment**: ✅ Excellent. Incremental builds are fast.

### Runtime Performance
- **Histogram calculation**: O(n) where n = pixel count
  - 1000×1000 image (~4M pixels): <100ms estimated
  - 4000×4000 image (~16M pixels): <400ms estimated

- **Separation planning**: O(1)
  - Time: <1ms (always generates fixed plate set)

- **Color conversion**: O(1)
  - Single conversion: <1μs
  - 1000 conversions: <1ms

**Assessment**: ✅ Good. Core algorithms are fast.

---

## Memory Usage (Estimated)

| Operation | Image Size | Memory |
|-----------|-----------|--------|
| RGBA pixels | 1000×1000 | ~4MB |
| Histogram | Any | <1MB (Float32Array 360) |
| Separated layers | 1000×1000 | ~28MB (7 layers × 4MB) |
| PNG encoding | 1000×1000 | ~10MB (compressed) |

**Assessment**: ✅ Reasonable for browser environment.

---

## Bottlenecks (Predicted)

### Phase 6 - PNG Encoding
**Concern**: Deflate compression is CPU-bound

**Mitigation**:
- Use Node.js built-in zlib (optimized C++)
- Browser: Consider CompressionStream API (modern browsers)
- Avoid JavaScript deflate (slow)

**Estimated Impact**: ~100-500ms for 4K images

### Phase 7 - WebGL Rendering
**Concern**: GPU texture uploads + rendering

**Mitigation**:
- Use @flat-gl/core (already optimized)
- Batch operations where possible
- Monitor VRAM usage for large images

**Estimated Impact**: Depends on GPU; typically <100ms

### Phase 8 - Full Pipeline
**Concern**: Memory pressure with large images

**Current**: No tiling or downsampling

**Mitigation** (Phase 14+):
- Tile large images (8K+)
- Downsample for preview
- Stream-process layers

---

## Opportunities (Planned)

### Short-term (Phases 6-8)

1. **Profile Real Execution**
   - Measure histogram with 2K/4K images
   - Measure PNG encoding time
   - Identify actual bottlenecks

2. **PNG Encoding Optimization**
   - Use binary.js or msgpack for chunk writing (faster than JSON)
   - Consider streaming PNG writes
   - Test compression levels (deflate is configurable)

3. **Memory-Efficient Rendering**
   - Render to screen-sized canvas, not full resolution
   - Use WebGL half-float textures for preview

### Medium-term (Phases 9-11)

4. **Web Workers for Background Processing**
   - Move histogram calculation to worker
   - Move PNG encoding to worker
   - Keep UI responsive for large images

5. **Caching Strategy**
   - Cache histograms per image + settings
   - Cache separated layers (don't re-render if settings unchanged)
   - Clear on image change

6. **Lazy Evaluation**
   - Don't compute all separations until needed
   - Render preview at lower quality
   - Full quality only on export

### Long-term (Phases 12-14)

7. **WebGPU (Future)**
   - Replace WebGL with WebGPU for compute (histogram, curves)
   - Parallel processing on GPU
   - Potential 10-100x speedup for large images

8. **Tiling Strategy (8K+ images)**
   - Process image in tiles (256×256 or 512×512)
   - Stream results back to canvas
   - Requires architectural changes

9. **Vectorization Acceleration**
   - Use Canvas API or native SVG rendering
   - Avoid CPU-based path simplification

---

## Benchmarking Plan

### Phase 6 Benchmarks
```
PNG encoding performance:
- 100×100: target <10ms
- 1000×1000: target <100ms
- 4000×4000: target <1000ms (1 second)
```

### Phase 8 Benchmarks
```
Full pipeline performance:
- 100×100: target <50ms
- 1000×1000: target <500ms
- 4000×4000: target <5000ms (5 seconds)
```

### Phase 10+ Benchmarks
```
UI responsiveness:
- Image upload: <100ms
- Settings change: <200ms (preview update)
- Export: <5000ms with UI active
```

---

## Monitoring (Phase 11+)

Recommended metrics to track:
- Build time (must stay <5 seconds)
- Test time (must stay <10 seconds)
- First-time user load (must stay <3 seconds)
- Image processing time by size
- Memory usage at peak
- Browser paint/composite time

Tools:
- `performance.now()` for timing
- DevTools profiler for memory
- Chrome Lighthouse for UX metrics
- Custom timing dashboard

---

## Known Limitations

1. **No parallel processing** (Pre-Phase 9)
   - Single-threaded JS limits throughput
   - Workers added in Phase 9

2. **No caching** (Pre-Phase 10)
   - Every operation recomputed
   - Caching added in Phase 11+

3. **No progressive rendering** (Pre-Phase 10)
   - Full result computed before display
   - Streaming/progressive added in Phase 12+

4. **Fixed resolution** (Pre-Phase 14)
   - No tiling for 8K+ images
   - Tiling added if demand justifies

---

## Optimization Priorities

| Priority | Optimization | Phase | Impact |
|----------|-------------|-------|--------|
| HIGH | Profile Phase 6 bottlenecks | 6 | Identify real issues |
| HIGH | Web Workers for histogram/export | 9 | Keep UI responsive |
| MEDIUM | Cache strategy | 11 | Reduce recomputation |
| MEDIUM | WebGPU investigation | 12+ | GPU acceleration |
| LOW | Tiling for 8K+ | 14+ | Support extra-large images |

---

## Performance Regression Prevention

- **CI benchmarks**: Add baseline measurements post-Phase-6
- **Performance tests**: Alert if build/test time doubles
- **Code review**: Watch for algorithmic complexity changes
- **Quarterly review**: Measure real user performance metrics

---

## Resources

- [Web Performance APIs](https://developer.mozilla.org/en-US/docs/Web/API/Performance)
- [DevTools Performance Profiler](https://developer.chrome.com/docs/devtools/performance/)
- [Node.js Profiling](https://nodejs.org/en/docs/guides/simple-profiling/)
- [WebGPU Spec](https://gpuweb.github.io/gpuweb/)
- [Web Workers API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)

Last updated: 2026-06-20 14:30
