# Domain Model

## Project

There is no explicit `Project` class in app code. The project is represented by the singleton `FlatGL` instance:

- `file`: uploaded source file.
- `canvas`: mutable `@flat-gl/core` canvas containing layers.
- `previewSurfaceA`: mirrored surface for layer preview.
- `hues`: separation count, typically 6 or 12.
- `includeGray`: whether gray separation is included.
- `smartMerge`: threshold for merging sparse color channels.

Lifecycle:

- New project: `FlatGL.new()`.
- Import project source: `FlatGL.open(file)`.
- Reset separation: `FlatGL.reset()`.
- Export project: `FlatGL.save()`.

## Image

The imported image is a browser `File` loaded by `@flat-gl/core`:

- `FlatGL.open(file)` stores `this.file = file`.
- `canvas.open(file)` uses `FileReader.readAsDataURL`.
- Original image becomes the initial source layer.
- Original layer is renamed `Original` during separation and hidden.

## Layer

Layer is provided by `@flat-gl/core`. App-level observed properties and methods:

- `uuid`
- `name`
- `visible`
- `filters`
- `sprite`
- `thumb`
- `originalOverlayColor`
- `setFilter(FilterClass, args)`
- `removeFilter(filter)`
- `getFilterByType(FilterClass)`
- `mergeInto(selectedLayer, blendMode)`
- `remove()`
- `render()`
- `export(options)`
- `cloneToSurface(surface)`
- `setThumbnailContainer(element)`
- `unsetThumbnailContainer()`
- `getHistogram()`

Special layer names:

- `Original`
- `WhiteBase`
- `White`
- `Black`
- `Gray`
- `Red`, `Yellow`, `Green`, `Cyan`, `Blue`, `Magenta`
- 12-color mode additionally uses `Orange`, `Lime`, `Mint`, `Azure`, `Violet`, `Rose`
- `CustomColor` can be assigned after overlay color edits.

## Separation

Separation is an effect applied to the canvas:

```text
canvas.applyEffect(SeparateCanvasEffect, {
  source,
  colors,
  smartMerge,
  smartMergeThreshold,
  includeGray
})
```

The effect clones layers through `SeparateLayerEffect` and applies hue, black, white, white-base, and optional gray filters.

## Color

Color is represented primarily as normalized RGBA arrays:

```text
[r, g, b, a] where each channel is 0..1
```

UI also uses:

- HSLA for color picker interactions.
- CWB/CWBA formula via `rgbaToCwba`.
- Rounded 0..255 values for layer naming and export filenames.

## Export

Export is both local and server-mediated:

1. `/download` requires auth.
2. App posts image dimensions, bytes, mimetype, histogram, colors, app/version, and locale to `/separate`.
3. On success, `FlatGL.save()` exports each layer as PNG into a ZIP.

Layer PNG names include overlay RGB when an overlay exists:

```text
LayerName [R,G,B].png
```

PNG density is set with `xPPU: 11811`, `yPPU: 11811`.

## Settings

Settings are split between cookies, React state, and `FlatGL` properties:

- `hueRadio` cookie -> `flatGl.hues`.
- `smartMerge` cookie -> `flatGl.smartMerge`.
- `includeGray` cookie -> `flatGl.includeGray`.
- `viewMode` cookie -> editor view mode.
- `shirtColor` React state only.
- Language is handled through Metronic i18n.

## History

No undo/redo history model was found.

The only history-like behavior is browser routing and reset/new confirmation flows. Layer edits are applied directly to mutable layer objects and are not recorded as reversible commands.

