/**
 * Phase 6 — Contact Sheet Generator
 *
 * Captures Canvas 2D plate renders from the harness for each fixture × mode
 * combination. Outputs JSON with embedded data URLs for artifact assembly.
 *
 * NOTE: All renders are Canvas 2D (TypeScript reference math), not WebGL.
 * Pending GPU confirmation in Phase 8.
 */

"use strict";
const { spawn }    = require("child_process");
const path         = require("path");
const fs           = require("fs");
const { chromium } = require("playwright");

const repoRoot    = path.resolve(__dirname, "../..");
const harnessRoot = path.join(repoRoot, "apps", "harness");
const port        = Number(process.env.SFN_HARNESS_PORT || 4215);
const harnessUrl  = process.env.SFN_HARNESS_URL || `http://127.0.0.1:${port}`;
const viteBin     = path.join(repoRoot, "node_modules", "vite", "bin", "vite.js");
const outPath     = path.join(repoRoot, "tools", "scripts", "phase6-data.json");

const HUE_NAMES = ["Red","Orange","Yellow","Lime","Green","Mint","Cyan","Azure","Blue","Violet","Magenta","Rose"];

const SCENARIOS = [
  { fixture: "rgb-small",   mode: "grayscale",       desaturate: false, minPlates: 4, label: "rgb-small × Grayscale" },
  { fixture: "rgb-small",   mode: "grayscale-2tone",  desaturate: false, minPlates: 5, label: "rgb-small × 2-Tone" },
  { fixture: "rgb-small",   mode: "tritone",          desaturate: false, minPlates: 4, label: "rgb-small × Tritone" },
  { fixture: "pure-red",    mode: "grayscale",        desaturate: false, minPlates: 4, label: "pure-red × Grayscale" },
  {
    fixture: "pure-red", mode: "grayscale-2tone", desaturate: false, minPlates: 5,
    label: "pure-red × 2-Tone",
    highlight: true,
    expectedNote: "Gray2 must be inked (v≈0.299, band [0.25, 0.5)). Empty or wrong band = bug, not style.",
  },
  { fixture: "pure-red",    mode: "tritone",          desaturate: false, minPlates: 5, label: "pure-red × Tritone" },
  { fixture: "transparent", mode: "grayscale",        desaturate: false, minPlates: 4, label: "transparent × Grayscale" },
  { fixture: "transparent", mode: "grayscale-2tone",  desaturate: false, minPlates: 5, label: "transparent × 2-Tone" },
  { fixture: "transparent", mode: "tritone",          desaturate: false, minPlates: 4, label: "transparent × Tritone" },
  {
    fixture: "pure-red", mode: "tritone", desaturate: true, minPlates: 5,
    label: "pure-red × Tritone + Desaturate",
  },
];

const startedProcesses = [];

async function canFetch(url) {
  try { const r = await fetch(url); return r.ok; } catch { return false; }
}

async function waitForUrl(url, ms = 30_000) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await canFetch(url)) return;
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function ensureServer() {
  if (await canFetch(harnessUrl)) { process.stderr.write("Reusing existing harness server.\n"); return; }
  process.stderr.write(`Starting vite harness on port ${port}…\n`);
  const nodeExe = process.execPath;
  const child = spawn(nodeExe, [viteBin, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
    cwd: harnessRoot, env: { ...process.env }, stdio: "ignore", windowsHide: true,
  });
  startedProcesses.push(child);
  await waitForUrl(harnessUrl);
}

async function currentRenderCount(page) {
  const attr = await page.locator("[data-testid='render-status']").getAttribute("data-render-count").catch(() => "0");
  return Number(attr ?? 0);
}

async function waitForRendered(page, minPlates, afterCount) {
  // Wait for a NEW render (count must advance past afterCount) before checking state.
  await page.waitForFunction(
    (prev) => Number(document.querySelector("[data-testid='render-status']")?.getAttribute("data-render-count") ?? 0) > prev,
    afterCount ?? -1, { timeout: 35_000 },
  );
  await page.locator("[data-testid='render-status'][data-ok='true']").waitFor({ state: "visible", timeout: 35_000 });
  await page.waitForFunction(
    (n) => Number(document.querySelector("[data-testid='render-status']")?.getAttribute("data-plate-count") ?? 0) >= n,
    minPlates, { timeout: 35_000 },
  );
  await page.locator("[data-testid='histogram-summary'][data-filter-failures='0']").waitFor({ state: "visible", timeout: 35_000 });
}

