const { test } = require("node:test");
const assert = require("node:assert/strict");

test("Christmas displays a strip before upload and retains the capture-specific share link", async () => {
  const { createCaptureFlowModule } = await import("./scripts/app/booth/capture-flow.mjs");
  let resolveUpload;
  const displayed = [];
  const updates = [];
  const requests = [];
  const app = {
    activeFinalUploadToken: 0,
    getCaptureUploadMeta: () => ({ captureId: "unique-strip", slug: "qa" }),
    cloudinaryConfigured: () => true,
    getPendingShareUrl: id => `https://example.test/share/${id}`,
    createOutputSurfaceTrace: () => ({}),
    showFinal: (url, options) => displayed.push({ url, options }),
    uploadCaptureOnce: options => {
      requests.push(options);
      return new Promise(resolve => { resolveUpload = resolve; });
    },
    syncFinalUploadHint: state => updates.push(state.status),
  };
  const capture = createCaptureFlowModule(app);
  capture.showChristmasStripWhileUploading("data:image/png;base64,strip");
  assert.equal(displayed.length, 1);
  assert.equal(displayed[0].options.shareUrl, "https://example.test/share/unique-strip");
  assert.equal(displayed[0].options.uploadState.status, "pending");
  assert.equal(requests[0].captureId, "unique-strip");
  resolveUpload({ publicUrl: "https://example.test/strip", galleryReady: true });
  await Promise.resolve();
  assert.deepEqual(updates, ["ready"]);
  // A late upload may finish in the background, but must not touch the next guest.
  capture.showChristmasStripWhileUploading("data:image/png;base64,another");
  app.activeFinalUploadToken++;
  resolveUpload({ queued: true });
  await Promise.resolve();
  assert.deepEqual(updates, ["ready"]);
  assert.equal(displayed[1].options.uploadState.status, "queued");
});

test("Christmas strip upload failure stays distinct from success or queued delivery", async () => {
  const { createCaptureFlowModule } = await import("./scripts/app/booth/capture-flow.mjs");
  for (const [result, expected] of [
    [{ publicUrl: "https://example.test/strip", galleryReady: false }, "failed"],
    [{ publicUrl: "https://example.test/strip", galleryQueued: true }, "queued"],
    [{ queued: true }, "queued"], [{}, "failed"],
  ]) {
    const statuses = [];
    const app = {
      activeFinalUploadToken: 0,
      getCaptureUploadMeta: () => ({ captureId: "test" }),
      cloudinaryConfigured: () => true,
      getPendingShareUrl: () => "https://example.test/share/test",
      createOutputSurfaceTrace: () => ({}),
      showFinal: () => {},
      uploadCaptureOnce: async () => result,
      syncFinalUploadHint: state => statuses.push(state.status),
    };
    createCaptureFlowModule(app).showChristmasStripWhileUploading("data:image/png;base64,test");
    await Promise.resolve();
    assert.deepEqual(statuses, [expected]);
  }
});
