# State Management

## Redux State

Redux is used for authentication only.

Slice: `auth`

```text
auth.user
auth.authToken
```

Actions:

- `Login`
- `Logout`
- `Register`
- `UserRequested`
- `UserLoaded`
- `SetUser`

Persistence:

- `redux-persist` stores only `authToken`.

Side effects:

- Redux Saga requests the current user after login/register.
- `AuthInit` requests `/me` before rendering when a token exists.
- Axios attaches `Authorization: Bearer <token>`.

## React State

Global app-level React state in `app/App.js`:

- `currentLayer`
- `layers`

Editor UI state in `BasePage.js`:

- `pageLoader`
- `smartMerge`
- `includeGray`
- `viewMode`
- `shirtColor`

Sidebar state in `AsideMenuList.js`:

- `twoTone`
- `hueRadio`
- `openDialog`
- `shirtColorPicker`
- `anchorEl` for shirt color popover

Layer editor state:

- `LayerColor`: `color`, overlay visibility.
- `LayerSaturation`: saturation slider value.
- `LayerLevels`: levels array plus three UI slider states.
- `LayerCurves`: curve nodes and linear/non-linear mode.
- `LayerMerge`: popover anchor.
- `LayerVisibilityToggle`: local visible mirror.
- `CurvesEditor`: current node and dragging state.

## Mutable Engine State

The critical state lives in `FlatGL` and `@flat-gl/core` objects:

- `flatGl.canvas.layers`
- `flatGl.canvas.effects`
- `flatGl.canvas.activeLayer`
- `layer.filters`
- `layer.visible`
- `layer.name`
- `layer.originalOverlayColor`
- `filter.enabled`
- `filter.uniforms`
- PixiJS sprites/textures/stage children

React state frequently mirrors these objects rather than owning them.

## State Mutation Inventory

### Project and Canvas

- `FlatGL.open(file)` sets `this.file`.
- `FlatGL.applyEffect()` calls `canvas.applyEffect(SeparateCanvasEffect, ...)`.
- `FlatGL.updateGray()` calls `canvas.applyEffect(ToggleGraySeparationEffect, ...)`.
- `FlatGL.reset()` directly splices `canvas.layers`.
- `FlatGL.new()` replaces `this.canvas`, clears mirrored surfaces, destroys old canvas, nulls file.
- `canvas.on(["canvas.effect.applied", "canvas.cleared", "canvas.destroyed", "layer.removed"], refreshLayers)` registers listeners in render flow.

### Layer Selection

- `App.setCurrentLayer(layer)` re-enables overlay filters on the previous layer and sets current layer.
- `refreshLayers()` rebuilds reversed layer list from `flatGl.canvas.layers`.

### Layer Lifecycle

- `Layer.remove()` / `currentLayer.remove()` removes layer.
- `layer.mergeInto(selectedLayer, 100)` merges a layer into another.
- `layer.visible = !layer.visible` toggles layer visibility.
- `layer.cloneToSurface(flatGl.previewSurfaceA)` creates preview content.
- `layer.setThumbnailContainer(...)` and `unsetThumbnailContainer()` attach thumbnails.

### Filters and Image Adjustments

- `layer.setFilter(OverlayFilter, [rgba])`
- `filter.enabled = !filter.enabled`
- `layer.name = ...`
- `layer.setFilter(SaturationFilter, [[value / 100]])`
- `layer.setFilter(LevelsFilter, [levels])`
- `layer.removeFilter(LevelsFilter)`
- `layer.setFilter(CurvesFilter, [nodes, curveLinear])`
- `layer.removeFilter(CurvesFilter)`

### Direct Array/Object Mutations

Potentially risky in React terms:

- `levels[0] = ...`, `levels[1] = ...`, etc. in `LayerLevels`.
- `setLevels(levels)` reuses the same array reference before derived state updates.
- `curveNodes.push(point)`.
- `curveNodes[currentNode][0] = ...`.
- `curveNodes.sort(...)`.
- `flatGl.canvas.layers.splice(...)`.
- `components.push(...)` and `list.push(...)` are local render construction and not persistent state.

## Event Model

`@flat-gl/core` emits:

- `canvas.effect.applied`
- `canvas.cleared`
- `canvas.destroyed`
- `layer.removed`
- `layer.added`
- `layers.updated`
- `canvas.opened`

The app listens mainly for layer list refresh, but listener registration occurs directly inside `App` render, which may accumulate duplicate listeners.

