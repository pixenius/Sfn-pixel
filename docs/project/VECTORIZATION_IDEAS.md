# Vectorization Ideas

Future opportunities for vector output formats in SFN Ink-Suite.

---

## Strategic Opportunity

Vectorization converts raster separation output (PNG) into vector formats (SVG, EPS, PDF).

**Benefits**:
- Scalable output (no pixelation at print sizes)
- Smaller file sizes (compression-friendly)
- Editable in design software (Adobe, Corel, etc.)
- Print-ready (supports spot colors)

**Phase**: 13+ (Post-launch, nice-to-have)

---

## Idea 1: SVG Export

**Business Value**: HIGH  
**Complexity**: MEDIUM  
**Research Status**: Standard format, well-documented

### Problem
Users want vector output for web/screen use. PNG is raster; doesn't scale cleanly.

### Solution
Export separated layers as SVG:
- Each layer as separate SVG group
- Paths instead of pixels
- Spot color support via `<defs>`

### Implementation

**Approach 1: Bitmap Tracing** (Simple)
- Use potrace or similar library
- Convert PNG to SVG paths
- Best for high-contrast inks

**Approach 2: Smart Conversion** (Better)
- Detect plate regions
- Generate paths from regions
- Cleaner output than tracing

**Approach 3: Hybrid** (Best)
- Region detection for primary areas
- Fallback to tracing for details

### Technical Details

```svg
<svg viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <color id="red" value="rgb(255,0,0)"/>
  </defs>
  <g id="RedPlate">
    <path d="M 100 100 L 200 100 L 200 200 Z" fill="url(#red)"/>
  </g>
</svg>
```

### Estimated Effort
- Simple tracing: 1-2 weeks
- Smart region detection: 2-3 weeks
- Full implementation: 3-4 weeks

### Dependencies
- potrace library (lightweight)
- SVG DOM construction
- Spot color support

---

## Idea 2: EPS Export

**Business Value**: MEDIUM  
**Complexity**: MEDIUM  
**Research Status**: Older format, well-supported

### Problem
Print professionals prefer EPS (Encapsulated PostScript) for traditional print workflows.

### Solution
Export to EPS format:
- Spot colors (named inks like "PANTONE 185")
- CMYK separations
- Resolution-independent

### Implementation

**Approach**: PostScript generation
- Build EPS from scratch (textual format)
- Define spot colors in prologue
- Emit path data in PostScript syntax

### Technical Details

```postscript
%!PS-Adobe-3.0 EPSF-3.0
%%BoundingBox: 0 0 1000 1000
/Red { 1 0 0 setrgbcolor } def
/RedPlate {
  Red
  100 100 moveto
  200 100 lineto
  200 200 lineto
  closepath
  fill
} def
RedPlate
showpage
%%EOF
```

### Estimated Effort
- Basic EPS: 2-3 weeks
- With spot colors: 3-4 weeks

### Dependencies
- PostScript knowledge
- Spot color database (PANTONE, etc.)

---

## Idea 3: PDF Vector Export

**Business Value**: HIGH  
**Complexity**: MEDIUM  
**Research Status**: Complex but well-documented

### Problem
PDF is the industry standard for print. Designers expect PDF output.

### Solution
Export to PDF with:
- Multiple pages (one per separation)
- Spot color definitions
- Print-ready settings (bleed, marks, etc.)

### Implementation

**Approach 1: Use PDF Library** (Simple)
- jsPDF or PDFKit
- Add vector content via native API
- Best for MVP

**Approach 2: Generate Raw PDF** (Complex)
- Low-level PDF construction
- Full control over output
- More work, more flexibility

### Technical Details

PDF has streams with operators:
```
BT /F1 12 Tf 50 50 Td (Hello) Tj ET
1 0 0 rg 100 100 100 100 re f
```

### Estimated Effort
- With library: 1-2 weeks
- From scratch: 3-4 weeks

### Dependencies
- PDF library (jsPDF recommended)
- Spot color management
- Print settings support

---

## Idea 4: Path Simplification

**Business Value**: MEDIUM  
**Complexity**: MEDIUM  
**Research Status**: Algorithm exists (RDP)

### Problem
Traced/converted paths may have too many points, creating large files.

### Solution
Simplify paths using Ramer-Douglas-Peucker (RDP) algorithm:
- Reduce point count
- Maintain visual shape
- Smaller file size

### Implementation

```typescript
function simplifyPath(points: Point[], tolerance: number): Point[] {
  // RDP algorithm implementation
  // Recursively remove points within tolerance
  // Returns simplified point array
}
```

### Algorithm Complexity
- Time: O(n log n) average, O(n²) worst
- Space: O(n)
- Tolerance parameter: user-adjustable

### Estimated Effort
- Basic RDP: 1-2 days
- Optimized version: 1 week

### Dependencies
- Math library (for distance calculations)
- No external libraries required

