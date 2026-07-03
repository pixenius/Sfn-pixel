import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { inflateSync } from "node:zlib";
import AdmZip from "adm-zip";
import { describe, expect, it } from "vitest";
import type { ImageExportOptions } from "@sfn-ink-suite/contracts";
import {
  crc32,
  encodePng,
  IEND,
  packChunk,
  packpHYs,
  pngEncoder,
  PNG_SIGNATURE,
  writeUInt32BE,
} from "./index";

const defaultPngOptions: ImageExportOptions = {
  mimeType: "image/png",
  bitDepth: 8,
  colorType: 6,
  xPPU: 2835,
  yPPU: 2835,
};

interface DecodedPng {
  pixels: Uint8Array;
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  xPPU: number;
  yPPU: number;
}

interface PngChunk {
  type: string;
  data: Uint8Array;
}

function byteAt(bytes: Uint8Array, offset: number): number {
  return bytes[offset] ?? 0;
}

function readUInt32BE(bytes: Uint8Array, offset: number): number {
  return (
    byteAt(bytes, offset) * 0x1000000 +
    ((byteAt(bytes, offset + 1) << 16) | (byteAt(bytes, offset + 2) << 8) | byteAt(bytes, offset + 3))
  ) >>> 0;
}

function chunkType(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    byteAt(bytes, offset),
    byteAt(bytes, offset + 1),
    byteAt(bytes, offset + 2),
    byteAt(bytes, offset + 3),
  );
}

function chunks(bytes: Uint8Array): PngChunk[] {
  expect(Array.from(bytes.subarray(0, PNG_SIGNATURE.length))).toEqual(Array.from(PNG_SIGNATURE));

  const parsed: PngChunk[] = [];
  let offset = PNG_SIGNATURE.length;
  while (offset < bytes.length) {
    const length = readUInt32BE(bytes, offset);
    const type = chunkType(bytes, offset + 4);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    parsed.push({ type, data });
    offset += 12 + length;
  }

  return parsed;
}

function sha256(bytes: Uint8Array): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

function inflateIdat(parsedChunks: PngChunk[]): Uint8Array {
  const idatChunks = parsedChunks.filter((chunk) => chunk.type === "IDAT");
  const totalLength = idatChunks.reduce((sum, chunk) => sum + chunk.data.length, 0);
  const idatBytes = new Uint8Array(totalLength);
  let offset = 0;

  for (const chunk of idatChunks) {
    idatBytes.set(chunk.data, offset);
    offset += chunk.data.length;
  }

  return inflateSync(idatBytes);
}

function decodeRgbaPng(bytes: Uint8Array): DecodedPng {
  const parsedChunks = chunks(bytes);
  const ihdr = parsedChunks.find((chunk) => chunk.type === "IHDR");
  const phys = parsedChunks.find((chunk) => chunk.type === "pHYs");

  if (!ihdr) {
    throw new Error("Missing IHDR chunk.");
  }
  if (!phys) {
    throw new Error("Missing pHYs chunk.");
  }

  const width = readUInt32BE(ihdr.data, 0);
  const height = readUInt32BE(ihdr.data, 4);
  const bitDepth = byteAt(ihdr.data, 8);
  const colorType = byteAt(ihdr.data, 9);

  expect(bitDepth).toBe(8);
  expect(colorType).toBe(6);

  const rowLength = width * 4;
  const raw = inflateIdat(parsedChunks);
  const pixels = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const sourceOffset = y * (rowLength + 1);
    const targetOffset = y * rowLength;
    expect(byteAt(raw, sourceOffset)).toBe(0);
    pixels.set(raw.subarray(sourceOffset + 1, sourceOffset + 1 + rowLength), targetOffset);
  }

  return {
    pixels,
    width,
    height,
    bitDepth,
    colorType,
    xPPU: readUInt32BE(phys.data, 0),
    yPPU: readUInt32BE(phys.data, 4),
  };
}

function goldenCaseDirectories(): string[] {
  const goldenRoot = path.join(__dirname, "../../../tests/golden");
  const caseDirectories: string[] = [];

  for (const fixture of fs.readdirSync(goldenRoot, { withFileTypes: true })) {
    if (!fixture.isDirectory()) {
      continue;
    }

    const fixtureDirectory = path.join(goldenRoot, fixture.name);
    for (const settings of fs.readdirSync(fixtureDirectory, { withFileTypes: true })) {
      if (settings.isDirectory()) {
        caseDirectories.push(path.join(fixtureDirectory, settings.name));
      }
    }
  }

  return caseDirectories.sort();
}

