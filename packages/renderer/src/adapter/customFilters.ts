import type { FlatGlCoreModule, FlatGlFilter } from "../flatgl/types";

// ──────────────────────────────────────────────────────────────────────────────
// GLSL shader sources
//
// House style (Rule 6): the early-return pattern
//   if (pixel.a == 0.0) { return; }
// is copied verbatim from the 16 recovered @flat-gl/core shaders. It is
// technically undefined behavior in GLSL ES (no gl_FragColor write), but
// works on all production GPU drivers used by the original app. Changing it
// would create a behavioral divergence with the recovered filters on
// transparent pixels.
// ──────────────────────────────────────────────────────────────────────────────

// Rec.601 desaturation prepass.  All plates in modes 3 and 4 prepend this
// so that saturated colors receive tonal ink.
export const LUMINANCE_FRAG = `\
varying vec2 vTextureCoord;
uniform sampler2D uSampler;
void main(void) {
    vec4 pixel = texture2D(uSampler, vTextureCoord);
    if (pixel.a == 0.0) { return; }
    float l = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));
    gl_FragColor = vec4(vec3(l), pixel.a);
}`;

// Parametric tone-band isolation.
// v1.1 fix: step() is used when uSoftness <= 0 to avoid smoothstep() undefined
// behavior (GLSL ES: result is undefined when edge0 >= edge1).
export const TONE_BAND_FRAG = `\
varying vec2 vTextureCoord;
uniform sampler2D uSampler;
uniform float uLower;
uniform float uUpper;
uniform float uSoftness;
void main(void) {
    vec4 pixel = texture2D(uSampler, vTextureCoord);
    if (pixel.a == 0.0) { return; }
    float v = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));
    float ink;
    if (uSoftness <= 0.0) {
        ink = step(uLower, v) * (1.0 - step(uUpper, v));
    } else {
        float lo = smoothstep(uLower - uSoftness, uLower + uSoftness, v);
        float hi = 1.0 - smoothstep(uUpper - uSoftness, uUpper + uSoftness, v);
        ink = lo * hi;
    }
    pixel.rgb = vec3(1.0 - ink);
    gl_FragColor = pixel;
}`;

// ──────────────────────────────────────────────────────────────────────────────
// Pure-TypeScript reference implementations of the shader math
//
// These mirror the GLSL formulas exactly and serve two purposes:
//  1. Unit-testable validation of the band logic without a GPU (NaN gate
//     alternative per Phase 3 review notes).
//  2. Documentation: a reader can verify the GLSL by reading the TS.
//
// Inputs to luminanceRef are normalized 0..1, matching GLSL texture samples.
// ──────────────────────────────────────────────────────────────────────────────

export function luminanceRef(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function bandInkRef(v: number, lower: number, upper: number, softness: number): number {
  if (softness <= 0) {
    const lo = v >= lower ? 1 : 0;
    const hi = v < upper  ? 1 : 0;
    return lo * hi;
  }
  const lo = smoothstepRef(lower - softness, lower + softness, v);
  const hi = 1 - smoothstepRef(upper - softness, upper + softness, v);
  return lo * hi;
}

function smoothstepRef(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// ──────────────────────────────────────────────────────────────────────────────
// Runtime filter factories
//
// Both filters require raw PIXI.Filter (Filter + defaultVertex) from the
// injected core module. Top-level reachability from @flat-gl/core is unproven
// (PHASE0-REPORT §5, Risk 15). When absent the factory throws a deferred
// error so the system fails loudly at runtime, not silently.
//
// GPU rendering is validated in Phase 6/8 via the browser harness.
// ──────────────────────────────────────────────────────────────────────────────

const DEFERRED_MSG =
  "@sfn-ink-suite/renderer: LuminanceFilter and SeparateToneBandFilter require " +
  "raw PIXI.Filter access (Filter + defaultVertex). " +
  "Top-level reachability from @flat-gl/core is unproven (PHASE0-REPORT §5 / Risk 15). " +
  "Inject a core module that exposes them, or run in a browser harness (Phase 6+).";

export function createLuminanceFilter(core: FlatGlCoreModule): FlatGlFilter {
  if (!core.Filter || !core.defaultVertex) {
    throw new Error(DEFERRED_MSG);
  }
  return new core.Filter(core.defaultVertex, LUMINANCE_FRAG);
}

export function createToneBandFilter(
  core: FlatGlCoreModule,
  lower: number,
  upper: number,
  softness: number,
): FlatGlFilter {
  if (!core.Filter || !core.defaultVertex) {
    throw new Error(DEFERRED_MSG);
  }
  return new core.Filter(core.defaultVertex, TONE_BAND_FRAG, {
    uLower: lower,
    uUpper: upper,
    uSoftness: softness,
  });
}
