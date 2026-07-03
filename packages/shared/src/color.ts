import type { CWBA, HSLA, HSVA, RGBA } from "@sfn-ink-suite/contracts";

export function rgbaToHsla([r, g, b, a]: RGBA): HSLA {
  const nr = r / 255;
  const ng = g / 255;
  const nb = b / 255;
  const max = Math.max(nr, ng, nb);
  const min = Math.min(nr, ng, nb);
  const l = (max + min) / 2;

  if (max === min) {
    return [0, 0, l, a];
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  switch (max) {
    case nr:
      h = ((ng - nb) / d + (ng < nb ? 6 : 0)) / 6;
      break;
    case ng:
      h = ((nb - nr) / d + 2) / 6;
      break;
    case nb:
      h = ((nr - ng) / d + 4) / 6;
      break;
  }

  return [h, s, l, a];
}

export function hslaToRgba([h, s, l, a]: HSLA): RGBA {
  const hh = h;
  const sl = s;
  const ll = l;

  const c = (1 - Math.abs(2 * ll - 1)) * sl;
  const x = c * (1 - Math.abs(((hh * 6) % 2) - 1));
  const m = ll - c / 2;

  let [rp, gp, bp] = [0, 0, 0];
  if (hh < 1 / 6) [rp, gp, bp] = [c, x, 0];
  else if (hh < 2 / 6) [rp, gp, bp] = [x, c, 0];
  else if (hh < 3 / 6) [rp, gp, bp] = [0, c, x];
  else if (hh < 4 / 6) [rp, gp, bp] = [0, x, c];
  else if (hh < 5 / 6) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  const r = Math.round((rp + m) * 255);
  const g = Math.round((gp + m) * 255);
  const b = Math.round((bp + m) * 255);

  return [r, g, b, a];
}

export function rgbaToHsva([r, g, b, a]: RGBA): HSVA {
  const nr = r / 255;
  const ng = g / 255;
  const nb = b / 255;
  const max = Math.max(nr, ng, nb);
  const min = Math.min(nr, ng, nb);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;

  let h = 0;
  if (d !== 0) {
    switch (max) {
      case nr:
        h = ((ng - nb) / d + (ng < nb ? 6 : 0)) / 6;
        break;
      case ng:
        h = ((nb - nr) / d + 2) / 6;
        break;
      case nb:
        h = ((nr - ng) / d + 4) / 6;
        break;
    }
  }

  return [h, s, v, a];
}

export function hsvaToRgba([h, s, v, a]: HSVA): RGBA {
  const c = v * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = v - c;

  let [rp, gp, bp] = [0, 0, 0];
  if (h < 1 / 6) [rp, gp, bp] = [c, x, 0];
  else if (h < 2 / 6) [rp, gp, bp] = [x, c, 0];
  else if (h < 3 / 6) [rp, gp, bp] = [0, c, x];
  else if (h < 4 / 6) [rp, gp, bp] = [0, x, c];
  else if (h < 5 / 6) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  const r = Math.round((rp + m) * 255);
  const g = Math.round((gp + m) * 255);
  const b = Math.round((bp + m) * 255);

  return [r, g, b, a];
}

export function rgbToHue([r, g, b]: [number, number, number]): number {
  const [h] = rgbaToHsva([r, g, b, 255]);
  return h;
}

export function rgbaToCwba([r, g, b, a]: RGBA, precision = 100): CWBA {
  // Convert RGB to CMYK, then distribute into RYGEMCB (6-hue) + white + black
  const nr = r;
  const ng = g;
  const nb = b;
  const k = 1 - Math.max(nr, ng, nb);

  let c = 0, m = 0, y = 0;
  if (k < 1) {
    c = (1 - nr - k) / (1 - k);
    m = (1 - ng - k) / (1 - k);
    y = (1 - nb - k) / (1 - k);
  }

  // RYGEMCB (Red, Yellow, Green, Cyan, Blue, Magenta) are the 6 hues
  // For now, map CMYK to simplified RYGEMCB
  const red = Math.round(Math.max(0, m - y) * precision);
  const yellow = Math.round(Math.max(0, y - c) * precision);
  const green = Math.round(Math.max(0, c - m) * precision);
  const cyan = Math.round(Math.min(precision, c) * precision / 100);
  const blue = Math.round(Math.min(precision, m) * precision / 100);
  const magenta = Math.round(Math.min(precision, y) * precision / 100);

  const white = Math.max(0, precision - red - yellow - green - cyan - blue - magenta);
  const black = Math.round(k * precision);

  return [
    [red, yellow, green, cyan, blue, magenta],
    Math.max(0, white),
    black,
    a,
  ];
}
