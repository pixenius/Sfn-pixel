import { histogramService } from "@sfn-ink-suite/algorithms";
import type { FilterSpec, Histogram, LayerModel, Project } from "@sfn-ink-suite/contracts";
import { createCoreEngine } from "@sfn-ink-suite/core";
import { createLegacyFilters } from "@sfn-ink-suite/renderer";
import type { FlatGlCoreModule } from "@sfn-ink-suite/renderer";
import { FIXTURE_NAMES, loadFixture, type FixtureName, type SourceImage } from "./fixtures";
import type { FlatGlRuntimeReport } from "./flatgl-runtime";
import { renderPlatePreview, renderSourcePreview } from "./plate-viewer";
import {
  DEFAULT_HARNESS_STATE,
  modeLabel,
  normalizeThresholds,
  settingsFromState,
  type HarnessMode,
  type HarnessState,
} from "./state";

interface HarnessUiOptions {
  root: HTMLElement;
  runtimeReport: FlatGlRuntimeReport;
  flatGlCore: FlatGlCoreModule | null;
}

interface RenderResult {
  project: Project;
  histogram: Histogram;
  source: SourceImage;
  constructibleFilters: number;
  failedFilters: string[];
}

const MODES: Array<{ value: HarnessMode; label: string }> = [
  { value: "grayscale", label: "Grayscale" },
  { value: "grayscale-2tone", label: "2-Tone" },
  { value: "tritone", label: "Tri-tone" },
];

export class HarnessUi {
  private state: HarnessState = { ...DEFAULT_HARNESS_STATE, thresholds: [...DEFAULT_HARNESS_STATE.thresholds] };
  private renderCount = 0;
  private readonly root: HTMLElement;
  private readonly runtimeReport: FlatGlRuntimeReport;
  private readonly flatGlCore: FlatGlCoreModule | null;

  constructor(options: HarnessUiOptions) {
    this.root = options.root;
    this.runtimeReport = options.runtimeReport;
    this.flatGlCore = options.flatGlCore;
  }

  mount(): void {
    this.root.innerHTML = `
      <div class="shell">
        <aside class="sidebar">
          <h1>SFN Ink-Suite Harness</h1>
          <div class="muted">Extension mode browser harness. Not legacy parity UI.</div>

          <h2>Runtime</h2>
          <div class="status" data-testid="runtime-status" data-ok="${String(this.runtimeReport.ok)}"></div>

          <h2>Fixture</h2>
          <div class="fixture-grid" data-testid="fixture-controls"></div>

          <label for="mode">Mode</label>
          <select id="mode" data-testid="mode-select"></select>

          <label for="tritone-desaturate">
            <input id="tritone-desaturate" data-testid="tritone-desaturate" type="checkbox" />
            Tritone desaturate
          </label>

          <h2>2-Tone Thresholds</h2>
          <label for="threshold-1">T1 <span data-testid="threshold-1-value"></span></label>
          <input id="threshold-1" data-testid="threshold-1" type="range" min="0.05" max="0.9" step="0.01" />
          <label for="threshold-2">T2 <span data-testid="threshold-2-value"></span></label>
          <input id="threshold-2" data-testid="threshold-2" type="range" min="0.05" max="0.9" step="0.01" />
          <label for="threshold-3">T3 <span data-testid="threshold-3-value"></span></label>
          <input id="threshold-3" data-testid="threshold-3" type="range" min="0.05" max="0.98" step="0.01" />

          <h2>Histogram</h2>
          <div class="readout" data-testid="histogram-summary"></div>
        </aside>

        <main class="main">
          <section>
            <h2>Source</h2>
            <canvas class="source-preview" data-testid="source-preview"></canvas>
          </section>
          <section>
            <h2>twelveHueSplits</h2>
            <div class="split-grid" data-testid="twelve-splits"></div>
          </section>
          <section>
            <h2>Plates</h2>
            <div class="status" data-testid="render-status" data-ok="true"></div>
            <div class="plates" data-testid="plates"></div>
          </section>
        </main>
      </div>
    `;

    this.bindControls();
    void this.render();
  }

