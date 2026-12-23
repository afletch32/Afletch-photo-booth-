const STORAGE_KEY = "photoboothRemoteShutter";
const DEFAULT_KEYS = ["Space", "Enter"];

export function remoteKey(event, { allowRepeat = false } = {}) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || (!allowRepeat && event.repeat) || event.isComposing) return "";
  return event.code || (event.key === " " ? "Space" : event.key) || "";
}

export function canTriggerRemote(app, doc = document) {
  const { boothScreen, captureBtn, finalPreview, confirmModal, adminScreen } = app.DOM;
  return doc.visibilityState !== "hidden" && !app.editModeActive &&
    app.currentMode !== "360" && app.mode !== "message" &&
    !!boothScreen && !boothScreen.classList.contains("hidden") &&
    (!adminScreen || adminScreen.classList.contains("hidden")) &&
    !["welcome-active", "countdown-mode", "share-mode", "finalizing-mode"].some(name => boothScreen.classList.contains(name)) &&
    !finalPreview?.classList.contains("show") &&
    !(confirmModal && confirmModal.getClientRects().length) &&
    !!captureBtn && !captureBtn.disabled && !captureBtn.classList.contains("hidden") &&
    !!captureBtn.getClientRects().length &&
    (app.isBoothTestMode() || !!app.stream?.getVideoTracks().some(track => track.readyState === "live"));
}

