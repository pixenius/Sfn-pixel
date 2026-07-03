# Rendering Pipeline

## Rendering Technologies

### WebGL

High confidence: `@flat-gl/core` uses PixiJS-style `Application`, `renderer`, `stage`, sprites, textures, filters, and `gl.readPixels`.

Observed evidence:

- `new Application(...)`
- `renderer.plugins.extract.pixels(...)`
- WebGL `readPixels(...)`
- Filter classes with GLSL fragment shader strings.
- Layer merge creates a temporary Pixi application and renders sprites into a texture/canvas.

### Canvas2D

Canvas2D is used for extraction and resource conversion:

- `CanvasRenderTarget`.
- `context.getImageData(...)`
- `context.putImageData(...)`
- `context.drawImage(...)`
- `canvas.toDataURL(...)`

### OffscreenCanvas

The vendor bundle checks `self.OffscreenCanvas` in its canvas resource support path. The app does not explicitly instantiate `OffscreenCanvas`.

### GPU Libraries

The rendering and image-filter stack appears to be PixiJS bundled into `@flat-gl/core`. No direct app imports of PixiJS are present.

## Surface Model

`FlatGL` initializes:

```text
canvas = new Canvas({ scaleAndPan: true })
previewSurfaceA = new Surface({ scaleAndPan: true })
previewSurfaceA.mirrorSurface(canvas)
```

The primary canvas renders the full preview/editor view. `previewSurfaceA` is used for selected layer preview in split view or dialogs.

## Main Preview Rendering

1. `EditorPage` renders `Canvas` component.
2. `Canvas.componentDidMount()` calls `flatGl.canvas.setContainer(ref.current)`.
3. `@flat-gl/core` appends its canvas element to the container.
4. `setContainer()` installs resize handling and calls `refreshViewportSize().fitScaleToViewport()`.
5. View transforms are mirrored to any mirrored surfaces.

## Layer Thumbnail Rendering

`LayerThumbnail` has two modes:

- Thumbnail mode: `layer.setThumbnailContainer(div)`.
- Preview surface mode:
  - Optionally clears mirrored surfaces when `mirror={false}`.
  - Calls `layer.cloneToSurface(flatGl.previewSurfaceA)`.
  - Copies `layer.filters` onto preview stage child.
  - Calls `previewSurfaceA.setContainer(div)`.
  - On cleanup, restores mirroring and unsets container.

## Filter Rendering

Filters are attached to layers:

- `OverlayFilter`
- `SaturationFilter`
- `LevelsFilter`
- `CurvesFilter`
- separation filters such as red/yellow/black/white filters

App code mutates filters through `layer.setFilter(...)`, `layer.removeFilter(...)`, and `filter.enabled`.

`LayerColor` temporarily disables overlay filters for export and toggling.

## Export Rendering

`FlatGL.save()` iterates `canvas.layers`:

1. Finds `OverlayFilter`.
2. Disables overlay filter so exported separation plate is not tinted.
3. Calls `layer.render()`.
4. Calls `layer.export({ xPPU: 11811, yPPU: 11811, return: new Blob() })`.
5. Adds PNG blob to JSZip.
6. Re-enables overlay filter.
7. Generates a ZIP and downloads it.
8. Calls `canvas.fitScaleToViewport()` after a timeout.

`@flat-gl/core` export uses renderer pixel extraction and a PNG encoder that writes `IHDR`, `pHYs`, `IDAT`, and `IEND` chunks.

## Rendering Graph

```text
Uploaded File
  -> FlatGL.canvas.open(file)
  -> Source Layer
  -> SeparateCanvasEffect
  -> Separation Layers with filters and blend modes
  -> Canvas Surface / Pixi stage
  -> Browser WebGL canvas

Selected Layer
  -> LayerThumbnail
  -> cloneToSurface(previewSurfaceA)
  -> previewSurfaceA stage
  -> Browser WebGL canvas in thumbnail/dialog container

Export
  -> layer.render()
  -> renderer.plugins.extract.pixels(stage/sprite)
  -> PNG encoder
  -> Blob
  -> JSZip
  -> file-saver
```

