# Layer Lifecycle

## Creation

Initial creation happens inside `@flat-gl/core`:

```text
canvas.open(file)
  -> creates source layer
FlatGL.applyEffect()
  -> canvas.applyEffect(SeparateCanvasEffect, options)
  -> SeparateCanvasEffect clones source layer through SeparateLayerEffect
```

Observed separation layer names:

- 6-color mode: `WhiteBase`, `Red`, `Yellow`, `Green`, `Cyan`, `Blue`, `Magenta`, `Black`, `White`.
- 12-color mode: `WhiteBase`, `Red`, `Orange`, `Yellow`, `Lime`, `Green`, `Mint`, `Cyan`, `Azure`, `Blue`, `Violet`, `Magenta`, `Rose`, `Black`, `White`.
- Optional: `Gray`.
- Source: renamed to `Original` and hidden.

Zero-count hue layers are removed/skipped based on `getHistogram().sixHueSplits` or `twelveHueSplits`.

## Modification

Layer edits are direct mutations:

- Name: `layer.name = ...`.
- Visibility: `layer.visible = !layer.visible`.
- Overlay: `layer.setFilter(OverlayFilter, [rgba])`.
- Saturation: `layer.setFilter(SaturationFilter, [[value / 100]])`.
- Levels: `layer.setFilter(LevelsFilter, [levels])`.
- Curves: `layer.setFilter(CurvesFilter, [nodes, curveLinear])`.
- Reset levels/curves: `layer.removeFilter(...)`.

Special rules:

- `Original`, `WhiteBase`, and `White` cannot be removed through the UI.
- `Original`, `WhiteBase`, and `White` cannot be merge targets in the UI.
- `Original` can still expose visibility toggle in some locked UI paths.

## Merge

`LayerMerge` calls:

```text
layer.mergeInto(selectedLayer, 100)
setCurrentLayer(selectedLayer)
```

In `@flat-gl/core`, `mergeInto`:

1. Creates a temporary application matching layer dimensions.
2. Adds target layer clone.
3. Adds source layer clone.
4. Optionally applies blend mode.
5. Renders.
6. Replaces target texture.
7. Updates target thumbnail.
8. Destroys temporary app.
9. Removes source layer.

Smart merge during separation uses histogram split thresholds and merges sparse hue layers into neighboring hue layers.

## Hidden

Two visibility concepts exist:

- Layer visibility: `layer.visible`.
- Overlay tint visibility: `OverlayFilter.enabled`.

White base and white separation layers are created invisible by `SeparateLayerEffect`. Original is also hidden after separation.

## Deleted

User removal calls `layer.remove()`.

Reset removal is more direct:

```text
canvas.layers.splice(0, canvas.layers.length - 1)
removed.forEach(layer => layer.sprite.destroy())
applyEffect()
```

This keeps the last layer, which is expected to be `Original`, and rebuilds separations.

## Rendered

Layer rendering paths:

- Main canvas: layer sprites in the primary `Canvas` stage.
- Thumbnail: `setThumbnailContainer`.
- Isolated selected layer: `cloneToSurface(previewSurfaceA)`.
- Export: `layer.render()` followed by `layer.export(...)`.

## Exported

Each layer is exported independently:

```text
layer.export({
  xPPU: 11811,
  yPPU: 11811,
  return: new Blob()
})
```

Overlay filters are disabled during export so plates are exported as actual mask/separation pixels rather than display-tinted previews.

## Layer Lifecycle Graph

```text
Source image
  -> Original layer
  -> SeparateCanvasEffect
      -> WhiteBase
      -> Hue layer(s)
      -> Optional Gray
      -> Black
      -> White
  -> UI modification
      -> setFilter/removeFilter
      -> visible toggle
      -> overlay toggle/color
      -> mergeInto
      -> remove
  -> render/preview
  -> export PNG
```

