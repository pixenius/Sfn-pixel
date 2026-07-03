import type { LayerId, Point, RGBA } from "./primitives";

export type HistoryCommand =
  | { type: "setOverlay"; layerId: LayerId; rgba: RGBA }
  | { type: "setVisibility"; layerId: LayerId; visible: boolean }
  | { type: "setSaturation"; layerId: LayerId; value: number }
  | { type: "setLevels"; layerId: LayerId; levels: [number, number, number, number, number] }
  | { type: "setCurves"; layerId: LayerId; nodes: Point[]; linear: boolean }
  | { type: "mergeLayers"; sourceId: LayerId; targetId: LayerId }
  | { type: "removeLayer"; layerId: LayerId }
  | { type: "resetSeparation" };

// HistoryStore is built against CommandExecutor, not against CoreEngine
// directly. apps/web/domain provides the adapter that implements
// CommandExecutor by calling the real CoreEngine and capturing/restoring
// project snapshots.
export interface CommandExecutor {
  execute(command: HistoryCommand): Promise<void>;
  snapshot(): unknown;
  restore(snapshot: unknown): Promise<void>;
}

export interface HistoryStore {
  apply(command: HistoryCommand): Promise<void>;
  undo(): Promise<void>;
  redo(): Promise<void>;
  canUndo(): boolean;
  canRedo(): boolean;
}
