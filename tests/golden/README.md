# tests/golden

Expected output produced by `tools/fixture-extractor` against the built live app (blueprint Section 6, Phase 4B / M0).

Regenerate with:

```text
npm run build --workspace @inkseps2/fixture-extractor
npm run extract --workspace @inkseps2/fixture-extractor
```

Per fixture and settings combination (`tests/golden/<fixture>/<settings-id>/`):

- `metadata.json` — `{ width, height, dpi, hues, includeGray, smartMerge }`
- `histogram.json` — `Histogram` as captured from the live app
- `layer-order.json` — e.g. `["WhiteBase", "Red", ..., "Black", "White", "Original"]`
- `png-hashes.json` — `{ "Red.png": "sha256:...", ... }`
- `export.zip` — the raw ZIP the live app produces through `FlatGL.save()`

This tree is the only source of truth for behavior (Decision 1, zero tolerance pixel parity). Nothing in `packages/algorithms`, `packages/export`, `packages/renderer`, or `packages/core` is considered correct until it matches this data.
