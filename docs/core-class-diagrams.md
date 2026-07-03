# Core Class Diagrams

## Inheritance

```mermaid
classDiagram
  class Surface
  class Canvas
  class Layer
  class CanvasEffect
  class LayerEffect
  class PixiFilter
  class OverlayFilter
  class SaturationFilter
  class CurvesFilter
  class LevelsFilter
  class SeparateCanvasEffect
  class ToggleGraySeparationEffect
  class SeparateLayerEffect

  Surface <|-- Canvas
  CanvasEffect <|-- SeparateCanvasEffect
  CanvasEffect <|-- ToggleGraySeparationEffect
  LayerEffect <|-- SeparateLayerEffect
  PixiFilter <|-- OverlayFilter
  PixiFilter <|-- SaturationFilter
  PixiFilter <|-- CurvesFilter
  PixiFilter <|-- LevelsFilter
```

## Ownership

```mermaid
classDiagram
  class Canvas {
    +Layer[] layers
    +CanvasEffect[] effects
    +CoreListener[] listeners
    +addLayer()
    +applyEffect()
    +open()
    +export()
  }

  class Surface {
    +PIXI.Application app
    +viewport
    +mirroredSurfaces
    +setContainer()
    +fitScaleToViewport()
  }

  class Layer {
    +Canvas parent
    +PIXI.Sprite sprite
    +PIXI.Filter[] filters
    +HTMLCanvasElement thumbnail
    +setFilter()
    +applyFilters()
    +mergeInto()
    +export()
  }

  Canvas --|> Surface
  Canvas "1" o-- "*" Layer
  Canvas "1" o-- "*" CanvasEffect
  Layer "1" o-- "*" PixiFilter
  Surface "1" o-- "1" PIXI_Application
```

## Separation Classes

```mermaid
classDiagram
  class SeparateCanvasEffect {
    +data: SeparationData
    +constructor(options)
  }

  class SeparateLayerEffect {
    +layer: Layer
    +constructor(options)
  }

  class SeparationFilter {
    +quadtone: boolean
  }

  class SeparateRedFilter
  class SeparateOrangeFilter
  class SeparateYellowFilter
  class SeparateLimeFilter
  class SeparateGreenFilter
  class SeparateMintFilter
  class SeparateCyanFilter
  class SeparateAzureFilter
  class SeparateBlueFilter
  class SeparateVioletFilter
  class SeparateMagentaFilter
  class SeparateRoseFilter
  class SeparateBlackFilter
  class SeparateGrayFilter
  class SeparateWhiteFilter
  class SeparateWhiteBaseFilter

  SeparateCanvasEffect --> SeparateLayerEffect
  SeparateLayerEffect --> SeparationFilter
  SeparationFilter <|-- SeparateRedFilter
  SeparationFilter <|-- SeparateOrangeFilter
  SeparationFilter <|-- SeparateYellowFilter
  SeparationFilter <|-- SeparateLimeFilter
  SeparationFilter <|-- SeparateGreenFilter
  SeparationFilter <|-- SeparateMintFilter
  SeparationFilter <|-- SeparateCyanFilter
  SeparationFilter <|-- SeparateAzureFilter
  SeparationFilter <|-- SeparateBlueFilter
  SeparationFilter <|-- SeparateVioletFilter
  SeparationFilter <|-- SeparateMagentaFilter
  SeparationFilter <|-- SeparateRoseFilter
  SeparationFilter <|-- SeparateBlackFilter
  SeparationFilter <|-- SeparateGrayFilter
  SeparationFilter <|-- SeparateWhiteFilter
  SeparationFilter <|-- SeparateWhiteBaseFilter
```

## Replacement Package Diagram

```mermaid
flowchart LR
  shared[packages/shared]
  algorithms[packages/algorithms]
  renderer[packages/renderer]
  exportpkg[packages/export]
  core[packages/core]

  shared --> algorithms
  shared --> renderer
  shared --> exportpkg
  algorithms --> core
  renderer --> core
  exportpkg --> core
  core --> app[Application UI]
```

