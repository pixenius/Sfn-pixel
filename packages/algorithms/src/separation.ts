import type {
  FilterSpec,
  HueName,
  PlatePlan,
  RGBA,
  SeparationPlan,
  SeparationPlanner,
} from "@sfn-ink-suite/contracts";
import { SIX_HUE_NAMES, TWELVE_HUE_NAMES } from "@sfn-ink-suite/contracts";
import { generateId, OverlayColors } from "@sfn-ink-suite/shared";

type LegacyMode = 6 | 12;
type LegacyHueName = (typeof SIX_HUE_NAMES)[number] | (typeof TWELVE_HUE_NAMES)[number];
type BlendRole = "ink" | "base" | "source";

const ORIGINAL_FILTER: FilterSpec = { kind: "overlay", rgba: [1, 1, 1, 1] };

function isLegacyMode(value: number): value is LegacyMode {
  return value === 6 || value === 12;
}

function buildHuePlateNames(mode: LegacyMode): LegacyHueName[] {
  return mode === 12 ? [...TWELVE_HUE_NAMES] : [...SIX_HUE_NAMES];
}

function getLegacyOverlayColor(name: string): RGBA | false | undefined {
  return (OverlayColors as Record<string, RGBA | false | undefined>)[name];
}

function makePlate(
  name: string,
  filters: FilterSpec[],
  opts: { overlay?: RGBA | false; visible?: boolean; role?: BlendRole } = {},
): PlatePlan {
  return {
    id: generateId(),
    name,
    filter: filters[0],
    filters,
    overlay: opts.overlay,
    visible: opts.visible ?? true,
    blendMode: opts.role === "base" || opts.role === "source" ? "normal" : "linear-burn",
  };
}

function buildHuePlate(mode: LegacyMode, name: LegacyHueName): PlatePlan {
  return makePlate(
    name,
    [{ kind: "separate-hue", hue: name as HueName, arc: mode === 12 ? 30 : 60, quadtone: false }],
    { overlay: getLegacyOverlayColor(name), role: "ink" },
  );
}

function buildLegacyPlateStack(mode: LegacyMode, includeGray: boolean, hueNames: LegacyHueName[]): PlatePlan[] {
  const plates: PlatePlan[] = [
    makePlate(
      "WhiteBase",
      [{ kind: "separate-whitebase", quadtone: includeGray }],
      { overlay: getLegacyOverlayColor("WhiteBase"), role: "base" },
    ),
    ...hueNames.map((name) => buildHuePlate(mode, name)),
  ];

  if (includeGray) {
    plates.push(
      makePlate("Gray", [{ kind: "separate-gray", quadtone: false }], {
        overlay: getLegacyOverlayColor("Gray"),
        role: "ink",
      }),
    );
  }

  plates.push(
    makePlate("Black", [{ kind: "separate-black", quadtone: includeGray }], {
      overlay: getLegacyOverlayColor("Black"),
      role: "ink",
    }),
    makePlate("White", [{ kind: "separate-white", quadtone: false }], {
      overlay: getLegacyOverlayColor("White"),
      role: "base",
    }),
    makePlate("Original", [ORIGINAL_FILTER], { visible: false, role: "source" }),
  );

  return plates;
}

function resolveLegacyMergeTarget(
  hueNames: readonly LegacyHueName[],
  activeHueNames: Set<LegacyHueName>,
  sourceIndex: number,
): LegacyHueName | null {
  if (activeHueNames.size <= 1) {
    return null;
  }

  const lastIndex = hueNames.length - 1;
  const previousIndex = sourceIndex === 0 ? lastIndex : sourceIndex - 1;
  const nextIndex = sourceIndex === lastIndex ? 0 : sourceIndex + 1;
  const previousHue = hueNames[previousIndex];
  const nextHue = hueNames[nextIndex];

  if (previousHue && activeHueNames.has(previousHue)) {
    return previousHue;
  }

  if (nextHue && activeHueNames.has(nextHue)) {
    return nextHue;
  }

  return null;
}

function applyLegacyHueRemovalAndMerge(args: {
  hueNames: readonly LegacyHueName[];
  splits: readonly number[];
  smartMerge: boolean;
  smartMergeThreshold: number;
}): { activeHueNames: LegacyHueName[]; merges: SeparationPlan["merges"] } {
  const { hueNames, splits, smartMerge, smartMergeThreshold } = args;
  const activeHueNames = hueNames.filter((_, index) => (splits[index] ?? 0) !== 0);
  const activeHueSet = new Set(activeHueNames);

  if (!smartMerge) {
    return { activeHueNames, merges: [] };
  }

  const merges: SeparationPlan["merges"] = [];

  for (const [index, name] of hueNames.entries()) {
    const split = splits[index] ?? 0;
    const shouldMerge = split > 0 && (split <= smartMergeThreshold || split === 2);
    if (!shouldMerge || !activeHueSet.has(name)) {
      continue;
    }

    const targetName = resolveLegacyMergeTarget(hueNames, activeHueSet, index);
    if (!targetName) {
      continue;
    }

    merges.push({ sourceName: name, targetName });
  }

  return { activeHueNames, merges };
}

export const separationPlanner: SeparationPlanner = {
  plan(input): SeparationPlan {
    const { sourceLayerId, histogram, settings } = input;

    if (!isLegacyMode(settings.colors)) {
      throw new Error(
        `@sfn-ink-suite/algorithms: legacy separation planner on feature/phase-8 supports only 6 or 12 colors; received ${settings.colors}.`,
      );
    }

    const hueNames = buildHuePlateNames(settings.colors);
    const splits = settings.colors === 12 ? histogram.twelveHueSplits : histogram.sixHueSplits;
    const { activeHueNames, merges } = applyLegacyHueRemovalAndMerge({
      hueNames,
      splits,
      smartMerge: settings.smartMerge,
      smartMergeThreshold: settings.smartMergeThreshold,
    });

    return {
      sourceLayerId,
      plates: buildLegacyPlateStack(settings.colors, settings.includeGray, activeHueNames),
      merges,
    };
  },
};
