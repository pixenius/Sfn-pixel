# Filter System

## Filter Contract

All recovered filters extend the Pixi `Filter` class and are backed by GLSL fragment shaders.

```ts
interface CoreFilter extends PIXI.Filter {
  enabled: boolean;
  uniforms: Record<string, unknown>;
  blendMode?: number;
}
```

Layer operations:

```ts
interface LayerFilterAPI {
  addFilter<T extends CoreFilter>(FilterCtor: new (...args: any[]) => T, args?: any[]): T;
  removeFilter(filter: CoreFilter): this;
  replaceFilter(oldFilter: CoreFilter, newFilter: CoreFilter): this;
  setFilter<T extends CoreFilter>(FilterCtor: new (...args: any[]) => T, args?: any[]): T[];
  getFilterByType<T extends CoreFilter>(FilterCtor: new (...args: any[]) => T): T[];
  applyFilters(filters?: CoreFilter[]): this;
  enableFilters(filters?: CoreFilter[]): this;
  disableFilters(filters?: CoreFilter[]): this;
}
```

`setFilter` replaces every existing instance of a filter type; if none exist, it adds one to the front of the layer filter list.

## Display Filters

```ts
class OverlayFilter extends PIXI.Filter {
  constructor(rgba?: RGBA); // default [1, 1, 1, 1]
  get rgba(): RGBA;
  set rgba(value: RGBA);
}

class SaturationFilter extends PIXI.Filter {
  constructor(args?: [saturation: number]); // default [0]
  get saturation(): number;
  set saturation(value: number);
}

class LevelsFilter extends PIXI.Filter {
  constructor(levels?: [minInput: number, gamma: number, maxInput: number, minOutput: number, maxOutput: number]);
  get levels(): number[];
  set levels(value: number[]);
}

class CurvesFilter extends PIXI.Filter {
  nodes: Point[];
  linearInterpolated: boolean;
  constructor(nodes?: Point[], linearInterpolated?: boolean);
  splineInterpolate(nodes: Point[]): number[]; // 256 entries
  linearInterpolate(nodes: Point[]): number[]; // 256 entries
  get map(): number[];
  set map(value: number[]);
}

type Point = [x: number, y: number];
```

## Separation Filters

Hue filters share a constructor shape:

```ts
type HueArc = 30 | 60 | number;

class SeparateRedFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateOrangeFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateYellowFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateLimeFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateGreenFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateMintFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateCyanFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateAzureFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateBlueFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateVioletFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateMagentaFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
class SeparateRoseFilter extends PIXI.Filter { constructor(hueArc?: HueArc, quadtone?: boolean); quadtone: boolean; }
```

Black/gray/white filters use a quadtone flag:

```ts
class SeparateBlackFilter extends PIXI.Filter { constructor(quadtone?: boolean); quadtone: boolean; }
class SeparateGrayFilter extends PIXI.Filter { constructor(quadtone?: boolean); quadtone: boolean; }
class SeparateWhiteFilter extends PIXI.Filter { constructor(quadtone?: boolean); quadtone: boolean; }
class SeparateWhiteBaseFilter extends PIXI.Filter { constructor(quadtone?: boolean); quadtone: boolean; }
```

Recovered shader-level responsibilities:

- Hue filters isolate color ranges around named hue centers.
- `SeparateBlackFilter` derives black plate from channel maxima; quadtone mode excludes gray differently.
- `SeparateGrayFilter` derives a gray plate from min channel and inverse max channel.
- `SeparateWhiteFilter` inverts/desaturates and applies divide-like white behavior.
- `SeparateWhiteBaseFilter` derives white base as inverse black behavior.

## Filter Baking

```ts
function applyFilters(layer: Layer, filters = layer.filters): Layer
```

Side effects:

- Temporarily sets `layer.filters` to the selected filters.
- Forces the layer visible.
- Renders into a new nearest-neighbor `RenderTexture`.
- Replaces `sprite.texture`.
- Destroys the old texture.
- Restores non-baked filters and original visibility.

## Blend Mode

```ts
const BLEND_MODE = {
  LINEAR_BURN: 100
} as const;
```

`Layer.blendMode = BLEND_MODE.LINEAR_BURN` injects a Pixi blend filter instead of using a native sprite blend mode.

