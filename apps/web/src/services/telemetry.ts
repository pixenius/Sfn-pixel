import type { TelemetryService } from "@sfn-ink-suite/contracts";

// Decision 4 (blueprint Section 10) requires trackExport to never block or
// throw into the export flow, even before the real call is wired up in
// Phase 11 — so this is a real no-op, not a throwing stub.
export const telemetryService: TelemetryService = {
  trackExport() {
    // intentionally empty until Phase 11
  },
};
