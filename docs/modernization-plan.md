# Modernization Plan

## Goal

Rebuild the application from a clear, testable domain model while preserving the current import, separation, preview, and export behavior.

## Phase 1: Preserve and Specify

- Archive the current build and source maps.
- Obtain original source repository if possible.
- Obtain or replace `@flat-gl/core`.
- Create golden-image fixtures:
  - small RGB image
  - transparent PNG
  - grayscale image
  - high-detail artwork
  - wide and tall images
- Capture expected layer names, histograms, exported PNGs, and ZIP structure.

## Phase 2: Domain Model

Introduce explicit serializable models:

- `Project`
- `SourceImage`
- `Layer`
- `SeparationSettings`
- `ColorPlate`
- `LayerFilter`
- `ExportJob`
- `HistoryCommand`

Replace stringly typed layer rules with enums/constants.

## Phase 3: State Architecture

- Move project state into a reducer or state machine.
- Treat rendering engine objects as derived runtime resources.
- Keep user settings separately from project data.
- Add command history for undo/redo:
  - color change
  - visibility change
  - saturation/levels/curves change
  - merge
  - delete
  - reset separation

## Phase 4: Rendering Engine Boundary

Create a narrow renderer interface:

```text
openImage(file)
separate(settings)
setLayerFilter(layerId, filter)
setLayerVisibility(layerId, visible)
mergeLayers(sourceId, targetId)
renderPreview(target)
exportLayer(layerId, options)
dispose()
```

This allows either:

- retaining `@flat-gl/core` behind an adapter, or
- replacing it with PixiJS/WebGL2/WebGPU/Canvas2D implementation later.

## Phase 5: Algorithms

- Reimplement or preserve:
  - hue bucket separation
  - white/whitebase/black/gray filters
  - histogram split calculation
  - smart merge
  - overlay color conversion
  - saturation
  - levels
  - curves
  - PNG density export
- Decide explicitly whether halftoning is in scope. Current build does not implement it.

## Phase 6: UI Modernization

- Separate layout shell from editor domain.
- Build dedicated panels:
  - import settings
  - layers
  - selected layer inspector
  - preview
  - export
- Use stable layer IDs, not object references or names, for selection.
- Make download/export a clear job state with success/failure handling.

## Phase 7: Testing

- Unit-test pure color conversions and histogram logic.
- Snapshot-test project reducer transitions.
- Pixel-test separation output against golden fixtures.
- Browser-test import, edit, merge, reset, new, and export flows.
- Stress-test large images and WebGL context loss.

## Phase 8: Deployment and Security

- Disable public production source maps unless intentionally published.
- Move endpoint configuration into deployment environment variables.
- Revisit persisted auth token storage.
- Add privacy disclosure for histogram/color metadata sent during export.

## Suggested Target Architecture

```text
ui/
  routes/
  components/
  panels/
domain/
  project.ts
  layer.ts
  color.ts
  separation.ts
  history.ts
engine/
  RendererAdapter.ts
  FlatGlRenderer.ts
  exportPng.ts
services/
  authApi.ts
  exportApi.ts
state/
  projectReducer.ts
  settingsStore.ts
tests/
  fixtures/
  golden/
```

