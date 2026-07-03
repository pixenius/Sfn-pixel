import type { AlgorithmWorkerApi } from "@sfn-ink-suite/contracts";

const NOT_IMPLEMENTED = async (fn: string): Promise<never> => {
  throw new Error(`@sfn-ink-suite/workers: ${fn} is not implemented yet (optional, wired in Phase 8 at the earliest).`);
};

// Implementations here must stay call-compatible with HistogramService,
// SeparationPlanner, and PngEncoder in @sfn-ink-suite/contracts so core can
// swap an in-process call for a worker-backed one without changing call
// sites (blueprint Section 2.2).
export const algorithmWorkerApi: AlgorithmWorkerApi = {
  calculateHistogram: {
    run: () => NOT_IMPLEMENTED("calculateHistogram"),
  },
  planSeparation: {
    run: () => NOT_IMPLEMENTED("planSeparation"),
  },
  encodePng: {
    run: () => NOT_IMPLEMENTED("encodePng"),
  },
};
