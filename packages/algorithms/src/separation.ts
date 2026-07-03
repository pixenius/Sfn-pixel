import type { HueName, SeparationPlan, SeparationPlanner, PlatePlan } from "@sfn-ink-suite/contracts";
import { generateId } from "@sfn-ink-suite/shared";

const CMYK_PLATES_6: Array<{ name: string; hue: string; rgba: [number, number, number, number] }> = [
  { name: "Cyan", hue: "Cyan", rgba: [0, 1, 1, 1] },
  { name: "Magenta", hue: "Magenta", rgba: [1, 0, 1, 1] },
  { name: "Yellow", hue: "Yellow", rgba: [1, 1, 0, 1] },
  { name: "Black", hue: "Black", rgba: [0, 0, 0, 1] },
  { name: "White", hue: "White", rgba: [1, 1, 1, 1] },
];

const CMYK_PLATES_12: Array<{ name: string; hue: string; rgba: [number, number, number, number] }> = [
  { name: "Red", hue: "Red", rgba: [1, 0, 0, 1] },
  { name: "Yellow", hue: "Yellow", rgba: [1, 1, 0, 1] },
  { name: "Green", hue: "Green", rgba: [0, 1, 0, 1] },
  { name: "Cyan", hue: "Cyan", rgba: [0, 1, 1, 1] },
  { name: "Blue", hue: "Blue", rgba: [0, 0, 1, 1] },
  { name: "Magenta", hue: "Magenta", rgba: [1, 0, 1, 1] },
  { name: "Black", hue: "Black", rgba: [0, 0, 0, 1] },
  { name: "White", hue: "White", rgba: [1, 1, 1, 1] },
];

export const separationPlanner: SeparationPlanner = {
  plan(input): SeparationPlan {
    const { sourceLayerId, settings } = input;
    const colorCount = settings.colors === 6 ? 6 : 12;
    const colorPlates = colorCount === 6 ? CMYK_PLATES_6 : CMYK_PLATES_12;

    const plates: PlatePlan[] = [];

    // Create a plate for each color
    for (const color of colorPlates) {
      const plateId = generateId();

      plates.push({
        id: plateId,
        name: color.name,
        filter: {
          kind: "separate-hue",
          hue: color.hue as HueName,
          arc: 60,
          quadtone: false,
        },
        overlay: color.rgba,
        visible: true,
        blendMode: "normal",
      });
    }

    // Add gray separation if requested
    if (settings.includeGray) {
      const grayId = generateId();
      plates.push({
        id: grayId,
        name: "Gray",
        filter: {
          kind: "separate-gray",
          quadtone: false,
        },
        visible: true,
        blendMode: "normal",
      });
    }

    // Add original layer
    const originalId = generateId();
    plates.push({
      id: originalId,
      name: "Original",
      filter: {
        kind: "overlay",
        rgba: [1, 1, 1, 1],
      },
      visible: true,
    });

    return {
      sourceLayerId,
      plates,
      merges: settings.smartMerge
        ? [
            { sourceName: "Red", targetName: "Magenta" },
            { sourceName: "Green", targetName: "Cyan" },
            { sourceName: "Blue", targetName: "Magenta" },
          ]
        : [],
    };
  },
};
