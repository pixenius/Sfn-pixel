import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createCoreEngine } from "./index";
import type {
  BlendMode,
  FilterSpec,
  Histogram,
  HistogramService,
  ImageDecoder,
  ImageRepresentation,
  RenderLayer,
  Renderer,
  SeparationSettings,
} from "@sfn-ink-suite/contracts";
import { createImageRepresentation } from "@sfn-ink-suite/contracts";

function fakeDecoder(repr: ImageRepresentation): ImageDecoder {
  return { decode: async (_source) => repr };
}

function fixture2x2(): ImageRepresentation {
  return createImageRepresentation(new Uint8Array(2 * 2 * 4).fill(128), { width: 2, height: 2 }, {
    filename: "fixture.png",
    mimeType: "image/png",
  });
}

const BASE_SETTINGS: SeparationSettings = {
  colors: 6,
  includeGray: false,
  smartMerge: false,
  smartMergeThreshold: 2,
  twoTone: false,
  tritoneDesaturate: false,
  toneThresholds: [0.25, 0.5, 0.75],
};

function makeHistogram(overrides: Partial<Histogram> = {}): Histogram {
  return {
    white: 0,
    black: 0,
    gray: 0,
    transparent: 0,
    hueDegrees: new Float32Array(360),
    sixHueSplits: [5, 5, 5, 5, 5, 5],
    twelveHueSplits: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    ...overrides,
  };
}

class FakeHistogramService implements HistogramService {
  constructor(private readonly histogram: Histogram) {}

  calculate(): Histogram {
    return this.histogram;
  }
}

type RendererOp =
  | { type: "createLayer"; layerId: string; sourceType: string }
  | { type: "clone"; sourceId: string; layerId: string }
  | { type: "rename"; layerId: string; name: string }
  | { type: "zIndex"; layerId: string; zIndex: number }
  | { type: "applyFilters"; layerId: string; filters: FilterSpec[] }
  | { type: "blendMode"; layerId: string; blendMode?: BlendMode }
  | { type: "visible"; layerId: string; visible: boolean }
  | { type: "merge"; sourceId: string; targetId: string; blendMode?: BlendMode }
  | { type: "remove"; layerId: string };

class RecordingRenderer implements Renderer {
  private counter = 0;
  readonly ops: RendererOp[] = [];
  readonly layers = new Map<string, RenderLayer>();

  createSurface(): never {
    throw new Error("not needed in core tests");
  }

  async createLayer(source: File | string): Promise<RenderLayer> {
    const layer: RenderLayer = {
      id: `render-${++this.counter}`,
      name: source instanceof File ? source.name : "source",
      visible: true,
      zIndex: 0,
      filters: [],
    };
    this.layers.set(layer.id, layer);
    this.ops.push({
      type: "createLayer",
      layerId: layer.id,
      sourceType: source instanceof File ? "file" : typeof source,
    });
    return layer;
  }

  async applyFilters(layer: RenderLayer, filters: FilterSpec[]): Promise<void> {
    layer.filters = [...filters];
    this.ops.push({ type: "applyFilters", layerId: layer.id, filters: [...filters] });
  }

  renameLayer(layer: RenderLayer, name: string): void {
    layer.name = name;
    this.ops.push({ type: "rename", layerId: layer.id, name });
  }

  setVisibility(layer: RenderLayer, visible: boolean): void {
    layer.visible = visible;
    this.ops.push({ type: "visible", layerId: layer.id, visible });
  }

  setBlendMode(layer: RenderLayer, blendMode?: BlendMode): void {
    layer.blendMode = blendMode;
    this.ops.push({ type: "blendMode", layerId: layer.id, blendMode });
  }

  setZIndex(layer: RenderLayer, zIndex: number): void {
    layer.zIndex = zIndex;
    this.ops.push({ type: "zIndex", layerId: layer.id, zIndex });
  }

  async merge(source: RenderLayer, target: RenderLayer, blendMode?: BlendMode): Promise<void> {
    this.ops.push({ type: "merge", sourceId: source.id, targetId: target.id, blendMode });
    this.layers.delete(source.id);
    target.blendMode = blendMode;
  }

  async clone(layer: RenderLayer): Promise<RenderLayer> {
    const clone: RenderLayer = {
      id: `render-${++this.counter}`,
      name: `${layer.name} copy`,
      visible: layer.visible,
      zIndex: layer.zIndex,
      blendMode: layer.blendMode,
      filters: [...layer.filters],
    };
    this.layers.set(clone.id, clone);
    this.ops.push({ type: "clone", sourceId: layer.id, layerId: clone.id });
    return clone;
  }

  extractPixels(): Uint8Array {
    return new Uint8Array(16);
  }

  removeLayer(layer: RenderLayer): void {
    this.layers.delete(layer.id);
    this.ops.push({ type: "remove", layerId: layer.id });
  }

  destroy(): void {
    this.layers.clear();
  }
}

