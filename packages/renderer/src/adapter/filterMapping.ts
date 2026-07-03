import type { BlendMode, FilterSpec, HueName } from "@sfn-ink-suite/contracts";
import type { FlatGlConstructor, FlatGlCoreModule, FlatGlFilter } from "../flatgl/types";
import { createLuminanceFilter, createToneBandFilter } from "./customFilters";

const HUE_FILTERS: Record<HueName, keyof FlatGlCoreModule> = {
  Red: "SeparateRedFilter",
  Orange: "SeparateOrangeFilter",
  Yellow: "SeparateYellowFilter",
  Lime: "SeparateLimeFilter",
  Green: "SeparateGreenFilter",
  Mint: "SeparateMintFilter",
  Cyan: "SeparateCyanFilter",
  Azure: "SeparateAzureFilter",
  Blue: "SeparateBlueFilter",
  Violet: "SeparateVioletFilter",
  Magenta: "SeparateMagentaFilter",
  Rose: "SeparateRoseFilter",
};

const PLATE_FILTERS: Record<
  "separate-black" | "separate-gray" | "separate-white" | "separate-whitebase",
  keyof FlatGlCoreModule
> = {
  "separate-black": "SeparateBlackFilter",
  "separate-gray": "SeparateGrayFilter",
  "separate-white": "SeparateWhiteFilter",
  "separate-whitebase": "SeparateWhiteBaseFilter",
};

function getFilterConstructor(core: FlatGlCoreModule, name: keyof FlatGlCoreModule): FlatGlConstructor<FlatGlFilter> {
  const FilterCtor = core[name];
  if (typeof FilterCtor !== "function") {
    throw new Error(`@sfn-ink-suite/renderer: missing @flat-gl/core filter ${String(name)}.`);
  }

  return FilterCtor as FlatGlConstructor<FlatGlFilter>;
}

export function toLegacyBlendMode(core: FlatGlCoreModule, mode: BlendMode): number | undefined {
  if (mode === "normal") {
    return undefined;
  }

  return core.BLEND_MODE?.LINEAR_BURN ?? 100;
}

export function createLegacyFilter(core: FlatGlCoreModule, spec: FilterSpec): FlatGlFilter | null {
  switch (spec.kind) {
    case "overlay":
      return new core.OverlayFilter(spec.rgba);
    case "saturation":
      return new core.SaturationFilter([spec.value]);
    case "levels":
      return new core.LevelsFilter([
        spec.minInput,
        spec.gamma,
        spec.maxInput,
        spec.minOutput,
        spec.maxOutput,
      ]);
    case "curves":
      return new core.CurvesFilter(spec.nodes, spec.linear);
    case "separate-hue":
      return new (getFilterConstructor(core, HUE_FILTERS[spec.hue]))(spec.arc, spec.quadtone);
    case "separate-black":
    case "separate-gray":
    case "separate-white":
    case "separate-whitebase":
      return new (getFilterConstructor(core, PLATE_FILTERS[spec.kind]))(spec.quadtone);
    case "luminance":
      return createLuminanceFilter(core);
    case "separate-tone-band":
      return createToneBandFilter(core, spec.lower, spec.upper, spec.softness);
    case "blend":
      return null;
  }
}

export function createLegacyFilters(core: FlatGlCoreModule, specs: FilterSpec[]): FlatGlFilter[] {
  return specs.flatMap((spec) => {
    const filter = createLegacyFilter(core, spec);
    return filter ? [filter] : [];
  });
}
