import type { SeparationSettings } from "@sfn-ink-suite/contracts";
import { DEFAULT_SEPARATION_SETTINGS, DEFAULT_TONE_THRESHOLDS } from "@sfn-ink-suite/shared";

export type HarnessMode = "grayscale" | "grayscale-2tone" | "tritone";

export interface HarnessState {
  fixture: "rgb-small" | "pure-red" | "transparent";
  mode: HarnessMode;
  thresholds: [number, number, number];
  tritoneDesaturate: boolean;
}

export const DEFAULT_HARNESS_STATE: HarnessState = {
  fixture: "rgb-small",
  mode: "grayscale",
  thresholds: [...DEFAULT_TONE_THRESHOLDS],
  tritoneDesaturate: false,
};

export function settingsFromState(state: HarnessState): SeparationSettings {
  return {
    ...DEFAULT_SEPARATION_SETTINGS,
    colors: state.mode === "tritone" ? 4 : 3,
    twoTone: state.mode === "grayscale-2tone",
    tritoneDesaturate: state.tritoneDesaturate,
    toneThresholds: [...state.thresholds],
  };
}

export function modeLabel(mode: HarnessMode): string {
  switch (mode) {
    case "grayscale":
      return "Grayscale";
    case "grayscale-2tone":
      return "2-Tone";
    case "tritone":
      return "Tri-tone";
  }
}

export function normalizeThresholds(values: [number, number, number]): [number, number, number] {
  return [...values].sort((a, b) => a - b) as [number, number, number];
}
