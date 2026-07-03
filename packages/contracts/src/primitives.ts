export type ProjectId = string;
export type LayerId = string;
export type FilterId = string;

export type RGBA = [number, number, number, number]; // normalized 0..1
export type HSLA = [number, number, number, number];
export type HSVA = [number, number, number, number];
export type Point = [number, number];

// [colorWeights: [red, yellow, green, cyan, blue, magenta], white, black, alpha]
export type CWBA = [
  colorWeights: [number, number, number, number, number, number],
  white: number,
  black: number,
  alpha: number,
];

export interface Size {
  width: number;
  height: number;
}

export type BlendMode = "normal" | "linear-burn";
