import { describe, expect, it } from "vitest";
import * as fs from "fs";
import * as path from "path";

const fixturesDir = path.join(__dirname, "../../../tests/fixtures");
const goldenDir = path.join(__dirname, "../../../tests/golden");

const expectedFixtures = [
  "artwork.png",
  "grayscale.png",
  "rgb-small.png",
  "tall.png",
  "transparent.png",
  "wide.png",
];

const expectedCases = [
  "6c-no-gray",
  "12c-no-gray",
  "12c-gray",
  "12c-gray-merge",
];

const expectedGoldenFiles = [
  "export.zip",
  "histogram.json",
  "layer-order.json",
  "metadata.json",
  "png-hashes.json",
];

function readPngSize(filePath: string): { width: number; height: number } {
  const bytes = fs.readFileSync(filePath);

  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

describe("Phase 4B - Fixture Extractor", () => {
  it("fixture images are present", () => {
    const fixtures = fs.readdirSync(fixturesDir).filter((fileName) => fileName.endsWith(".png")).sort();
    expect(fixtures).toEqual([...expectedFixtures].sort());
  });

  it("golden fixture matrix is complete and non-placeholder", () => {
    for (const fixtureFileName of expectedFixtures) {
      const fixtureName = path.basename(fixtureFileName, ".png");
      const fixtureSize = readPngSize(path.join(fixturesDir, fixtureFileName));

      for (const caseName of expectedCases) {
        const caseDir = path.join(goldenDir, fixtureName, caseName);
        expect(fs.existsSync(caseDir), `${fixtureName}/${caseName}`).toBe(true);

        const files = fs.readdirSync(caseDir).sort();
        expect(files, `${fixtureName}/${caseName}`).toEqual([...expectedGoldenFiles].sort());

        const metadata = readJson<{
          fixture: string;
          width: number;
          height: number;
          dpi: number;
          hues: 6 | 12;
          includeGray: boolean;
          smartMerge: boolean;
        }>(path.join(caseDir, "metadata.json"));

        expect(metadata.fixture).toBe(fixtureName);
        expect(metadata.width).toBe(fixtureSize.width);
        expect(metadata.height).toBe(fixtureSize.height);
        expect(metadata.dpi).toBe(72);
        expect(metadata.hues).toBe(caseName.startsWith("6c") ? 6 : 12);
        expect(metadata.includeGray).toBe(caseName.includes("gray") && !caseName.includes("no-gray"));
        expect(metadata.smartMerge).toBe(caseName.endsWith("merge"));

        const layerOrder = readJson<string[]>(path.join(caseDir, "layer-order.json"));
        expect(layerOrder.length, `${fixtureName}/${caseName} layer order`).toBeGreaterThan(0);
        expect(layerOrder[layerOrder.length - 1]).toBe("Original");

        const pngHashes = readJson<Record<string, string>>(path.join(caseDir, "png-hashes.json"));
        expect(Object.keys(pngHashes).length, `${fixtureName}/${caseName} png hashes`).toBeGreaterThan(0);
        for (const hash of Object.values(pngHashes)) {
          expect(hash).toMatch(/^sha256:[a-f0-9]{64}$/);
        }

        const exportZip = fs.statSync(path.join(caseDir, "export.zip"));
        expect(exportZip.size, `${fixtureName}/${caseName} export.zip`).toBeGreaterThan(0);
      }
    }
  });
});
