const params = new URLSearchParams(location.hash.slice(1));
const id = params.get("id");
const token = params.get("token");
const button = document.getElementById("shutter");
const status = document.getElementById("status");
let waiting = false;
let closed = false;
let ready = false;

function updateButton() { button.disabled = waiting || closed || !ready || !navigator.onLine; }

async function send(action) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(new URL("api/remote-shutter", location.href), {
      method: "POST", cache: "no-store", signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id, token }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || "Connection failed."), { status: response.status });
    return result;
  } finally { clearTimeout(timeout); }
}

function handleError(error) {
  if ([400, 403, 404, 410].includes(error.status)) closed = true;
  status.textContent = error.message === "The operation was aborted." ? "Connection timed out. Try again." : error.message || "Connection failed.";
  updateButton();
}

async function check() {
  ready = false;
  updateButton();
  if (!id || !token || closed) { status.textContent = "Open a new private pairing link from the booth."; return; }
  if (!navigator.onLine) { status.textContent = "Phone remote offline. Reconnect to use it."; return; }
  try {
    await send("status");
    ready = true;
    status.textContent = "Paired. Make sure the booth is on its capture screen.";
  } catch (error) { handleError(error); }
  finally { updateButton(); }
}

button.addEventListener("click", async () => {
  if (waiting || closed || !ready || !navigator.onLine) return;
  waiting = true; updateButton();
  status.textContent = "Sending shutter request…";
  try {
    await send("trigger");
    status.textContent = "Request sent. Check the booth screen for its countdown or capture.";
  } catch (error) { handleError(error); }
  finally { setTimeout(() => { waiting = false; updateButton(); }, 1700); }
});

window.addEventListener("online", check);
window.addEventListener("offline", () => { ready = false; updateButton(); status.textContent = "Phone remote offline. Reconnect to use it."; });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void check(); });
void check();
