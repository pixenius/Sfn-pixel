import type { FilterSpec, LayerModel, LuminanceWeights } from "@sfn-ink-suite/contracts";
import { bandInkRef, luminanceRef } from "@sfn-ink-suite/renderer";
import type { SourceImage } from "./fixtures";

const HUE_DEGREES: Record<string, number> = {
  Red: 0,
  Orange: 30,
  Yellow: 60,
  Lime: 90,
  Green: 120,
  Mint: 150,
  Cyan: 180,
  Azure: 210,
  Blue: 240,
  Violet: 270,
  Magenta: 300,
  Rose: 330,
};

export function renderSourcePreview(canvas: HTMLCanvasElement, source: SourceImage): void {
  canvas.width = source.width;
  canvas.height = source.height;
  const context = context2d(canvas);
  context.putImageData(new ImageData(new Uint8ClampedArray(source.pixels), source.width, source.height), 0, 0);
}

export function renderPlatePreview(canvas: HTMLCanvasElement, source: SourceImage, layer: LayerModel): void {
  canvas.width = source.width;
  canvas.height = source.height;
  const output = new Uint8ClampedArray(source.pixels.length);

  for (let i = 0; i < source.pixels.length; i += 4) {
    const alpha = (source.pixels[i + 3] ?? 0) / 255;
    if (alpha === 0) {
      output[i] = 0;
      output[i + 1] = 0;
      output[i + 2] = 0;
      output[i + 3] = 0;
      continue;
    }

    let pixel = {
      r: (source.pixels[i] ?? 0) / 255,
      g: (source.pixels[i + 1] ?? 0) / 255,
      b: (source.pixels[i + 2] ?? 0) / 255,
      a: alpha,
    };

    for (const filter of layer.filters) {
      pixel = applyFilter(pixel, filter);
    }

    output[i] = toByte(pixel.r);
    output[i + 1] = toByte(pixel.g);
    output[i + 2] = toByte(pixel.b);
    output[i + 3] = toByte(pixel.a);
  }

  context2d(canvas).putImageData(new ImageData(output, source.width, source.height), 0, 0);
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("2D canvas unavailable");
  }
  return context;
}

function applyFilter(pixel: { r: number; g: number; b: number; a: number }, filter: FilterSpec) {
  switch (filter.kind) {
    case "luminance": {
      const value = luminance(pixel.r, pixel.g, pixel.b, filter.weights);
      return { ...pixel, r: value, g: value, b: value };
    }
    case "separate-tone-band": {
      const value = luminanceRef(pixel.r, pixel.g, pixel.b);
      const ink = bandInkRef(value, filter.lower, filter.upper, filter.softness);
      const plate = clamp01(1 - ink);
      return { ...pixel, r: plate, g: plate, b: plate };
    }
    case "separate-gray": {
      const minChannel = Math.min(pixel.r, pixel.g, pixel.b);
      const maxChannel = Math.max(pixel.r, pixel.g, pixel.b);
      const plate = 1 - (Math.min(minChannel, 1 - maxChannel) * 2);
      return gray(pixel, plate);
    }
    case "separate-black": {
      const maxChannel = Math.max(pixel.r, pixel.g, pixel.b);
      if (filter.quadtone) {
        const minChannel = Math.min(pixel.r, pixel.g, pixel.b);
        const plate = 1 - ((1 - maxChannel) - Math.min(minChannel, 1 - maxChannel));
        return gray(pixel, plate);
      }
      return gray(pixel, maxChannel);
    }
    case "separate-whitebase": {
      const maxChannel = Math.max(pixel.r, pixel.g, pixel.b);
      const minChannel = Math.min(pixel.r, pixel.g, pixel.b);
      const blackPlate = filter.quadtone
        ? 1 - ((1 - maxChannel) - Math.min(minChannel, 1 - maxChannel))
        : maxChannel;
      return gray(pixel, 1 - blackPlate);
    }
    case "separate-white": {
      const inverted = { r: 1 - pixel.r, g: 1 - pixel.g, b: 1 - pixel.b };
      const desaturated = (Math.min(inverted.r, inverted.g, inverted.b) + Math.max(inverted.r, inverted.g, inverted.b)) * 0.5;
      return gray(pixel, desaturated * 4);
    }
    case "separate-hue": {
      const center = HUE_DEGREES[filter.hue] ?? 0;
      const hue = rgbHue(pixel.r, pixel.g, pixel.b);
      const delta = circularDelta(hue, center);
      const ink = delta <= filter.arc / 2 ? 1 : 0;
      return gray(pixel, 1 - ink);
    }
    case "overlay": {
      return {
        ...pixel,
        r: clamp01(pixel.r * (filter.rgba[0] ?? 1)),
        g: clamp01(pixel.g * (filter.rgba[1] ?? 1)),
        b: clamp01(pixel.b * (filter.rgba[2] ?? 1)),
      };
    }
    case "blend":
    case "saturation":
    case "levels":
    case "curves":
      return pixel;
  }
}

function luminance(r: number, g: number, b: number, weights: LuminanceWeights | undefined): number {
  if (weights === "rec709") {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  if (weights === "average") {
    return (r + g + b) / 3;
  }
  return luminanceRef(r, g, b);
}

function gray(pixel: { r: number; g: number; b: number; a: number }, value: number) {
  const plate = clamp01(value);
  return { ...pixel, r: plate, g: plate, b: plate };
}

function toByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value * 255)));
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function rgbHue(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) {
    return 0;
  }
  let hue: number;
  if (max === r) {
    hue = ((g - b) / delta) % 6;
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }
  return (hue * 60 + 360) % 360;
}

function circularDelta(a: number, b: number): number {
  const delta = Math.abs(a - b) % 360;
  return Math.min(delta, 360 - delta);
}
