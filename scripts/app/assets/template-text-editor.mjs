const TEMPLATE_TEXT_SOURCES = [
  ["couple_names", "Couple names"],
  ["partner1", "First name"],
  ["partner2", "Second name"],
  ["birthday_name", "Birthday name"],
  ["expo_company", "Company name"],
  ["event_name", "Event name"],
  ["event_date", "Event date"],
];

export function createTemplateTextEditorModule(runtime) {
  let asset = null;
  let fields = [];
  let selectedIndex = 0;
  let naturalWidth = 1;
  let dragStart = null;
  let previewRequest = 0;

  function createSamplePhoto() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#f5c99d"/><stop offset="1" stop-color="#b9d5d0"/></linearGradient><linearGradient id="shirt" x2="0" y2="1"><stop stop-color="#467579"/><stop offset="1" stop-color="#273f50"/></linearGradient></defs><rect width="900" height="1200" fill="url(#sky)"/><circle cx="120" cy="185" r="92" fill="#fff5d9" opacity=".65"/><path d="M0 770Q190 610 360 770t330 0q110-110 210-30v460H0Z" fill="#7da59a"/><path d="M0 930q200-120 410-20t490-40v330H0Z" fill="#628d84"/><ellipse cx="450" cy="475" rx="193" ry="224" fill="#7b4f3c"/><path d="M264 452q-40-250 187-267 228 16 190 267-36-75-93-101-145 80-284 101Z" fill="#322a2b"/><ellipse cx="382" cy="490" rx="17" ry="12" fill="#2e2728"/><ellipse cx="520" cy="490" rx="17" ry="12" fill="#2e2728"/><path d="M414 575q37 32 74 0" fill="none" stroke="#8e4c48" stroke-width="13" stroke-linecap="round"/><path d="M176 1200q15-324 274-324t274 324" fill="url(#shirt)"/><text x="450" y="1120" text-anchor="middle" fill="#ffffff" fill-opacity=".72" font-family="sans-serif" font-size="30" letter-spacing="5">SAMPLE PHOTO</text></svg>`;
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return image.decode().then(() => {
      image.__processedByLiveImagingPipeline = true;
      return image;
    });
  }

  function getPreviewTemplate() {
    const raw = asset.raw && typeof asset.raw === "object" ? asset.raw : {};
    const src = runtime.getAssetEntrySrc(asset);
    const photoSlots = Array.isArray(asset.photoSlots) && asset.photoSlots.length
      ? asset.photoSlots
      : raw.photoSlots;
    if (asset.category === "overlay") {
      const overlay = runtime.normalizeOverlayDefinition({ ...raw, src, photoSlots });
      return {
        ...(overlay || {}),
        src,
        photoSlots: Array.isArray(photoSlots) && photoSlots.length ? photoSlots : overlay?.photoSlots,
        textFields: [],
      };
    }
    return { ...raw, src, photoSlots, textFields: [] };
  }

  async function refreshArtworkPreview() {
    const request = ++previewRequest;
    if (!asset || !runtime.DOM.templateTextArtwork) return;
    runtime.DOM.templateTextArtwork.dataset.previewLoaded = "false";
    try {
      const photo = await createSamplePhoto();
      const preview = await runtime.composeStrip(
        getPreviewTemplate(),
        [photo, photo, photo, photo],
        { suppressEventText: true }
      );
      if (request !== previewRequest || !asset) return;
      runtime.DOM.templateTextArtwork.src = preview;
    } catch (error) {
      console.warn("Template preview composition failed", error);
      if (request === previewRequest && asset) {
        runtime.DOM.templateTextArtwork.src = runtime.getAssetEntrySrc(asset);
      }
    }
  }

  function previewValue(field) {
    const event = runtime.getActiveEvent() || {};
    return runtime.resolveTemplateTextValue(field.key, event) ||
      TEMPLATE_TEXT_SOURCES.find(([key]) => key === field.key)?.[1] || field.key;
  }

  function isDoubleStripTemplate() {
    const raw = asset?.raw && typeof asset.raw === "object" ? asset.raw : {};
    return runtime.normalizeTemplateLayout(asset?.layout || raw.layout) === "double_column";
  }

  function fieldStripLabel(field) {
    if (!isDoubleStripTemplate()) return "";
    const xPct = Number.isFinite(field.xPct) ? field.xPct : Number(field.x || 0) / naturalWidth;
    return xPct < 0.5 ? " · Left strip" : " · Right strip";
  }

  function renderFieldList() {
    const list = runtime.DOM.templateTextFieldList;
    if (!list) return;
    list.replaceChildren();
    fields.forEach((field, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "template-text-field-option";
      button.classList.toggle("selected", index === selectedIndex);
      button.textContent = `${TEMPLATE_TEXT_SOURCES.find(([key]) => key === field.key)?.[1] || field.key}${fieldStripLabel(field)}`;
      button.addEventListener("click", () => {
        selectedIndex = index;
        renderEditor();
      });
      list.appendChild(button);
    });
    runtime.DOM.templateTextRemove.disabled = !fields.length;
  }

  function renderPreview() {
    const canvas = runtime.DOM.templateTextCanvas;
    if (!canvas) return;
    const first = runtime.DOM.templateTextArtwork;
    const oldFields = canvas.querySelectorAll(".template-text-preview-field");
    oldFields.forEach((node) => node.remove());
    fields.forEach((field, index) => {
      const node = document.createElement("div");
      node.className = "template-text-preview-field";
      node.classList.toggle("selected", index === selectedIndex);
      node.dataset.fieldIndex = String(index);
      node.textContent = previewValue(field);
      node.style.left = `${(field.xPct ?? 0) * 100}%`;
      node.style.top = `${(field.yPct ?? 0) * 100}%`;
      node.style.width = `${(field.wPct ?? 0.8) * 100}%`;
      node.style.height = `${(field.hPct ?? 0.1) * 100}%`;
      node.style.fontFamily = field.fontFamily || runtime.activeTheme?.fontHeading || runtime.activeTheme?.font || "serif";
      node.style.fontSize = `${Math.max(8, Number(field.fontSize || 48) / naturalWidth * canvas.clientWidth)}px`;
      node.style.fontWeight = field.fontWeight || "600";
      node.style.color = field.color || "#ffffff";
      node.style.textAlign = field.align || "center";
      node.addEventListener("pointerdown", beginDrag);
      canvas.appendChild(node);
    });
    if (first && first.complete) naturalWidth = first.naturalWidth || naturalWidth;
  }

  function syncControls() {
    const field = fields[selectedIndex];
    const disabled = !field;
    [runtime.DOM.templateTextSource, runtime.DOM.templateTextFont, runtime.DOM.templateTextSize,
      runtime.DOM.templateTextColor, runtime.DOM.templateTextWeight, runtime.DOM.templateTextAlign]
      .forEach((control) => { if (control) control.disabled = disabled; });
    if (!field) return;
    runtime.DOM.templateTextSource.value = field.key;
    runtime.DOM.templateTextFont.value = field.fontFamily || "";
    runtime.DOM.templateTextSize.value = String(Math.round(field.fontSize || 48));
    runtime.DOM.templateTextColor.value = /^#[0-9a-f]{6}$/i.test(field.color || "") ? field.color : "#ffffff";
    runtime.DOM.templateTextWeight.value = field.fontWeight || "600";
    runtime.DOM.templateTextAlign.value = field.align || "center";
  }

  function renderEditor() {
    renderFieldList();
    syncControls();
    renderPreview();
  }

  function openTemplateTextEditor(nextAsset) {
    if (!nextAsset || !["template", "overlay"].includes(nextAsset.category) || !runtime.DOM.templateTextModal) return;
    asset = nextAsset;
    const stored = Array.isArray(asset.textFields) ? asset.textFields :
      Array.isArray(asset.raw?.textFields) ? asset.raw.textFields : [];
    fields = runtime.normalizeTemplateTextFields(stored).map((field) => ({
      ...field,
      xPct: field.xPct ?? 0.1,
      yPct: field.yPct ?? 0.82,
      wPct: field.wPct ?? 0.8,
      hPct: field.hPct ?? 0.1,
    }));
    selectedIndex = Math.max(0, fields.length - 1);
    runtime.DOM.templateTextArtwork.onload = () => {
      const width = runtime.DOM.templateTextArtwork.naturalWidth;
      const height = runtime.DOM.templateTextArtwork.naturalHeight;
      naturalWidth = width || 1;
      if (width && height) runtime.DOM.templateTextCanvas.style.aspectRatio = `${width} / ${height}`;
      runtime.DOM.templateTextArtwork.dataset.previewLoaded = "true";
      fields = fields.map((field) => {
        const next = { ...field };
        next.xPct = next.xPct ?? (Number.isFinite(next.x) ? next.x / width : 0.1);
        next.yPct = next.yPct ?? (Number.isFinite(next.y) ? next.y / height : 0.82);
        next.wPct = next.wPct ?? (Number.isFinite(next.w) ? next.w / width : 0.8);
        next.hPct = next.hPct ?? (Number.isFinite(next.h) ? next.h / height : 0.1);
        delete next.x;
        delete next.y;
        delete next.w;
        delete next.h;
        return next;
      });
      renderPreview();
    };
    runtime.DOM.templateTextModal.classList.remove("hidden");
    renderEditor();
    refreshArtworkPreview();
  }

  function closeTemplateTextEditor() {
    previewRequest += 1;
    runtime.DOM.templateTextModal?.classList.add("hidden");
    asset = null;
    fields = [];
    selectedIndex = 0;
  }

  function addField() {
    const theme = runtime.activeTheme || {};
    const isDoubleStrip = isDoubleStripTemplate();
    const row = isDoubleStrip ? Math.floor(fields.length / 2) : fields.length;
    const yPct = Math.max(0.05, 0.82 - row * 0.12);
    const baseField = {
      key: runtime.DOM.templateTextNewSource.value,
      yPct,
      wPct: isDoubleStrip ? 0.4 : 0.8,
      hPct: 0.1,
      fontFamily: theme.fontHeading || theme.font || "serif",
      fontWeight: "600",
      fontSize: Math.round(naturalWidth * 0.035),
      minFontSize: Math.max(10, Math.round(naturalWidth * 0.02)),
      color: theme.accent2 && /^#[0-9a-f]{6}$/i.test(theme.accent2) ? theme.accent2 : "#ffffff",
      align: "center",
    };
    if (isDoubleStrip) {
      const pairId = `double-strip-${Date.now()}-${fields.length}`;
      fields.push(
        { ...baseField, xPct: 0.05, pairId },
        { ...baseField, xPct: 0.55, pairId }
      );
    } else {
      fields.push({ ...baseField, xPct: 0.1 });
    }
    selectedIndex = fields.length - 1;
    renderEditor();
  }

  function updateSelectedFromControls() {
    const field = fields[selectedIndex];
    if (!field) return;
    const linkedFields = field.pairId
      ? fields.filter((candidate) => candidate.pairId === field.pairId)
      : [field];
    linkedFields.forEach((candidate) => {
      candidate.key = runtime.DOM.templateTextSource.value;
      candidate.fontFamily = runtime.DOM.templateTextFont.value.trim();
      candidate.fontSize = Math.max(8, Number(runtime.DOM.templateTextSize.value) || 48);
      candidate.minFontSize = Math.max(8, Math.min(candidate.fontSize, Math.round(candidate.fontSize * 0.6)));
      candidate.color = runtime.DOM.templateTextColor.value;
      candidate.fontWeight = runtime.DOM.templateTextWeight.value;
      candidate.align = runtime.DOM.templateTextAlign.value;
    });
    renderFieldList();
    renderPreview();
  }

  function beginDrag(event) {
    event.preventDefault();
    selectedIndex = Number(event.currentTarget.dataset.fieldIndex || 0);
    const canvas = runtime.DOM.templateTextCanvas;
    const canvasRect = runtime.DOM.templateTextCanvas.getBoundingClientRect();
    const field = fields[selectedIndex];
    const linkedFields = field.pairId
      ? fields.filter((candidate) => candidate.pairId === field.pairId)
      : [field];
    const pairX = Math.min(...linkedFields.map((candidate) => candidate.xPct ?? 0));
    dragStart = {
      x: event.clientX,
      y: event.clientY,
      xPct: pairX,
      yPct: field.yPct,
      width: canvasRect.width,
      height: canvasRect.height,
      linkedIndices: linkedFields.map((candidate) => fields.indexOf(candidate)),
      pairOffsets: linkedFields.map((candidate) => (candidate.xPct ?? 0) - pairX),
      maxX: field.pairId ? Math.max(0, 0.5 - field.wPct) : 1 - field.wPct,
    };
    canvas.setPointerCapture(event.pointerId);
    canvas.addEventListener("pointermove", moveField);
    canvas.addEventListener("pointerup", endDrag, { once: true });
    canvas.addEventListener("pointercancel", endDrag, { once: true });
    renderFieldList();
    syncControls();
  }

  function moveField(event) {
    if (!dragStart) return;
    const deltaX = (event.clientX - dragStart.x) / dragStart.width;
    const nextX = Math.max(0, Math.min(dragStart.maxX, dragStart.xPct + deltaX));
    const linkedIndices = dragStart.linkedIndices || [selectedIndex];
    linkedIndices.forEach((index, linkedIndex) => {
      const field = fields[index];
      if (!field) return;
      field.xPct = nextX + (dragStart.pairOffsets?.[linkedIndex] || 0);
      field.yPct = Math.max(
        0,
        Math.min(1 - field.hPct, dragStart.yPct + (event.clientY - dragStart.y) / dragStart.height)
      );
      const node = runtime.DOM.templateTextCanvas.querySelector(`[data-field-index="${index}"]`);
      if (node) {
        node.style.left = `${field.xPct * 100}%`;
        node.style.top = `${field.yPct * 100}%`;
      }
    });
  }

  function endDrag(event) {
    event.currentTarget.removeEventListener("pointermove", moveField);
    dragStart = null;
  }

  function bind() {
    runtime.DOM.templateTextAdd?.addEventListener("click", addField);
    runtime.DOM.templateTextRemove?.addEventListener("click", () => {
      if (!fields.length) return;
      fields.splice(selectedIndex, 1);
      selectedIndex = Math.max(0, Math.min(selectedIndex, fields.length - 1));
      renderEditor();
    });
    [runtime.DOM.templateTextSource, runtime.DOM.templateTextFont, runtime.DOM.templateTextSize,
      runtime.DOM.templateTextColor, runtime.DOM.templateTextWeight, runtime.DOM.templateTextAlign]
      .forEach((control) => {
        control?.addEventListener("input", updateSelectedFromControls);
        control?.addEventListener("change", updateSelectedFromControls);
      });
    runtime.DOM.templateTextCancel?.addEventListener("click", closeTemplateTextEditor);
    runtime.DOM.templateTextSave?.addEventListener("click", saveTemplateTextFields);
    runtime.DOM.templateTextArtwork?.addEventListener("load", renderPreview);
    window.addEventListener("resize", renderPreview);
  }

  function replaceThemeFields(src, nextFields, category) {
    const collection = category === "overlay" ? "overlays" : "templates";
    runtime.forEachThemeEntry((theme) => {
      if (!Array.isArray(theme[collection])) return;
      theme[collection] = theme[collection].map((entry) => {
        if (runtime.getAssetEntrySrc(entry) !== src) return entry;
        return typeof entry === "string"
          ? { src: entry, textFields: runtime.cloneThemeValue(nextFields) }
          : { ...entry, textFields: runtime.cloneThemeValue(nextFields) };
      });
    });
    if (runtime.activeTheme && Array.isArray(runtime.activeTheme[collection])) {
      runtime.activeTheme[collection] = runtime.activeTheme[collection].map((entry) =>
        runtime.getAssetEntrySrc(entry) === src
          ? typeof entry === "string"
            ? { src: entry, textFields: runtime.cloneThemeValue(nextFields) }
            : { ...entry, textFields: runtime.cloneThemeValue(nextFields) }
          : entry
      );
    }
  }

  async function saveTemplateTextFields() {
    if (!asset) return;
    const nextFields = fields.map((field) => ({ ...field }));
    const src = runtime.getAssetEntrySrc(asset);
    await runtime.updateAssetLibraryItem(asset.id, {
      textFields: nextFields,
      raw: { ...(asset.raw || {}), textFields: nextFields },
    }, asset);
    replaceThemeFields(src, nextFields, asset.category);
    runtime.saveThemesToStorage();
    if (runtime.activeTheme) {
      runtime.renderCurrentAssets(runtime.activeTheme);
      runtime.renderOptions();
    }
    closeTemplateTextEditor();
    runtime.showToast("Template text saved.");
  }

  bind();
  return { openTemplateTextEditor, closeTemplateTextEditor };
}
