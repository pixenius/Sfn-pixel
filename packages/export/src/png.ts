import { Deflate } from "pako";
import type { ImageExportOptions, PngEncoder } from "@sfn-ink-suite/contracts";

export const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

export const IHDR = 0x49484452;
export const IDAT = 0x49444154;
export const IEND = 0x49454e44;
export const pHYs = 0x70485973;

export const DEFAULT_IMAGE_EXPORT_OPTIONS: ImageExportOptions = {
  mimeType: "image/png",
  bitDepth: 8,
  colorType: 6,
  xPPU: 2835,
  yPPU: 2835,
};

const CRC_TABLE = createCrcTable();

function createCrcTable(): Uint32Array {
  const table = new Uint32Array(256);

  for (let n = 0; n < table.length; n++) {
    let value = n;
    for (let k = 0; k < 8; k++) {
      value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[n] = value >>> 0;
  }

  return table;
}

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    const tableIndex = (crc ^ byte) & 0xff;
    crc = (crc >>> 8) ^ (CRC_TABLE[tableIndex] ?? 0);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

export function writeUInt32BE(value: number, target: Uint8Array, offset: number): void {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
    throw new RangeError(`Expected unsigned 32-bit integer, got ${value}.`);
  }
  if (offset < 0 || offset + 4 > target.length) {
    throw new RangeError(`Cannot write UInt32BE at offset ${offset}.`);
  }

  target[offset] = (value >>> 24) & 0xff;
  target[offset + 1] = (value >>> 16) & 0xff;
  target[offset + 2] = (value >>> 8) & 0xff;
  target[offset + 3] = value & 0xff;
}

function chunkTypeBytes(type: number): Uint8Array {
  const bytes = new Uint8Array(4);
  writeUInt32BE(type, bytes, 0);
  return bytes;
}

export function packChunk(type: number, data: Uint8Array | null = null): Uint8Array {
  const payload = data ?? new Uint8Array();
  const typeBytes = chunkTypeBytes(type);
  const chunk = new Uint8Array(12 + payload.length);

  writeUInt32BE(payload.length, chunk, 0);
  chunk.set(typeBytes, 4);
  chunk.set(payload, 8);

  const crcInput = new Uint8Array(typeBytes.length + payload.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(payload, typeBytes.length);
  writeUInt32BE(crc32(crcInput), chunk, 8 + payload.length);

  return chunk;
}

export function packIHDR(width: number, height: number, options: ImageExportOptions): Uint8Array {
  const payload = new Uint8Array(13);
  writeUInt32BE(width, payload, 0);
  writeUInt32BE(height, payload, 4);
  payload[8] = options.bitDepth;
  payload[9] = options.colorType;
  payload[10] = 0;
  payload[11] = 0;
  payload[12] = 0;
  return packChunk(IHDR, payload);
}

export function packpHYs(options: ImageExportOptions): Uint8Array {
  const payload = new Uint8Array(9);
  writeUInt32BE(options.xPPU, payload, 0);
  writeUInt32BE(options.yPPU, payload, 4);
  payload[8] = 1;
  return packChunk(pHYs, payload);
}

export function packIDAT(deflatedBytes: Uint8Array): Uint8Array {
  return packChunk(IDAT, deflatedBytes);
}

export function packIEND(): Uint8Array {
  return packChunk(IEND);
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;

  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }

  return output;
}

function deflateLegacyPako(bytes: Uint8Array): Uint8Array {
  const chunkSize = 16_384;
  const deflator = new Deflate({ chunkSize, legacyHash: true });

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    deflator.push(bytes.slice(offset, offset + chunkSize), offset + chunkSize > bytes.length);
  }

  if (deflator.err) {
    throw new Error(`PNG deflate failed: ${deflator.msg}`);
  }

  return deflator.result;
}

function assertPositiveInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive integer.`);
  }
}

function validatePngInput(pixels: Uint8Array, width: number, height: number, options: ImageExportOptions): void {
  assertPositiveInteger("width", width);
  assertPositiveInteger("height", height);

  if (options.mimeType !== "image/png") {
    throw new Error(`PngEncoder only supports image/png output, got ${String(options.mimeType)}.`);
  }
  if (options.bitDepth !== 8) {
    throw new Error(`PngEncoder only supports 8-bit output, got ${options.bitDepth}.`);
  }
  if (options.colorType !== 4 && options.colorType !== 6) {
    throw new Error(`PngEncoder only supports color types 4 and 6, got ${options.colorType}.`);
  }
  if (!Number.isInteger(options.xPPU) || options.xPPU < 0 || options.xPPU > 0xffffffff) {
    throw new RangeError(`xPPU must be an unsigned 32-bit integer, got ${options.xPPU}.`);
  }
  if (!Number.isInteger(options.yPPU) || options.yPPU < 0 || options.yPPU > 0xffffffff) {
    throw new RangeError(`yPPU must be an unsigned 32-bit integer, got ${options.yPPU}.`);
  }

  const expectedPixels = width * height * 4;
  if (pixels.length !== expectedPixels) {
    throw new RangeError(`Expected ${expectedPixels} RGBA bytes, got ${pixels.length}.`);
  }
}

function readByte(bytes: Uint8Array, index: number): number {
  return bytes[index] ?? 0;
}

function rgbToGray(red: number, green: number, blue: number): number {
  return Math.floor((red + green + blue) / 3);
}

export function packScanlines(pixels: Uint8Array, width: number, height: number, colorType: 4 | 6): Uint8Array {
  const outputChannels = colorType === 6 ? 4 : 2;
  const rowLength = width * outputChannels;
  const scanlines = new Uint8Array(height * (rowLength + 1));

  for (let y = 0; y < height; y++) {
    const sourceRowOffset = y * width * 4;
    const targetRowOffset = y * (rowLength + 1);
    scanlines[targetRowOffset] = 0;

    if (colorType === 6) {
      scanlines.set(pixels.subarray(sourceRowOffset, sourceRowOffset + rowLength), targetRowOffset + 1);
      continue;
    }

    for (let x = 0; x < width; x++) {
      const sourceOffset = sourceRowOffset + x * 4;
      const targetOffset = targetRowOffset + 1 + x * 2;
      scanlines[targetOffset] = rgbToGray(
        readByte(pixels, sourceOffset),
        readByte(pixels, sourceOffset + 1),
        readByte(pixels, sourceOffset + 2),
      );
      scanlines[targetOffset + 1] = readByte(pixels, sourceOffset + 3);
    }
  }

  return scanlines;
}

export function encodePng(
  pixels: Uint8Array,
  width: number,
  height: number,
  options: ImageExportOptions,
): Uint8Array {
  const resolvedOptions = { ...DEFAULT_IMAGE_EXPORT_OPTIONS, ...options };
  validatePngInput(pixels, width, height, resolvedOptions);

  const scanlines = packScanlines(pixels, width, height, resolvedOptions.colorType);
  const deflatedBytes = deflateLegacyPako(scanlines);

  return concatBytes([
    PNG_SIGNATURE,
    packIHDR(width, height, resolvedOptions),
    packpHYs(resolvedOptions),
    packIDAT(deflatedBytes),
    packIEND(),
  ]);
}

export const pngEncoder: PngEncoder = {
  encode(input) {
    return encodePng(input.pixels, input.width, input.height, input.options);
  },
};