  private bindControls(): void {
    const fixtureControls = this.requireElement("[data-testid='fixture-controls']");
    fixtureControls.innerHTML = FIXTURE_NAMES
      .map((name) => `<button type="button" data-fixture="${name}">${name}</button>`)
      .join("");
    fixtureControls.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => {
        this.state.fixture = (button as HTMLButtonElement).dataset.fixture as FixtureName;
        void this.render();
      });
    });

    const modeSelect = this.requireElement<HTMLSelectElement>("[data-testid='mode-select']");
    modeSelect.innerHTML = MODES
      .map((mode) => `<option value="${mode.value}">${mode.label}</option>`)
      .join("");
    modeSelect.addEventListener("change", () => {
      this.state.mode = modeSelect.value as HarnessMode;
      void this.render();
    });

    const tritone = this.requireElement<HTMLInputElement>("[data-testid='tritone-desaturate']");
    tritone.addEventListener("change", () => {
      this.state.tritoneDesaturate = tritone.checked;
      void this.render();
    });

    [0, 1, 2].forEach((index) => {
      const input = this.requireElement<HTMLInputElement>(`[data-testid='threshold-${index + 1}']`);
      input.addEventListener("input", () => {
        const next: [number, number, number] = [...this.state.thresholds];
        next[index] = Number(input.value);
        this.state.thresholds = normalizeThresholds(next);
        void this.render();
      });
    });
  }

  private async render(): Promise<void> {
    this.renderCount++;
    this.syncControls();
    this.writeRuntimeStatus();

    try {
      const result = await this.calculate();
      this.draw(result);
    } catch (error) {
      const status = this.requireElement("[data-testid='render-status']");
      status.setAttribute("data-ok", "false");
      status.textContent = error instanceof Error ? error.message : String(error);
    }
  }

  private async calculate(): Promise<RenderResult> {
    const source = await loadFixture(this.state.fixture);
    const histogram = histogramService.calculate(source.pixels, source.width, source.height);
    const settings = settingsFromState(this.state);
    const engine = createCoreEngine({ sourceLayerId: "source-layer", histogram });
    const project = await engine.separate(settings);
    const rendererProbe = this.probeFilters(project.layers);
    return { project, histogram, source, ...rendererProbe };
  }

  private probeFilters(layers: LayerModel[]): { constructibleFilters: number; failedFilters: string[] } {
    if (!this.flatGlCore) {
      return { constructibleFilters: 0, failedFilters: ["flat-gl-core-unavailable"] };
    }

    let constructibleFilters = 0;
    const failedFilters: string[] = [];
    for (const layer of layers.filter((candidate) => candidate.sourceKind === "plate")) {
      try {
        constructibleFilters += createLegacyFilters(this.flatGlCore, stripOverlay(layer.filters)).length;
      } catch (error) {
        failedFilters.push(`${layer.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return { constructibleFilters, failedFilters };
  }

  private draw(result: RenderResult): void {
    renderSourcePreview(this.requireElement<HTMLCanvasElement>("[data-testid='source-preview']"), result.source);
    this.drawSplits(result.histogram);
    this.drawPlates(result.project.layers, result.source);
    this.drawHistogramSummary(result);
  }

  private drawSplits(histogram: Histogram): void {
    const container = this.requireElement("[data-testid='twelve-splits']");
    container.innerHTML = histogram.twelveHueSplits
      .map((value, index) => `<div class="split"><strong>${index}</strong><br />${value}</div>`)
      .join("");
  }

  private drawPlates(layers: LayerModel[], source: SourceImage): void {
    const plates = layers.filter((layer) => layer.sourceKind === "plate");
    const container = this.requireElement("[data-testid='plates']");
    container.innerHTML = "";

    for (const layer of plates) {
      const article = document.createElement("article");
      article.className = "plate";
      article.dataset.testid = "plate-card";
      article.innerHTML = `
        <h3>${layer.name}</h3>
        <canvas></canvas>
        <div class="plate-meta">
          visible=${String(layer.visible)}<br />
          blend=${layer.blendMode ?? "none"}<br />
          filters=${layer.filters.map((filter) => filter.kind).join(" -> ")}
        </div>
      `;
      const canvas = article.querySelector("canvas");
      if (!canvas) {
        throw new Error("plate canvas missing");
      }
      renderPlatePreview(canvas, source, layer);
      container.appendChild(article);
    }

    const status = this.requireElement("[data-testid='render-status']");
    status.setAttribute("data-ok", "true");
    status.setAttribute("data-render-count", String(this.renderCount));
    status.setAttribute("data-plate-count", String(plates.length));
    status.textContent = `${modeLabel(this.state.mode)} rendered ${plates.length} plates. render=${this.renderCount}`;
  }

  private drawHistogramSummary(result: RenderResult): void {
    const target = this.requireElement("[data-testid='histogram-summary']");
    target.textContent = [
      `fixture=${result.source.name}`,
      `size=${result.source.width}x${result.source.height}`,
      `transparent=${result.source.transparentPixels}`,
      `white=${result.histogram.white}`,
      `black=${result.histogram.black}`,
      `gray=${result.histogram.gray}`,
      `constructibleFilters=${result.constructibleFilters}`,
      `filterFailures=${result.failedFilters.length}`,
    ].join("\n");
    target.setAttribute("data-transparent-count", String(result.source.transparentPixels));
    target.setAttribute("data-filter-failures", String(result.failedFilters.length));
  }

  private writeRuntimeStatus(): void {
    const status = this.requireElement("[data-testid='runtime-status']");
    status.setAttribute("data-ok", String(this.runtimeReport.ok));
    status.textContent = [
      `format=${this.runtimeReport.moduleFormat}`,
      `source=${this.runtimeReport.source}`,
      `topLevelFilter=${String(this.runtimeReport.hasTopLevelFilter)}`,
      `topLevelDefaultVertex=${String(this.runtimeReport.hasTopLevelDefaultVertex)}`,
      `hookedFilter=${String(this.runtimeReport.hasHookedFilter)}`,
      `hookedDefaultVertex=${String(this.runtimeReport.hasHookedDefaultVertex)}`,
      `pixiEmbedded=${String(this.runtimeReport.pixiEmbedded)}`,
      `peerPixiExpected=${String(this.runtimeReport.peerPixiExpected)}`,
      `exports=${this.runtimeReport.exportNames.length}`,
      this.runtimeReport.error ? `error=${this.runtimeReport.error}` : "",
    ].filter(Boolean).join("\n");
  }

  private syncControls(): void {
    this.requireElement<HTMLSelectElement>("[data-testid='mode-select']").value = this.state.mode;
    this.requireElement<HTMLInputElement>("[data-testid='tritone-desaturate']").checked = this.state.tritoneDesaturate;
    FIXTURE_NAMES.forEach((name) => {
      const button = this.requireElement<HTMLButtonElement>(`[data-fixture='${name}']`);
      button.dataset.active = String(name === this.state.fixture);
    });
    this.state.thresholds.forEach((value, index) => {
      this.requireElement<HTMLInputElement>(`[data-testid='threshold-${index + 1}']`).value = String(value);
      this.requireElement(`[data-testid='threshold-${index + 1}-value']`).textContent = value.toFixed(2);
    });
  }

  private requireElement<T extends Element = HTMLElement>(selector: string): T {
    const element = this.root.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Missing harness element ${selector}`);
    }
    return element;
  }
}

function stripOverlay(filters: FilterSpec[]): FilterSpec[] {
  return filters.filter((filter) => filter.kind !== "overlay");
}
