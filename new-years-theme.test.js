const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
test("New Year's Eve is selectable and has complete local art and audio", async () => {
  const { createBuiltinThemeData } = await import("./scripts/app/themes/builtin-catalog.mjs");
  const { pruneUnapprovedThemes } = await import("./scripts/theme-catalog-utils.mjs");
  const state = readFileSync("./scripts/app/state.mjs", "utf8");
  assert.match(state, /"winter:newYearsEve"/);
  const { BUILTIN_THEMES, holidayThemeIndex } = createBuiltinThemeData({
    pruneUnapprovedThemes, approvedThemeKeys: new Set(["winter:newYearsEve"]),
  });
  const theme = BUILTIN_THEMES.winter.holidays.newYearsEve;
  assert.equal(theme.overlays.length, 4);
  assert.equal(theme.templates.length, 2);
  assert.equal(theme.backgrounds.length, 4);
  assert.ok(holidayThemeIndex.some(item => item.key === "winter:newYearsEve"));
  assert.deepEqual(Object.keys(theme.soundEffects).sort(), ["countdown", "goodbye", "photoCaptured", "shareReady", "start", "tap"]);
  for (const src of [...theme.backgrounds, ...Object.values(theme.soundEffects), ...theme.overlays.map(o=>o.src), ...theme.templates.map(t=>t.src)]) {
    assert.ok(existsSync("." + src), src);
    assert.ok(readFileSync("." + src).length > 100, src);
  }
  for (const overlay of theme.overlays) {
    const png = readFileSync("." + overlay.src);
    assert.equal(png.readUInt32BE(16), overlay.orientation === "landscape" ? 1800 : 1200);
    assert.equal(png.readUInt32BE(20), overlay.orientation === "landscape" ? 1200 : 1800);
    assert.equal(overlay.photoSlots.length, 1);
    assert.ok(overlay.textFields[0].yPct >= overlay.photoSlots[0].y+overlay.photoSlots[0].height);
  }
  for (const template of theme.templates) {
    const png = readFileSync("." + template.src);
    assert.equal(png.readUInt32BE(16),1200);
    assert.equal(png.readUInt32BE(20),1800);
    assert.equal(template.layout,"double_column");
    assert.deepEqual(template.photoSlots.map(s=>s.sourceIndex),[0,1,2,0,1,2]);
    for (let i=0;i<3;i++) {
      const a=template.photoSlots[i],b=template.photoSlots[i+3];
      assert.equal(Math.round(a.x*1200),50);
      assert.equal(Math.round(b.x*1200),650);
      assert.equal(Math.round(a.width*1200),500);
      assert.equal(Math.round(b.width*1200),500);
      assert.equal(a.y,b.y);
      assert.equal(a.height,b.height);
    }
    assert.equal(template.textFields.length,2);
  }
  const sw=readFileSync("./sw.js","utf8");
  assert.ok(sw.includes("scripts/app/themes/new-years.mjs"));
});
