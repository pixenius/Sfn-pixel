import type { LayerId, ProjectId } from "./primitives";

// `effect.applied` carries a closed string union instead of an opaque id,
// since only two effects exist (core-events.md, separation-engine.md).
export type CoreEvent =
  | { type: "layer.added"; layerId: LayerId }
  | { type: "layer.removed"; layerId: LayerId }
  | { type: "layers.updated" }
  | { type: "layers.moved"; layerIds: [LayerId, LayerId] }
  | { type: "effect.applied"; effect: "separate" | "toggle-gray" }
  | { type: "project.opened"; projectId: ProjectId }
  | { type: "project.cleared"; projectId: ProjectId }
  | { type: "project.destroyed"; projectId: ProjectId };
