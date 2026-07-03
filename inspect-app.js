const { chromium } = require("@playwright/test");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  console.log("Loading live app...");
  await page.goto("https://sfn-suite.neocities.org/", { waitUntil: "networkidle", timeout: 20000 });

  console.log("\n=== PAGE TITLE ===");
  console.log(await page.title());

  console.log("\n=== FILE INPUTS ===");
  const fileInputs = await page.locator('input[type="file"]').all();
  console.log(`Found ${fileInputs.length} file inputs`);

  console.log("\n=== BUTTONS ===");
  const buttons = await page.locator("button").all();
  for (let i = 0; i < Math.min(15, buttons.length); i++) {
    const text = await buttons[i].textContent();
    const onClick = await buttons[i].getAttribute("onclick");
    const classes = await buttons[i].getAttribute("class");
    console.log(`${i}: "${text?.trim()}" | onclick=${onClick} | class=${classes}`);
  }

  console.log("\n=== CHECKBOXES/RADIOS ===");
  const checks = await page.locator("input[type='checkbox'], input[type='radio']").all();
  for (let i = 0; i < Math.min(20, checks.length); i++) {
    const type = await checks[i].getAttribute("type");
    const name = await checks[i].getAttribute("name");
    const value = await checks[i].getAttribute("value");
    const label = await checks[i].evaluate(el => el.parentElement?.textContent || el.nextElementSibling?.textContent || '');
    console.log(`${i}: ${type} name="${name}" value="${value}" | label="${label?.trim().substring(0, 40)}"`);
  }

  console.log("\n=== SELECTS ===");
  const selects = await page.locator("select").all();
  for (let i = 0; i < selects.length; i++) {
    const name = await selects[i].getAttribute("name");
    const id = await selects[i].getAttribute("id");
    const options = await selects[i].locator("option").all();
    const optTexts = [];
    for (let j = 0; j < options.length; j++) {
      optTexts.push(await options[j].textContent());
    }
    console.log(`${i}: name="${name}" id="${id}" | options: [${optTexts.join(", ")}]`);
  }

  console.log("\n=== KEY DIVS/CONTAINERS ===");
  const containers = await page.locator("div[id], div[class*='panel'], div[class*='control'], div[class*='option']").all();
  for (let i = 0; i < Math.min(10, containers.length); i++) {
    const id = await containers[i].getAttribute("id");
    const cls = await containers[i].getAttribute("class");
    console.log(`${i}: id="${id}" class="${cls?.substring(0, 50)}"`);
  }

  await browser.close();
})().catch(err => {
  console.error(err.message);
  process.exit(1);
});
