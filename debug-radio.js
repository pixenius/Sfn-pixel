const { chromium } = require("@playwright/test");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  console.log("Loading live app...");
  await page.goto("https://sfn-suite.neocities.org/", { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForTimeout(1500);

  console.log("Uploading image...");
  const fileInput = await page.locator('input[type="file"]').first();
  await fileInput.setInputFiles("tests/fixtures/rgb-small.png");
  await page.waitForTimeout(3000);

  console.log("\n=== RADIO BUTTONS AFTER UPLOAD ===");
  const radios = await page.locator('input[type="radio"]').all();
  for (let i = 0; i < radios.length; i++) {
    const value = await radios[i].getAttribute("value");
    const checked = await radios[i].isChecked();
    const visible = await radios[i].isVisible();
    const enabled = await radios[i].isEnabled();
    const disabled = await radios[i].isDisabled();
    console.log(`${i}: value="${value}" checked=${checked} visible=${visible} enabled=${enabled} disabled=${disabled}`);
  }

  console.log("\n=== TRYING TO CLICK RADIO ===");
  const radio6 = page.locator('input[type="radio"][value="6"]').first();
  try {
    const bound = await radio6.boundingBox();
    console.log(`Radio button 6: boundingBox=${JSON.stringify(bound)}`);

    const isVisible = await radio6.isVisible();
    const isEnabled = await radio6.isEnabled();
    console.log(`isVisible=${isVisible}, isEnabled=${isEnabled}`);

    if (isVisible && isEnabled) {
      console.log("Attempting to click...");
      await radio6.click({ timeout: 5000 });
      console.log("✓ Click succeeded");
    } else {
      console.log("Element not visible/enabled");
    }
  } catch (err) {
    console.log(`✗ Click failed: ${err.message}`);
  }

  console.log("\n=== PAGE SOURCE (first 2000 chars) ===");
  const content = await page.content();
  console.log(content.substring(0, 2000));

  await browser.close();
})().catch(console.error);
