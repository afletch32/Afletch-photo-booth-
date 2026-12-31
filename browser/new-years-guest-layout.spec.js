const { test, expect } = require("@playwright/test");

for (const viewport of [
  { width: 390, height: 640 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]) {
  test(`NYE photo choices are actually reachable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      localStorage.setItem("photoboothRemoteSync", "false");
      localStorage.setItem("photoboothLastThemeKey", "winter:newYearsEve");
    });
    await page.route("**/api/**", route => route.request().method() === "GET"
      ? route.continue() : route.fulfill({json:{ok:true}}));
    await page.route("https://fonts.googleapis.com/**", route => route.fulfill({contentType:"text/css",body:""}));
    await page.route("https://fonts.gstatic.com/**", route => route.abort());
    await page.goto("/?testMode=booth", {waitUntil:"domcontentloaded"});
    await page.waitForFunction(() => !!window.__photoboothTest);
    await page.locator("#createPathThemeSelect").evaluate(el => {
      el.value = "winter:newYearsEve";
      el.dispatchEvent(new Event("change", {bubbles:true}));
    });
    await page.evaluate(() => window.__photoboothQA.enterState("welcome"));
    await expect.poll(() => page.evaluate(() => window.__photoboothTest.getSelectedThemeKey())).toBe("winter:newYearsEve");
    await expect(page.locator("#welcomeOverlay")).toHaveAttribute("data-step","idle");
    const start = page.locator("#startButton");
    await expect(start).toBeVisible();
    // The idle start button intentionally breathes; click its actual visible
    // center rather than waiting indefinitely for an animation to stop.
    const startBox = await start.boundingBox();
    expect(startBox.y + startBox.height / 2).toBeLessThan(viewport.height);
    await page.mouse.click(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
    await expect(page.locator("#welcomeOverlay")).toHaveAttribute("data-step","mode");
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning|custom-photo-choice-screen/);
    await expect(page.locator("#welcomeDemoStep")).toHaveCSS("display","none");
    await expect(page.locator("#welcomeIdleStep")).toHaveCSS("display","none");
    const panel = page.locator("#welcomeOverlay");
    const bounds = await panel.boundingBox();
    const choices = page.locator(".welcome-mode-btn:not(.hidden):visible");
    await expect(page.getByRole("button", { name: "Take a single photo" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Take a photo strip" })).toBeVisible();
    expect(await choices.count()).toBeGreaterThanOrEqual(2);
    for (const button of await choices.all()) {
      await expect(button).toBeVisible();
      const rect = await button.boundingBox();
      expect(rect.height).toBeGreaterThanOrEqual(48);
      expect(rect.y).toBeGreaterThanOrEqual(bounds.y - 1);
      expect(rect.y + rect.height).toBeLessThanOrEqual(Math.min(bounds.y + bounds.height, viewport.height) + 1);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width + 1);
    }
    // A real pointer click, not a scripted button.click(), catches covered choices.
    await page.getByRole("button", { name:"Take a single photo" }).click();
    await expect(page.locator("#boothScreen")).not.toHaveClass(/welcome-active/);
    await expect(page.locator("#captureBtn")).toBeVisible();
  });
}
