# Folder Tree

## Deployed Files

```text
C:\SFN\app.test
|-- index.html
|-- app.inkseps.com.zip
|-- backblue.gif
|-- fade.gif
|-- hts-log.txt
|-- hts-cache/
|-- polyfill.io/v3/polyfill.minea8a.js
|-- fonts.googleapis.com/
|-- app.inkseps.com/
    |-- index.html
    |-- editor.html
    |-- css/
    |   |-- splash-screen.css
    |-- media/
    |   |-- logos/
    |       |-- logo.svg
    |       |-- favicon.ico
    |-- static/
        |-- css/
        |   |-- 2.0794d2b7.chunk.css
        |   |-- 2.0794d2b7.chunk.css.map
        |   |-- main.0fae768b.chunk.css
        |   |-- main.0fae768b.chunk.css.map
        |-- js/
        |   |-- 2.f71ca327.chunk.js
        |   |-- 2.f71ca327.chunk.js.map
        |   |-- main.bd75b0ba.chunk.js
        |   |-- main.bd75b0ba.chunk.js.map
        |   |-- main.0fae768b.chunk.css.map
        |   |-- flaticon.css
        |-- media/
            |-- Font Awesome fonts
            |-- Flaticon fonts
            |-- Keenthemes icon fonts
            |-- Socicon fonts
```

## Recovered Source Tree From `main` Source Map

```text
src/
|-- index.js
|-- redux/
|   |-- rootReducer.js
|   |-- setupAxios.js
|   |-- store.js
|-- app/
|   |-- App.js
|   |-- BasePage.js
|   |-- FlatGL.js
|   |-- Routes.js
|   |-- pages/
|   |   |-- DashboardPage.js
|   |   |-- DownloadPage.js
|   |   |-- EditorPage.js
|   |-- components/
|   |   |-- Canvas.js
|   |   |-- ComingSoon.js
|   |   |-- DragAndDrop.js
|   |   |-- LightTooltip.js
|   |   |-- MemberBadge.js
|   |   |-- ColorPicker/
|   |   |   |-- HuePointer.js
|   |   |   |-- SaturationPointer.js
|   |   |   |-- index.js
|   |   |-- CurvesEditor/
|   |   |   |-- Curve.js
|   |   |   |-- CurveNode.js
|   |   |   |-- index.js
|   |   |-- Layer/
|   |       |-- Layer.js
|   |       |-- LayerCWB.js
|   |       |-- LayerColor.js
|   |       |-- LayerCurves.js
|   |       |-- LayerDialog.js
|   |       |-- LayerEditor.js
|   |       |-- LayerLevels.js
|   |       |-- LayerMerge.js
|   |       |-- LayerSaturation.js
|   |       |-- LayerThumbnail.js
|   |       |-- LayerVisibilityToggle.js
|   |-- modules/
|       |-- Auth/
|       |-- ErrorsExamples/
|       |-- PrivacyPage.js
|       |-- TermsPage.js
|       |-- Unsupported/
|-- _metronic/
    |-- _assets/js/components/
    |-- _assets/js/layout/
    |-- _helpers/
    |-- _partials/
    |-- i18n/
    |-- layout/
```

## Source Map Recovery Status

- Application React source: high confidence, source contents are embedded.
- Metronic-derived source: high confidence, source contents are embedded.
- Third-party package list: high confidence from vendor source map paths.
- `@flat-gl/core` original source tree: partial only; source map contains `dist/flat-gl.min.js`, not original modules.

