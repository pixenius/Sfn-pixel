import type { Point } from "@sfn-ink-suite/contracts";

export function linearInterpolate(nodes: Point[]): number[] {
  const lut = new Array(256).fill(128);
  if (nodes.length < 2) return lut;

  const sorted = [...nodes].sort((a, b) => a[0] - b[0]);

  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let j = 0;

    while (j < sorted.length - 1) {
      const pt = sorted[j + 1];
      if (pt && pt[0] < x) j++;
      else break;
    }

    const curr = sorted[j];
    const next = sorted[j + 1];

    if (curr && !next) {
      lut[i] = Math.round(curr[1] * 255);
    } else if (curr && next) {
      const dx = next[0] - curr[0];
      if (dx === 0) {
        lut[i] = Math.round(curr[1] * 255);
      } else {
        const t = (x - curr[0]) / dx;
        const y = curr[1] + t * (next[1] - curr[1]);
        lut[i] = Math.round(Math.max(0, Math.min(1, y)) * 255);
      }
    }
  }

  return lut;
}

export function splineInterpolate(nodes: Point[]): number[] {
  const lut = new Array(256).fill(128);
  if (nodes.length < 2) return lut;

  const sorted = [...nodes].sort((a, b) => a[0] - b[0]);

  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let j = 0;

    while (j < sorted.length - 1) {
      const pt = sorted[j + 1];
      if (pt && pt[0] < x) j++;
      else break;
    }

    const curr = sorted[j];
    const next = sorted[j + 1];

    if (curr && !next) {
      lut[i] = Math.round(curr[1] * 255);
    } else if (curr && next) {
      const dx = next[0] - curr[0];
      if (dx === 0) {
        lut[i] = Math.round(curr[1] * 255);
      } else {
        const t = (x - curr[0]) / dx;
        const t2 = t * t;
        const t3 = t2 * t;

        let y0p = 0;
        const prev = sorted[j - 1];
        if (prev && j > 0) {
          y0p = (curr[1] - prev[1]) / (curr[0] - prev[0]);
        }

        let y1p = 0;
        const post = sorted[j + 2];
        if (post && j < sorted.length - 2) {
          y1p = (post[1] - next[1]) / (post[0] - next[0]);
        }

        const y =
          (2 * t3 - 3 * t2 + 1) * curr[1] +
          (t3 - 2 * t2 + t) * dx * y0p +
          (-2 * t3 + 3 * t2) * next[1] +
          (t3 - t2) * dx * y1p;

        lut[i] = Math.round(Math.max(0, Math.min(1, y)) * 255);
      }
    }
  }

  return lut;
}
