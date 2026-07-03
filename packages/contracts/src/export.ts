import type { RenderLayer } from "./renderer";

export interface ImageExportOptions {
  mimeType: "image/png" | null;
  bitDepth: 8;
  colorType: 4 | 6;
  xPPU: number; // 11811 for app plate export, 2835 default
  yPPU: number;
  width?: number;
  height?: number;
}

export interface PngEncoder {
  encode(input: {
    pixels: Uint8Array;
    width: number;
    height: number;
    options: ImageExportOptions;
  }): Uint8Array;
}

// Export always returns Uint8Array; Blob wrapping is an apps/web concern
// (for file-saver), not an engine concern.
export interface LayerExporter {
  exportLayer(layer: RenderLayer, options: ImageExportOptions): Promise<Uint8Array>;
}
