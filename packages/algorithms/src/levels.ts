export function applyLevels(
  pixel: number,
  levels: [minInput: number, gamma: number, maxInput: number, minOutput: number, maxOutput: number],
): number {
  const [minInput, gamma, maxInput, minOutput, maxOutput] = levels;

  // Normalize pixel to 0..1 range
  const normalized = pixel / 255;

  // Apply input levels
  let adjusted = (normalized - minInput) / (maxInput - minInput);
  adjusted = Math.max(0, Math.min(1, adjusted));

  // Apply gamma
  adjusted = Math.pow(adjusted, 1 / gamma);

  // Apply output levels
  const output = minOutput + adjusted * (maxOutput - minOutput);

  // Clamp and convert back to 0..255 range
  return Math.max(0, Math.min(255, Math.round(output * 255)));
}
