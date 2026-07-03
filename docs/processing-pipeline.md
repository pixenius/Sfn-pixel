# Processing Pipeline

## Import

1. User chooses or drops a file on `DashboardPage`.
2. `setPageLoader(true)`.
3. `flatGl.open(files[0])`.
4. `FlatGL.open(file)` stores the file and calls `canvas.open(file)`.
5. `@flat-gl/core` uses `FileReader.readAsDataURL`.
6. `canvas.openString(...)` loads image data into a source sprite/layer.
7. `previewSurfaceA.resize(canvas.width, canvas.height)`.
8. `FlatGL.applyEffect()` applies color separation.
9. Dashboard chooses `topBottom` or `leftRight` view by image aspect ratio.
10. Route changes to `/editor`.

## Layers

Separation creates layers from the original source:

- White base.
- Hue plates.
- Optional gray.
- Black.
- White.
- Hidden original.

The layer list shown in UI is reversed from `canvas.layers`, with `WhiteBase` hidden from some UI lists.

## Color Operations

Supported layer operations:

- Overlay ink color edit through HSLA picker.
- Overlay visibility toggle.
- Layer visibility toggle.
- Saturation adjustment.
- Levels adjustment.
- Curves adjustment.
- CWB/CWBA formula display.
- Merge into another layer.
- Remove layer.
- Include/exclude gray separation after initial separation.
- Smart merge during initial separation.

## Preview

Preview modes:

- Split view:
  - selected layer preview via `LayerThumbnail`.
  - full composite preview via `Canvas`.
- Channels view:
  - layer list with inline editors.
  - full canvas preview.

Background shirt color is a CSS `backgroundColor` on the main canvas container, not part of exported pixels.

## Export

1. User clicks Download in header.
2. App warns about interlocking halftones.
3. Confirm pushes `/download`.
4. If not authenticated, redirect to `/auth/login`.
5. If no file, redirect to `/`.
6. `DownloadPage` gathers:
   - width
   - height
   - file size
   - MIME type
   - histogram of `Original`
   - overlay colors
   - app name/version/env
   - locale
7. Posts data to `/separate`.
8. On success, calls `flatGl.save()`.
9. ZIP is downloaded as `<original-name>-separation.zip`.
10. Route returns to `/editor`.

## Full Pipeline

```text
Import
  -> FileReader/DataURL
  -> @flat-gl Canvas.open
  -> Original source layer
  -> Histogram
  -> SeparateCanvasEffect
  -> Separation layers
  -> Layer edits
      -> Overlay color
      -> Saturation
      -> Levels
      -> Curves
      -> Visibility
      -> Merge/remove
  -> Preview
      -> Main canvas
      -> Preview surface
      -> Thumbnails
  -> Export gate
      -> Backend /separate metadata post
  -> Local PNG export
  -> ZIP download
```

