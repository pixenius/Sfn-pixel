import { describe, expect, it } from "vitest";
import { DEFAULT_HARNESS_STATE, normalizeThresholds, settingsFromState } from "./state";

describe("harness state", () => {
  it("maps the default harness state to continuous grayscale settings", () => {
    expect(settingsFromState(DEFAULT_HARNESS_STATE)).toMatchObject({
      colors: 3,
      twoTone: false,
      tritoneDesaturate: false,
      toneThresholds: [0.25, 0.5, 0.75],
    });
  });

  it("maps two-tone mode to mode 3 with twoTone enabled", () => {
    expect(settingsFromState({ ...DEFAULT_HARNESS_STATE, mode: "grayscale-2tone" })).toMatchObject({
      colors: 3,
      twoTone: true,
    });
  });

  it("maps tritone mode to mode 4", () => {
    expect(settingsFromState({ ...DEFAULT_HARNESS_STATE, mode: "tritone" })).toMatchObject({
      colors: 4,
      twoTone: false,
    });
  });

  it("normalizes thresholds for live slider updates", () => {
    expect(normalizeThresholds([0.75, 0.25, 0.5])).toEqual([0.25, 0.5, 0.75]);
  });
});
