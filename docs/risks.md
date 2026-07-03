# Risks

## Source Recovery Risks

- App source is well recovered from source maps, but source maps are deployed publicly.
- `@flat-gl/core` original source is not recovered, only a minified distribution.
- Any rebuild must either obtain original `@flat-gl/core` source or reimplement its behavior from observed APIs and minified behavior.

## Architecture Risks

- Business state is stored in mutable engine objects, not a normalized project model.
- React state mirrors layer objects by reference, making UI consistency dependent on manual refresh calls and engine events.
- `flatGl.canvas.on(...)` is called in `App` render, likely registering duplicate event listeners across renders.
- The singleton `FlatGL` makes multi-project, multi-tab, or test isolation harder.

## Data Integrity Risks

- Levels and curves mutate arrays in place before setting state.
- Reset directly splices `canvas.layers` and manually destroys sprites.
- `LayerThumbnail` temporarily clears mirrored surface arrays when `mirror={false}`, which can affect global preview behavior if cleanup fails.
- Overlay filters are disabled/re-enabled around export; failure mid-export could leave preview state wrong.

## Product and Domain Risks

- No undo/redo or operation history exists.
- Layer edits are destructive from a workflow perspective.
- There is no explicit serializable project format.
- Rebuild requirements need to decide whether output must match `@flat-gl/core` pixel-for-pixel.

## Auth and Backend Risks

- Export depends on a successful `/separate` backend call even though actual ZIP generation is local.
- Download metadata includes image histogram and selected colors.
- API URL and app/version are environment-driven in source but compiled into production bundle.

## Browser and Rendering Risks

- Browser support check is user-agent based and broad.
- WebGL/Pixi extraction can differ by device/GPU/driver.
- Export relies on WebGL readback, which can be slow or memory-heavy for large images.
- `preserveDrawingBuffer` is false in surface config; export works through Pixi extraction, but any future change should be tested carefully.

## Security and Privacy Risks

- Source maps expose the original application code and endpoint structure.
- Auth token is persisted in browser storage.
- ZIP export names include color RGB values and original file name.

## Maintainability Risks

- Metronic template code dominates the tree and obscures business logic.
- Domain concepts are implicit in UI components and `FlatGL`, not isolated services.
- Many operations rely on string layer names such as `Original`, `WhiteBase`, `White`, and `Gray`.
- Some UI controls are wrapped as coming-soon but still partially wired.

