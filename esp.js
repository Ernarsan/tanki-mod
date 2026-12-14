// JS / Tanki Online web mod
// esp.js - data paths + overlay.
//  Path A (always available): WS entities. Without a camera projection we render
//    a compass ESP: an on-screen indicator at the screen edge pointing to each
//    tracked tank, with distance. This works the moment ws.js sees positions.
//  Path B (screen-space): 2D drawImage tracker, when the battle uses a 2D canvas.
//  Path C (projection): once a camera view-projection is resolved, entities draw
//    as true world->screen boxes. Camera hook is wired here; matrix source is
//    pinned once inspect() confirms where the game stores it.
(function () {
  'use strict';
  const Mod = window.__tankiMod;
  if (!Mod || Mod._espInstalled) return;
  Mod._espInstalled = true;
  const C = () => Mod.config;

  // --- overlay canvas -------------------------------------------------------
  const overlay = document.createElement('canvas');
  overlay.id = '__tankiOverlay';
  overlay.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;';
  const octx = overlay.getContext('2d');
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    overlay.width = Math.floor(window.innerWidth * dpr);
    overlay.height = Math.floor(window.innerHeight * dpr);
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function mountOverlay() {
    if (!overlay.isConnected) document.body.appendChild(overlay);
    resize();
    window.addEventListener('resize', resize);
  }

  // --- Path B: 2D drawImage tracker ----------------------------------------
  const tracks = new Map();
  const FRAME = { n: 0 };
  let saw2d = 0, sawWebgl = 0;

  function onDrawImage(img, dx, dy, dw, dh) {
    if (!dw || !dh) { dw = img.width; dh = img.height; }
    if (dw < 12 || dh < 12 || dw > 220 || dh > 220) return;
    const k = `${Math.round(dx)}:${Math.round(dy)}:${Math.round(dw)}`;
    let t = tracks.get(k);
    if (!t) { t = { x: dx, y: dy, w: dw, h: dh, seen: FRAME.n, moved: 0, px: dx, py: dy }; tracks.set(k, t); }
    else {
      if (Math.abs(dx - t.px) > 0.5 || Math.abs(dy - t.py) > 0.5) t.moved++;
      t.px = dx; t.py = dy; t.x = dx; t.y = dy; t.w = dw; t.h = dh; t.seen = FRAME.n;
    }
  }

  function installCanvasHooks() {
    const p2 = CanvasRenderingContext2D.prototype;
    if (!p2.__modDrawImage) {
      const orig = p2.drawImage;
      p2.drawImage = function (img, ...args) {
        try {
          if (this.canvas && this.canvas !== overlay && this.canvas.tagName === 'CANVAS') {
            saw2d++;
            let dx, dy, dw, dh;
            if (args.length >= 8) { dx = args[4]; dy = args[5]; dw = args[6]; dh = args[7]; }
            else if (args.length >= 4) { dx = args[0]; dy = args[1]; dw = args[2]; dh = args[3]; }
            else { dx = args[0] || 0; dy = args[1] || 0; dw = img.width; dh = img.height; }
            onDrawImage(img, dx, dy, dw, dh);
          }
        } catch (_) {}
        return orig.apply(this, arguments);
      };
      p2.__modDrawImage = true;
    }
    // count webgl draw calls so inspect/diagnostics can tell which path is live
    ['WebGLRenderingContext', 'WebGL2RenderingContext'].forEach((rn) => {
      const K = window[rn]; if (!K || K.prototype.__modDraw) return;
      const de = K.prototype.drawElements, da = K.prototype.drawArrays;
      if (de) K.prototype.drawElements = function (...a) { sawWebgl++; return de.apply(this, a); };
      if (da) K.prototype.drawArrays = function (...a) { sawWebgl++; return da.apply(this, a); };
      K.prototype.__modDraw = true;
    });
  }

  // --- Path A: compass ESP from WS entities --------------------------------
  function freshestLocal() {
    const es = Mod.entities;
    if (!es || !es.size) return null;
    let local = null;
    for (const e of es.values()) if (!local || e.t > local.t) local = e;
    return local;
  }

  function drawCompass(local) {
    const cfg = C().esp;
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    const R = Math.min(cx, cy) * 0.82;
    let n = 0;
    for (const e of Mod.entities.values()) {
      if (e === local) continue;
      if (performance.now() - e.t > 3000) continue;
      const dx = e.x - local.x, dz = e.z - local.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1 || dist > cfg.max_distance) continue;
      const ang = Math.atan2(dx, -dz); // 0 = forward/up on screen
      const ex = cx + Math.sin(ang) * R;
      const ey = cy - Math.cos(ang) * R;
      // arrow
      const col = cfg.color_enemy;
      octx.save();
      octx.translate(ex, ey);
      octx.rotate(ang);
      octx.fillStyle = col;
      octx.beginPath();
      octx.moveTo(0, -8); octx.lineTo(6, 6); octx.lineTo(-6, 6); octx.closePath();
      octx.fill();
      octx.restore();
      // distance label
      octx.save();
      octx.font = '600 10px BaseFontMedium, monospace';
      octx.textAlign = 'center';
      octx.fillStyle = col;
      octx.fillText(Math.round(dist) + 'm', ex, ey + 20);
      octx.restore();
      n++;
      if (n > 60) break;
    }
    // local marker
    octx.fillStyle = '#4CE04C';
    octx.beginPath(); octx.arc(cx, cy, 2.5, 0, Math.PI * 2); octx.fill();
  }

  // --- render loop ----------------------------------------------------------
  function render() {
    FRAME.n++;
    octx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const cfg = C().esp;
    if (!cfg.enabled) return;

    // path B: screen-space sprite boxes
    const live = [];
    if (saw2d > 0) {
      for (const [k, t] of tracks) {
        if (FRAME.n - t.seen > 3) { tracks.delete(k); continue; }
        if (t.moved < 2) continue;
        if (cfg.box) drawBox(t.x, t.y, t.w, t.h, cfg.color_enemy, 0, null, null);
        live.push({ x: t.x, y: t.y, w: t.w, h: t.h });
      }
    }
    Mod.Hooks.emit('sprite_tracks', live);

    // path A: compass ESP from WS positions (works even under WebGL render)
    const local = freshestLocal();
    if (local) drawCompass(local);
  }

  function drawBox(x, y, w, h, color, hp, name, dist) {
    octx.save();
    octx.strokeStyle = color; octx.lineWidth = 1.5;
    octx.strokeRect(x, y, w, h);
    if (C().esp.health && hp != null) {
      const bw = w, bh = 3;
      octx.fillStyle = 'rgba(0,0,0,0.6)'; octx.fillRect(x, y - bh - 2, bw, bh);
      octx.fillStyle = hp > 0.5 ? '#4CE04C' : hp > 0.25 ? '#E0C24C' : '#E04C4C';
      octx.fillRect(x, y - bh - 2, bw * Math.max(0, Math.min(1, hp)), bh);
    }
    if (C().esp.name && name) {
      octx.font = '11px BaseFontMedium, monospace'; octx.textAlign = 'center';
      octx.fillStyle = color; octx.fillText(name, x + w / 2, y - 6);
    }
    octx.restore();
  }

  // diagnostics: report which render path + entity count every 2s when WS debug on
  setInterval(() => {
    if (!C().ws || !C().ws.debug) return;
    const es = Mod.entities;
    console.log('[mod][esp] 2d=' + saw2d + ' webgl=' + sawWebgl + ' ents=' + (es ? es.size : 0) + ' tracks=' + tracks.size);
  }, 2000);

  function boot() {
    installCanvasHooks();
    mountOverlay();
    Mod.onFrame(render);
    console.log('[mod] ESP layer up');
  }
  if (document.body) boot(); else window.addEventListener('DOMContentLoaded', boot);
})();
