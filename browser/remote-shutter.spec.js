const { test, expect } = require("@playwright/test");

for (const offline of [false, true]) {
  test("Bluetooth shutter works " + (offline ? "offline" : "online") + " and ignores share", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("photoboothRemoteShutter", JSON.stringify({ enabled: true, keys: ["Space"] })));
    await page.goto("/?testMode=booth&qaState=capture", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#captureBtn")).toBeVisible();
    await context.setOffline(offline);
    await page.keyboard.press("Space");
    await expect(page.locator("#finalPreview")).toHaveClass(/show/);
    await page.keyboard.press("Space");
    await expect(page.locator("#finalPreview")).toHaveClass(/show/);
  });
}

test("operator can pair a separate phone and request a capture", async ({ page, browser }) => {
  await page.goto("/?testMode=booth", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "2 Capture" }).click();
  await page.getByRole("button", { name: "Pair iPhone" }).click();
  const link = page.locator("#remoteShutterPhoneLink");
  await expect(link).toBeVisible();
  const url = await link.getAttribute("href");
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const remote = await phone.newPage();
    await remote.goto(url);
    await expect(remote.getByRole("button", { name: "Take Photo" })).toBeEnabled();
    await page.evaluate(() => window.__photoboothQA.enterState("capture"));
    await expect(page.locator("#captureBtn")).toBeVisible();
    await remote.getByRole("button", { name: "Take Photo" }).click();
    await expect(page.locator("#finalPreview")).toHaveClass(/show/, { timeout: 10_000 });
    await expect(remote.locator("#status")).toContainText("Request sent");
  } finally {
    await phone.close();
  }
});
