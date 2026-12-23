// Only opaque pairing credentials and shutter commands are stored; never photos.
const PREFIX = "_booth_remote_shutter/";
const SESSION_MS = 6 * 60 * 60 * 1000;
const COMMAND_MS = 5000;
const tokenPattern = /^[a-f0-9]{64}$/;
const idPattern = /^[a-f0-9]{32}$/;

function randomHex(bytes) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), byte => byte.toString(16).padStart(2, "0")).join("");
}
async function digest(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}
const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
});

export function createRemoteShutterHandler(bucket, { now = Date.now } = {}) {
  const read = async key => { const object = await bucket.get(key); return object ? object.json() : null; };
  const write = (key, object) => bucket.put(key, JSON.stringify(object), { httpMetadata: { contentType: "application/json", cacheControl: "no-store" } });
  return async request => {
    if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);
    const origin = request.headers.get("Origin");
    if (origin && origin !== new URL(request.url).origin) return reply({ error: "Origin not allowed." }, 403);
    if (!bucket) return reply({ error: "Phone pairing service is not configured." }, 503);
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) return reply({ error: "JSON required." }, 415);
    let input;
    try {
      if (Number(request.headers.get("Content-Length")) > 1024) return reply({ error: "Request too large." }, 413);
      const data = await request.text();
      if (data.length > 1024) return reply({ error: "Request too large." }, 413);
      input = JSON.parse(data);
    } catch (_) { return reply({ error: "Invalid request." }, 400); }
    if (!input || typeof input !== "object") return reply({ error: "Invalid request." }, 400);
    const { id, token, action } = input;
    try {
      if (action === "create") {
        const id = randomHex(16);
        const boothToken = randomHex(32);
        const phoneToken = randomHex(32);
        const expiresAt = now() + SESSION_MS;
        await write(PREFIX + id + "/session", {
          boothHash: await digest(boothToken), phoneHash: await digest(phoneToken), expiresAt,
        });
        return reply({ id, boothToken, phoneToken, expiresAt });
      }
      if (!["poll", "trigger", "close", "status"].includes(action) ||
        typeof id !== "string" || !idPattern.test(id) || typeof token !== "string" || !tokenPattern.test(token)) {
        return reply({ error: "Invalid pairing." }, 400);
      }
      const key = PREFIX + id + "/session";
      const commandKey = PREFIX + id + "/command";
      const session = await read(key);
      if (!session) return reply({ error: "Pairing closed or expired." }, 404);
      const authorized = await digest(token) === (["poll", "close"].includes(action) ? session.boothHash : session.phoneHash);
      if (!authorized) return reply({ error: "Pairing not authorized." }, 403);
      const timestamp = now();
      if (timestamp >= session.expiresAt) {
        await bucket.delete(key);
        await bucket.delete(commandKey);
        return reply({ error: "Pairing expired." }, 410);
      }
      if (action === "close") {
        await bucket.delete(key);
        await bucket.delete(commandKey);
        return reply({ ok: true });
      }
      if (action === "status") return reply({ ok: true, expiresAt: session.expiresAt });
      const previous = await read(commandKey);
      if (action === "poll") {
        const fresh = previous && timestamp >= previous.createdAt && timestamp - previous.createdAt < COMMAND_MS;
        return reply({ ok: true, command: fresh ? { id: previous.id, createdAt: previous.createdAt, ageMs: timestamp - previous.createdAt } : null });
      }
      if (previous && timestamp - previous.createdAt < 1000) return reply({ error: "Please wait before pressing again." }, 429);
      const command = { id: randomHex(16), createdAt: timestamp };
      await write(commandKey, command);
      return reply({ ok: true, requested: true });
    } catch (_) {
      return reply({ error: "Remote service temporarily unavailable." }, 503);
    }
  };
}
