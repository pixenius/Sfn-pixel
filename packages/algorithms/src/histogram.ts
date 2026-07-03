import type { Histogram, HistogramService } from "@sfn-ink-suite/contracts";
import { rgbToHue } from "@sfn-ink-suite/shared";

export const histogramService: HistogramService = {
  calculate(pixels: Uint8Array): Histogram {
    let white = 0, black = 0, gray = 0, transparent = 0;
    const hueDegrees = new Float32Array(360);
    const sixHueSplits: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    const twelveHueSplits: [
      number, number, number, number, number, number,
      number, number, number, number, number, number,
    ] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i] ?? 0;
      const g = pixels[i + 1] ?? 0;
      const b = pixels[i + 2] ?? 0;
      const a = pixels[i + 3] ?? 255;

      if (a < 128) {
        transparent++;
        continue;
      }

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);

      if (max < 51) {
        black++;
      } else if (max > 204 && max - min < 51) {
        white++;
      } else if (max - min < 51) {
        gray++;
      } else {
        const hue = rgbToHue([r, g, b]);
        const degree = Math.round(hue * 360) % 360;
        hueDegrees[degree] = (hueDegrees[degree] ?? 0) + 1;

        const sixIdx = Math.floor(hue * 6) % 6;
        sixHueSplits[sixIdx] = (sixHueSplits[sixIdx] ?? 0) + 1;

        const twelveIdx = Math.floor(hue * 12) % 12;
        twelveHueSplits[twelveIdx] = (twelveHueSplits[twelveIdx] ?? 0) + 1;
      }
    }

    return {
      white,
      black,
      gray,
      transparent,
      hueDegrees,
      sixHueSplits,
      twelveHueSplits,
    };
  },
};
