const { before, test } = require("node:test");
const assert = require("node:assert/strict");
let mergeEventCaptureSettings;
before(async () => {
  ({ mergeEventCaptureSettings } = await import("./scripts/app/events/capture-settings-merge.mjs"));
});

test("event capture settings prefer the newer timestamp and preserve the event record", () => {
  const base = [{ id: "one", name: "Party", extra: 1, captureSettings: { instantCapture: false, updatedAt: "2026-01-01T00:00:00Z" } }];
  const candidate = [{ id: "one", captureSettings: { instantCapture: true, updatedAt: "2026-01-02T00:00:00Z" } }];
  assert.deepEqual(mergeEventCaptureSettings(base, candidate), [{
    id: "one", name: "Party", extra: 1,
    captureSettings: { instantCapture: true, updatedAt: "2026-01-02T00:00:00Z" },
  }]);
});

test("event capture settings do not replace newer data or add unknown events", () => {
  const base = [{ id: "one", captureSettings: { instantCapture: false, updatedAt: "2026-01-03T00:00:00Z" } }];
  const candidate = [
    { id: "one", captureSettings: { instantCapture: true, updatedAt: "2026-01-02T00:00:00Z" } },
    { id: "deleted", captureSettings: { instantCapture: true, updatedAt: "2026-01-04T00:00:00Z" } },
  ];
  assert.deepEqual(mergeEventCaptureSettings(base, candidate), base);
});

test("legacy event capture settings can be filled from a saved device snapshot", () => {
  const legacy = [{ id: "one", name: "Party" }];
  const local = [{ id: "one", captureSettings: { themeSounds: false, updatedAt: "2026-01-01T00:00:00Z" } }];
  assert.deepEqual(mergeEventCaptureSettings(legacy, local), [{
    id: "one", name: "Party", captureSettings: local[0].captureSettings,
  }]);
});
