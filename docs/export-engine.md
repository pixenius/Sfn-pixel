# Export Engine

## Export API

```ts
const DefaultImageExportOptions: ImageExportOptions = {
  mimeType: "image/png",
  return: new Uint8Array(),
  quality: 100,
  bitDepth: 8,
  xPPU: 2835,
  yPPU: 2835,
  colorType: 6,
  inputColorType: 6
};

interface ImageExportOptions {
  mimeType?: string | null;
  return?: Uint8Array | Blob;
  quality?: number;
  bitDepth?: number;
  xPPU?: number;
  yPPU?: number;
  colorType?: 4 | 6 | number;
  inputColorType?: number;
  width?: number;
  height?: number;
}

interface Exportable {
  export(options?: ImageExportOptions): Uint8Array | Blob;
}
```

## Canvas Export

```ts
Canvas.export(options?: ImageExportOptions): Uint8Array | Blob
```

Pipeline:

1. Merge options with defaults.
2. Extract pixels from `renderer.plugins.extract.pixels(stage)`.
3. Encode PNG bytes with canvas width/height.
4. Return `Blob` only if `options.return instanceof Blob`; otherwise return `Uint8Array`.

## Layer Export

```ts
Layer.export(options?: ImageExportOptions): Uint8Array | Blob
```

Pipeline:

1. Merge options with defaults.
2. Store visibility and parent canvas dimensions.
3. Force layer visible if needed.
4. Resize parent canvas to export dimensions.
5. Reset transform to identity.
6. Set sprite texture alpha mode to `NO_PREMULTIPLIED_ALPHA`.
7. Extract pixels from the layer sprite.
8. Restore alpha mode to `PREMULTIPLY_ALPHA`.
9. Restore parent canvas dimensions.
10. Restore original visibility.
11. If `mimeType === null`, return raw RGBA pixels.
12. Otherwise encode PNG and return bytes or `Blob`.

## PNG Encoder Signature

Recovered as an internal default export, not public API:

```ts
function encodePng(
  rgbaPixels: Uint8Array,
  width: number,
  height: number,
  options: ImageExportOptions
): Uint8Array;
```

## PNG Encoder Algorithm

```mermaid
flowchart TD
  A[RGBA pixels] --> B[PNG signature]
  B --> C[IHDR chunk]
  C --> D[pHYs chunk]
  D --> E{colorType}
  E -->|4 grayscale+alpha| F[convert RGBA to grayscale alpha scanlines]
  E -->|6 rgba| G[write RGBA scanlines]
  F --> H[zlib deflate]
  G --> H
  H --> I[IDAT chunk]
  I --> J[IEND chunk]
  J --> K[concatenate Uint8Array]
```

Chunk behavior:

```ts
function writeUInt32BE(value: number, target: Uint8Array, offset: number): void;
function packChunk(type: number, data: Uint8Array | null): Uint8Array;
function packIHDR(width: number, height: number, options: ImageExportOptions): Uint8Array;
function packpHYs(options: ImageExportOptions): Uint8Array;
function packIDAT(deflatedBytes: Uint8Array): Uint8Array;
function packIEND(): Uint8Array;
```

Constants:

```ts
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const IHDR = 1229472850;
const IEND = 1229278788;
const IDAT = 1229209940;
const pHYs = 1883789683;
```

Per-row scanlines use filter byte `0`.

## Density

Default density:

```ts
xPPU: 2835
yPPU: 2835
```

The current app exports layer plates with:

```ts
xPPU: 11811
yPPU: 11811
```

This is approximately 300 DPI.

## Replacement Interfaces

```ts
interface PngEncoder {
  encode(input: {
    pixels: Uint8Array;
    width: number;
    height: number;
    options?: ImageExportOptions;
  }): Uint8Array;
}

interface PixelExtractor {
  extractStagePixels(stage: RenderStage): Uint8Array;
  extractLayerPixels(layer: RenderLayer, options?: { width?: number; height?: number }): Uint8Array;
}

interface ExportService {
  exportLayer(layerId: LayerId, options: ImageExportOptions): Promise<Blob | Uint8Array>;
  exportProject(projectId: ProjectId, options: ProjectExportOptions): Promise<Blob>;
}
```

