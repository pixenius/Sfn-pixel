# Architecture

## Evidence Base

This dossier is based on the deployed static build in `app.inkseps.com/` and the available source maps:

- `app.inkseps.com/static/js/main.bd75b0ba.chunk.js.map` includes recoverable application source paths and `sourcesContent`.
- `app.inkseps.com/static/js/2.f71ca327.chunk.js.map` includes third-party module paths and a minified `@flat-gl/core/dist/flat-gl.min.js` source.
- CSS source maps are present for both app and vendor CSS.

The app source tree can be largely reconstructed by path and content from `main.bd75b0ba.chunk.js.map`. The image-processing library source is not pristine; `@flat-gl/core` is recoverable only as a bundled/minified distribution.

## Application Shape

The application is a Create React App single-page app using Metronic layout scaffolding. The business app is a serigraphy/screen-printing color separation editor named InkSeps.

Top-level runtime:

1. `index.js` initializes React, Redux, Metronic providers, and a singleton `FlatGL`.
2. `app/App.js` owns selected layer and layer-list React state.
3. `app/Routes.js` gates browser support, auth, legal pages, download, and the main layout.
4. `app/BasePage.js` owns editor UI settings and routes `/` and `/editor`.
5. `app/FlatGL.js` wraps `@flat-gl/core` for import, separation, preview mirroring, reset, new project, and export.

## Major Subsystems

### UI Shell

- `_metronic/layout/*`: layout, header, aside, footer, mobile header, theme, splash.
- `_metronic/_assets/js/*`: Metronic DOM utilities and widgets.
- `_metronic/i18n/*`: locale provider and language switching.

### Auth and Backend

- Redux slice: `app/modules/Auth/_redux/authRedux.js`.
- API client functions: `app/modules/Auth/_redux/authCrud.js`.
- Axios interceptor: `redux/setupAxios.js`.
- Download audit/authorization call: `app/pages/DownloadPage.js` posts separation metadata to `${REACT_APP_API_URL}/separate`.

### Separation Editor

- `FlatGL` singleton contains:
  - `canvas`: primary `@flat-gl/core` canvas.
  - `previewSurfaceA`: mirrored preview surface for selected layer display.
  - `hues`, `includeGray`, `smartMerge`: separation settings.
  - `file`: imported source file.
- `DashboardPage` imports an image.
- `EditorPage` renders split/full preview.
- `AsideMenuList` manages separation options, layer list, editor controls, view mode, and shirt/background color.
- `Layer*` components mutate layer filters and lifecycle operations.

## Pages and Routes

- `/`: dashboard/import page.
- `/editor`: editor workspace.
- `/download`: authenticated export flow.
- `/auth/login`, `/auth/registration`, `/auth/forgot-password`, `/auth/reset-password`: auth pages.
- `/logout`: logout.
- `/privacy-policy`: static legal page.
- `/terms-and-conditions`: static legal page.
- `/error`: error examples.
- `/unsupported`: unsupported browser page.
- `/user-profile`: lazy placeholder/coming-soon profile area.

## Key Architectural Observations

- The real domain state is mostly outside Redux and outside immutable React state. It lives in mutable `@flat-gl/core` objects referenced by the `FlatGL` singleton.
- Redux is used only for auth and persisted token state.
- Cookies persist editor preferences: `hueRadio`, `smartMerge`, `includeGray`, and `viewMode`.
- Layer operations are immediate imperative mutations on layer objects: filters, names, visibility, merge, remove, render, export.
- Source maps expose enough React source to rebuild the app structure, but not the original `@flat-gl/core` source modules.

