import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { FlatGlCoreModule, FlatGlFilter, FlatGlLayer } from "../flatgl/types";
import { LUMINANCE_FRAG, TONE_BAND_FRAG } from "../adapter/customFilters";
import { FlatGlRendererAdapter, getFlatGlDistributionInfo, loadFlatGlCore } from "../index";

const fakeState = {
  destroyedCanvases: 0,
  destroyedLayers: 0,
  destroyedSurfaces: 0,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function fixtureDataUrl(): string {
  const fixturePath = path.join(__dirname, "../../../../tests/fixtures/rgb-small.png");
  const bytes = fs.readFileSync(fixturePath);
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

class FakeSurface {
  element = {} as HTMLCanvasElement;
  width: number;
  height: number;
  container: HTMLElement | null = null;
  destroyed = false;

  constructor(options?: unknown) {
    this.width = isRecord(options) && typeof options.width === "number" ? options.width : 1;
    this.height = isRecord(options) && typeof options.height === "number" ? options.height : 1;
  }

  setContainer(element: HTMLElement): void {
    this.container = element;
  }

  unsetContainer(): void {
    this.container = null;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  readPixels(_x: number, _y: number, width = this.width, height = this.height): Uint8Array {
    return new Uint8Array(width * height * 4);
  }

  destroy(): void {
    this.destroyed = true;
    fakeState.destroyedSurfaces++;
  }
}

class FakeCanvas extends FakeSurface {
  layers: FakeLayer[] = [];

  addLayer(source?: string): FakeLayer {
    const layer = new FakeLayer(this, source);
    this.layers.push(layer);
    return layer;
  }

  removeLayer(layer: FakeLayer): FakeCanvas {
    this.layers = this.layers.filter((candidate) => candidate !== layer);
    return this;
  }

  override destroy(): void {
    this.destroyed = true;
    fakeState.destroyedCanvases++;
  }
}

class FakeLayer implements FlatGlLayer {
  static nextId = 0;

  name: string;
  visible = true;
  zIndex: number;
  blendMode?: number;
  filters: FlatGlFilter[] = [];
  uuid: string;
  width = 2;
  height = 2;
  pixels = new Uint8Array(16);

  constructor(public parent: FakeCanvas, readonly source?: string) {
    FakeLayer.nextId++;
    this.uuid = `fake-layer-${FakeLayer.nextId}`;
    this.name = source ? "Fixture Layer" : "Empty Layer";
    this.zIndex = parent.layers.length;
    this.pixels.fill(FakeLayer.nextId);
  }

  applyFilters(filters = this.filters): FakeLayer {
    this.filters = filters;
    return this;
  }

  mergeInto(target: FlatGlLayer, blendMode?: number): FlatGlLayer {
    target.name = `${target.name}+${this.name}`;
    target.blendMode = blendMode;
    this.remove(true);
    return target;
  }

  clone(addToStage = false): FakeLayer {
    const clone = new FakeLayer(this.parent, this.source);
    clone.name = `${this.name} copy`;
    clone.visible = this.visible;
    clone.filters = [...this.filters];
    clone.pixels = new Uint8Array(this.pixels);
    if (addToStage) {
      this.parent.layers.push(clone);
    }
    return clone;
  }

  export(): Uint8Array {
    return new Uint8Array(this.pixels);
  }

  remove(_destroy = false): void {
    this.parent.removeLayer(this);
  }

  destroy(): void {
    fakeState.destroyedLayers++;
  }
}

class FakeFilter implements FlatGlFilter {
  constructor(readonly kind: string, readonly args: unknown[]) {}
}

function filterConstructor(kind: string): new (...args: unknown[]) => FlatGlFilter {
  return class extends FakeFilter {
    constructor(...args: unknown[]) {
      super(kind, args);
    }
  };
}

// Simulates a raw PIXI.Filter constructor — used to test LuminanceFilter and
// SeparateToneBandFilter construction when core.Filter is available.
class FakePixiFilter implements FlatGlFilter {
  constructor(
    readonly vertexSrc: string,
    readonly fragmentSrc: string,
    readonly uniforms?: Record<string, unknown>,
  ) {}
}

function createFakeCore(): FlatGlCoreModule {
  return {
    Surface: FakeSurface,
    Canvas: FakeCanvas,
    Layer: FakeLayer,
    OverlayFilter: filterConstructor("OverlayFilter"),
    SaturationFilter: filterConstructor("SaturationFilter"),
    LevelsFilter: filterConstructor("LevelsFilter"),
    CurvesFilter: filterConstructor("CurvesFilter"),
    SeparateRedFilter: filterConstructor("SeparateRedFilter"),
    SeparateOrangeFilter: filterConstructor("SeparateOrangeFilter"),
    SeparateYellowFilter: filterConstructor("SeparateYellowFilter"),
    SeparateLimeFilter: filterConstructor("SeparateLimeFilter"),
    SeparateGreenFilter: filterConstructor("SeparateGreenFilter"),
    SeparateMintFilter: filterConstructor("SeparateMintFilter"),
    SeparateCyanFilter: filterConstructor("SeparateCyanFilter"),
    SeparateAzureFilter: filterConstructor("SeparateAzureFilter"),
    SeparateBlueFilter: filterConstructor("SeparateBlueFilter"),
    SeparateVioletFilter: filterConstructor("SeparateVioletFilter"),
    SeparateMagentaFilter: filterConstructor("SeparateMagentaFilter"),
    SeparateRoseFilter: filterConstructor("SeparateRoseFilter"),
    SeparateBlackFilter: filterConstructor("SeparateBlackFilter"),
    SeparateGrayFilter: filterConstructor("SeparateGrayFilter"),
    SeparateWhiteFilter: filterConstructor("SeparateWhiteFilter"),
    SeparateWhiteBaseFilter: filterConstructor("SeparateWhiteBaseFilter"),
    BLEND_MODE: { LINEAR_BURN: 100 },
  };
}

function createFakeCoreWithRawFilter(): FlatGlCoreModule {
  return {
    ...createFakeCore(),
    Filter: FakePixiFilter as unknown as FlatGlCoreModule["Filter"],
    defaultVertex: "attribute vec2 aVertexPosition;",
  };
}

describe("FlatGL distribution locator", () => {
  it("finds the recovered @flat-gl/core minified source-map entry", () => {
    const distribution = getFlatGlDistributionInfo();

    expect(distribution.available).toBe(true);
    expect(distribution.sourceName).toContain("@flat-gl/core/dist/flat-gl.min.js");
    expect(distribution.exports).toContain("Canvas");
    expect(distribution.exports).toContain("Layer");
    expect(distribution.exports).toContain("SeparateRedFilter");
  });

  it("requires an installed or injected @flat-gl/core runtime for live rendering", () => {
    expect(() => loadFlatGlCore()).toThrow(/not installed or injected/);
  });
});

describe("Renderer contract over FlatGL adapter", () => {
  it("can be constructed", () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });

    expect(renderer).toBeInstanceOf(FlatGlRendererAdapter);
  });

  it("creates and destroys a surface", () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const surface = renderer.createSurface({ size: { width: 12, height: 8 } });

    surface.resize({ width: 4, height: 4 });
    expect(surface.readPixels(0, 0)).toBeInstanceOf(Uint8Array);
    surface.destroy();
  });

  it("creates a layer from a fixture image data URL", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    expect(layer.id).toMatch(/^fake-layer-/);
    expect(layer.name).toBe("Fixture Layer");
    expect(layer.visible).toBe(true);
  });

  it("toggles layer visibility", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    renderer.setVisibility(layer, false);

    expect(layer.visible).toBe(false);
  });

  it("applies display, separation, and blend filters without throwing", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    await renderer.applyFilters(layer, [
      { kind: "overlay", rgba: [1, 0, 0, 1] },
      { kind: "saturation", value: 0.25 },
      { kind: "levels", minInput: 0, gamma: 1, maxInput: 1, minOutput: 0, maxOutput: 1 },
      { kind: "curves", nodes: [[0, 0], [1, 1]], linear: true },
      { kind: "separate-hue", hue: "Red", arc: 60, quadtone: false },
      { kind: "separate-black", quadtone: false },
      { kind: "separate-gray", quadtone: true },
      { kind: "separate-white", quadtone: false },
      { kind: "separate-whitebase", quadtone: true },
      { kind: "blend", mode: "linear-burn" },
    ]);

    expect(layer.filters).toHaveLength(10);
  });

  it("extracts layer pixels as Uint8Array", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    expect(renderer.extractPixels(layer)).toBeInstanceOf(Uint8Array);
    expect(renderer.extractPixels(layer)).toHaveLength(16);
  });

  it("clones a layer", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const layer = await renderer.createLayer(fixtureDataUrl());
    const clone = await renderer.clone(layer);

    expect(clone.id).not.toBe(layer.id);
    expect(clone.name).toContain("copy");
  });

  it("merges source into target and removes source from the adapter registry", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const target = await renderer.createLayer(fixtureDataUrl());
    const source = await renderer.createLayer(fixtureDataUrl());

    await renderer.merge(source, target, "linear-burn");

    expect(target.name).toContain("+Fixture Layer");
    expect(() => renderer.extractPixels(source)).toThrow(/unknown render layer/);
  });

  it("removes layers and releases resources on destroy", async () => {
    fakeState.destroyedCanvases = 0;
    fakeState.destroyedLayers = 0;
    fakeState.destroyedSurfaces = 0;
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    renderer.createSurface({ size: { width: 1, height: 1 } });
    await renderer.createLayer(fixtureDataUrl());

    renderer.destroy();

    expect(fakeState.destroyedCanvases).toBe(1);
    expect(fakeState.destroyedLayers).toBe(1);
    expect(fakeState.destroyedSurfaces).toBe(1);
  });
});

