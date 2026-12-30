const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const loadHandler = (file) => new Function("getPayPalEventConfig",
  fs.readFileSync(file, "utf8").replace(/^import .*;\s*$/gm, "")
    .replace(/export async function onRequest/, "async function onRequest") +
  "\nreturn onRequest;")(async () => ({ configured: false }));

test("each individual QR follows its own capture through upload and gallery registration", async () => {
  const { createOfflineDeliveryModule } = await import("./scripts/app/sharing/offline-delivery.mjs");
  const kv = new Map();
  const env = { THEMES_KV: { get: async (key) => kv.get(key) || null, put: async (key, value) => kv.set(key, value) } };
  const gallery = loadHandler("functions/api/gallery.js");
  const share = loadHandler("functions/share/[id].js");
  const ctx = {
    DOM: {}, getEventUploadSlug: () => "test-event", getPrintSettings: () => ({ mode: "free" }),
    getEventUploadFolderPath: () => "test-event", getEventGalleryTitle: () => "Test",
    getEventGalleryUrl: () => "https://example.test/gallery/test-event", getPrintQueueEventId: () => "test-event",
    cloudinaryConfigured: () => true, isBoothTestMode: () => false, updateOutputSurfaceTrace: () => {},
    showToast: () => {}, delay: async () => {},
    uploadImageToCloudinary: async (blob) => "https://images.example/" + await blob.text() + ".jpg",
    buildCloudinaryImageTransformationUrl: (url) => url,
    getSelectedFilterCloudinaryTransformation: () => "",
  };
  const delivery = createOfflineDeliveryModule(ctx);
  const originalFetch = globalThis.fetch;
  const storage = new Map();
  globalThis.location = { origin: "https://example.test" };
  globalThis.localStorage = { getItem: (key) => storage.get(key) || null, setItem: (key, val) => storage.set(key, val) };
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { onLine: true } });
  globalThis.fetch = (url, init) => String(url).startsWith("/api/gallery")
    ? gallery({ request: new Request(new URL(url, location.origin), init), env })
    : originalFetch(url, init);
  const page = async (id) => (await share({ params: { id }, env })).text();
  try {
    const one = delivery.getCaptureUploadMeta({ modeName: "photo" });
    const two = delivery.getCaptureUploadMeta({ modeName: "strip" });
    const oneLink = delivery.getPendingShareUrl(one.captureId);
    const twoLink = delivery.getPendingShareUrl(two.captureId);
    assert.notEqual(oneLink, twoLink);
    assert.match(oneLink, /\/share\/photo-/);
    assert.match(twoLink, /\/share\/strip-/);
    assert.match(await page(one.captureId), /being prepared/);
    assert.match(await page(one.captureId), /Check again/);
    const previewUrl = "data:image/png;base64,AA==";
    const first = await delivery.uploadCaptureOnce({ ...one, modeName: "photo", previewUrl, mediaBlob: new Blob(["first"]) });
    assert.equal(first.galleryReady, true);
    assert.equal(delivery.resolveCaptureShareUrl(first), oneLink);
    navigator.onLine = false;
    const queued = await delivery.uploadCaptureOnce({ ...two, modeName: "strip", previewUrl });
    assert.equal(queued.queued, true);
    assert.equal(delivery.resolveCaptureShareUrl(queued), twoLink);
    assert.match(await page(two.captureId), /being prepared/);
    navigator.onLine = true;
    const second = await delivery.uploadCaptureOnce({ ...two, modeName: "strip", previewUrl, mediaBlob: new Blob(["second"]) });
    assert.equal(delivery.resolveCaptureShareUrl(second), twoLink);
    assert.match(await page(one.captureId), /https:\/\/images.example\/first.jpg/);
    assert.doesNotMatch(await page(one.captureId), /second.jpg/);
    assert.match(await page(two.captureId), /https:\/\/images.example\/second.jpg/);
    assert.doesNotMatch(await page(two.captureId), /first.jpg/);
    assert.match(await page(two.captureId), /View the full event gallery/);
    assert.equal(delivery.resolveCaptureShareUrl({ pendingShareUrl: twoLink }), "");
  } finally {
    globalThis.fetch = originalFetch;
    delete globalThis.location;
    delete globalThis.localStorage;
    if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    else delete globalThis.navigator;
  }
});

test("single and strip review screens use individual capture links, never gallery URLs", () => {
  const code = fs.readFileSync("scripts/app/booth/capture-flow.mjs", "utf8");
  const photo = code.slice(code.indexOf("async function capturePhotoFlow"), code.indexOf("async function captureMessageFlow"));
  const strip = code.slice(code.indexOf("async function runStripSequence"), code.indexOf("function delay", code.indexOf("async function runStripSequence")));
  assert.match(photo, /getPendingShareUrl\(meta.captureId\)/);
  assert.match(photo, /uploadCaptureOnce\(\{\s*\.\.\.meta/);
  assert.doesNotMatch(photo, /shareUrl: galleryUrl/);
  assert.match(strip, /resolveCaptureShareUrl\(uploadResult\)/);
});

test("service worker does not cache or shadow capture pages", async () => {
  const listeners = {};
  let fetched = 0;
  const sandbox = {
    URL, Response,
    self: { registration: { scope: "https://example.test/" }, location: { origin: "https://example.test" },
      addEventListener(type, fn) { listeners[type] = fn; } },
    fetch: async () => { fetched++; return new Response("individual"); },
    caches: { open: async () => { throw Error("capture pages must bypass caches"); } },
  };
  vm.runInNewContext(fs.readFileSync("sw.js", "utf8"), sandbox);
  let response;
  listeners.fetch({ request: new Request("https://example.test/share/photo-abc"), respondWith(value) { response = value; } });
  assert.equal(await (await response).text(), "individual");
  assert.equal(fetched, 1);
});
