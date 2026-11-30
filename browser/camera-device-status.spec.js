const { test, expect } = require("@playwright/test");

test("camera setup explains device-local selection and identifies the active preview", async ({ page }) => {
  await page.goto("http://127.0.0.1:4321/?testMode=booth", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothQA);
  await page.locator("#setupTabCapture").click();
  await expect(page.locator("#captureCameraName")).toHaveText("Camera not started");
  await expect(page.locator(".capture-camera-status")).toContainText("stays on this Mac or iPad");
  await page.locator("#startCameraButton").click();
  await expect(page.locator("#captureCameraName")).toHaveText("Booth test camera");
  await expect(page.locator("#captureCameraType")).toHaveText("Preview only");
});
