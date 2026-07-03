# Dependencies

## Runtime Frameworks

- React and ReactDOM.
- React Router / React Router DOM.
- Redux Toolkit, Redux, React Redux.
- Redux Saga.
- Redux Persist.
- Redux Thunk is bundled but not central in the recovered app flow.

## UI Libraries

- Metronic/Keenthemes layout assets.
- Material UI Core and Styles.
- React Bootstrap.
- Font Awesome.
- Flaticon and Flaticon2.
- Keenthemes icon font.
- Socicon.
- Perfect Scrollbar.
- Popper / React Overlays.

## Forms and Validation

- Formik.
- Yup.

## Color and Interaction

- `react-color`.
- `reactcss`.
- `tinycolor2`.
- `react-draggable`.

## Image/Export

- `@flat-gl/core`: central rendering and image-processing engine.
- `file-saver`: browser download prompt.
- `jszip`: layer PNG ZIP packaging.

## Networking and Persistence

- `axios`: auth, user, password reset, download/separation metadata API.
- `react-cookies`: editor preferences and import settings.
- `redux-persist/lib/storage`: persisted auth token in browser storage.

## Polyfills and Build Runtime

- `react-app-polyfill`.
- `core-js`.
- `regenerator-runtime`.
- `whatwg-fetch`.
- Webpack runtime.

## Important Backend Endpoints

From recovered source:

- `${REACT_APP_API_URL}/login`
- `${REACT_APP_API_URL}/register`
- `${REACT_APP_API_URL}/reset/email`
- `${REACT_APP_API_URL}/reset/password`
- `${REACT_APP_API_URL}/me`
- `${REACT_APP_API_URL}/separate`

The minified production bundle resolves the download endpoint to `https://admin.inkseps.com/api/v1/separate`.

## Dependency Graph Summary

```text
index.js
  -> FlatGL
  -> App
  -> Redux store / persistor
  -> Metronic providers

App
  -> Routes
  -> AuthInit
  -> I18nProvider
  -> MaterialThemeProvider

Routes
  -> Auth pages
  -> DownloadPage
  -> Layout
  -> BasePage

BasePage
  -> Aside
  -> Header
  -> DashboardPage
  -> EditorPage

AsideMenuList
  -> Layer
  -> LayerEditor
  -> LayerDialog
  -> react-color ChromePicker

LayerEditor
  -> LayerCWB
  -> LayerColor
  -> LayerSaturation
  -> LayerLevels
  -> LayerCurves
  -> LayerMerge
  -> LayerVisibilityToggle

FlatGL
  -> @flat-gl/core Canvas/Surface/filters/effects
  -> JSZip
  -> file-saver
```

