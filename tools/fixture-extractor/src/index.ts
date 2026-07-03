import AdmZip from "adm-zip";
import { createHash } from "crypto";
import * as fs from "fs";
import * as http from "http";
import type { AddressInfo } from "net";
import * as path from "path";
import { chromium, type Browser, type Page } from "playwright";

type SettingsCase = {
  id: string;
  hues: 6 | 12;
  includeGray: boolean;
  smartMerge: boolean;
  smartMergeThreshold: number;
};

type ExtractedMetadata = {
  fixture: string;
  width: number;
  height: number;
  dpi: number;
  xPPU: number;
  yPPU: number;
  exportXPPU: number;
  exportYPPU: number;
  hues: 6 | 12;
  includeGray: boolean;
  smartMerge: boolean;
  smartMergeThreshold: number;
};

type BrowserExtraction = {
  metadata: ExtractedMetadata;
  histogram: unknown;
  layerOrder: string[];
};

const REPO_ROOT = path.resolve(__dirname, "../../..");
const APP_ROOT = path.join(REPO_ROOT, "app.inkseps.com");
const FIXTURES_ROOT = path.join(REPO_ROOT, "tests", "fixtures");
const GOLDEN_ROOT = path.join(REPO_ROOT, "tests", "golden");
const MAIN_CHUNK = path.join(APP_ROOT, "static", "js", "main.bd75b0ba.chunk.js");

const EXPORT_X_PPU = 11811;
const EXPORT_Y_PPU = 11811;

const SETTINGS_CASES: SettingsCase[] = [
  { id: "6c-no-gray", hues: 6, includeGray: false, smartMerge: false, smartMergeThreshold: 0 },
  { id: "12c-no-gray", hues: 12, includeGray: false, smartMerge: false, smartMergeThreshold: 0 },
  { id: "12c-gray", hues: 12, includeGray: true, smartMerge: false, smartMergeThreshold: 0 },
  { id: "12c-gray-merge", hues: 12, includeGray: true, smartMerge: true, smartMergeThreshold: 2 },
];

const MIME_TYPES: Record<string, string> = {
  ".css": "text/css",
  ".eot": "application/vnd.ms-fontobject",
  ".gif": "image/gif",
  ".html": "text/html",
  ".ico": "image/x-icon",
  ".js": "application/javascript",
  ".json": "application/json",
  ".map": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function listFixtures(): string[] {
  return fs
    .readdirSync(FIXTURES_ROOT)
    .filter((fileName) => fileName.endsWith(".png"))
    .sort((a, b) => a.localeCompare(b));
}

function readInstrumentedMainChunk(): string {
  const original = fs.readFileSync(MAIN_CHUNK, "utf8");
  const marker = "var Xt=new Wt;";

  if (!original.includes(marker)) {
    throw new Error("Could not instrument built app: FlatGL singleton marker was not found.");
  }

  return original.replace(marker, "var Xt=window.__INKSEPS_FLATGL__=new Wt;");
}

function serveBuiltApp(instrumentedMainChunk: string): Promise<{ origin: string; close: () => Promise<void> }> {
  const server = http.createServer((request, response) => {
    const requestPath = decodeURIComponent((request.url ?? "/").split("?")[0] ?? "/");
    const routedPath = requestPath === "/" || requestPath === "/editor" || requestPath.startsWith("/auth")
      ? "/index.html"
      : requestPath;

    if (routedPath === "/static/js/main.bd75b0ba.chunk.js") {
      response.writeHead(200, { "connection": "close", "content-type": "application/javascript" });
      response.end(instrumentedMainChunk);
      return;
    }

    const filePath = path.resolve(APP_ROOT, `.${routedPath}`);
    const appRootWithSeparator = `${path.resolve(APP_ROOT)}${path.sep}`;

    if (filePath !== path.resolve(APP_ROOT, "index.html") && !filePath.startsWith(appRootWithSeparator)) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (error, data) => {
      if (error) {
        response.writeHead(404);
        response.end(`Not found: ${routedPath}`);
        return;
      }

      response.writeHead(200, {
        "connection": "close",
        "content-type": MIME_TYPES[path.extname(filePath)] ?? "application/octet-stream",
      });
      response.end(data);
    });
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address() as AddressInfo;
      resolve({
        origin: `http://127.0.0.1:${address.port}`,
        close: () => new Promise((closeResolve, closeReject) => {
          server.close((error) => {
            if (error) {
              closeReject(error);
              return;
            }
            closeResolve();
          });
        }),
      });
    });
  });
}