describe("CoreEngine.open()", () => {
  it("throws a diagnostic when no decoder is injected", async () => {
    const engine = createCoreEngine();
    const file = new File([], "test.png", { type: "image/png" });
    await expect(engine.open(file)).rejects.toThrow(/no ImageDecoder injected/);
  });

  it("returns the representation produced by the decoder", async () => {
    const repr = fixture2x2();
    const engine = createCoreEngine({ decoder: fakeDecoder(repr) });
    const file = new File([], "test.png", { type: "image/png" });
    const result = await engine.open(file);
    expect(result).toBe(repr);
  });
});

describe("Phase 8B - CoreEngine separation orchestration", () => {
  it("throws when separate() is called before open()", async () => {
    const engine = createCoreEngine({
      renderer: new RecordingRenderer(),
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await expect(engine.separate(BASE_SETTINGS)).rejects.toThrow(/requires open\(\) before separation/i);
  });

  it("creates exact legacy mode 6 layer order after open()", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    const project = await engine.separate({ ...BASE_SETTINGS, colors: 6 });

    expect(project.layers.map((layer) => layer.name)).toEqual([
      "WhiteBase",
      "Red",
      "Yellow",
      "Green",
      "Cyan",
      "Blue",
      "Magenta",
      "Black",
      "White",
      "Original",
    ]);
    expect(project.layers[0]?.name).toBe("WhiteBase");
    expect(project.layers.at(-1)?.name).toBe("Original");
    expect(project.layers.at(-1)?.visible).toBe(false);
    expect(project.separation?.createdLayerIds).toHaveLength(10);
  });

  it("creates exact legacy mode 12 layer order", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    const project = await engine.separate({ ...BASE_SETTINGS, colors: 12 });

    expect(project.layers.map((layer) => layer.name)).toEqual([
      "WhiteBase",
      "Red",
      "Orange",
      "Yellow",
      "Lime",
      "Green",
      "Mint",
      "Cyan",
      "Azure",
      "Blue",
      "Violet",
      "Magenta",
      "Rose",
      "Black",
      "White",
      "Original",
    ]);
  });

  it("inserts Gray before Black and preserves false overlay on White/WhiteBase", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    const project = await engine.separate({ ...BASE_SETTINGS, colors: 6, includeGray: true });

    expect(project.layers.map((layer) => layer.name)).toEqual([
      "WhiteBase",
      "Red",
      "Yellow",
      "Green",
      "Cyan",
      "Blue",
      "Magenta",
      "Gray",
      "Black",
      "White",
      "Original",
    ]);
    expect(project.layers.find((layer) => layer.name === "WhiteBase")?.overlay).toBe(false);
    expect(project.layers.find((layer) => layer.name === "White")?.overlay).toBe(false);
  });

  it("applies planner filters in order and overlay last", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    const project = await engine.separate({ ...BASE_SETTINGS, colors: 6 });
    const redLayerId = project.layers.find((layer) => layer.name === "Red")!.id;
    const redApply = renderer.ops.find(
      (op): op is Extract<RendererOp, { type: "applyFilters" }> => op.type === "applyFilters" && op.layerId === redLayerId,
    );

    expect(redApply?.filters[0]).toMatchObject({ kind: "separate-hue", hue: "Red", arc: 60, quadtone: false });
    expect(redApply?.filters.at(-1)).toMatchObject({ kind: "overlay", rgba: [1, 0, 0, 1] });
  });

  it("records hue overlays and z-order through the project model", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    const project = await engine.separate({ ...BASE_SETTINGS, colors: 12 });

    expect(project.layers.find((layer) => layer.name === "Azure")).toMatchObject({
      zIndex: 8,
      overlay: [0, 0.5, 1, 1],
    });
  });

  it("executes smart-merge operations from the planner", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram({ sixHueSplits: [5, 1, 5, 5, 5, 5] })),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    const project = await engine.separate({
      ...BASE_SETTINGS,
      colors: 6,
      smartMerge: true,
      smartMergeThreshold: 1,
    });

    expect(project.separation?.mergeOperations).toContainEqual({ sourceName: "Yellow", targetName: "Red" });
    expect(project.layers.map((layer) => layer.name)).not.toContain("Yellow");
    expect(renderer.ops).toContainEqual(
      expect.objectContaining({ type: "merge", blendMode: "linear-burn" }),
    );
  });

  it("rejects modes 3 and 4 on the Phase 8 branch", async () => {
    const renderer = new RecordingRenderer();
    const engine = createCoreEngine({
      decoder: fakeDecoder(fixture2x2()),
      renderer,
      histogramService: new FakeHistogramService(makeHistogram()),
    });

    await engine.open(new File([], "fixture.png", { type: "image/png" }));
    await expect(engine.separate({ ...BASE_SETTINGS, colors: 3 })).rejects.toThrow(/supports only legacy 6 or 12 modes/i);
    await expect(engine.separate({ ...BASE_SETTINGS, colors: 4 })).rejects.toThrow(/supports only legacy 6 or 12 modes/i);
  });

  it("keeps coming-soon symbols out of the active core path", () => {
    const engineSource = readFileSync(fileURLToPath(new URL("./engine.ts", import.meta.url)), "utf8");

    for (const forbidden of ["planGrayscale", "planTwoTone", "planTritone", "separate-tone-band"]) {
      expect(engineSource).not.toContain(forbidden);
    }
  });
});
