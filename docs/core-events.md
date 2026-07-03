# Core Events

## Event Emitter API

Recovered event support is on `Canvas`, not `Surface` or `Layer`.

```ts
type CoreEventName =
  | "layer.added"
  | "layer.removed"
  | "layers.updated"
  | "layers.moved"
  | "canvas.effect.applied"
  | "canvas.opened"
  | "canvas.cleared"
  | "canvas.destroyed";

type CoreListenerFn = (canvas: Canvas, payload?: unknown) => void;

interface CoreListener {
  type: string;
  listener: CoreListenerFn;
}

interface CoreEventEmitter {
  on(type: CoreEventName | CoreEventName[], listener: CoreListenerFn): () => void;
  off(listenerOrListeners: CoreListener | CoreListener[]): void;
  emit(type: CoreEventName, payload?: unknown): this;
}
```

`on()` returns an unsubscribe closure. Internally it stores listener records in `canvas.listeners`.

## Core Event Table

| Event | Emitted By | Payload | Side Effects Already Performed |
|---|---|---:|---|
| `layer.added` | `Canvas.addLayerToStage` | none | Layer inserted into `layers`, z-indexes updated, sprite added to stage |
| `layers.updated` | `Canvas.addLayerToStage` | none | Same as above |
| `layer.removed` | `Canvas.removeLayerFromStage` | none | Layer removed from `layers`, sprite removed from stage |
| `layers.updated` | `Canvas.removeLayerFromStage` | none | Same as above |
| `layers.moved` | `Canvas.swapLayerPositions` | none | Two layers swapped in `layers`, z-index values swapped |
| `layers.updated` | `Canvas.swapLayerPositions` | none | Same as above |
| `layer.removed` | `Canvas.removeLayer` | none | Layer spliced from `layers`; `activeLayer` repaired |
| `canvas.effect.applied` | `Canvas.applyEffect` | effect instance | Effect instance constructed and pushed to `effects` |
| `canvas.opened` | `Canvas.open` | none | Input source loaded through openFile/openString/openSprite |
| `canvas.cleared` | `Canvas.clear` | none | Layers destroyed, `layers=[]`, surface reset |
| `canvas.destroyed` | `Canvas.destroy` | none | Surface destroyed |

## Event Flow Diagram

```mermaid
flowchart TD
  A[Canvas.addLayer] --> B[Layer constructed]
  B --> C[addLayerToStage]
  C --> D[emit layer.added]
  C --> E[emit layers.updated]

  F[Layer.remove] --> G[Layer.destroy optional]
  G --> H[Canvas.removeLayer]
  H --> I[emit layer.removed]

  J[Canvas.applyEffect] --> K[new Effect]
  K --> L[effects.push]
  L --> M[emit canvas.effect.applied]

  N[Canvas.open] --> O[openFile/openString/openSprite]
  O --> P[emit canvas.opened]
```

## Integration Risk

`Canvas.on()` has no duplicate-listener guard. The current React app registers listeners inside render flow, so a reimplementation should make event subscription lifecycle explicit and idempotent.