function sha256(buffer: Buffer): string {
  return `sha256:${createHash("sha256").update(buffer).digest("hex")}`;
}

function hashZipEntries(zipBytes: Buffer): Record<string, string> {
  const zip = new AdmZip(zipBytes);
  const entries = zip
    .getEntries()
    .filter((entry) => !entry.isDirectory)
    .sort((a, b) => a.entryName.localeCompare(b.entryName));

  const hashes: Record<string, string> = {};

  for (const entry of entries) {
    hashes[entry.entryName] = sha256(entry.getData());
  }

  return hashes;
}

function writeJson(filePath: string, value: unknown): void {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function recreateCaseDirectory(caseDirectory: string): void {
  const resolvedCaseDirectory = path.resolve(caseDirectory);
  const goldenRootWithSeparator = `${path.resolve(GOLDEN_ROOT)}${path.sep}`;

  if (!resolvedCaseDirectory.startsWith(goldenRootWithSeparator)) {
    throw new Error(`Refusing to remove a directory outside tests/golden: ${resolvedCaseDirectory}`);
  }

  fs.rmSync(resolvedCaseDirectory, { recursive: true, force: true });
  fs.mkdirSync(resolvedCaseDirectory, { recursive: true });
}

async function openFixture(page: Page, origin: string, fixtureName: string, settings: SettingsCase): Promise<BrowserExtraction> {
  const fixtureBytes = Array.from(fs.readFileSync(path.join(FIXTURES_ROOT, fixtureName)));
  const fixtureBaseName = path.basename(fixtureName, ".png");

  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as typeof window & { __INKSEPS_FLATGL__?: unknown }).__INKSEPS_FLATGL__));

  return page.evaluate(
    async ({ bytes, exportXPPU, exportYPPU, fixture, fixtureFileName, settings: browserSettings }) => {
      const windowWithFlatGl = window as typeof window & {
        __INKSEPS_FLATGL__: {
          hues: 6 | 12;
          includeGray: boolean;
          smartMerge: number;
          file: File;
          open(file: File): Promise<void>;
          save(): Promise<void>;
          canvas: {
            width: number;
            height: number;
            dpi: number;
            xPPU: number;
            yPPU: number;
            layers: Array<{ name: string }>;
            findLayer(name: string): { getHistogram(): unknown };
          };
        };
      };

      const flatGl = windowWithFlatGl.__INKSEPS_FLATGL__;
      flatGl.hues = browserSettings.hues;
      flatGl.includeGray = browserSettings.includeGray;
      flatGl.smartMerge = browserSettings.smartMerge ? browserSettings.smartMergeThreshold : 0;

      const file = new File([new Uint8Array(bytes)], fixtureFileName, { type: "image/png" });
      await flatGl.open(file);
      await new Promise((resolve) => setTimeout(resolve, 250));

      return {
        metadata: {
          fixture,
          width: flatGl.canvas.width,
          height: flatGl.canvas.height,
          dpi: flatGl.canvas.dpi,
          xPPU: flatGl.canvas.xPPU,
          yPPU: flatGl.canvas.yPPU,
          exportXPPU,
          exportYPPU,
          hues: browserSettings.hues,
          includeGray: browserSettings.includeGray,
          smartMerge: browserSettings.smartMerge,
          smartMergeThreshold: browserSettings.smartMergeThreshold,
        },
        histogram: flatGl.canvas.findLayer("Original").getHistogram(),
        layerOrder: flatGl.canvas.layers.map((layer) => layer.name),
      };
    },
    {
      bytes: fixtureBytes,
      exportXPPU: EXPORT_X_PPU,
      exportYPPU: EXPORT_Y_PPU,
      fixture: fixtureBaseName,
      fixtureFileName: fixtureName,
      settings,
    },
  );
}

