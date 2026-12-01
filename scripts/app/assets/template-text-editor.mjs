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

  function previewValue(field) {
    const event = runtime.getActiveEvent() || {};
    return runtime.resolveTemplateTextValue(field.key, event) ||
      TEMPLATE_TEXT_SOURCES.find(([key]) => key === field.key)?.[1] || field.key;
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
      button.textContent = TEMPLATE_TEXT_SOURCES.find(([key]) => key === field.key)?.[1] || field.key;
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
    runtime.DOM.templateTextArtwork.src = runtime.getAssetEntrySrc(asset);
    runtime.DOM.templateTextModal.classList.remove("hidden");
    renderEditor();
  }

  function closeTemplateTextEditor() {
    runtime.DOM.templateTextModal?.classList.add("hidden");
    asset = null;
    fields = [];
    selectedIndex = 0;
  }

  function addField() {
    const theme = runtime.activeTheme || {};
    const field = {
      key: runtime.DOM.templateTextNewSource.value,
      xPct: 0.1,
      yPct: Math.max(0.05, 0.82 - fields.length * 0.12),
      wPct: 0.8,
      hPct: 0.1,
      fontFamily: theme.fontHeading || theme.font || "serif",
      fontWeight: "600",
      fontSize: Math.round(naturalWidth * 0.035),
      minFontSize: Math.max(10, Math.round(naturalWidth * 0.02)),
      color: theme.accent2 && /^#[0-9a-f]{6}$/i.test(theme.accent2) ? theme.accent2 : "#ffffff",
      align: "center",
    };
    fields.push(field);
    selectedIndex = fields.length - 1;
    renderEditor();
  }

  function updateSelectedFromControls() {
    const field = fields[selectedIndex];
    if (!field) return;
    field.key = runtime.DOM.templateTextSource.value;
    field.fontFamily = runtime.DOM.templateTextFont.value.trim();
    field.fontSize = Math.max(8, Number(runtime.DOM.templateTextSize.value) || 48);
    field.minFontSize = Math.max(8, Math.min(field.fontSize, Math.round(field.fontSize * 0.6)));
    field.color = runtime.DOM.templateTextColor.value;
    field.fontWeight = runtime.DOM.templateTextWeight.value;
    field.align = runtime.DOM.templateTextAlign.value;
    renderFieldList();
    renderPreview();
  }

  function beginDrag(event) {
    event.preventDefault();
    selectedIndex = Number(event.currentTarget.dataset.fieldIndex || 0);
    const canvas = runtime.DOM.templateTextCanvas;
    const canvasRect = runtime.DOM.templateTextCanvas.getBoundingClientRect();
    const field = fields[selectedIndex];
    dragStart = { x: event.clientX, y: event.clientY, xPct: field.xPct, yPct: field.yPct, width: canvasRect.width, height: canvasRect.height };
    canvas.setPointerCapture(event.pointerId);
    canvas.addEventListener("pointermove", moveField);
    canvas.addEventListener("pointerup", endDrag, { once: true });
    canvas.addEventListener("pointercancel", endDrag, { once: true });
    renderFieldList();
    syncControls();
  }

  function moveField(event) {
    if (!dragStart) return;
    const field = fields[selectedIndex];
    field.xPct = Math.max(0, Math.min(1 - field.wPct, dragStart.xPct + (event.clientX - dragStart.x) / dragStart.width));
    field.yPct = Math.max(0, Math.min(1 - field.hPct, dragStart.yPct + (event.clientY - dragStart.y) / dragStart.height));
    const node = runtime.DOM.templateTextCanvas.querySelector(`[data-field-index="${selectedIndex}"]`);
    if (node) {
      node.style.left = `${field.xPct * 100}%`;
      node.style.top = `${field.yPct * 100}%`;
    }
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
