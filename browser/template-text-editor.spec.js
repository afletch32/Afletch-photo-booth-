const { test, expect } = require("@playwright/test");

test("template text editor creates matching text boxes for double strips", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("photoboothRemoteSync", "false"));
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothTest);
  await page.evaluate(() => {
    const src = "/assets/themes/christmas-kids/templates/christmas-kids-storybook-double-column-strip.png";
    const api = window.__photoboothTest;
    const theme = api.getThemeByKey(api.getSelectedThemeKey());
    theme.templates = [{ src, name: "Preview strip", layout: "double_column", textFields: [] }];
    window.__photoboothTest.patchActiveTheme({
      templates: theme.templates,
    });
    window.__photoboothTest.openTemplateTextEditor({
      id: "template-text-preview",
      category: "template",
      name: "Preview template",
      url: src,
      raw: { src, layout: "double_column", textFields: [] },
    });
  });

  const modal = page.locator("#templateTextModal");
  await expect(modal).toBeVisible();
  const artwork = page.locator("#templateTextArtwork");
  await expect(artwork).toHaveAttribute("data-preview-loaded", "true");
  await expect(artwork).toHaveAttribute("src", /^data:image\/png/);
  await page.locator("#templateTextAdd").click();
  const field = page.locator(".template-text-preview-field");
  await expect(field).toHaveCount(2);
  await expect(field.nth(0)).toContainText("Couple names");
  await expect(field.nth(1)).toContainText("Couple names");
  await expect(page.locator("#templateTextFieldList")).toContainText("Left strip");
  await expect(page.locator("#templateTextFieldList")).toContainText("Right strip");

  await page.locator("#templateTextFont").fill("Georgia");
  await page.locator("#templateTextSize").fill("90");
  await expect(field.nth(0)).toHaveCSS("font-family", /Georgia/);
  await expect(field.nth(1)).toHaveCSS("font-family", /Georgia/);
  await expect(field.nth(1)).toHaveCSS("font-size", /\d+px/);

  const firstField = field.nth(0);
  await firstField.scrollIntoViewIfNeeded();
  const box = await firstField.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const canvasBox = await page.locator("#templateTextCanvas").boundingBox();
  await page.mouse.move(canvasBox.x, canvasBox.y);
  await page.mouse.up();
  await expect(firstField).toHaveCSS("left", "0px");
  await expect(firstField).toHaveCSS("top", "0px");
  await expect(field.nth(1)).toHaveCSS("top", "0px");
  const leftBox = await firstField.boundingBox();
  const rightBox = await field.nth(1).boundingBox();
  const previewBox = await page.locator("#templateTextCanvas").boundingBox();
  expect(Math.abs((rightBox.x - leftBox.x) - previewBox.width / 2)).toBeLessThan(1);

  await page.locator("#templateTextSave").click();
  const saved = await page.evaluate((src) => {
    const theme = window.__photoboothTest.getActiveTheme();
    return theme.templates.find((item) => item.src === src)?.textFields || [];
  }, "/assets/themes/christmas-kids/templates/christmas-kids-storybook-double-column-strip.png");
  expect(saved).toHaveLength(2);
  expect(saved[0].pairId).toBe(saved[1].pairId);
  expect(saved[0].key).toBe(saved[1].key);
  expect(saved[0].fontFamily).toBe("Georgia");
  expect(saved[1].fontFamily).toBe("Georgia");
  expect(saved.map((item) => item.xPct)).toEqual([0, 0.5]);
  expect(saved.every((item) => item.yPct === 0)).toBe(true);

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothTest);
  const reloaded = await page.evaluate((src) => {
    const api = window.__photoboothTest;
    const visit = (value) => {
      if (!value || typeof value !== "object") return [];
      if (Array.isArray(value.templates)) {
        const entry = value.templates.find((item) => item && item.src === src);
        if (entry) return entry.textFields || [];
      }
      for (const child of Object.values(value)) {
        const found = visit(child);
        if (found.length) return found;
      }
      return [];
    };
    return visit(api.getThemes());
  }, "/assets/themes/christmas-kids/templates/christmas-kids-storybook-double-column-strip.png");
  expect(reloaded).toHaveLength(2);
  expect(reloaded[0].pairId).toBe(reloaded[1].pairId);
  expect(reloaded.map((item) => item.xPct)).toEqual([0, 0.5]);
  expect(reloaded.every((item) => item.yPct === 0)).toBe(true);
});