async function downloadExportZip(page: Page): Promise<Buffer> {
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 120_000 }),
    page.evaluate(() => {
      const windowWithFlatGl = window as typeof window & {
        __INKSEPS_FLATGL__: { save(): Promise<void> };
      };

      return windowWithFlatGl.__INKSEPS_FLATGL__.save();
    }),
  ]);

  const downloadPath = await download.path();

  if (!downloadPath) {
    throw new Error(`Playwright did not expose a downloaded file path for ${download.suggestedFilename()}.`);
  }

  return fs.readFileSync(downloadPath);
}

async function extractCase(browser: Browser, origin: string, fixtureName: string, settings: SettingsCase): Promise<void> {
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const consoleErrors: string[] = [];

  await page.route("**/*", (route) => {
    const requestUrl = new URL(route.request().url());

    if (requestUrl.origin !== origin) {
      route.abort();
      return;
    }

    route.continue();
  });

  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
      consoleErrors.push(message.text());
    }
  });

  try {
    const extraction = await openFixture(page, origin, fixtureName, settings);
    const zipBytes = await downloadExportZip(page);
    const fixtureBaseName = path.basename(fixtureName, ".png");
    const outputDirectory = path.join(GOLDEN_ROOT, fixtureBaseName, settings.id);

    if (zipBytes.length === 0) {
      throw new Error(`${fixtureBaseName}/${settings.id}: live app produced an empty export.zip.`);
    }

    recreateCaseDirectory(outputDirectory);
    writeJson(path.join(outputDirectory, "metadata.json"), extraction.metadata);
    writeJson(path.join(outputDirectory, "histogram.json"), extraction.histogram);
    writeJson(path.join(outputDirectory, "layer-order.json"), extraction.layerOrder);
    writeJson(path.join(outputDirectory, "png-hashes.json"), hashZipEntries(zipBytes));
    fs.writeFileSync(path.join(outputDirectory, "export.zip"), zipBytes);

    if (consoleErrors.length > 0) {
      console.warn(`${fixtureBaseName}/${settings.id}: browser console errors during extraction:`);
      console.warn(consoleErrors.join("\n"));
    }
  } finally {
    await page.evaluate(() => {
      const windowWithFlatGl = window as typeof window & {
        __INKSEPS_FLATGL__?: {
          canvas?: { destroy(): void };
          previewSurfaceA?: { destroy(): void };
        };
      };

      windowWithFlatGl.__INKSEPS_FLATGL__?.canvas?.destroy();
      windowWithFlatGl.__INKSEPS_FLATGL__?.previewSurfaceA?.destroy();
    }).catch(() => undefined);
    await context.close();
  }
}

// Drives the built app headlessly and writes tests/golden/* automatically.
// The built app is served unchanged except for exposing its FlatGL singleton
// on window so the harness can call the real @flat-gl/core pipeline directly.
export async function run(): Promise<void> {
  const fixtures = listFixtures();

  if (fixtures.length === 0) {
    throw new Error(`No PNG fixtures found in ${FIXTURES_ROOT}.`);
  }

  fs.mkdirSync(GOLDEN_ROOT, { recursive: true });

  const appServer = await serveBuiltApp(readInstrumentedMainChunk());
  const browser = await chromium.launch({ headless: true });

  try {
    for (const fixtureName of fixtures) {
      for (const settings of SETTINGS_CASES) {
        console.log(`extract ${path.basename(fixtureName, ".png")}/${settings.id}`);
        await extractCase(browser, appServer.origin, fixtureName, settings);
      }
    }
  } finally {
    await browser.close();
    await appServer.close();
  }
}

if (require.main === module) {
  run().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
