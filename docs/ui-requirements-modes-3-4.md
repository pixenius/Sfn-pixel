# Coming Soon Modes Browser Harness Requirements

**Branch**: `feature/coming-soon-modes`  
**Status**: Phase 5 harness implemented; product UI deferred

## Purpose

This document defines the Phase 5 browser harness for the new separation modes:

- Mode `3`: Grayscale continuous
- Mode `3 + twoTone`: Posterized 2-tone grayscale
- Mode `4`: Tri-tone color with histogram-selected accent hue

The harness is a verification app, not the rebuilt customer UI. Its job is to make mode behavior inspectable in a real browser runtime before any extension goldens are accepted.

## Non-Goals

- Do not patch the recovered legacy UI.
- Do not treat CPU preview pixels as the parity oracle.
- Do not write extension goldens under `tests/golden`.
- Do not claim Phase 8 legacy renderer/core pixel parity from this harness.

## Harness Location

`apps/harness`

This is an app layer because it composes:

- `@sfn-ink-suite/contracts`
- `@sfn-ink-suite/shared`
- `@sfn-ink-suite/algorithms`
- `@sfn-ink-suite/core`
- `@sfn-ink-suite/renderer`

## Required Runtime Readout

The harness must display:

- recovered @flat-gl/core module format
- source-map path used for the recovered dist
- top-level `Filter` availability
- top-level `defaultVertex` availability
- hooked/internal Pixi `Filter` availability
- hooked/internal Pixi `defaultVertex` availability
- whether Pixi is embedded or expected as a peer
- recovered export count

Current Phase 5 finding:

```text
format=CJS wrapper around an invoked webpack module factory
topLevelFilter=false
topLevelDefaultVertex=false
hookedFilter=true
hookedDefaultVertex=true
pixiEmbedded=true
peerPixiExpected=false
```

## Required Controls

- Fixture selector for:
  - `rgb-small`
  - `pure-red`
  - `transparent`
- Mode selector for:
  - Grayscale
  - 2-Tone
  - Tri-tone
- `tritoneDesaturate` checkbox
- Three live threshold sliders
- Source preview canvas
- Plate preview grid
- `twelveHueSplits` readout beside plates
- Histogram summary including transparent pixel count and filter construction failures

## Browser Gate

`npm run smoke:harness` must verify:

- harness page mounts without console/page errors
- recovered runtime loads
- raw shader filter construction is possible through the internal Pixi hook
- all three fixtures render through all three mode selections
- pure red tri-tone produces a `Red` accent plate
- `transparent.png` reports transparent pixels
- threshold slider changes trigger a fresh render
- filter construction failures remain `0`

## Human Approval Artifacts Before Extension Goldens

Before extension goldens are accepted, produce and review:

- contact sheet PNG/PDF
- `export.zip` per mode
- `layer-order.json`
- `png-hashes.json`
- screenshots
- short visual notes

Extension goldens must remain outside `tests/golden` until the human STOP gate passes.
