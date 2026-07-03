const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const repoRoot = path.resolve(__dirname, "../..");
const appUrl = process.env.SFN_VISUAL_APP_URL || "http://127.0.0.1:4180";
const apiUrl = process.env.SFN_API_URL || "http://127.0.0.1:4310";
const fixturePath = path.join(repoRoot, "tests", "fixtures", "rgb-small.png");

const startedProcesses = [];

async function canFetch(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForUrl(url, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (await canFetch(url)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Timed out waiting for ${url}`);
}

function startNode(script, env) {
  const child = spawn(process.execPath, [script], {
    cwd: repoRoot,
    env: { ...process.env, ...env },
    stdio: "ignore",
    windowsHide: true,
  });

  startedProcesses.push(child);
  return child;
}

async function ensureServers() {
  if (!(await canFetch(`${apiUrl}/health`))) {
    startNode("apps/api/dist/index.js", {
      SFN_API_PORT: new URL(apiUrl).port,
      SFN_API_DATA_DIR: path.join(repoRoot, ".sfn-ink-suite", "api-data"),
    });
    await waitForUrl(`${apiUrl}/health`);
  }

  if (!(await canFetch(appUrl))) {
    startNode("tools/scripts/serve-built-app.cjs", {
      PORT: new URL(appUrl).port,
      SFN_API_URL: apiUrl,
    });
    await waitForUrl(appUrl);
  }
}

function selector(candidate) {
  return { kind: "css", value: candidate };
}

function label(pattern) {
  return { kind: "label", value: pattern };
}

function roleButton(pattern) {
  return { kind: "role-button", value: pattern };
}

function nthCss(candidate, index) {
  return { kind: "nth-css", value: candidate, index };
}

function candidateLocator(page, candidate) {
  if (candidate.kind === "label") {
    return page.getByLabel(candidate.value);
  }
  if (candidate.kind === "role-button") {
    return page.getByRole("button", { name: candidate.value });
  }
  if (candidate.kind === "nth-css") {
    return page.locator(candidate.value).nth(candidate.index);
  }
  return page.locator(candidate.value);
}

async function resolveLocator(page, description, candidates, options = {}) {
  const state = options.state || "visible";

  for (const candidate of candidates) {
    const locator = candidateLocator(page, candidate).first();
    try {
      await locator.waitFor({ state, timeout: 2_500 });
      return locator;
    } catch {
      // Try the next, more permissive selector.
    }
  }

  throw new Error(`Could not find ${description}`);
}

function isIgnoredBrowserError(text) {
  return text.includes("Permissions policy violation: compute-pressure is not allowed in this document.");
}

async function fillRegistration(page) {
  const timestamp = Date.now();
  const email = `browser+${timestamp}@sfn.local`;

  const fullNameInput = await resolveLocator(page, "registration full name input", [
    selector('input[name="name"]'),
    selector("#name"),
    label(/full name|name/i),
    nthCss('input[type="text"]', 0),
  ]);
  const emailInput = await resolveLocator(page, "registration email input", [
    selector('input[name="email"]'),
    selector("#email"),
    selector('input[type="email"]'),
    label(/email/i),
  ]);
  const passwordInput = await resolveLocator(page, "registration password input", [
    selector('input[name="password"]'),
    selector("#password"),
    label(/^password$/i),
    nthCss('input[type="password"]', 0),
  ]);
  const confirmPasswordInput = await resolveLocator(page, "registration confirm password input", [
    selector('input[name="password_confirmation"]'),
    selector('input[name="confirmPassword"]'),
    selector("#password_confirmation"),
    selector("#confirmPassword"),
    label(/confirm.*password|password.*confirmation/i),
    nthCss('input[type="password"]', 1),
  ]);
  const termsCheckbox = await resolveLocator(page, "registration terms checkbox", [
    selector('input[name="acceptTerms"]'),
    selector("#acceptTerms"),
    label(/terms|conditions|privacy/i),
    selector('input[type="checkbox"]'),
  ], { state: "attached" });
  const registerButton = await resolveLocator(page, "registration submit button", [
    roleButton(/register|sign up/i),
    selector('button[type="submit"]'),
  ]);

  await fullNameInput.fill("SFN Browser Tester");
  await emailInput.fill(email);
  await passwordInput.fill("secret1");
  await confirmPasswordInput.fill("secret1");
  await termsCheckbox.check({ force: true });
  await registerButton.click();

  return email;
}

async function assertLoginSelectors(page) {
  await resolveLocator(page, "login email input", [
    selector('input[name="email"]'),
    selector("#email"),
    selector('input[type="email"]'),
    label(/email/i),
  ]);
  await resolveLocator(page, "login password input", [
    selector('input[name="password"]'),
    selector("#password"),
    selector('input[type="password"]'),
    label(/password/i),
  ]);
  await resolveLocator(page, "login submit button", [
    roleButton(/login|log in|sign in/i),
    selector('button[type="submit"]'),
  ]);
}

async function clickDownloadConfirmation(page) {
  await page.getByText("Download", { exact: true }).click();
  await page.locator(".MuiPopover-root").waitFor({ state: "visible", timeout: 30_000 });
  await page.locator(".MuiPopover-root button").filter({ hasText: /download/i }).click();
}

async function run() {
  await ensureServers();

  if (!fs.existsSync(fixturePath)) {
    throw new Error(`Missing smoke fixture: ${fixturePath}`);
  }

  const browser = await chromium.launch({ headless: process.env.SFN_VISUAL_SMOKE_HEADLESS !== "false" });
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
      const text = message.text();
      if (!isIgnoredBrowserError(text)) {
        errors.push(text);
      }
    }
  });

  try {
    await page.goto(appUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => undefined);
    await page.locator('input[type="file"]').setInputFiles(fixturePath);
    await page.waitForURL("**/editor", { timeout: 30_000 });
    await page.waitForSelector("canvas", { timeout: 30_000 });

    await clickDownloadConfirmation(page);
    await page.waitForURL("**/auth/login", { timeout: 30_000 });
    await assertLoginSelectors(page);

    await page.getByText("Sign up now!", { exact: true }).click();
    await page.waitForURL("**/auth/registration", { timeout: 30_000 });
    const registeredEmail = await fillRegistration(page);
    await page.waitForURL("**/editor", { timeout: 30_000 });

    await page.getByText("Download", { exact: true }).click();
    await page.locator(".MuiPopover-root").waitFor({ state: "visible", timeout: 30_000 });

    const [separateResponse, download] = await Promise.all([
      page.waitForResponse((response) => response.url().includes("/separate") && response.status() === 200, { timeout: 60_000 }),
      page.waitForEvent("download", { timeout: 60_000 }),
      page.locator(".MuiPopover-root button").filter({ hasText: /download/i }).click(),
    ]);

    const downloadPath = await download.path();
    const zipSize = downloadPath ? fs.statSync(downloadPath).size : 0;

    if (zipSize <= 0) {
      throw new Error("Expected a non-empty ZIP download.");
    }
    if (errors.length > 0) {
      throw new Error(`Browser errors during smoke flow:\n${errors.join("\n")}`);
    }

    console.log(JSON.stringify({
      ok: true,
      registeredEmail,
      separateStatus: separateResponse.status(),
      suggestedFilename: download.suggestedFilename(),
      zipSize,
      finalUrl: page.url(),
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
