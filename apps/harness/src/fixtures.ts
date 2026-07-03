export interface SourceImage {
  name: string;
  width: number;
  height: number;
  pixels: Uint8Array;
  transparentPixels: number;
}

export const FIXTURE_NAMES = ["rgb-small", "pure-red", "transparent"] as const;

export type FixtureName = typeof FIXTURE_NAMES[number];

export async function loadFixture(name: FixtureName): Promise<SourceImage> {
  if (name === "pure-red") {
    return pureRedFixture();
  }
  return loadPngFixture(name);
}

function pureRedFixture(): SourceImage {
  const width = 96;
  const height = 96;
  const pixels = new Uint8Array(width * height * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 255;
    pixels[i + 1] = 0;
    pixels[i + 2] = 0;
    pixels[i + 3] = 255;
  }
  return { name: "pure-red", width, height, pixels, transparentPixels: 0 };
}

async function loadPngFixture(name: Exclude<FixtureName, "pure-red">): Promise<SourceImage> {
  const image = new Image();
  image.decoding = "async";
  image.src = `/fixtures/${name}.png`;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("2D canvas unavailable");
  }
  context.drawImage(image, 0, 0);
  const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const pixels = new Uint8Array(data);
  let transparentPixels = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] === 0) {
      transparentPixels++;
    }
  }

  return {
    name,
    width: canvas.width,
    height: canvas.height,
    pixels,
    transparentPixels,
  };
}
