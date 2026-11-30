const { test, expect } = require("@playwright/test");

test("saved events restore capture preferences while camera zoom stays on this device", async ({ page }) => {
  await page.addInitScript(() => {
    window.PHOTOBOOTH_REMOTE_SYNC = false;
    localStorage.setItem("photoboothEvents", JSON.stringify([
      { id: "event-a", name: "Event A", themeKey: "general:averyBirthday", captureSettings: { allowRetakes: false, updatedAt: "2026-11-01T00:00:00.000Z" } },
      { id: "event-b", name: "Event B", themeKey: "general:averyBirthday", captureSettings: { allowRetakes: true, updatedAt: "2026-11-02T00:00:00.000Z" } },
    ]));
    localStorage.setItem("photoboothActiveEventId", "event-a");
    localStorage.setItem("photoboothCameraZoom", "1.7");
  });
  await page.goto("http://127.0.0.1:4321/?testMode=booth", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothQA);
  await page.waitForFunction(() => document.querySelector("#eventProfileSelect")?.value === "event-a");
  await expect(page.locator("#allowRetakes")).not.toBeChecked();
  await page.locator("#eventProfileSelect").selectOption("event-b");
  await expect(page.locator("#allowRetakes")).toBeChecked();
  await page.locator("#eventProfileSelect").selectOption("event-a");
  await expect(page.locator("#allowRetakes")).not.toBeChecked();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__photoboothQA);
  await expect(page.locator("#allowRetakes")).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem("photoboothCameraZoom"))).toBe("1.7");
});
