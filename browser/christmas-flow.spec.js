const { test, expect } = require("@playwright/test");

test.use({
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
  permissions: ["camera"],
});

async function expectNoFloatingDots(page) {
  const screen = page.locator("#welcomeScreen");
  await expect.poll(() => screen.evaluate(el => ["::before", "::after"].map(pseudo => {
    const style = getComputedStyle(el, pseudo);
    return { generated: !["none", "normal"].includes(style.content), animation: style.animationName };
  }))).toEqual([
    { generated: false, animation: "none" },
    { generated: false, animation: "none" },
  ]);
}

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
    await expectNoFloatingDots(page);
    await page.locator("#startButton").click({ force: true });
    await expect(page.locator("#welcomeChoiceImg")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning/);
    await expect(page.locator("#welcomeImg")).not.toBeVisible();
    await expectNoFloatingDots(page);
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await page.locator('[data-welcome-mode="still-photo"]').click({ force: true });
    await expect(page.locator("#captureBtn")).toBeVisible();
    await expect(page.locator("#framePreviousBtn")).toBeVisible();
    await expect(page.locator("#frameNextBtn")).toBeVisible();
    await expect(page.locator("#overlayPickerButton")).toBeHidden();
    const left = await page.locator("#framePreviousBtn").boundingBox();
    const right = await page.locator("#frameNextBtn").boundingBox();
    const camera = await page.locator("#videoContainer").boundingBox();
    expect(left.width).toBeGreaterThanOrEqual(44);
    expect(right.width).toBeGreaterThanOrEqual(44);
    expect(left.x + left.width).toBeLessThanOrEqual(camera.x + 1);
    expect(right.x).toBeGreaterThanOrEqual(camera.x + camera.width - 1);
    expect(left.x).toBeGreaterThanOrEqual(0);
    expect(right.x + right.width).toBeLessThanOrEqual(viewport.width + 1);
    await page.locator("#frameNextBtn").click();
    const first = await page.locator("#photoSlotLayer").getAttribute("data-overlay-src");
    expect(first).toContain("christmas-kids");
    await page.locator("#frameNextBtn").click();
    await expect(page.locator("#photoSlotLayer")).not.toHaveAttribute("data-overlay-src", first);
    await page.locator("#framePreviousBtn").click();
    await expect(page.locator("#photoSlotLayer")).toHaveAttribute("data-overlay-src", first);
    const geometry = await page.evaluate(async () => {
      const api = window.__photoboothTest;
      const layer = document.querySelector("#photoSlotLayer");
      const slot = layer.querySelector(".photo-slot");
      const selected = api.getOverlayList().find(item => item.src === layer.dataset.overlaySrc);
      const definition = api.normalizeOverlayDefinition(selected);
      const spec = definition.photoSlots[0];
      const source = document.createElement("canvas");
      source.width = 600; source.height = 400;
      source.getContext("2d").fillStyle = "#347acf";
      source.getContext("2d").fillRect(0, 0, 600, 400);
      source.__processedByLiveImagingPipeline = true;
      const final = await api.finalizeToPrint(source, layer.dataset.overlaySrc);
      const image = new Image();
      image.src = final.previewUrl;
      await image.decode();
      const w = image.naturalWidth, h = image.naturalHeight;
      return { slot: [slot.style.left, slot.style.top, slot.style.width, slot.style.height].map(parseFloat),
        expected: [spec.x, spec.y, spec.width, spec.height].map(value => 100 * value),
        ratio: w / h,
        displayRatio: document.querySelector("#videoContainer").clientWidth / document.querySelector("#videoContainer").clientHeight };
    });
    geometry.slot.forEach((value, i) => expect(value).toBeCloseTo(geometry.expected[i], 2));
    expect(Math.abs(geometry.displayRatio - geometry.ratio)).toBeLessThan(0.04);
    await page.locator("#captureBtn").click({ force: true });
    await expect(page.locator("#finalPreview")).toHaveClass(/show/);
    await expect(page.locator("#qrCodeContainer")).toHaveAttribute("data-ready", "true");
    await expect(page.locator("#qrCodeContainer h2")).toHaveText("Scan to save your photos");
    const qr = await page.locator("#qrCode").boundingBox();
    expect(qr.width).toBeGreaterThanOrEqual(viewport.width >= 901 && viewport.width > viewport.height ? 240 : 140);
    expect(Math.abs(qr.height - qr.width)).toBeLessThanOrEqual(1.5);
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
      const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      const waitForCamera = new Promise(resolve => { window.__releaseCamera = resolve; });
      navigator.mediaDevices.getUserMedia = async constraints => { await waitForCamera; return getUserMedia(constraints); };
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
    await expect(page.locator("#cameraWorkStatus")).toContainText("Starting camera");
    await expect(page.locator("#cameraWorkStatus")).toBeVisible();
    await page.evaluate(() => window.__releaseCamera());
    await page.waitForFunction(() => document.querySelector("#video").videoWidth > 0);
    await expect(page.locator("#cameraWorkStatus")).toBeHidden();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await page.locator("#startButton").click({ force: true });
    await expect(page.locator("#welcomeChoiceImg")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning/);
    await page.locator('[data-welcome-mode="strip"]').click({ force: true });
    await expect(page.locator("#captureBtn")).toHaveText(/START STRIP/i);
    await expect(page.locator("#frameNextBtn")).toBeVisible();
    const initialDesign = await page.locator("#stripDesignImage").getAttribute("src");
    await page.locator("#frameNextBtn").click();
    await expect(page.locator("#stripDesignImage")).not.toHaveAttribute("src", initialDesign);
    const ratioState = () => page.evaluate(() => {
      const api = window.__photoboothTest;
      const design = document.querySelector("#stripDesignImage");
      const template = api.getEffectiveTemplateList().find(item => item.src === design.getAttribute("src"));
      const slot = template.photoSlots[0];
      const expected = slot.width * 2 / (slot.height * 3);
      const view = document.querySelector("#videoContainer");
      const canvas = document.querySelector("#livePreviewCanvas");
      return { expected, actual: view.clientWidth / view.clientHeight, canvas: canvas.width / canvas.height };
    });
    await expect.poll(async () => { const state = await ratioState(); return Math.abs(state.actual - state.expected); }).toBeLessThan(0.04);
    await expect.poll(async () => { const state = await ratioState(); return Math.abs(state.canvas - state.expected); }).toBeLessThan(0.04);
    await page.locator("#captureBtn").click({ force: true });
    try {
      await expect(page.locator("#stripProgress")).toHaveText("Photo 1 of 3", { timeout: 10000 });
      const during = await ratioState();
      expect(Math.abs(during.actual - during.expected)).toBeLessThan(0.04);
      await expect(page.locator("#frameNextBtn")).toBeHidden();
      await expect(page.locator("#stripProgress")).toHaveText("Photo 2 of 3", { timeout: 10000 });
      await expect(page.locator("#livePreviewCanvas")).toBeVisible();
      await expect(page.locator("#stripProgress")).toHaveText("Photo 3 of 3", { timeout: 10000 });
      await expect(page.locator("#finalPreview")).toHaveClass(/show/, { timeout: 20000 });
      await expect(page.locator("#qrCodeContainer")).toHaveAttribute("data-ready", "true");
      await expect(page.locator("#qrHint")).toContainText("uploading");
      await expect(page.locator("#openEventGalleryFromShare")).toHaveText("Open event album");
      await expect(page.locator("#albumQrToggle")).toBeVisible();
      const originalQr = await page.locator("#qrCode").evaluate(canvas => canvas.toDataURL());
      await page.locator("#albumQrToggle").click();
      await expect(page.locator("#qrCodeContainer h2")).toHaveText("Scan to open the event album");
      expect(await page.locator("#qrCode").evaluate(canvas => canvas.toDataURL())).not.toBe(originalQr);
      await page.locator("#albumQrToggle").click();
      await expect(page.locator("#albumQrToggle")).toHaveText("Scan album QR");
      expect(await page.locator("#qrCode").evaluate(canvas => canvas.toDataURL())).toBe(originalQr);
      await expect(page.locator("#stripProgress")).not.toBeVisible();
      const dimensions = await page.locator("#finalStrip").evaluate(img => [img.naturalWidth, img.naturalHeight]);
      expect(dimensions[1]).toBeGreaterThan(dimensions[0]);
      const finalBounds = await page.locator("#finalStrip").boundingBox();
      expect(finalBounds.y).toBeGreaterThanOrEqual(0);
      expect(finalBounds.y + finalBounds.height).toBeLessThanOrEqual(1024);
      await expect(page.locator("#finishBoothBtn")).toBeInViewport();
      await expect(page.locator("#reviewRetakeBtn")).toBeInViewport();
      const qr = await page.locator("#qrCode").boundingBox();
      expect(Math.abs(qr.width - qr.height)).toBeLessThanOrEqual(1.5);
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

test("slow Christmas choice artwork never blocks guests with Loading booth", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 1024 });
  await page.addInitScript(() => {
    localStorage.setItem("photoboothRemoteSync", "false");
    localStorage.setItem("photoboothLastThemeKey", "winter:christmasKids");
  });
  await page.route("**/api/**", route => route.request().method() === "GET" ? route.continue() : route.fulfill({ json: { ok: true } }));
  await page.route("https://fonts.googleapis.com/**", route => route.fulfill({ contentType: "text/css", body: "" }));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/christmas-kids/*photo-choice*.jpg", async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/?testMode=booth&qaState=welcome", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!window.__photoboothTest);
    await expect(page.locator("#startButton")).toBeVisible();
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await page.locator("#startButton").click({ force: true });
    await expect(page.locator("#welcomeOverlay")).toHaveAttribute("data-step", "mode");
    await expectNoFloatingDots(page);
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/welcome-transitioning/);
    await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
    await expect(page.locator('[data-welcome-mode="still-photo"]')).toBeVisible();
    await expect(page.locator('[data-welcome-mode="strip"]')).toBeVisible();
    await page.locator('[data-welcome-mode="still-photo"]').click();
    await expect(page.locator("#captureBtn")).toBeVisible();
    await expect(page.locator("#boothScreen")).not.toHaveClass(/welcome-active/);
  } finally { release(); }
});


test("decorative floating dots are absent on a non-Christmas theme as well", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 1024 });
  await page.addInitScript(() => {
    localStorage.setItem("photoboothRemoteSync", "false");
    localStorage.setItem("photoboothLastThemeKey", "general:backToSchool");
  });
  await page.route("**/api/**", route => route.request().method() === "GET" ? route.continue() : route.fulfill({ json: { ok: true } }));
  await page.route("https://fonts.googleapis.com/**", route => route.fulfill({ contentType: "text/css", body: "" }));
  await page.goto("/?testMode=booth&qaState=welcome", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothTest);
  await expect.poll(() => page.evaluate(() => window.__photoboothTest.getSelectedThemeKey())).toBe("general:backToSchool");
  await expect(page.locator("#startButton")).toBeVisible();
  await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
  await expectNoFloatingDots(page);
  await page.locator("#startButton").click({ force: true });
  await expect(page.locator("#welcomeOverlay")).toHaveAttribute("data-step", "mode");
  await expect(page.locator("#welcomeScreen")).not.toHaveClass(/custom-artwork-loading/);
  await expectNoFloatingDots(page);
});
