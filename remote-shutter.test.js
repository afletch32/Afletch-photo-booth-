const test = require("node:test");
const assert = require("node:assert/strict");

test("remote keys reject modifiers, repeats, composing and normalize space", async () => {
  const { remoteKey } = await import("./scripts/app/booth/remote-shutter.mjs");
  assert.equal(remoteKey({ code: "Space" }), "Space");
  assert.equal(remoteKey({ key: " " }), "Space");
  assert.equal(remoteKey({ code: "Enter", repeat: true }), "");
  assert.equal(remoteKey({ code: "Enter", repeat: true }, { allowRepeat: true }), "Enter");
  assert.equal(remoteKey({ code: "Enter", ctrlKey: true }), "");
  assert.equal(remoteKey({ code: "Enter", isComposing: true }), "");
});

test("remote can use only normal capture with live camera; never admin, welcome, review, 360, or busy", async () => {
  const { canTriggerRemote } = await import("./scripts/app/booth/remote-shutter.mjs");
  const element = (...classes) => ({
    classList: { contains: name => classes.includes(name) },
    getClientRects: () => [1],
  });
  const app = {
    currentMode: "normal", mode: "still-photo", isBoothTestMode: () => false,
    stream: { getVideoTracks: () => [{ readyState: "live" }] },
    DOM: { boothScreen: element(), adminScreen: element("hidden"), captureBtn: element(), finalPreview: element(), confirmModal: { getClientRects: () => [] } },
  };
  const doc = { visibilityState: "visible" };
  assert.equal(canTriggerRemote(app, doc), true);
  for (const screen of ["hidden", "welcome-active", "countdown-mode", "share-mode", "finalizing-mode"]) {
    assert.equal(canTriggerRemote({ ...app, DOM: { ...app.DOM, boothScreen: element(screen) } }, doc), false);
  }
  assert.equal(canTriggerRemote({ ...app, DOM: { ...app.DOM, adminScreen: element() } }, doc), false);
  assert.equal(canTriggerRemote({ ...app, DOM: { ...app.DOM, captureBtn: { ...element(), disabled: true } } }, doc), false);
  assert.equal(canTriggerRemote({ ...app, DOM: { ...app.DOM, finalPreview: element("show") } }, doc), false);
  assert.equal(canTriggerRemote({ ...app, editModeActive: true }, doc), false);
  assert.equal(canTriggerRemote({ ...app, currentMode: "360" }, doc), false);
  assert.equal(canTriggerRemote({ ...app, mode: "message" }, doc), false);
  assert.equal(canTriggerRemote({ ...app, stream: null }, doc), false);
  assert.equal(canTriggerRemote(app, { visibilityState: "hidden" }), false);
});

test("phone pairing is isolated, credentials separated, commands expire and close revokes access", async () => {
  const { createRemoteShutterHandler } = await import("./scripts/remote-shutter-api.mjs");
  const store = new Map();
  const bucket = {
    async get(key) { return store.has(key) ? { json: async () => JSON.parse(store.get(key)) } : null; },
    async put(key, value) { store.set(key, value); },
    async delete(key) { store.delete(key); },
  };
  let time = 1000;
  const handler = createRemoteShutterHandler(bucket, { now: () => time });
  const request = async (action, payload = {}, origin) => {
    const headers = { "Content-Type": "application/json" };
    if (origin) headers.Origin = origin;
    const res = await handler(new Request("https://booth.test/api/remote-shutter", { method: "POST", headers, body: JSON.stringify({ action, ...payload }) }));
    assert.equal(res.headers.get("Cache-Control"), "no-store");
    return { status: res.status, data: await res.json() };
  };
  assert.equal((await request("create", {}, "https://other.test")).status, 403);
  const { data: a } = await request("create");
  const { data: b } = await request("create");
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.boothToken, a.phoneToken);
  assert.equal([...store.values()].some(v => v.includes(a.phoneToken) || v.includes(a.boothToken)), false);
  assert.equal((await request("trigger", { id: a.id, token: a.boothToken })).status, 403);
  assert.equal((await request("poll", { id: a.id, token: a.phoneToken })).status, 403);
  assert.equal((await request("status", { id: a.id, token: a.phoneToken })).status, 200);
  assert.equal((await request("trigger", { id: a.id, token: a.phoneToken })).status, 200);
  assert.equal((await request("trigger", { id: a.id, token: a.phoneToken })).status, 429);
  const first = await request("poll", { id: a.id, token: a.boothToken });
  assert.ok(first.data.command.id);
  assert.equal((await request("poll", { id: b.id, token: b.boothToken })).data.command, null);
  time += 5001;
  assert.equal((await request("poll", { id: a.id, token: a.boothToken })).data.command, null);
  assert.equal((await request("close", { id: a.id, token: a.phoneToken })).status, 403);
  assert.equal((await request("close", { id: a.id, token: a.boothToken })).status, 200);
  assert.equal((await request("trigger", { id: a.id, token: a.phoneToken })).status, 404);
  time = b.expiresAt + 1;
  assert.equal((await request("status", { id: b.id, token: b.phoneToken })).status, 410);
});