describe("Phase 3 — LuminanceFilter and SeparateToneBandFilter", () => {
  it("throws with a clear deferred message when core.Filter is absent", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCore() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    await expect(
      renderer.applyFilters(layer, [{ kind: "luminance" }]),
    ).rejects.toThrow(/raw PIXI\.Filter/);

    await expect(
      renderer.applyFilters(layer, [{ kind: "separate-tone-band", lower: 0, upper: 0.25, softness: 0 }]),
    ).rejects.toThrow(/raw PIXI\.Filter/);
  });

  it("constructs LuminanceFilter using core.Filter when available", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCoreWithRawFilter() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    await renderer.applyFilters(layer, [{ kind: "luminance" }]);

    expect(layer.filters).toHaveLength(1);
    expect(layer.filters[0]).toMatchObject({ kind: "luminance" });
  });

  it("LuminanceFilter receives the Rec.601 GLSL fragment source", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCoreWithRawFilter() });
    const layer = await renderer.createLayer(fixtureDataUrl());
    await renderer.applyFilters(layer, [{ kind: "luminance" }]);

    // The fake PIXI.Filter stores fragmentSrc — verify the correct shader was passed.
    const record = (renderer as unknown as { layers: Map<string, { legacyLayer: FlatGlLayer }> }).layers
      .values().next().value;
    const pixiFilter = record?.legacyLayer.filters[0] as FakePixiFilter | undefined;
    expect(pixiFilter?.fragmentSrc).toBe(LUMINANCE_FRAG);
  });

  it("constructs SeparateToneBandFilter with lower/upper/softness uniforms", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCoreWithRawFilter() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    await renderer.applyFilters(layer, [
      { kind: "separate-tone-band", lower: 0.25, upper: 0.5, softness: 0 },
    ]);

    const record = (renderer as unknown as { layers: Map<string, { legacyLayer: FlatGlLayer }> }).layers
      .values().next().value;
    const pixiFilter = record?.legacyLayer.filters[0] as FakePixiFilter | undefined;
    expect(pixiFilter?.fragmentSrc).toBe(TONE_BAND_FRAG);
    expect(pixiFilter?.uniforms).toMatchObject({ uLower: 0.25, uUpper: 0.5, uSoftness: 0 });
  });

  it("applies a full Grayscale chain [luminance, separate-gray] without throwing", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCoreWithRawFilter() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    await renderer.applyFilters(layer, [
      { kind: "luminance" },
      { kind: "separate-gray", quadtone: false },
    ]);

    expect(layer.filters).toHaveLength(2);
  });

  it("applies a full 2-Tone WhiteBase chain [luminance, separate-whitebase] without throwing", async () => {
    const renderer = new FlatGlRendererAdapter({ flatGlCore: createFakeCoreWithRawFilter() });
    const layer = await renderer.createLayer(fixtureDataUrl());

    await renderer.applyFilters(layer, [
      { kind: "luminance" },
      { kind: "separate-whitebase", quadtone: true },
    ]);

    expect(layer.filters).toHaveLength(2);
  });
});
