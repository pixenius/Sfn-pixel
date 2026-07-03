# Core API

Evidence: recovered from `app.inkseps.com/static/js/2.f71ca327.chunk.js.map`, source `../node_modules/@flat-gl/core/dist/flat-gl.min.js`, plus application imports in `main.bd75b0ba.chunk.js.map`.

## Public Exports

```ts
export class Surface {}
export class Canvas extends Surface {}
export class Layer {}

export class CanvasEffect {}
export class LayerEffect {}

export class OverlayFilter extends PIXI.Filter {}
export class SaturationFilter extends PIXI.Filter {}
export class CurvesFilter extends PIXI.Filter {}
export class LevelsFilter extends PIXI.Filter {}

export class SeparateCanvasEffect extends CanvasEffect {}
export class ToggleGraySeparationEffect extends CanvasEffect {}
export class SeparateLayerEffect extends LayerEffect {}

export class SeparateRedFilter extends PIXI.Filter {}
export class SeparateOrangeFilter extends PIXI.Filter {}
export class SeparateYellowFilter extends PIXI.Filter {}
export class SeparateLimeFilter extends PIXI.Filter {}
export class SeparateGreenFilter extends PIXI.Filter {}
export class SeparateMintFilter extends PIXI.Filter {}
export class SeparateCyanFilter extends PIXI.Filter {}
export class SeparateAzureFilter extends PIXI.Filter {}
export class SeparateBlueFilter extends PIXI.Filter {}
export class SeparateVioletFilter extends PIXI.Filter {}
export class SeparateMagentaFilter extends PIXI.Filter {}
export class SeparateRoseFilter extends PIXI.Filter {}
export class SeparateBlackFilter extends PIXI.Filter {}
export class SeparateGrayFilter extends PIXI.Filter {}
export class SeparateWhiteFilter extends PIXI.Filter {}
export class SeparateWhiteBaseFilter extends PIXI.Filter {}

export class LinearSplineInterpolator {}
export class SplineInterpolator {}

export const BLEND_MODE: { LINEAR_BURN: 100 };
export const DefaultImageExportOptions: ImageExportOptions;

export function hslaToRgba(h: number, s: number, l: number, a: number): RGBA;
export function hslaToRgba(hsla: HSLA): RGBA;
export function rgbaToHsla(r: number, g: number, b: number, a: number): HSLA;
export function rgbaToHsla(rgba: RGBA): HSLA;
export function rgbaToHsva(r: number, g: number, b: number, a: number): HSVA;
export function rgbaToHsva(rgba: RGBA): HSVA;
export function hsvaToRgba(h: number, s: number, v: number, a: number): RGBA;
export function hsvaToRgba(hsva: HSVA): RGBA;
export function hueToRgb(p: number, q: number, t: number): number;
export function rgbToHue(r: number, g: number, b: number): number;
export function rgbToHue(rgb: [number, number, number]): number;
export function rgbaToCwba(r: number, g: number, b: number, a: number, precision?: number): CWBA;
export function rgbaToCwba(rgba: RGBA, precision?: number): CWBA;
```

## Shared Types

```ts
type RGBA = [r: number, g: number, b: number, a: number]; // normalized 0..1
type HSLA = [h: number, s: number, l: number, a: number]; // h normalized 0..1
type HSVA = [h: number, s: number, v: number, a: number]; // h normalized 0..1
type CWBA = [
  colorWeights: [red: number, yellow: number, green: number, cyan: number, blue: number, magenta: number],
  white: number,
  black: number,
  alpha: number
];

type Constructor<T> = new (...args: any[]) => T;
type SourceInput = File | string | PIXI.Sprite;

interface SurfaceOptions extends Partial<PIXI.IApplicationOptions> {
  width?: number;
  height?: number;
  container?: HTMLElement;
  scaleAndPan?: boolean;
  sortableChildren?: boolean;
  source?: SourceInput;
}

interface ImageExportOptions {
  mimeType?: "image/png" | null | string;
  return?: Uint8Array | Blob;
  quality?: number;
  bitDepth?: 8 | number;
  xPPU?: number;
  yPPU?: number;
  colorType?: 4 | 6 | number;
  inputColorType?: 6 | number;
  width?: number;
  height?: number;
}
```

## Surface

Responsibilities:

- Own a Pixi-style `Application`, renderer, stage, and DOM canvas element.
- Manage viewport scale/pan and fit-to-container behavior.
- Mirror viewport transforms to other `Surface` instances.
- Read raw WebGL pixels.

