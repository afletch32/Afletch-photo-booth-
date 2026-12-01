const { test, expect } = require("@playwright/test");

test("template text editor previews and positions styled event text", async ({ page }) => {
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothTest);
  await page.evaluate(() => {
    window.__photoboothTest.openTemplateTextEditor({
      id: "template-text-preview",
      category: "template",
      name: "Preview template",
      url: "/assets/themes/avery-birthday/avery-birthday-idle-portrait.webp",
      raw: { textFields: [] },
    });
  });

  const modal = page.locator("#templateTextModal");
  await expect(modal).toBeVisible();
  await expect(page.locator("#templateTextArtwork")).toHaveJSProperty("complete", true);
  await page.locator("#templateTextAdd").click();
  const field = page.locator(".template-text-preview-field");
  await expect(field).toContainText("Couple names");

  await page.locator("#templateTextFont").fill("Georgia");
  await page.locator("#templateTextSize").fill("90");
  await expect(field).toHaveCSS("font-family", /Georgia/);
  await expect(field).toHaveCSS("font-size", /\d+px/);

  await field.scrollIntoViewIfNeeded();
  const before = await field.evaluate((node) => parseFloat(node.style.left));
  const box = await field.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 15);
  await page.mouse.up();
  const after = await field.evaluate((node) => parseFloat(node.style.left));
  expect(after).toBeGreaterThan(before);
});
