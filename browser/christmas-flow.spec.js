const { test, expect } = require("@playwright/test");

test.use({
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
  permissions: ["camera"],
});

for (const viewport of [{ width: 1366, height: 1024 }, { width: 1024, height: 1366 }, { width: 390, height: 844 }]) {
  test(`Christmas guest flow at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(60_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      localStorage.setItem("photoboothRemoteSync", "false");
      localStorage.setItem("photoboothLastThemeKey", "winter:christmasKids");
    });
    await page.route("**/api/**", route => route.request().method() === "GET" ? route.continue() : route.fulfill({ json: { ok: true } }));
    await page.route("https://fonts.googleapis.com/**", route => route.fulfill({ contentType: "text/css", body: "" }));
    await page.route("https://fonts.gstatic.com/**", route => route.abort());
    await page.goto("/?testMode=booth&qaState=welcome", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!window.__photoboothTest);
    await page.evaluate(orientation => {
      const theme = document.querySelector("#createPathThemeSelect");
      theme.value = "winter:christmasKids";
      theme.dispatchEvent(new Event("change", { bubbles: true }));
      const select = document.querySelector("#guestScreenOrientation");
      select.value = orientation;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      window.__photoboothQA.enterState("welcome");
    }, viewport.width > viewport.height ? "landscape" : "portrait");
    await expect.poll(() => page.evaluate(() => window.__photoboothTest.getSelectedThemeKey())).toBe("winter:christmasKids");
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await expect.poll(() => page.locator("#welcomeChoiceImg").evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator("#welcomeImg")).toBeVisible();
    await expect(page.locator("#welcomeChoiceImg")).not.toBeVisible();
    await page.locator("#startButton").click({ force: true });
    await expect(page.locator("#welcomeChoiceImg")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning/);
    await expect(page.locator("#welcomeImg")).not.toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await page.locator('[data-welcome-mode="still-photo"]').click({ force: true });
    await expect(page.locator("#captureBtn")).toBeVisible();
    await page.locator("#captureBtn").click({ force: true });
    await expect(page.locator("#finalPreview")).toHaveClass(/show/);
    await expect(page.locator("#qrCodeContainer")).toHaveAttribute("data-ready", "true");
    await expect(page.locator("#qrCodeContainer h2")).toHaveText("Scan to save your photos");
    const qr = await page.locator("#qrCode").boundingBox();
    expect(qr.width).toBeGreaterThanOrEqual(viewport.width >= 901 ? 240 : 140);
    await expect(page.locator("#finishBoothBtn")).toBeInViewport();
    await expect(page.locator("#reviewRetakeBtn")).toBeInViewport();
    await page.screenshot({ path: `/tmp/christmas-qr-${viewport.width}.png`, animations: "disabled" });
    await page.locator("#reviewRetakeBtn").click({ force: true });
    await expect(page.locator("#captureBtn")).toBeVisible();
    await page.locator("#captureBtn").click({ force: true });
    await expect(page.locator("#qrCodeContainer")).toHaveAttribute("data-ready", "true");
    await page.locator("#finishBoothBtn").click({ force: true });
    await expect(page.locator("#goodbyeOverlay")).toHaveClass(/show/);
    await page.waitForTimeout(1500);
    await expect(page.locator("#goodbyeOverlay")).toHaveClass(/show/);
    await expect(page.locator("#boothScreen")).toHaveClass(/welcome-active/, { timeout: 5000 });
    await expect(page.locator("#welcomeImg")).toBeVisible();
    await expect.poll(() => page.locator("#welcomeChoiceImg").evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await page.locator("#startButton").click({ force: true });
    await expect(page.locator("#welcomeChoiceImg")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning/);
    await page.locator('[data-welcome-mode="strip"]').click({ force: true });
    await expect(page.locator("#captureBtn")).toHaveText(/START STRIP/i);
    await page.locator("#captureBtn").click({ force: true });
    await expect(page.locator("#qrCodeContainer")).toHaveAttribute("data-ready", "true");
    expect(errors).toEqual([]);
  });
}

test.describe("Christmas strip capture with delayed upload", () => {
  test("three real simulated frames compose before the mocked upload returns", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1366, height: 1024 });
    await page.addInitScript(() => {
      localStorage.setItem("photoboothLastThemeKey", "winter:christmasKids");
      localStorage.setItem("photoboothRemoteSync", "false");
      localStorage.setItem("cloudinaryCloudName", "qa-only");
      localStorage.setItem("cloudinaryUploadPreset", "qa-only");
    });
    await page.route(/^https:\/\//, route => route.fulfill({
      contentType: route.request().resourceType() === "stylesheet" ? "text/css" : "application/javascript",
      body: "",
    }));
    const records = [];
    await page.route("**/api/**", route => {
      if (route.request().method() === "GET") return route.continue();
      if (new URL(route.request().url()).pathname === "/api/gallery") records.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    });
    let releaseUpload;
    const gate = new Promise(resolve => { releaseUpload = resolve; });
    let uploads = 0;
    await page.route("https://api.cloudinary.com/v1_1/qa-only/image/upload", async route => {
      uploads++;
      await gate;
      await route.fulfill({ json: { secure_url: "https://example.test/qa-strip.png" } });
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!window.__photoboothTest);
    await page.evaluate(() => {
      const theme = document.querySelector("#createPathThemeSelect");
      theme.value = "winter:christmasKids";
      theme.dispatchEvent(new Event("change", { bubbles: true }));
      return window.startBooth();
    });
    await expect(page.locator("#boothScreen")).toBeVisible();
    await page.waitForFunction(() => document.querySelector("#video").videoWidth > 0);
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await page.locator("#startButton").click({ force: true });
    await expect(page.locator("#welcomeChoiceImg")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning/);
    await page.locator('[data-welcome-mode="strip"]').click({ force: true });
    await expect(page.locator("#captureBtn")).toHaveText(/START STRIP/i);
    await page.locator("#captureBtn").click({ force: true });
    try {
      await expect(page.locator("#stripProgress")).toHaveText("Photo 1 of 3", { timeout: 10000 });
      await expect(page.locator("#stripProgress")).toHaveText("Photo 2 of 3", { timeout: 10000 });
      await expect(page.locator("#livePreviewCanvas")).toBeVisible();
      await expect(page.locator("#stripProgress")).toHaveText("Photo 3 of 3", { timeout: 10000 });
      await expect(page.locator("#finalPreview")).toHaveClass(/show/, { timeout: 20000 });
      await expect(page.locator("#qrCodeContainer")).toHaveAttribute("data-ready", "true");
      await expect(page.locator("#qrHint")).toContainText("uploading");
      await expect(page.locator("#stripProgress")).not.toBeVisible();
      const dimensions = await page.locator("#finalStrip").evaluate(img => [img.naturalWidth, img.naturalHeight]);
      expect(dimensions[1]).toBeGreaterThan(dimensions[0]);
      expect(records).toHaveLength(0);
      await expect.poll(() => uploads).toBe(1);
    } finally {
      releaseUpload();
    }
    await expect.poll(() => records.length).toBe(1);
    expect(records[0].capture_id).toMatch(/^strip-/);
    expect(records[0].mode).toBe("strip");
    await expect(page.locator("#qrHint")).not.toBeVisible();
    await page.locator("#finishBoothBtn").click({ force: true });
    await expect(page.locator("#boothScreen")).toHaveClass(/welcome-active/, { timeout: 5000 });
  });
});
