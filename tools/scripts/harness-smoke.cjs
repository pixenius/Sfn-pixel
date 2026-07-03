const { spawn } = require("child_process");
const path = require("path");
const { chromium } = require("playwright");

const repoRoot = path.resolve(__dirname, "../..");
const harnessRoot = path.join(repoRoot, "apps", "harness");
const port = Number(process.env.SFN_HARNESS_PORT || 4215);
const harnessUrl = process.env.SFN_HARNESS_URL || `http://127.0.0.1:${port}`;
const viteBin = path.join(repoRoot, "node_modules", "vite", "bin", "vite.js");

const fixtures = ["rgb-small", "pure-red", "transparent"];
const modes = [
  { value: "grayscale", minPlates: 4 },
  { value: "grayscale-2tone", minPlates: 5 },
  { value: "tritone", minPlates: 4 },
];

const startedProcesses = [];

async function canFetch(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForUrl(url, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await canFetch(url)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function ensureHarnessServer() {
  if (await canFetch(harnessUrl)) {
    return;
  }

  const child = spawn(process.execPath, [viteBin, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], {
    cwd: harnessRoot,
    env: { ...process.env },
    stdio: "ignore",
    windowsHide: true,
  });
  startedProcesses.push(child);
  await waitForUrl(harnessUrl);
}

async function waitForRendered(page, minPlates) {
  await page.locator("[data-testid='render-status'][data-ok='true']").waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForFunction(
    (expected) => {
      const status = document.querySelector("[data-testid='render-status']");
      const count = Number(status?.getAttribute("data-plate-count") ?? "0");
      return count >= expected;
    },
    minPlates,
    { timeout: 30_000 },
  );
  await page.locator("[data-testid='histogram-summary'][data-filter-failures='0']").waitFor({
    state: "visible",
    timeout: 30_000,
  });
}

async function selectFixture(page, fixture) {
  await page.locator(`[data-fixture='${fixture}']`).click();
}

async function selectMode(page, mode) {
  await page.locator("[data-testid='mode-select']").selectOption(mode);
}

async function moveThreshold(page, selector, value) {
  await page.locator(selector).fill(String(value));
  await page.locator(selector).dispatchEvent("input");
}

function isIgnoredBrowserError(text) {
  return text.includes("favicon.ico") || text.includes("Failed to load resource");
}

async function run() {
  await ensureHarnessServer();

  const browser = await chromium.launch({ headless: process.env.SFN_HARNESS_SMOKE_HEADLESS !== "false" });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      const text = message.text();
      if (!isIgnoredBrowserError(text)) {
        errors.push(text);
      }
    }
  });

  try {
    await page.goto(harnessUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => undefined);
    try {
      await page.locator("[data-testid='runtime-status']").waitFor({ state: "visible", timeout: 30_000 });
    } catch (error) {
      const body = await page.locator("body").textContent().catch(() => "");
      throw new Error(
        `Harness UI did not mount.\nBody:\n${body}\nConsole/page errors:\n${errors.join("\n")}\n${error instanceof Error ? error.message : String(error)}`,
      );
    }
    const runtimeOk = await page.locator("[data-testid='runtime-status']").getAttribute("data-ok");

    const runtime = await page.locator("[data-testid='runtime-status']").textContent();
    if (runtimeOk !== "true") {
      throw new Error(`Recovered runtime did not load:\n${runtime}`);
    }
    if (!runtime?.includes("format=CJS wrapper around an invoked webpack module factory")) {
      throw new Error(`Unexpected recovered dist module format:\n${runtime}`);
    }
    if (!runtime.includes("hookedFilter=true") || !runtime.includes("hookedDefaultVertex=true")) {
      throw new Error(`Raw PIXI.Filter/defaultVertex were not reachable through the harness hook:\n${runtime}`);
    }
    if (!runtime.includes("pixiEmbedded=true") || !runtime.includes("peerPixiExpected=false")) {
      throw new Error(`Unexpected Pixi dependency surface:\n${runtime}`);
    }

    for (const fixture of fixtures) {
      await selectFixture(page, fixture);
      for (const mode of modes) {
        await selectMode(page, mode.value);
        await waitForRendered(page, mode.minPlates);
      }
    }

    await selectFixture(page, "pure-red");
    await selectMode(page, "tritone");
    await page.locator("[data-testid='tritone-desaturate']").check();
    await waitForRendered(page, 4);
    const platesText = await page.locator("[data-testid='plates']").textContent();
    if (!platesText?.includes("Red")) {
      throw new Error("Pure red tritone fixture did not expose a Red accent plate.");
    }

    await selectFixture(page, "transparent");
    await selectMode(page, "grayscale-2tone");
    const beforeCount = Number(await page.locator("[data-testid='render-status']").getAttribute("data-render-count"));
    await moveThreshold(page, "[data-testid='threshold-1']", 0.18);
    await moveThreshold(page, "[data-testid='threshold-2']", 0.44);
    await moveThreshold(page, "[data-testid='threshold-3']", 0.82);
    await page.waitForFunction(
      (previous) => {
        const status = document.querySelector("[data-testid='render-status']");
        const next = Number(status?.getAttribute("data-render-count") ?? "0");
        return next > previous;
      },
      beforeCount,
      { timeout: 30_000 },
    );
    await waitForRendered(page, 5);
    const transparentCount = Number(await page.locator("[data-testid='histogram-summary']").getAttribute("data-transparent-count"));
    if (transparentCount <= 0) {
      throw new Error("transparent.png did not report transparent pixels in the harness.");
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors during harness smoke:\n${errors.join("\n")}`);
    }

    console.log(JSON.stringify({
      ok: true,
      url: harnessUrl,
      fixtures,
      modes: modes.map((mode) => mode.value),
      runtime,
    }, null, 2));
  } finally {
    await browser.close();
    for (const child of startedProcesses) {
      child.kill();
    }
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