---

## Idea 5: Bitmap Tracing Library

**Business Value**: MEDIUM  
**Complexity**: HIGH  
**Research Status**: Existing libraries (potrace, autotrace)

### Problem
Converting raster to vector requires a tracing algorithm. Most existing libraries are C++.

### Solution
Options:
1. **Use Existing**: potrace (via WASM or native binding)
2. **Port Existing**: Reimplement potrace in JavaScript/TypeScript
3. **Build Simple**: Simple flood-fill based tracer

### Implementation

**Option 1 (Recommended): Use potrace**
- JavaScript binding for potrace
- WASM (WebAssembly) for speed
- Proven algorithm

**Option 2: JavaScript Tracer**
- Direct SVG output
- Simple edge detection
- Faster startup

### Estimated Effort
- Option 1: 2-3 weeks (including WASM setup)
- Option 2: 3-4 weeks (building from scratch)

### Known Issues
- Color separation (keeping colors separate)
- Hole detection (donuts in paths)
- Performance on large images

---

## Idea 6: Region Extraction (Smart Vectorization)

**Business Value**: HIGH  
**Complexity**: HIGH  
**Research Status**: Concept, requires AI/ML

### Problem
Bitmap tracing is dumb - it traces every pixel boundary. Smart vectorization would:
- Detect intended regions
- Generate smooth boundaries
- Preserve artistic intent

### Solution
Use computer vision to:
- Segment image by color/intensity
- Generate smooth contours
- Combine adjacent similar regions
- Output clean paths

### Implementation

**Approach 1: OpenCV-based**
- Contour detection
- Morphological operations
- Contour approximation

**Approach 2: ML-based**
- Segment Anything Model (SAM)
- Region-based segmentation
- Post-process contours

### Estimated Effort
- OpenCV approach: 2-3 weeks
- ML approach: 3-4 weeks

### Dependencies
- OpenCV.js or similar
- SAM model (if ML-based)

---

## Deployment Plan

### Phase 13 MVP (Weeks 1-4)
- [ ] SVG export with basic tracing
- [ ] Documentation + examples
- [ ] User testing

### Phase 13+ Iteration (Weeks 5-8)
- [ ] EPS export (spot colors)
- [ ] PDF export (print-ready)
- [ ] Path simplification

### Phase 14+ Advanced (Future)
- [ ] Smart region extraction
- [ ] Batch vectorization
- [ ] Quality optimization

---

## Format Comparison

| Format | Use Case | Complexity | File Size | Editability |
|--------|----------|-----------|-----------|-------------|
| PNG | Screen/web (current) | Low | Large | None |
| SVG | Web/scalable | Medium | Small | Easy |
| EPS | Print/legacy | Medium | Medium | Medium |
| PDF | Print/universal | Medium | Medium | Hard |
| AI/PSD | Professional edit | High | Large | Easy |

---

## Technical Requirements

### Vector Output Needs
1. **Spot Colors**: Name and define inks
2. **Registration Marks**: For print alignment
3. **Bleed/Trim**: Print industry standards
4. **Color Mode**: CMYK for print, RGB for screen
5. **Units**: Inches/mm for print, pixels for screen

### Quality Standards
- Path accuracy: ±1 pixel tolerance
- File size: <50% of PNG size (target)
- Editability: Open in major design software
- Performance: <5 seconds for 4K image

---

## Known Challenges

1. **Color Accuracy**
   - Screen CMYK ≠ Print CMYK
   - Solution: ICC color profiles

2. **Path Quality**
   - Tracing artifacts (staircase edges)
   - Solution: Path smoothing + simplification

3. **Performance**
   - Large images with many regions
   - Solution: Regional processing, optimization

4. **User Control**
   - One tracing level ≠ all images
   - Solution: User-adjustable parameters

---

## Research Priorities

### High Priority (Do First)
- [ ] Evaluate potrace bindings
- [ ] Benchmark tracing performance
- [ ] User survey on vector needs

### Medium Priority (Do Second)
- [ ] Prototype SVG export
- [ ] Test output quality
- [ ] Design UI for options

### Low Priority (Do Later)
- [ ] EPS/PDF formats
- [ ] Smart region extraction
- [ ] Batch processing

---

## Success Metrics

| Feature | Metric | Target |
|---------|--------|--------|
| SVG Export | Adoption | >30% of sessions |
| Path Quality | Accuracy | ±1 pixel |
| File Size | Compression | <50% of PNG |
| Performance | Speed | <5 sec for 4K |
| User Rating | Satisfaction | >4/5 stars |

---

## Conclusion

Vectorization is a valuable feature that can significantly expand SFN Ink-Suite's capabilities. Start with SVG (lowest complexity) and iterate based on user feedback. Smart region extraction (Phase 14+) would be the ultimate goal but requires significant research first.

Last updated: 2026-06-20 14:30