async function captureScenario(page, scenario) {
  const beforeCount = await currentRenderCount(page);
  await page.locator(`[data-fixture='${scenario.fixture}']`).click();
  await page.locator("[data-testid='mode-select']").selectOption(scenario.mode);
  const desatCheck = page.locator("[data-testid='tritone-desaturate']");
  if (scenario.desaturate) { await desatCheck.check(); } else { await desatCheck.uncheck(); }
  // Wait for a render triggered AFTER our changes (render-count > beforeCount).
  await waitForRendered(page, scenario.minPlates, beforeCount);

  const data = await page.evaluate((hueNames) => {
    const srcCanvas = document.querySelector("[data-testid='source-preview']");
    const sourceDataUrl = srcCanvas instanceof HTMLCanvasElement ? srcCanvas.toDataURL("image/png") : null;

    const splitEls = document.querySelectorAll("[data-testid='twelve-splits'] .split");
    const splits = Array.from(splitEls).map((el, i) => {
      // DOM: <div class="split"><strong>N</strong><br/>VALUE</div>
      // textContent concatenates to "NVALUE" — read the last text node directly.
      const textNodes = Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE);
      const val = parseFloat(textNodes[textNodes.length - 1]?.textContent?.trim() ?? "0");
      return { hue: hueNames[i] ?? String(i), value: isNaN(val) ? 0 : val };
    });

    let maxVal = -1; let dominantHue = hueNames[0];
    for (const s of splits) { if (s.value > maxVal) { maxVal = s.value; dominantHue = s.hue; } }

    const plateCards = document.querySelectorAll("[data-testid='plate-card']");
    const plates = Array.from(plateCards).map(card => {
      const canvas = card.querySelector("canvas");
      return {
        name:    card.querySelector("h3")?.textContent?.trim() ?? "?",
        dataUrl: canvas instanceof HTMLCanvasElement ? canvas.toDataURL("image/png") : null,
        meta:    card.querySelector(".plate-meta")?.textContent?.trim() ?? "",
      };
    });

    const histText = document.querySelector("[data-testid='histogram-summary']")?.textContent?.trim() ?? "";
    return { sourceDataUrl, splits, dominantHue, plates, histText };
  }, HUE_NAMES);

  return { ...scenario, ...data };
}

async function run() {
  await ensureServer();

  const browser = await chromium.launch({ headless: true });
  const page    = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors  = [];
  page.on("pageerror", msg => errors.push(msg.message));
  page.on("console",   msg => { if (msg.type() === "error" && !msg.text().includes("favicon")) errors.push(msg.text()); });

  try {
    await page.goto(harnessUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
    await page.locator("[data-testid='runtime-status']").waitFor({ state: "visible", timeout: 30_000 });

    const runtimeOk = await page.locator("[data-testid='runtime-status']").getAttribute("data-ok");
    if (runtimeOk !== "true") {
      const rtText = await page.locator("[data-testid='runtime-status']").textContent();
      throw new Error(`Runtime failed:\n${rtText}`);
    }
    process.stderr.write("Runtime: OK (hookedFilter=true confirmed)\n");

    const results = [];
    for (const scenario of SCENARIOS) {
      process.stderr.write(`Capturing: ${scenario.label}…\n`);
      const result = await captureScenario(page, scenario);
      results.push(result);
      process.stderr.write(`  → ${result.plates.length} plates, dominant=${result.dominantHue}\n`);
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors:\n${errors.join("\n")}`);
    }

    // Strip dataUrl keys for log (too large)
    const summary = results.map(r => ({
      label:    r.label,
      plates:   r.plates.map(p => p.name),
      dominant: r.dominantHue,
    }));
    process.stderr.write(JSON.stringify(summary, null, 2) + "\n");

    fs.writeFileSync(outPath, JSON.stringify({ ok: true, capturedAt: new Date().toISOString(), results }, null, 2));
    console.log(JSON.stringify({ ok: true, outPath, scenarios: results.length }));

  } finally {
    await browser.close();
    for (const child of startedProcesses) child.kill();
  }
}

run().catch(err => { console.error(err.message ?? err); process.exitCode = 1; });
