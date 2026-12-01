const { test, expect } = require("@playwright/test");

test("template text editor previews and positions styled event text", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("photoboothRemoteSync", "false"));
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothTest);
  await page.evaluate(() => {
    const src = "/assets/themes/eucalyptus-wedding/eucalyptus-wedding-three-photo-strip.png";
    const photoSlots = [
      { x: 0.125, y: 0.083, width: 0.75, height: 0.24, sourceIndex: 0 },
      { x: 0.125, y: 0.354, width: 0.75, height: 0.248, sourceIndex: 1 },
      { x: 0.125, y: 0.636, width: 0.75, height: 0.237, sourceIndex: 2 },
    ];
    const api = window.__photoboothTest;
    const theme = api.getThemeByKey(api.getSelectedThemeKey());
    theme.templates = [{ src, name: "Preview strip", layout: "photo_strip_3", photoSlots, textFields: [] }];
    window.__photoboothTest.patchActiveTheme({
      templates: theme.templates,
    });
    window.__photoboothTest.openTemplateTextEditor({
      id: "template-text-preview",
      category: "template",
      name: "Preview template",
      url: src,
      raw: { src, layout: "photo_strip_3", photoSlots, textFields: [] },
    });
  });

  const modal = page.locator("#templateTextModal");
  await expect(modal).toBeVisible();
  const artwork = page.locator("#templateTextArtwork");
  await expect(artwork).toHaveAttribute("data-preview-loaded", "true");
  await expect(artwork).toHaveAttribute("src", /^data:image\/png/);
  await page.locator("#templateTextAdd").click();
  const field = page.locator(".template-text-preview-field");
  await expect(field).toContainText("Couple names");

  await page.locator("#templateTextFont").fill("Georgia");
  await page.locator("#templateTextSize").fill("90");
  await expect(field).toHaveCSS("font-family", /Georgia/);
  await expect(field).toHaveCSS("font-size", /\d+px/);

  await field.scrollIntoViewIfNeeded();
  const box = await field.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const canvasBox = await page.locator("#templateTextCanvas").boundingBox();
  await page.mouse.move(canvasBox.x, canvasBox.y);
  await page.mouse.up();
  await expect(field).toHaveCSS("left", "0px");
  await expect(field).toHaveCSS("top", "0px");

  await page.locator("#templateTextSave").click();
  const saved = await page.evaluate((src) => {
    const theme = window.__photoboothTest.getActiveTheme();
    return theme.templates.find((item) => item.src === src)?.textFields || [];
  }, "/assets/themes/eucalyptus-wedding/eucalyptus-wedding-three-photo-strip.png");
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ xPct: 0, yPct: 0 });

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
  }, "/assets/themes/eucalyptus-wedding/eucalyptus-wedding-three-photo-strip.png");
  expect(reloaded).toHaveLength(1);
  expect(reloaded[0]).toMatchObject({ xPct: 0, yPct: 0 });
});
