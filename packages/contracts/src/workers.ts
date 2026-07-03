import type { LayerId } from "./primitives";
import type { Histogram } from "./histogram";
import type { SeparationPlan, SeparationSettings } from "./separation";
import type { ImageExportOptions } from "./export";

export interface WorkerTask<TInput, TOutput> {
  run(input: TInput): Promise<TOutput>;
}

// Implementations of AlgorithmWorkerApi satisfy HistogramService,
// SeparationPlanner, and PngEncoder through a postMessage proxy with
// identical call shapes, so core depends on the plain contracts, not on
// workers directly.
export interface AlgorithmWorkerApi {
  calculateHistogram: WorkerTask<{ pixels: Uint8Array; width: number; height: number }, Histogram>;
  planSeparation: WorkerTask<
    { sourceLayerId: LayerId; histogram: Histogram; settings: SeparationSettings },
    SeparationPlan
  >;
  encodePng: WorkerTask<
    { pixels: Uint8Array; width: number; height: number; options: ImageExportOptions },
    Uint8Array
  >;
}