```ts
class Surface {
  mouse: { x: number; y: number };
  mouseNormalized: { x: number; y: number };
  viewport: {
    dimensions: { width: number; height: number };
    scale: { x: number; y: number };
    pan: { x: number; y: number };
  };
  scaleStepIndex: number;
  scaleSteps: number[];
  originalScaleSteps: number[];
  containerSnapshot: string;
  mirroredSurfaces: Surface[];
  app: PIXI.Application;
  width: number;
  height: number;
  windowResized?: () => void;

  constructor(options: SurfaceOptions);

  mirrorSurface(surface: Surface): void;
  render(): this;
  addChild(child: PIXI.DisplayObject): this;
  removeChild(child: PIXI.DisplayObject): this;
  setContainer(element: HTMLElement): this;
  unsetContainer(): this;
  setTransform(a: number, b: number, c: number, d: number, tx: number, ty: number): this;
  setRendererTransform(): this;
  fitScaleToViewport(): this;
  setScale(scale: number): this;
  addZoomHandlers(): this;
  addPanHandlers(): this;
  resize(width: number, height: number): this;
  refreshViewportSize(): this;
  readPixels(x: number, y: number, width?: number, height?: number): Uint8Array;
  readPixel(x: number, y: number): Uint8Array;
  reset(): this;
  protected _destroy(options?: PIXI.IDestroyOptions): void;

  get renderer(): PIXI.Renderer;
  get stage(): PIXI.Container;
  get element(): HTMLCanvasElement;
}
```

Side effects:

- Creates a WebGL renderer through Pixi.
- Appends/removes `element` in `setContainer`/`unsetContainer`.
- Adds `resize`, `wheel`, `DOMMouseScroll`, `mousedown`, `mousemove`, and `mouseup` listeners.
- `setRendererTransform` propagates transforms to mirrored surfaces.
- `_destroy` removes mirror links and destroys Pixi resources.

## Canvas

Responsibilities:

- Extend `Surface` with image/layer management.
- Load images from `File`, data URL/string, URL string, or `PIXI.Sprite`.
- Own a minimal event emitter.
- Apply canvas-level effects.
- Export the whole stage as PNG bytes or `Blob`.

```ts
class Canvas extends Surface {
  name: string;
  thumbDimensions: { width: number; height: number };
  dpi: number;
  xPPU: number;
  yPPU: number;
  layers: Layer[];
  activeLayer: Layer | null;
  effects: CanvasEffect[];
  listeners: CoreListener[];

  constructor(options?: SurfaceOptions);

  addLayer(source?: string | PIXI.Sprite | RGBA, beforeLayer?: Layer): Promise<Layer>;
  addLayers(count: number, source?: SourceInput | SourceInput[]): Promise<Layer[]>;
  addLayerToStage(layer: Layer, beforeLayer?: Layer): void;
  removeLayerFromStage(layer: Layer): void;
  updateLayerPositions(): this;
  getLayer(index?: number): Layer | undefined;
  findLayer(name: string): Layer | undefined;
  getLayerBelow(layer: Layer, includeHidden?: boolean): Layer | false;
  getLayerAbove(layer: Layer, includeHidden?: boolean): Layer | false;
  swapLayerPositions(a: Layer, b: Layer): this;
  removeLayer(layer: Layer): this;
  cloneLayer(layer: Layer): Layer;

  applyEffect<T extends CanvasEffect>(EffectCtor: Constructor<T>, options?: Record<string, unknown>): this;
  getEffects<T extends CanvasEffect>(EffectCtor: Constructor<T>): T[];

  open(input: SourceInput): Promise<this>;
  openSprite(sprite: PIXI.Sprite): Promise<this>;
  openString(urlOrDataUrl: string): Promise<this>;
  openFile(file: File): Promise<this>;
  export(options?: ImageExportOptions): Uint8Array | Blob;

  on(type: string | string[], listener: CoreListenerFn): () => void;
  off(listenerOrListeners: CoreListener | CoreListener[]): void;
  emit(type: string, payload?: unknown): this;

  clear(): void;
  destroy(): void;
}

type CoreListenerFn = (canvas: Canvas, payload?: unknown) => void;
interface CoreListener {
  type: string;
  listener: CoreListenerFn;
}
```

Side effects:

