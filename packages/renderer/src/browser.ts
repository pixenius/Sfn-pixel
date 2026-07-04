// Browser-only entry — do not import from @sfn-ink-suite/renderer main index.
// Requires createImageBitmap + OffscreenCanvas (browser / Worker context only).

import type { ImageDecoder, ImageRepresentation } from "@sfn-ink-suite/contracts";
import { createImageRepresentation } from "@sfn-ink-suite/contracts";

/**
 * Browser ImageDecoder using createImageBitmap + OffscreenCanvas 2D.
 *
 * Option rationale (all three are required for deterministic pixel output):
 *
 *  colorSpaceConversion: 'none'
 *    Prevents the browser from applying ICC profile conversion based on the
 *    OS display profile. Without this, the same PNG produces different pixel
 *    values on different machines — breaking histogram determinism and
 *    invalidating the Phase 6 golden seeds.
 *
 *  premultiplyAlpha: 'none'
 *    Avoids the premultiply/unpremultiply round-trip that getImageData applies.
 *    The round-trip is lossy on low-alpha pixels (e.g. alpha=127 red gets
 *    premultiplied to ~50 then back to ~100, not the original value). Fixtures
 *    currently have alpha ∈ {0, 255} so the loss would not show — but user
 *    artwork will have partial transparency, and the bug would surface there.
 *
 *  imageOrientation: 'from-image'
 *    Applies EXIF rotation metadata. Matches the <img> rendering behavior of
 *    the legacy app for JPEG sources. Silently wrong output otherwise on
 *    portrait-JPEG uploads.
 */
export const canvasImageDecoder: ImageDecoder = {
  async decode(source: File | Blob): Promise<ImageRepresentation> {
    const bitmap = await createImageBitmap(source, {
      colorSpaceConversion: "none",
      premultiplyAlpha: "none",
      imageOrientation: "from-image",
    });

    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("CanvasImageDecoder: OffscreenCanvas 2D context unavailable.");

    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // Slice so the returned Uint8Array owns its memory — ImageData.data is
    // backed by the canvas buffer which becomes invalid after the canvas is GC'd.
    const pixels = new Uint8Array(imageData.data.buffer.slice(0));

    return createImageRepresentation(
      pixels,
      { width: canvas.width, height: canvas.height },
      {
        filename: source instanceof File ? source.name : undefined,
        mimeType: source.type || undefined,
      },
    );
  },
};
