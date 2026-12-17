export function createBoothReadinessModule(app) {
  const rows = [
    ["camera", "Camera"],
    ["sound", "Sound"],
    ["sync", "Internet and sync"],
    ["upload", "Photo uploads"],
    ["artwork", "Event and artwork"],
    ["qr", "QR sharing"],
  ];

  function setupBoothReadiness() {
    const panel = document.getElementById("boothReadiness");
    if (!panel) return;
    const list = panel.querySelector("[data-readiness-list]");
    const check = panel.querySelector("[data-readiness-check]");
    const sound = panel.querySelector("[data-readiness-sound]");
    const confirm = panel.querySelector("[data-readiness-confirm]");
    const camera = panel.querySelector("[data-readiness-camera]");
    const results = new Map();
    for (const [key, label] of rows) {
      const row = document.createElement("li");
      const title = document.createElement("strong");
      const status = document.createElement("span");
      const detail = document.createElement("p");
      title.textContent = label;
      status.className = "readiness-status";
      row.append(title, status, detail);
      list.append(row);
      results.set(key, { row, status, detail });
    }

    function report(key, state, message) {
      const result = results.get(key);
      result.row.dataset.state = state;
      result.status.textContent = {
        ready: "Ready", attention: "Needs attention", unavailable: "Unavailable",
      }[state];
      result.detail.textContent = message;
    }

    function checkCamera() {
      if (app.DOM.videoContainer?.dataset.boothTestCamera === "true" || app.demoMode) {
        report("camera", "attention", "A test preview is active. Start the physical camera before guests arrive.");
        return;
      }
      const live = app.stream?.getVideoTracks?.().some((track) => track.readyState === "live");
      report("camera", live ? "ready" : "attention", live
        ? "A live camera is connected."
        : "Start the camera and allow browser access to check it.");
    }

    async function checkNetwork() {
      if (!navigator.onLine) {
        report("sync", "unavailable", "Connect to the internet and run the check again.");
        return false;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch("/api/events", { cache: "no-store", signal: controller.signal });
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error();
        report("sync", "ready", "The shared event service responded.");
        return true;
      } catch (_) {
        report("sync", "attention", "The shared event service did not respond. Check the connection and try again.");
        return false;
      } finally {
        clearTimeout(timeout);
      }
    }

    async function runCheck() {
      check.disabled = true;
      checkCamera();
      const soundEnabled = app.getThemeSoundsEnabled();
      report("sound", soundEnabled ? "attention" : "unavailable", soundEnabled
        ? "Play the sound and confirm you can hear it."
        : "Turn on Theme Sound Effects in Capture settings to test sound.");
      sound.disabled = !soundEnabled;
      confirm.hidden = true;
      const config = app.getCloudinaryConfig();
      report("upload", config.use && config.cloud && config.preset ? "ready" : "attention",
        config.use && config.cloud && config.preset
          ? "Cloudinary is configured. A real upload is confirmed when a photo is captured."
          : "Configure Cloudinary in upload settings for public photo sharing.");
      const theme = app.activeTheme;
      const backgrounds = theme ? app.getBackgroundList(theme) : [];
      const screens = theme && Array.isArray(theme.idleScreens) ? theme.idleScreens : [];
      report("artwork", theme && (backgrounds.length || screens.length) ? "ready" : "attention",
        theme && (backgrounds.length || screens.length)
          ? "A theme and artwork are selected. Review the booth preview before launch."
          : "Choose a theme with background or welcome artwork in Event setup.");
      const network = await checkNetwork();
      if (!network || !config.use || !config.cloud || !config.preset) {
        report("qr", "attention", "Public photo links need a working connection and configured uploads.");
      } else {
        const canvas = document.createElement("canvas");
        const rendered = await app.renderQrCode(canvas, new URL("/", location.origin).href);
        report("qr", rendered ? "ready" : "unavailable", rendered
          ? "A sample QR code was generated. The guest link is created after a photo uploads."
          : "QR generation failed. Check the connection and try again.");
      }
      check.disabled = false;
    }

    check.addEventListener("click", () => runCheck().catch(() => {
      check.disabled = false;
    }));
    camera.addEventListener("click", () => {
      app.startCamera(false);
      let attempts = 0;
      const timer = setInterval(() => {
        const live = app.stream?.getVideoTracks?.().some((track) => track.readyState === "live");
        if (live || ++attempts >= 20) {
          clearInterval(timer);
          checkCamera();
        }
      }, 500);
    });
    sound.addEventListener("click", () => {
      app.unlockBoothAudio();
      app.playBoothSound("success");
      report("sound", "attention", "Did you hear the sound?");
      confirm.hidden = false;
    });
    confirm.addEventListener("click", (event) => {
      const answer = event.target.closest("[data-heard]");
      if (!answer) return;
      report("sound", answer.dataset.heard === "yes" ? "ready" : "attention",
        answer.dataset.heard === "yes" ? "Sound was heard."
          : "Check the device volume and audio output, then play the sound again.");
      confirm.hidden = true;
    });
    sound.disabled = !app.getThemeSoundsEnabled();
    for (const [key] of rows) report(key, "attention", "Run Check Booth to check this item.");
  }

  return { setupBoothReadiness };
}