- `addLayerToStage` mutates `layers`, sets z-index, adds sprite to stage, emits events.
- `removeLayerFromStage` removes sprite from stage and emits events.
- `removeLayer` mutates `layers` but does not remove the sprite from stage in the recovered implementation.
- `openSprite` clears existing layers, resizes, adds a source layer.
- `openFile` uses `FileReader.readAsDataURL`.
- `export` extracts stage pixels and runs the PNG encoder.
- `destroy` calls `_destroy()` then emits `canvas.destroyed`.

## Layer

Responsibilities:

- Wrap a Pixi sprite/texture as a mutable image layer.
- Own layer metadata, visibility, z-order, blend mode, filters, thumbnails, and histogram cache.
- Bake filters into textures.
- Clone, merge, export, and remove itself.

```ts
class Layer {
  name: string;
  width: number;
  height: number;
  scale: number;
  parent: Canvas;
  source: "sprite" | RGBA | null | unknown;
  histogram: Histogram | null;
  thumbnail: HTMLCanvasElement;
  thumbnailContainer?: HTMLElement;

  constructor(parent: Canvas, source?: PIXI.Sprite | RGBA);

  render(): this;
  setThumbnailContainer(element: HTMLElement): this;
  unsetThumbnailContainer(): void;
  updateThumbnail(): void;

  addFilter<T extends PIXI.Filter>(FilterCtor: Constructor<T>, args?: ConstructorParameters<Constructor<T>>): T;
  removeFilter(filter: PIXI.Filter): this;
  replaceFilter(oldFilter: PIXI.Filter, newFilter: PIXI.Filter): this;
  setFilter<T extends PIXI.Filter>(FilterCtor: Constructor<T>, args?: any[]): T[];
  getFilterByType<T extends PIXI.Filter>(FilterCtor: Constructor<T>): T[];
  applyCurrentFilters(): this;
  applyFilters(filters?: PIXI.Filter[]): this;
  enableFilters(filters?: PIXI.Filter[]): this;
  disableFilters(filters?: PIXI.Filter[]): this;
  applyEffect<T extends LayerEffect>(EffectCtor: Constructor<T>, options?: Record<string, unknown>): this;

  mergeUp(blendMode?: number): Layer | false;
  mergeDown(blendMode?: number): Layer | false;
  mergeInto(target: Layer, blendMode?: number): Layer;
  setTexture(textureOrCanvas: PIXI.BaseTexture | HTMLCanvasElement): void;
  export(options?: ImageExportOptions): Uint8Array | Blob;

  clone(addToStage?: boolean): Layer;
  cloneTexture(): PIXI.RenderTexture;
  cloneToSurface(surface: Surface): Surface;
  cloneToSprite(useExtractedCanvas?: boolean): PIXI.Sprite;
  getLayerAbove(): Layer | null;
  getLayerBelow(): Layer | null;
  getHistogram(force?: boolean): Histogram;
  isVisible(): boolean;
  remove(destroy?: boolean): void;
  destroy(): void;

  get visible(): boolean;
  set visible(value: boolean);
  get zIndex(): number;
  set zIndex(value: number);
  get blendMode(): number;
  set blendMode(value: number);
  get filters(): PIXI.Filter[];
  set filters(filters: PIXI.Filter[]);
  get sprite(): PIXI.Sprite;
  set sprite(sprite: PIXI.Sprite);
  get uuid(): string;
}
```

Lifecycle:

```text
new Layer(parent, source)
  -> parent.addLayerToStage(layer)
  -> user/effect mutates filters, visibility, name, blend mode
  -> render/thumbnail/export/merge
  -> remove(destroy?) or destroy()
```

## Base Effects

```ts
class CanvasEffect {
  data: Record<string, unknown>;
  canvas: Canvas;
  constructor(options: { canvas: Canvas });
}

class LayerEffect {
  layer: Layer;
  constructor(options: { layer: Layer });
}
```

Effects are constructors with side effects. `Canvas.applyEffect()` and `Layer.applyEffect()` instantiate them and rely on constructor work.

## Histogram

```ts
interface Histogram {
  White: number;
  Black: number;
  Gray: number;
  Transparent: number;
  sixHueSplits: number[];    // [red, yellow, green, cyan, blue, magenta]
  twelveHueSplits: number[]; // [red, orange, yellow, lime, green, mint, cyan, azure, blue, violet, magenta, rose]
  [hueDegree: number]: number;
}
```

Values are percentages of total pixels, alpha-weighted. Hue degree `360` is folded into `0`.

