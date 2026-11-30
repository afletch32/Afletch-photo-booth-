const { before, test } = require("node:test");
const assert = require("node:assert/strict");
let describeCameraDevice;

before(async () => {
  ({ describeCameraDevice } = await import("./scripts/app/booth/camera-device-status.mjs"));
});

test("camera status recognizes common built-in and external camera names", () => {
  assert.deepEqual(describeCameraDevice("FaceTime HD Camera"), {
    name: "FaceTime HD Camera",
    type: "Built-in camera",
  });
  assert.deepEqual(describeCameraDevice("USB Camera"), {
    name: "USB Camera",
    type: "External camera",
  });
});

test("camera status keeps unclear names neutral and handles hidden labels", () => {
  assert.deepEqual(describeCameraDevice("HD Video"), { name: "HD Video", type: "Camera" });
  assert.deepEqual(describeCameraDevice(""), { name: "Camera detected", type: "Camera" });
});