describe("PNG chunk encoding", () => {
  it("writes unsigned 32-bit integers in big-endian order", () => {
    const bytes = new Uint8Array(4);

    writeUInt32BE(0x1234abcd, bytes, 0);

    expect(Array.from(bytes)).toEqual([0x12, 0x34, 0xab, 0xcd]);
  });

  it("packs chunks with length, type, data, and CRC", () => {
    const chunk = packChunk(IEND);

    expect(Buffer.from(chunk).toString("hex")).toBe("0000000049454e44ae426082");
  });

  it("computes CRC32 using the PNG polynomial", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
  });

  it("writes pHYs density for default and plate exports", () => {
    const defaultDensity = chunks(
      new Uint8Array([...PNG_SIGNATURE, ...packpHYs({ ...defaultPngOptions, xPPU: 2835, yPPU: 2835 })]),
    )[0];
    const plateDensity = chunks(
      new Uint8Array([...PNG_SIGNATURE, ...packpHYs({ ...defaultPngOptions, xPPU: 11811, yPPU: 11811 })]),
    )[0];

    expect(defaultDensity?.type).toBe("pHYs");
    expect(defaultDensity ? readUInt32BE(defaultDensity.data, 0) : 0).toBe(2835);
    expect(defaultDensity ? readUInt32BE(defaultDensity.data, 4) : 0).toBe(2835);
    expect(defaultDensity ? byteAt(defaultDensity.data, 8) : 0).toBe(1);
    expect(plateDensity?.type).toBe("pHYs");
    expect(plateDensity ? readUInt32BE(plateDensity.data, 0) : 0).toBe(11811);
    expect(plateDensity ? readUInt32BE(plateDensity.data, 4) : 0).toBe(11811);
    expect(plateDensity ? byteAt(plateDensity.data, 8) : 0).toBe(1);
  });
});

describe("PngEncoder", () => {
  it("encodes a 1x1 RGBA PNG with IHDR, pHYs, IDAT, and IEND", () => {
    const png = pngEncoder.encode({
      pixels: new Uint8Array([255, 0, 0, 255]),
      width: 1,
      height: 1,
      options: defaultPngOptions,
    });
    const parsedChunks = chunks(png);
    const raw = inflateIdat(parsedChunks);

    expect(parsedChunks.map((chunk) => chunk.type)).toEqual(["IHDR", "pHYs", "IDAT", "IEND"]);
    expect(Array.from(raw)).toEqual([0, 255, 0, 0, 255]);
  });

  it("encodes grayscale+alpha output when color type 4 is requested", () => {
    const png = encodePng(new Uint8Array([255, 0, 0, 128]), 1, 1, {
      ...defaultPngOptions,
      colorType: 4,
    });
    const parsedChunks = chunks(png);
    const raw = inflateIdat(parsedChunks);

    expect(byteAt(parsedChunks[0]?.data ?? new Uint8Array(), 9)).toBe(4);
    expect(Array.from(raw)).toEqual([0, 85, 128]);
  });

  it("produces deterministic bytes for identical input", () => {
    const pixels = new Uint8Array([0, 0, 0, 0, 255, 255, 255, 255]);
    const first = encodePng(pixels, 2, 1, defaultPngOptions);
    const second = encodePng(pixels, 2, 1, defaultPngOptions);

    expect(Array.from(first)).toEqual(Array.from(second));
    expect(sha256(first)).toBe(sha256(second));
  });
});

function goldenCaseId(caseDirectory: string): string {
  const relative = path.relative(path.join(__dirname, "../../../tests/golden"), caseDirectory);
  return relative.split(path.sep).join("/");
}

describe("Golden PNG validation", () => {
  it("re-encodes every golden PNG to the recorded SHA-256 hash", () => {
    let pngCount = 0;

    for (const caseDirectory of goldenCaseDirectories()) {
      const manifestPath = path.join(caseDirectory, "png-hashes.json");
      const zipPath = path.join(caseDirectory, "export.zip");
      const hashManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Record<string, string>;
      const zip = new AdmZip(zipPath);
      const caseId = goldenCaseId(caseDirectory);

      for (const entry of zip.getEntries()) {
        if (!entry.entryName.endsWith(".png")) {
          continue;
        }

        const expectedHash = hashManifest[entry.entryName];
        const originalPng = entry.getData();
        const decoded = decodeRgbaPng(originalPng);
        const encoded = encodePng(decoded.pixels, decoded.width, decoded.height, {
          mimeType: "image/png",
          bitDepth: 8,
          colorType: 6,
          xPPU: decoded.xPPU,
          yPPU: decoded.yPPU,
        });
        const encodedHash = sha256(encoded);
        const goldenId = `${caseId}/${entry.entryName}`;

        expect(expectedHash, goldenId).toMatch(/^sha256:/);
        expect(sha256(originalPng), goldenId).toBe(expectedHash);
        expect(encodedHash, goldenId).toBe(expectedHash);
        pngCount++;
      }
    }

    expect(pngCount).toBe(120);
  });
});
