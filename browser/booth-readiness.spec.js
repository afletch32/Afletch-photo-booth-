const { test, expect } = require("@playwright/test");

test("booth readiness reports checks and accepts sound confirmation", async ({ page }) => {
  await page.route("**/api/events", (route) => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({ events: [], activeEventId: "" }),
  }));
  await page.goto("/?testMode=booth");
  await expect(page.getByRole("button", { name: "Check Booth" })).toBeHidden();
  await page.locator("#boothReadiness summary").click();
  await page.getByRole("button", { name: "Check Booth" }).click();
  const rows = page.locator("#boothReadiness li");
  await expect(rows).toHaveCount(6);
  await expect(rows.filter({ hasText: "Internet and sync" })).toContainText("Ready");
  await expect(rows.filter({ hasText: "Camera" })).toContainText("Needs attention");
  await page.getByRole("button", { name: "Play Test Sound" }).click();
  await page.getByRole("button", { name: "I heard it" }).click();
  await expect(rows.filter({ hasText: "Sound" })).toContainText("Ready");
  await page.getByRole("button", { name: "Start Camera" }).first().click();
  await expect(rows.filter({ hasText: "Camera" })).toContainText("test preview");
});
