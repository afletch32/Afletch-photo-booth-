export function createEventProfileModule(__appRuntimeContext) {
  function exitKioskFullscreen() {
    const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
    if (!document.fullscreenElement || typeof exitFullscreen !== "function") return;
    try {
      const fullscreenExit = exitFullscreen.call(document);
      if (fullscreenExit && typeof fullscreenExit.catch === "function") fullscreenExit.catch(() => {});
    } catch (_) {}
  }

  function setupEventProfileControls() {
    if (__appRuntimeContext.DOM.quickStartCancel)
      __appRuntimeContext.DOM.quickStartCancel.addEventListener("click", __appRuntimeContext.hideQuickStartModal);
    if (__appRuntimeContext.DOM.quickStartConfirm) {
      __appRuntimeContext.DOM.quickStartConfirm.addEventListener("click", __appRuntimeContext.confirmQuickStartFromModal);
    }
    if (__appRuntimeContext.DOM.quickStartModal) {
      __appRuntimeContext.DOM.quickStartModal.addEventListener("click", (event) => {
        if (event.target === __appRuntimeContext.DOM.quickStartModal) __appRuntimeContext.hideQuickStartModal();
      });
      __appRuntimeContext.DOM.quickStartModal.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        __appRuntimeContext.confirmQuickStartFromModal();
      });
    }
    if (__appRuntimeContext.DOM.createPathThemeSelect) {
      __appRuntimeContext.DOM.createPathThemeSelect.addEventListener("change", () => {
        __appRuntimeContext.disableShowcaseDemo();
        const key = __appRuntimeContext.DOM.createPathThemeSelect.value || "";
        if (!key) return;
        __appRuntimeContext.setActiveEventId("");
        __appRuntimeContext.setQuickStartSessionDate(__appRuntimeContext.getLocalIsoDate());
        __appRuntimeContext.setEventSelection(key);
        __appRuntimeContext.loadTheme(key);
      });
    }
    if (__appRuntimeContext.DOM.guestScreenOrientation) {
      __appRuntimeContext.DOM.guestScreenOrientation.addEventListener("change", () => {
        __appRuntimeContext.setGuestScreenOrientation(__appRuntimeContext.DOM.guestScreenOrientation.value);
      });
    }
    __appRuntimeContext.DOM.screenOrientationButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (!__appRuntimeContext.DOM.guestScreenOrientation || button.disabled) return;
        __appRuntimeContext.DOM.guestScreenOrientation.value = button.dataset.screenOrientation;
        __appRuntimeContext.DOM.guestScreenOrientation.dispatchEvent(
          new Event("change", { bubbles: true })
        );
      });
    });
    if (__appRuntimeContext.DOM.sessionFontToggle) {
      __appRuntimeContext.DOM.sessionFontToggle.addEventListener("click", () =>
        __appRuntimeContext.toggleSetupCombobox("font")
      );
    }
    if (__appRuntimeContext.DOM.sessionFontSearch) {
      __appRuntimeContext.DOM.sessionFontSearch.addEventListener("input", () =>
        __appRuntimeContext.renderSessionFontOptions(__appRuntimeContext.DOM.sessionFontSearch.value)
      );
      __appRuntimeContext.DOM.sessionFontSearch.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          __appRuntimeContext.selectFirstVisibleComboboxOption("font");
        } else if (event.key === "Escape") {
          __appRuntimeContext.closeSetupCombobox("font");
        }
      });
    }
    document.addEventListener("click", (event) => {
      if (
        !event.target.closest("[data-setup-combobox=\"theme\"]") &&
        !event.target.closest("[data-setup-combobox=\"font\"]")
      ) {
        __appRuntimeContext.closeSetupCombobox("theme");
        __appRuntimeContext.closeSetupCombobox("font");
      }
    });
    document.querySelectorAll("[data-demo-theme]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (__appRuntimeContext.applyShowcaseDemoTheme(button.dataset.demoTheme)) {
          __appRuntimeContext.showToast(`${button.textContent} ready.`);
          __appRuntimeContext.showWelcome("idle");
        }
      });
    });
    document.querySelectorAll("[data-welcome-mode]").forEach((button) => {
      button.addEventListener("click", (event) => {
        __appRuntimeContext.beginModeSelection(button.dataset.welcomeMode, event);
      });
    });
    __appRuntimeContext.populateCreatePathThemeSelect(
      __appRuntimeContext.getSelectedThemeKey()
    );
    __appRuntimeContext.syncSessionFontSearch();
    if (__appRuntimeContext.DOM.eventProfileSelect) {
      __appRuntimeContext.DOM.eventProfileSelect.addEventListener("change", (event) => {
        __appRuntimeContext.disableShowcaseDemo();
        const id = event.target.value || "";
        __appRuntimeContext.weddingSetupRequested = false;
        __appRuntimeContext.weddingThemeChoiceDirty = false;
        __appRuntimeContext.setActiveEventId(id);
        __appRuntimeContext.syncEventInputsFromActive();
        __appRuntimeContext.syncEventPrintPriceInput();
        __appRuntimeContext.loadPayPalPrintConfigStatus();
        const active = __appRuntimeContext.getActiveEvent();
        __appRuntimeContext.syncWeddingThemeChoice(active?.weddingThemeStyle || "eucalyptus");
        if (active && active.themeKey) {
          __appRuntimeContext.setEventSelection(active.themeKey);
          __appRuntimeContext.loadTheme(active.themeKey);
        }
        __appRuntimeContext.updateStylePreview();
      });
    }
    if (__appRuntimeContext.DOM.saveEventPrintPriceBtn) {
      __appRuntimeContext.DOM.saveEventPrintPriceBtn.addEventListener("click", __appRuntimeContext.saveActiveEventPrintPrice);
    }
    if (__appRuntimeContext.DOM.eventPrintPriceInput) {
      __appRuntimeContext.DOM.eventPrintPriceInput.addEventListener("input", () => {
        __appRuntimeContext.DOM.eventPrintPriceInput.dataset.dirty = "true";
        __appRuntimeContext.DOM.eventPrintPriceInput.dataset.eventId = __appRuntimeContext.getActiveEvent()?.id || "";
      });
    }
  }

  let stripPreviewRequest = 0;

  function getChristmasStripChoices() {
    return __appRuntimeContext.filterAssetsForMode(
      __appRuntimeContext.getTemplateList(__appRuntimeContext.activeTheme), "strip"
    ).filter(template => template?.src);
  }

  function prepareChristmasStripPreview(template) {
    if (!template?.src || !__appRuntimeContext.isChristmasKidsFlow()) return;
    const request = ++stripPreviewRequest;
    __appRuntimeContext.pendingTemplate = template;
    const { stripDesignImage, stripDesignName } = __appRuntimeContext.DOM;
    if (stripDesignImage && stripDesignImage.getAttribute("src") !== template.src) {
      stripDesignImage.src = template.src;
    }
    if (stripDesignName) stripDesignName.textContent = "Print design";
    // Bundled explicit 4×6 layouts have known normalized slot geometry.
    // Set the correct camera crop immediately, before the artwork image loads.
    const slots = __appRuntimeContext.hasExplicitPhotoSlots(template)
      ? __appRuntimeContext.normalizeOverlayPhotoSlots(template) : [];
    const first = slots.find(slot => slot.sourceIndex === 0) || slots[0];
    if (first && first.height > 0 && template.orientation) {
      const printAspect = template.orientation === "landscape" ? 3 / 2 : 2 / 3;
      __appRuntimeContext.setCaptureAspect(first.width * printAspect / first.height);
    }
    void __appRuntimeContext.getStripTemplateMetrics(template).then(metrics => {
      if (request !== stripPreviewRequest ||
        __appRuntimeContext.pendingTemplate?.src !== template.src ||
        __appRuntimeContext.getSelectedCaptureMode() !== "strip" ||
        !__appRuntimeContext.isChristmasKidsFlow()) return;
      if (metrics?.aspect) __appRuntimeContext.setCaptureAspect(metrics.aspect);
    }).catch(() => {});
  }

  function syncChristmasFrameArrows(showPhoto) {
    const { boothScreen, framePreviewStage, framePreviousBtn, frameNextBtn, stripDesignPreview, captureBtn } = __appRuntimeContext.DOM;
    if (!framePreviewStage || !boothScreen) return false;
    const christmas = __appRuntimeContext.isChristmasKidsFlow();
    const mode = __appRuntimeContext.getSelectedCaptureMode();
    const isPhoto = christmas && mode === "photo";
    const isStrip = christmas && mode === "strip";
    const choices = isPhoto
      ? __appRuntimeContext.filterPhotoOverlaysByOrientation(
          __appRuntimeContext.getOverlayList(__appRuntimeContext.activeTheme),
          __appRuntimeContext.photoOverlayOrientation
        ).filter(overlay => overlay?.src)
      : isStrip ? getChristmasStripChoices() : [];
    const hasArrows = (isPhoto && choices.length > 0) || (isStrip && choices.length > 1);
    const show = hasArrows && __appRuntimeContext.canShowFrameSettings() &&
      !captureBtn?.classList.contains("hidden") && !boothScreen.classList.contains("mobile-settings-open");
    boothScreen.classList.toggle("christmas-frame-layout", !!(isPhoto || isStrip));
    framePreviewStage.classList.toggle("has-frame-arrows", hasArrows);
    for (const button of [framePreviousBtn, frameNextBtn]) {
      if (!button) continue;
      button.classList.toggle("hidden", !show);
      button.disabled = !show;
    }
    if (stripDesignPreview) {
      const showDesign = isStrip && choices.length && boothScreen.classList.contains("booth-ready") &&
        !boothScreen.classList.contains("welcome-active") && !boothScreen.classList.contains("share-mode");
      stripDesignPreview.classList.toggle("hidden", !showDesign);
      if (showDesign && !__appRuntimeContext.DOM.stripDesignImage?.getAttribute("src")) {
        prepareChristmasStripPreview(__appRuntimeContext.pendingTemplate || choices[0]);
      }
    }
    return !!(isPhoto && hasArrows && showPhoto);
  }

  function cycleChristmasFrame(direction) {
    if (!__appRuntimeContext.canShowFrameSettings()) return;
    if (__appRuntimeContext.getSelectedCaptureMode() === "strip") {
      const choices = getChristmasStripChoices();
      if (!choices.length) return;
      const index = choices.findIndex(item => item.src === __appRuntimeContext.pendingTemplate?.src);
      const next = (Math.max(0, index) + direction + choices.length) % choices.length;
      prepareChristmasStripPreview(choices[next]);
    } else if (!__appRuntimeContext.cyclePhotoOverlay(direction)) {
      return;
    }
    __appRuntimeContext.unlockBoothAudio();
    __appRuntimeContext.playThemeCue("tap", "tap");
  }

  function setupBoothButtons() {
    const startCameraBtn = document.getElementById("startCameraButton");
    if (startCameraBtn) startCameraBtn.addEventListener("click", __appRuntimeContext.startCamera);
    else console.warn("Start Camera button not found in DOM.");

    const startBoothBtn = document.getElementById("startBoothButton");
    if (startBoothBtn) {
      startBoothBtn.addEventListener("click", () => {
        const root = document.documentElement;
        const requestFullscreen = root.requestFullscreen || root.webkitRequestFullscreen;
        let fullscreenRequest = document.fullscreenElement ? Promise.resolve() : null;
        if (!fullscreenRequest && typeof requestFullscreen === "function") {
          try {
            fullscreenRequest = requestFullscreen.call(root);
          } catch (_) {}
        }
        __appRuntimeContext.startBooth();
        if (!fullscreenRequest) {
          __appRuntimeContext.showToast(
            "Booth opened. This browser did not allow full screen; use the device's kiosk setting to keep guests in the booth."
          );
        } else if (typeof fullscreenRequest.catch === "function") {
          fullscreenRequest.catch(() => {
            __appRuntimeContext.showToast(
              "Booth opened. Full screen was blocked; use the device's kiosk setting to keep guests in the booth."
            );
          });
        }
      });
    }
    else console.warn("Start Booth button not found in DOM.");

    __appRuntimeContext.DOM.framePreviousBtn?.addEventListener("click", () => cycleChristmasFrame(-1));
    __appRuntimeContext.DOM.frameNextBtn?.addEventListener("click", () => cycleChristmasFrame(1));

    const adminBtn = document.getElementById("adminBtn");
    if (adminBtn) adminBtn.addEventListener("click", exitKioskFullscreen);

    if (__appRuntimeContext.DOM.launchModeSingleBtn) {
      __appRuntimeContext.DOM.launchModeSingleBtn.addEventListener("click", () =>
        __appRuntimeContext.setSetupLaunchMode("single_photo")
      );
    }
    if (__appRuntimeContext.DOM.launchModeStripBtn) {
      __appRuntimeContext.DOM.launchModeStripBtn.addEventListener("click", () =>
        __appRuntimeContext.setSetupLaunchMode("strip")
      );
    }
  }

  function setupMobileSettingsControls() {
    if (__appRuntimeContext.DOM.mobileSettingsClose) {
      __appRuntimeContext.DOM.mobileSettingsClose.addEventListener("click", () =>
        __appRuntimeContext.setMobileSettingsOpen(false)
      );
    }
    if (__appRuntimeContext.DOM.mobileSettingsBackdrop) {
      __appRuntimeContext.DOM.mobileSettingsBackdrop.addEventListener("click", () =>
        __appRuntimeContext.setMobileSettingsOpen(false)
      );
    }
    if (__appRuntimeContext.DOM.overlayPickerButton) {
      __appRuntimeContext.DOM.overlayPickerButton.addEventListener("click", () =>
        __appRuntimeContext.setMobileSettingsOpen(true)
      );
    }
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        __appRuntimeContext.setMobileSettingsOpen(false);
      }
    });
  }

  function setupVideoListeners() {
    if (__appRuntimeContext.DOM.video) {
      __appRuntimeContext.DOM.video.addEventListener("loadedmetadata", () => {
        __appRuntimeContext.updateCaptureAspect();
        __appRuntimeContext.applyPreviewOrientation();
      });
    }
  }

  function setupPreviewGestureControls() {
    const preview = __appRuntimeContext.DOM.videoContainer;
    if (!preview) return;
    let start = null;
    const threshold = () => Math.max(48, preview.clientWidth * 0.12);

    preview.addEventListener("pointerdown", (event) => {
      if (
        event.pointerType !== "touch" ||
        !event.isPrimary ||
        event.button !== 0 ||
        !__appRuntimeContext.canShowFrameSettings() ||
        __appRuntimeContext.getSelectedCaptureMode(__appRuntimeContext.mode) !== "photo"
      ) {
        start = null;
        return;
      }
      start = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    });

    preview.addEventListener("pointerup", (event) => {
      if (!start || event.pointerId !== start.pointerId) return;
      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      start = null;
      if (Math.abs(deltaX) < threshold() || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
      __appRuntimeContext.cyclePhotoOverlay(deltaX < 0 ? 1 : -1);
    });

    const clearStart = (event) => {
      if (start && event.pointerId === start.pointerId) start = null;
    };
    preview.addEventListener("pointercancel", clearStart);
    preview.addEventListener("lostpointercapture", clearStart);

  }

  function setupFinalPreviewListeners() {
    if (!__appRuntimeContext.DOM.finalPreview || !__appRuntimeContext.DOM.finalPreviewContent) return;
    __appRuntimeContext.DOM.finalPreview.addEventListener("click", () => __appRuntimeContext.exitFinalPreview());
    __appRuntimeContext.DOM.finalPreviewContent.addEventListener("click", (event) => {
      const interactiveTarget = event.target.closest(
        "button, a, input, textarea, select, label, [role=\"button\"]"
      );
      if (interactiveTarget) event.stopPropagation();
    });
  }

  return {
    setupEventProfileControls,
    prepareChristmasStripPreview,
    syncChristmasFrameArrows,
    setupBoothButtons,
    setupMobileSettingsControls,
    setupVideoListeners,
    setupPreviewGestureControls,
    setupFinalPreviewListeners,
  };
}
