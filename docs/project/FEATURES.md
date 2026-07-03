# Feature Tracking Matrix

All features across all phases, with status and dependencies.

---

## Core Separation Features

| Feature | Phase | Status | Depends On | Tests | Priority |
|---------|-------|--------|-----------|-------|----------|
| **Image Import** | 5 | ✅ | algorithms | 5 | HIGH |
| **Color Space Conversions** | 5 | ✅ | shared | 8 | HIGH |
| **Histogram Calculation** | 5 | ✅ | algorithms | 5 | HIGH |
| **6-Color Separation** | 5 | ✅ | algorithms | 5 | HIGH |
| **12-Color Separation** | 5 | ✅ | algorithms | 5 | HIGH |
| **Gray Separation** | 5 | ✅ | algorithms | 5 | HIGH |
| **Smart Merge** | 5 | ✅ | algorithms | 5 | HIGH |
| **PNG Export** | 6 | ⏳ | export | — | HIGH |
| **Layer Rendering** | 7 | ⏳ | renderer | — | HIGH |
| **Full Pipeline** | 8 | ⏳ | core | — | HIGH |

---

## Editing & History Features

| Feature | Phase | Status | Depends On | Tests | Priority |
|---------|-------|--------|-----------|-------|----------|
| **Undo/Redo** | 9 | ⏳ | history | — | MEDIUM |
| **Settings Persistence** | 9 | ⏳ | domain | — | MEDIUM |
| **Layer Properties** | 9 | ⏳ | domain | — | MEDIUM |
| **Batch Processing** | 12 | ⏳ | core | — | LOW |

---

## UI/UX Features

| Feature | Phase | Status | Depends On | Tests | Priority |
|---------|-------|--------|-----------|-------|----------|
| **Image Upload Panel** | 10 | ⏳ | ui | — | HIGH |
| **Layer Inspector** | 10 | ⏳ | ui | — | HIGH |
| **Preview Canvas** | 10 | ⏳ | ui | — | HIGH |
| **Export Dialog** | 10 | ⏳ | ui | — | HIGH |
| **Settings Controls** | 10 | ⏳ | ui | — | MEDIUM |
| **File Browser** | 10 | ⏳ | ui | — | MEDIUM |
| **Keyboard Shortcuts** | 10 | ⏳ | ui | — | LOW |

---

## Service Features

| Feature | Phase | Status | Depends On | Tests | Priority |
|---------|-------|--------|-----------|-------|----------|
| **Authentication** | 11 | ⏳ | services | — | MEDIUM |
| **Local Export** | 11 | ⏳ | services | — | HIGH |
| **Cloud Export** | 11 | ⏳ | services | — | MEDIUM |
| **Telemetry** | 11 | ⏳ | services | — | LOW |
| **Analytics** | 11 | ⏳ | services | — | LOW |

---

## Advanced Features (Phase 12+)

| Feature | Phase | Status | Complexity | Business Value |
|---------|-------|--------|-----------|-----------------|
| **Web Workers** | 9-12 | ⏳ | MEDIUM | Performance for large images |
| **AI Clustering** | 12 | ⏳ | HIGH | Auto ink recommendations |
| **AI Segmentation** | 12 | ⏳ | HIGH | Region selection assistance |
| **SVG Export** | 13 | ⏳ | MEDIUM | Vector output format |
| **EPS Export** | 13 | ⏳ | MEDIUM | Print-ready format |
| **PDF Export** | 13 | ⏳ | MEDIUM | Document format |
| **Path Simplification** | 13 | ⏳ | MEDIUM | Cleaner vector output |
| **Bitmap Tracing** | 13 | ⏳ | MEDIUM | Auto vectorization |
| **WebGPU Rendering** | 14 | ⏳ | HIGH | GPU acceleration alternative |
| **Tiled Processing** | 14 | ⏳ | MEDIUM | Large image support (8K+) |

---

## Feature Dependencies

```
Phase 5 (Core Math)
    ↓
Phase 6 (PNG Export) ← Can validate against golden
    ↓
Phase 7 (Renderer) ← Can validate render output
    ↓
Phase 8 (Core Engine) ← Can validate full pipeline
    ↓
Phase 9 (Undo/Redo + Domain) ← Can now save state
    ↓
Phase 10 (UI) ← User can interact
    ↓
Phase 11 (Services) ← Can deploy
    ↓
Phase 12+ (Advanced) ← Nice-to-haves
```

---

## Completion by Feature Category

### Implemented (Phase 5)
- ✅ Core color math (100%)
- ✅ Histogram calculation (100%)
- ✅ Separation planning (100%)

### Ready for Implementation (Phase 6)
- ⏳ PNG export (0%)
- ⏳ Renderer adapter (0%)
- ⏳ Full pipeline (0%)

### Deferred (Phases 9-14)
- ⏳ Undo/redo (0%)
- ⏳ UI (0%)
- ⏳ Services (0%)
- ⏳ Advanced features (0%)

---

## Success Criteria per Feature

### Image Separation
- ✅ Support 6-color mode (done)
- ✅ Support 12-color mode (done)
- ✅ Support gray separation (done)
- ✅ Support smart merge (done)
- ⏳ Validate output pixel parity (Phase 6-8)

### Export
- ⏳ PNG output byte-identical to golden (Phase 6)
- ⏳ Metadata preserved (DPI, color type)
- ⏳ Support multiple color depths (8-bit, 16-bit)

### UI
- ⏳ Match live app workflow (Phase 10)
- ⏳ Support all separation modes (Phase 10)
- ⏳ Responsive design (Phase 10)

---

## Priority Matrix

**Must-Have (High Priority - P1)**:
- Core separation (6/12 color, gray, smart-merge)
- PNG export
- Layer rendering
- Full pipeline

**Should-Have (Medium Priority - P2)**:
- Undo/redo
- Settings persistence
- Basic UI
- Authentication

**Nice-to-Have (Low Priority - P3)**:
- Web Workers
- Advanced vectorization
- Analytics
- WebGPU

---

## Feature Flags (Post-Launch)

For Phase 11+ deployment, consider feature flags for:
- AI features (Phase 12)
- Vectorization (Phase 13)
- WebGPU (Phase 14)
- Large image support (Phase 14)

Last updated: 2026-06-20 14:30
