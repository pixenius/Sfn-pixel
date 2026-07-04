// ImageRepresentation is the output of CoreEngine.open() and the input to
// CoreEngine.separate(). It is passed by reference throughout the pipeline —
// no defensive copies are made. Treat it as immutable after construction.
//
// Decoding a File into an ImageRepresentation is a platform operation
// (browser Canvas 2D vs. Node sharp/jimp) — it does not belong in CoreEngine.
// Inject an ImageDecoder into CoreEngineOptions; tests supply a fake decoder.

export interface ImageRepresentationMeta {
  filename?: string;
  mimeType?: string;
  originalSize?: { width: number; height: number };
}

export interface ImageRepresentation {
  /** RGBA interleaved, 8-bit per channel, row-major. Length === width × height × 4. */
  pixels: Uint8Array;
  size: { width: number; height: number };
  meta?: ImageRepresentationMeta;
  // Future UniversalImageModel fields — optional, added here without breaking the API:
  // histogram?: Histogram;
  // perceptual?: OKLabBuffer;
  // regions?: SuperpixelMap;
}

/** Platform-specific decoder injected into CoreEngine. Browser implementation
 *  uses createImageBitmap + Canvas 2D. Tests inject a fixture-backed fake. */
export interface ImageDecoder {
  decode(source: File | Blob): Promise<ImageRepresentation>;
}

/**
 * Constructs an ImageRepresentation and validates the pixel buffer length.
 * The validation is the primary reason this factory exists: downstream GLSL
 * and histogram code silently produce wrong output on a mis-sized buffer.
 * Failing loudly here surfaces the problem at the source.
 */
export function createImageRepresentation(
  pixels: Uint8Array,
  size: { width: number; height: number },
  meta?: ImageRepresentationMeta,
): ImageRepresentation {
  const expected = size.width * size.height * 4;
  if (pixels.length !== expected) {
    throw new Error(
      `createImageRepresentation: pixels.length (${pixels.length}) ≠ ` +
        `width × height × 4 (${size.width} × ${size.height} × 4 = ${expected}). ` +
        `Expected RGBA interleaved 8-bit layout.`,
    );
  }
  return { pixels, size, meta };
}
