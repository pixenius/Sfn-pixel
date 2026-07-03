# Core Call Graphs

## Import

```mermaid
flowchart TD
  A[FlatGL.open File] --> B[Canvas.open File]
  B --> C[Canvas.openFile]
  C --> D[FileReader.readAsDataURL]
  D --> E[Canvas.openString dataUrl]
  E --> F[PIXI.Loader]
  F --> G[PIXI.Sprite texture]
  G --> H[Canvas.openSprite]
  H --> I[Canvas.clear if layers exist]
  H --> J[Surface.resize sprite.width/sprite.height]
  J --> K[Canvas.addLayer sprite]
  K --> L[Layer constructor]
  L --> M[Canvas.addLayerToStage]
  M --> N[emit layer.added/layers.updated]
  H --> O[emit canvas.opened]
```

## Separation

```mermaid
flowchart TD
  A[Canvas.applyEffect SeparateCanvasEffect] --> B[new SeparateCanvasEffect]
  B --> C[source.getHistogram]
  C --> D[layer.export mimeType null]
  D --> E[renderer.extract.pixels]
  E --> F[build histogram/splits]
  B --> G{colors === 12}
  G -->|yes| H[build 12 hue filter/name arrays]
  G -->|no| I[build 6 hue filter/name arrays]
  H --> J[drop zero histogram hue buckets]
  I --> J
  J --> K[optional insert Gray before Black]
  K --> L[source.clone per output]
  L --> M[SeparateLayerEffect]
  M --> N[layer.applyFilters separation filter]
  M --> O[set layer name / overlay / blend / visibility]
  O --> P[optional smartMerge sparse hue layers]
  P --> Q[rename source Original, hide source, swap to end]
  Q --> R[effects.push, emit canvas.effect.applied]
```

## Layer Filter Baking

```mermaid
flowchart TD
  A[Layer.applyFilters filters] --> B[store disabled filters]
  B --> C[layer.filters = selected filters]
  C --> D[force visible true]
  D --> E[new RenderTexture]
  E --> F[parent.setTransform identity]
  F --> G[baseTexture alpha PREMULTIPLY]
  G --> H[parent.renderer.render sprite to texture]
  H --> I[baseTexture alpha NO_PREMULTIPLIED]
  I --> J[replace sprite.texture]
  J --> K[destroy old texture]
  K --> L[parent.setRendererTransform]
  L --> M[restore unbaked filters and visibility]
```

## Merge

```mermaid
flowchart TD
  A[sourceLayer.mergeInto targetLayer] --> B[new PIXI.Application temp]
  B --> C[target.cloneToSprite true]
  C --> D[temp.stage.add target clone]
  D --> E[source.cloneToSprite true]
  E --> F[temp.stage.add source clone]
  F --> G[optional source clone blendMode]
  G --> H[temp.render]
  H --> I[target.setTexture temp.view]
  I --> J[target.updateThumbnail]
  J --> K[temp.destroy]
  K --> L[source.remove]
  L --> M[return target]
```

## Export

```mermaid
flowchart TD
  A[Layer.export options] --> B[merge DefaultImageExportOptions]
  B --> C[force visible true if hidden]
  C --> D[parent.resize export dimensions]
  D --> E[parent.setTransform identity]
  E --> F[baseTexture alpha NO_PREMULTIPLIED]
  F --> G[renderer.extract.pixels sprite]
  G --> H[baseTexture alpha PREMULTIPLY]
  H --> I[parent.resize original dimensions]
  I --> J[restore visibility]
  J --> K{mimeType === null}
  K -->|yes| L[return raw RGBA Uint8Array]
  K -->|no| M[PNG encoder]
  M --> N{return Blob?}
  N -->|yes| O[Blob image/png]
  N -->|no| P[Uint8Array PNG]
```

## Surface Viewport

```mermaid
flowchart TD
  A[Surface.setContainer] --> B[append renderer view]
  B --> C[window resize listener]
  C --> D[refreshViewportSize]
  D --> E[renderer.resize container size]
  E --> F[fitScaleToViewport]
  F --> G[setScale]
  G --> H[setRendererTransform]
  H --> I[setTransform primary stage]
  H --> J[propagate transform to mirrored surfaces]
```

