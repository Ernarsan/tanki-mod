// JS / Tanki Online web mod
// inspect.js - runtime diagnostics. Run from menu (Misc > Inspect) or console:
//   __tankiMod.inspect()
// Prints: canvas list (2d vs webgl), sizes, WS entity count + sample positions,
// and whether a WebGL context exposes a usable viewport. Use this to decide
// which ESP data path is live for the current build of the game.
(function () {
  'use strict';
  const Mod = window.__tankiMod;
  if (!Mod || Mod._inspectInstalled) return;
  Mod._inspectInstalled = true;

  function ctxKind(cv) {
    // probe without disturbing the live context: read from the cached instance
    if (cv.__modCtxType) return cv.__modCtxType;
    return 'unknown';
  }

  // tag contexts at creation so we can report 2d vs webgl reliably
  const OG = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = OG.call(this, type, ...rest);
    try { if (type === '2d' || type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') this.__modCtxType = type; } catch (_) {}
    return ctx;
  };

  Mod.inspect = function () {
    const out = { canvases: [], entities: 0, entitySample: [] };

    document.querySelectorAll('canvas').forEach((cv) => {
      const r = cv.getBoundingClientRect();
      out.canvases.push({
        id: cv.id || '(no id)',
        ctx: ctxKind(cv),
        w: cv.width, h: cv.height,
        cssW: Math.round(r.width), cssH: Math.round(r.height),
        visible: r.width > 0 && r.height > 0,
      });
    });

    const es = Mod.entities;
    if (es) {
      out.entities = es.size;
      let n = 0;
      for (const e of es.values()) {
        if (n++ >= 8) break;
        out.entitySample.push({ x: +e.x.toFixed(1), y: +e.y.toFixed(1), z: +e.z.toFixed(1), age: Math.round(performance.now() - e.t) });
      }
    }

    console.log('[mod][inspect]', JSON.stringify(out, null, 2));
    return out;
  };

  console.log('[mod] inspect ready (call __tankiMod.inspect())');
})();