export function createRemoteShutterModule(app) {
  let installed = false;
  let enabled = false;
  let keys = DEFAULT_KEYS;
  let learning = false;
  let learnTimeout = null;
  let paired = null;
  let timer = null;
  let generation = 0;
  let lastTrigger = 0;
  let lastCommand = "";
  let triggerLocked = false;
  let sawBusy = false;
  let creating = false;

  const byId = id => document.getElementById(id);
  const setStatus = (id, text) => { const el = byId(id); if (el) el.textContent = text; };
  const editable = target => !!target?.closest?.("input, textarea, select, [contenteditable=true], [role=textbox]");

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled, keys })); } catch (_) {}
  }

  function refreshKeyStatus(message = "") {
    const toggle = byId("remoteShutterEnabled");
    if (toggle) toggle.checked = enabled;
    setStatus("remoteShutterKeyStatus", message || (enabled ? "Listening for " + keys.join(" or ") + "." : "Bluetooth shutter is off."));
  }

  function triggerRemoteCapture() {
    const now = Date.now();
    const ready = canTriggerRemote(app);
    if (!ready) {
      if (triggerLocked) sawBusy = true;
      return false;
    }
    if (triggerLocked && !sawBusy) return false;
    if (now - lastTrigger < 500) return false;
    lastTrigger = now;
    triggerLocked = true;
    sawBusy = false;
    app.resetIdleTimer();
    app.DOM.captureBtn.click();
    // Capture hides its button synchronously. Recheck to release the lock only
    // after the guest flow has actually been busy and returned to live preview.
    if (!canTriggerRemote(app)) sawBusy = true;
    else {
      // If the click did not start a capture (e.g. missing strip template),
      // allow the operator to try again after fixing the issue.
      window.setTimeout(() => { if (canTriggerRemote(app)) triggerLocked = false; else sawBusy = true; }, 500);
    }
    return true;
  }

  function stopLearning() { learning = false; clearTimeout(learnTimeout); }

  function handleKey(event) {
    const key = remoteKey(event, { allowRepeat: true });
    if (!key || editable(event.target)) return;
    if (learning && app.DOM.adminScreen?.classList.contains("hidden")) stopLearning();
    if (learning) {
      if (event.repeat) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      stopLearning();
      if (key === "Escape") {
        refreshKeyStatus("Remote setup canceled.");
        return;
      }
      if (key === "Unidentified") {
        refreshKeyStatus("This browser did not provide a usable shutter key. Try a keyboard-style clicker.");
        return;
      }
      keys = [key];
      enabled = true;
      save();
      refreshKeyStatus("Remote detected: " + key + ". Bluetooth works online and offline.");
      return;
    }
    const guestVisible = !app.DOM.boothScreen?.classList.contains("hidden") && app.DOM.adminScreen?.classList.contains("hidden") && !app.editModeActive;
    if (!enabled || !keys.includes(key) || !guestVisible || app.currentMode === "360" || app.mode === "message") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) triggerRemoteCapture();
  }

  async function callRemote(action, payload = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(new URL("api/remote-shutter", location.href), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store", signal: controller.signal,
        body: JSON.stringify({ action, ...payload }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw Object.assign(new Error(result.error || "Remote service unavailable."), { status: response.status });
      return result;
    } finally { clearTimeout(timeout); }
  }

  function schedulePoll(run) {
    clearTimeout(timer);
    if (!paired || run !== generation) return;
    timer = setTimeout(() => poll(run), 1200);
  }

  async function poll(run) {
    if (!paired || run !== generation) return;
    try {
      if (document.visibilityState === "hidden" || !navigator.onLine) return;
      const session = paired;
      const pollStarted = performance.now();
      const result = await callRemote("poll", { id: session.id, token: session.boothToken });
      if (run !== generation || paired !== session) return;
      setStatus("remoteShutterPhoneStatus", "Phone remote paired. It can request a photo on the capture screen.");
      const command = result.command;
      if (command && command.id !== lastCommand) {
        lastCommand = command.id;
        if (Number.isFinite(command.ageMs) && command.ageMs >= 0 && command.ageMs + performance.now() - pollStarted <= 5000) triggerRemoteCapture();
      }
    } catch (error) {
      if (run !== generation) return;
      if (error.status === 404 || error.status === 410) {
        stopPairing(false);
        setStatus("remoteShutterPhoneStatus", "Pairing expired. Create a new link.");
        return;
      }
      setStatus("remoteShutterPhoneStatus", "Phone connection unavailable. Bluetooth still works.");
    } finally {
      schedulePoll(run);
    }
  }

  function clearPairingUI() {
    const link = byId("remoteShutterPhoneLink");
    if (link) { link.hidden = true; link.removeAttribute("href"); }
    const qr = byId("remoteShutterPhoneQr");
    if (qr) qr.replaceChildren();
    if (byId("remoteShutterStop")) byId("remoteShutterStop").disabled = true;
    if (byId("remoteShutterPair")) byId("remoteShutterPair").disabled = false;
  }

  function stopPairing(notify = true) {
    generation++;
    stopLearning();
    refreshKeyStatus();
    triggerLocked = false;
    sawBusy = false;
    clearTimeout(timer);
    const session = paired;
    paired = null;
    lastCommand = "";
    clearPairingUI();
    setStatus("remoteShutterPhoneStatus", "Phone remote not paired.");
    if (notify && session) void callRemote("close", { id: session.id, token: session.boothToken }).catch(() => {});
  }

  async function startPairing() {
    if (paired || creating) return;
    creating = true;
    const run = ++generation;
    byId("remoteShutterPair").disabled = true;
    try {
      const result = await callRemote("create");
      if (generation !== run) {
        void callRemote("close", { id: result.id, token: result.boothToken }).catch(() => {});
        return;
      }
      paired = result;
      lastCommand = "";
      const remote = new URL("remote-shutter.html", location.href);
      remote.hash = new URLSearchParams({ id: result.id, token: result.phoneToken }).toString();
      const link = byId("remoteShutterPhoneLink");
      link.href = remote.href;
      link.hidden = false;
      byId("remoteShutterStop").disabled = false;
      setStatus("remoteShutterPhoneStatus", "Scan or open the private link on your iPhone.");
      void app.loadQrCodeLibrary().then(QRCode => {
        if (generation !== run) return;
        const qr = byId("remoteShutterPhoneQr");
        qr.replaceChildren();
        new QRCode(qr, { text: remote.href, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M });
      }).catch(() => {});
      schedulePoll(run);
    } catch (error) {
      if (run === generation) {
        clearPairingUI();
        setStatus("remoteShutterPhoneStatus", error.message || "Could not create phone pairing.");
      }
    } finally { creating = false; }
  }

  function setupRemoteShutter() {
    if (installed) return;
    installed = true;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      enabled = saved.enabled === true;
      if (Array.isArray(saved.keys) && saved.keys.length) keys = saved.keys;
    } catch (_) {}
    refreshKeyStatus();
    byId("remoteShutterEnabled")?.addEventListener("change", event => {
      enabled = event.target.checked; stopLearning(); save(); refreshKeyStatus();
    });
    function learnRemote() {
      stopLearning();
      learning = true;
      setStatus("remoteShutterKeyStatus", "Press the remote button now. Escape cancels.");
      learnTimeout = setTimeout(() => {
        stopLearning();
        refreshKeyStatus("No key detected. Check Bluetooth pairing or use a keyboard-style clicker.");
      }, 15000);
    }
    byId("remoteShutterLearn")?.addEventListener("click", learnRemote);
    byId("readinessRemoteShutter")?.addEventListener("click", () => {
      app.setSetupSection("capture");
      byId("remoteShutterSettings")?.scrollIntoView({ block: "center" });
      learnRemote();
    });
    byId("remoteShutterReset")?.addEventListener("click", () => {
      keys = DEFAULT_KEYS; stopLearning(); save(); refreshKeyStatus();
    });
    byId("remoteShutterPair")?.addEventListener("click", startPairing);
    byId("remoteShutterStop")?.addEventListener("click", () => stopPairing());
    document.addEventListener("keydown", handleKey, true);
    document.addEventListener("keyup", event => {
      const guestVisible = app.DOM.adminScreen?.classList.contains("hidden") && !app.DOM.boothScreen?.classList.contains("hidden") && !app.editModeActive;
      if (enabled && guestVisible && app.currentMode !== "360" && app.mode !== "message" && !editable(event.target) && keys.includes(remoteKey(event))) {
        event.preventDefault(); event.stopImmediatePropagation();
      }
    }, true);
  }

  return { setupRemoteShutter, triggerRemoteCapture, stopRemoteShutterPairing: stopPairing };
}
