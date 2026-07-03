# Algorithms

## Color Separation

Primary algorithm is in `@flat-gl/core` `SeparateCanvasEffect`.

6-color mode:

- Hue filters: Red, Yellow, Green, Cyan, Blue, Magenta.
- Hue filter width appears to be `60`.
- Also creates WhiteBase, Black, and White filters.

12-color mode:

- Hue filters: Red, Orange, Yellow, Lime, Green, Mint, Cyan, Azure, Blue, Violet, Magenta, Rose.
- Hue filter width appears to be `30`.
- Also creates WhiteBase, Black, and White filters.

Optional gray:

- If `includeGray` is true, `SeparateGrayFilter` is inserted before Black.

Zero-use color pruning:

- Histogram split arrays determine whether a hue layer is created.
- `sixHueSplits` or `twelveHueSplits` entries with zero remove corresponding filters/layer names before clone/effect creation.

Smart merge:

- If enabled, hue split values greater than zero and at/below `smartMergeThreshold` are merged into an adjacent hue layer.
- The algorithm prefers the previous neighbor, falling back to next neighbor if previous is absent.

Original handling:

- After separation, source layer is renamed `Original`, hidden, and moved to the end of the layer stack.

## Histogram

`getHistogram()` exports layer pixels and accumulates:

- `White`
- `Black`
- `Gray`
- `Transparent`
- per-degree hue entries
- `sixHueSplits`
- `twelveHueSplits`

Pixels are alpha-weighted. Fully transparent pixels increment `Transparent`. Exact white and black are counted separately. Equal RGB non-white/non-black is counted as gray. Non-gray pixels are converted to hue.

## Overlay Color

Overlay color editing uses:

- `rgbaToHsla` to initialize the UI from the current overlay.
- `hslaToRgba` to convert picker changes back to normalized RGBA.
- `OverlayFilter` to tint/preview a separation layer.

Layer naming maps known rounded RGBA values to color names. If the edited color differs from the original overlay color, the layer name becomes `CustomColor`.

## CWB/CWBA Color Formula

`LayerCWB` uses `rgbaToCwba(filter.rgba, 100)`.

The UI displays estimated formula components:

- Red
- Yellow
- Green
- Cyan
- Blue
- Magenta
- White
- Black

The component percentages are rounded and corrected to sum to 100 where rounding would make them over/under.

## Saturation

`SaturationFilter` is a WebGL shader filter with `uSaturation`.

The UI maps slider `-100..100` to filter value:

```text
value / 100
```

## Levels

`LevelsFilter` uses a five-value array:

```text
[minInput, gamma, maxInput, minOutput, maxOutput]
```

UI sliders:

- shadows/highlights input: `0..255` mapped to `0..1`.
- midtones/gamma: `0.01..4.0`.
- output shadows/highlights: `0..255` mapped to `0..1`.

The shader includes gamma correction and levels uniforms.

## Curves

`CurvesFilter` uses curve nodes and either:

- `LinearSplineInterpolator`
- `SplineInterpolator`

The UI stores nodes as normalized `[x, y]` points and builds a 256-entry map by interpolation. Curve node editing allows adding and dragging nodes inside a 216x216 SVG editor.

## Bitmap and PNG Export

`@flat-gl/core` extracts pixels from WebGL using `gl.readPixels`, post-divides alpha, and packages PNG bytes.

PNG encoder writes:

- PNG signature
- `IHDR`
- `pHYs` with pixels-per-unit density
- `IDAT` compressed data
- `IEND`

App export requests `xPPU` and `yPPU` of `11811`, which is approximately 300 DPI.

## Halftoning

No actual halftone generation algorithm was found in the recovered app code.

The app references halftones only in user-facing warning/help copy. The exported files are separated PNG plates; halftone/interlocking guidance appears external/manual rather than implemented in this build.

## Color Quantization

No general-purpose quantization algorithm was found.

The closest behavior is hue-bucket separation into fixed 6- or 12-color families, plus histogram-driven omission and smart merge of sparse hue buckets.

## Masking

Separation filters act as masks/plates per hue/white/black/gray class. No independent user-created mask model or mask editor was found.

