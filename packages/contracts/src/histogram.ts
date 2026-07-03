export interface Histogram {
  white: number;
  black: number;
  gray: number;
  transparent: number;
  hueDegrees: Float32Array; // 360 buckets, alpha-weighted, degree 360 folded into 0
  sixHueSplits: [number, number, number, number, number, number];
  twelveHueSplits: [
    number, number, number, number, number, number,
    number, number, number, number, number, number,
  ];
}

export interface HistogramService {
  calculate(pixels: Uint8Array, width: number, height: number): Histogram;
}

export type HueName =
  | "Red" | "Orange" | "Yellow" | "Lime" | "Green" | "Mint"
  | "Cyan" | "Azure" | "Blue" | "Violet" | "Magenta" | "Rose";

export const SIX_HUE_NAMES: HueName[] = ["Red", "Yellow", "Green", "Cyan", "Blue", "Magenta"];

export const TWELVE_HUE_NAMES: HueName[] = [
  "Red", "Orange", "Yellow", "Lime", "Green", "Mint",
  "Cyan", "Azure", "Blue", "Violet", "Magenta", "Rose",
];
