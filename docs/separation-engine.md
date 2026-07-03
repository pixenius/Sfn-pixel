# Separation Engine

## Effect Signatures

```ts
interface SeparateCanvasEffectOptions {
  canvas: Canvas;
  source: Layer;
  colors: 6 | 12 | number;
  smartMerge?: boolean;
  smartMergeThreshold?: number; // default observed: 2
  includeGray?: boolean;
}

interface SeparationData {
  Original: Layer;
  WhiteBase?: Layer;
  White?: Layer;
  Black?: Layer;
  Gray?: Layer | null;
  Red?: Layer;
  Orange?: Layer;
  Yellow?: Layer;
  Lime?: Layer;
  Green?: Layer;
  Mint?: Layer;
  Cyan?: Layer;
  Azure?: Layer;
  Blue?: Layer;
  Violet?: Layer;
  Magenta?: Layer;
  Rose?: Layer;
  [name: string]: Layer | null | undefined;
}

class SeparateCanvasEffect extends CanvasEffect {
  data: SeparationData;
  constructor(options: SeparateCanvasEffectOptions);
}

interface SeparateLayerEffectOptions {
  layer: Layer;
  filter: CoreFilter;
  hue?: string;
  overlayRgba?: RGBA | false;
}

class SeparateLayerEffect extends LayerEffect {
  constructor(options: SeparateLayerEffectOptions);
}

interface ToggleGraySeparationEffectOptions {
  canvas: Canvas;
  enabled?: boolean;
}

class ToggleGraySeparationEffect extends CanvasEffect {
  constructor(options: ToggleGraySeparationEffectOptions);
}
```

## Plate Colors

```ts
const OverlayColors = {
  Red: [1, 0, 0, 1],
  Orange: [1, 0.5, 0, 1],
  Yellow: [1, 1, 0, 1],
  Lime: [0.5, 1, 0, 1],
  Green: [0, 1, 0, 1],
  Mint: [0, 1, 0.5, 1],
  Cyan: [0, 1, 1, 1],
  Azure: [0, 0.5, 1, 1],
  Blue: [0, 0, 1, 1],
  Violet: [0.5, 0, 1, 1],
  Magenta: [1, 0, 1, 1],
  Rose: [1, 0, 0.5, 1],
  Black: [0, 0, 0, 1],
  Gray: [0.5, 0.5, 0.5, 1],
  White: false,
  WhiteBase: false
} satisfies Record<string, RGBA | false>;
```

## 6-Color Separation

```ts
const sixHueNames = ["Red", "Yellow", "Green", "Cyan", "Blue", "Magenta"];
const sixFilters = [
  new SeparateWhiteBaseFilter(includeGray),
  new SeparateRedFilter(60),
  new SeparateYellowFilter(60),
  new SeparateGreenFilter(60),
  new SeparateCyanFilter(60),
  new SeparateBlueFilter(60),
  new SeparateMagentaFilter(60),
  new SeparateBlackFilter(includeGray),
  new SeparateWhiteFilter()
];
const sixLayerNames = ["WhiteBase", ...sixHueNames, "Black", "White"];
```

Algorithm:

```mermaid
flowchart TD
  A[histogram = source.getHistogram] --> B[read sixHueSplits]
  B --> C[remove zero split hue filters/names]
  C --> D{includeGray}
  D -->|yes| E[insert SeparateGrayFilter and Gray before Black]
  D -->|no| F[continue]
  E --> G[clone source for each name/filter]
  F --> G
  G --> H[SeparateLayerEffect per layer]
  H --> I{smartMerge}
  I -->|yes| J[merge sparse hue plates into neighbor]
  I -->|no| K[complete separation]
  J --> K
  K --> L[source.name=Original; source.visible=false; swap source to end]
```

## 12-Color Separation

```ts
const twelveHueNames = [
  "Red", "Orange", "Yellow", "Lime", "Green", "Mint",
  "Cyan", "Azure", "Blue", "Violet", "Magenta", "Rose"
];
```

Each hue filter is constructed with `30` as the hue arc. Zero buckets from `twelveHueSplits` are removed before clone/effect creation.

## SeparateLayerEffect Behavior

```ts
function applySeparateLayerEffect(options: SeparateLayerEffectOptions): void {
  layer.applyFilters([filter]);
  if (hue) layer.name = hue;
  if (overlayRgba is RGBA) layer.filters.push(new OverlayFilter(overlayRgba));
  if (filter is SeparateWhiteBaseFilter or SeparateWhiteFilter) {
    layer.visible = false;
  } else {
    layer.blendMode = BLEND_MODE.LINEAR_BURN;
  }
}
```

## Smart Merge

```ts
function smartMergeHueSplits(names: string[], splits: number[], threshold = 2): void {
  for each split at index:
    if split > 0 && split <= threshold:
      sourceName = names[index]
      targetName = previous hue name, wrapping
      if previous missing, use next hue name, wrapping
      find source and target layers
      source.mergeInto(target, target.blendMode)
}
```

## Toggle Gray

`ToggleGraySeparationEffect` uses the first existing `SeparateCanvasEffect` and mutates its `data`.

```mermaid
flowchart TD
  A[ToggleGraySeparationEffect] --> B[get first SeparateCanvasEffect]
  B --> C{data.Gray exists?}
  C -->|yes| D[Gray.remove; data.Gray=null]
  C -->|no| E[clone Original without adding]
  E --> F[addLayerToStage before Black]
  F --> G[SeparateLayerEffect Gray]
  G --> H[data.Gray=grayLayer]
  D --> I[rebuild Black from Original texture]
  H --> I
  I --> J[SeparateLayerEffect Black with quadtone toggled]
  J --> K[update Black thumbnail]
  K --> L[rebuild WhiteBase with quadtone toggled]
  L --> M[update WhiteBase thumbnail]
```

## Histogram Contract

The engine depends on `Histogram.sixHueSplits` and `Histogram.twelveHueSplits` to decide whether a hue plate should exist.

```ts
function getHistogram(force = false): Histogram
```

Internals:

- Exports raw pixels with `mimeType: null`.
- Counts alpha-weighted white, black, gray, transparent, and per-degree hue.
- Converts counts to percentage of total pixels.
- Buckets 6 hues with windows `[-29..30]`.
- Buckets 12 hues with windows `[-14..15]`.

