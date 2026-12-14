// JS / Tanki Online web mod
// esp.js " two data paths, one overlay:
// 1) drawImage tracker: mirrors the battle 2D canvas, learns the sprite rects
// that behave like tanks (small, moving), and boxes them live.
// 2) entity render: draws ws.js candidates (world positions) once a projection
// is available. Until the battle projection exists, path (1) carries ESP.
(function () {
 'use strict';
 const Mod = window.__tankiMod;
 if (!Mod || Mod._espInstalled) return;
 Mod._espInstalled = true;

 const C = () => Mod.config;

 // --- overlay canvas -------------------------------------------------------
 const overlay = document.createElement('canvas');
 overlay.id = '__tankiOverlay';
 overlay.style.cssText =
 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;';
 const octx = overlay.getContext('2d');
 const battleCanvases = new Set();
 let battleCanvas = null;

 function mountOverlay() {
 if (!overlay.isConnected) document.body.appendChild(overlay);
 resize();
 window.addEventListener('resize', resize);
 }
 function resize() {
 const dpr = window.devicePixelRatio || 1;
 overlay.width = Math.floor(window.innerWidth * dpr);
 overlay.height = Math.floor(window.innerHeight * dpr);
 octx.setTransform(dpr, 0, 0, dpr, 0, 0);
 }

 // --- sprite tracker (path 1) ---------------------------------------------
 // Track drawImage calls on the battle canvas. A "tank" sprite is a moving,
 // medium-sized quad re-drawn every frame. We keep a short history per rect key
 // and mark it persistent+moving. This is projection-free ESP in screen space.
 const tracks = new Map(); // key -> {x,y,w,h, seen, moved, first}
 const FRAME = { n: 0 };

 function keyOf(dx, dy, w, h) { return `${Math.round(dx)}:${Math.round(dy)}:${Math.round(w)}`; }

 function onDrawImage(img, dx, dy, dw, dh) {
 if (!dw || !dh) { dw = img.width; dh = img.height; }
 // ignore huge background/atlas blits and tiny UI bits
 if (dw < 12 || dh < 12 || dw > 180 || dh > 180) return;
 const k = keyOf(dx, dy, dw, dh);
 const now = FRAME.n;
 let t = tracks.get(k);
 if (!t) { t = { x: dx, y: dy, w: dw, h: dh, seen: now, moved: 0, first: now, px: dx, py: dy }; tracks.set(k, t); }
 else {
 if (Math.abs(dx - t.px) > 0.5 || Math.abs(dy - t.py) > 0.5) t.moved++;
 t.px = dx; t.py = dy; t.x = dx; t.y = dy; t.w = dw; t.h = dh; t.seen = now;
 }
 }

 function installCanvasHooks() {
 const proto = CanvasRenderingContext2D.prototype;
 if (proto.__modDrawImage) return;
 const orig = proto.drawImage;
 proto.drawImage = function (img, ...args) {
 try {
 if (this.canvas && (this.canvas.id === 'game-canvas' || this.canvas.tagName === 'CANVAS') &&
 this.canvas !== overlay) {
 battleCanvases.add(this.canvas);
 if (this.canvas.width > 200 && this.canvas.height > 200) battleCanvas = this.canvas;
 let dx, dy, dw, dh;
 if (args.length >= 8) { dx = args[4]; dy = args[5]; dw = args[6]; dh = args[7]; }
 else if (args.length >= 4) { dx = args[0]; dy = args[1]; dw = args[2]; dh = args[3]; }
 else { dx = args[0] || 0; dy = args[1] || 0; dw = img.width; dh = img.height; }
 onDrawImage(img, dx, dy, dw, dh);
 }
 } catch (_) {}
 return orig.apply(this, arguments);
 };
 proto.__modDrawImage = true;
 }

 // --- render loop ----------------------------------------------------------
 function render() {
 FRAME.n++;
 const w = window.innerWidth, h = window.innerHeight;
 octx.clearRect(0, 0, w, h);
 const cfg = C().esp;
 if (!cfg.enabled) return;

 // path 1: screen-space sprite boxes for tracked tanks
 const now = FRAME.n;
 const live = [];
 for (const [k, t] of tracks) {
 if (now - t.seen > 3) { tracks.delete(k); continue; }
 // a real tank persists across frames and moves; background sprites don't
 if (t.moved < 2) continue;
 if (cfg.box) drawBox(t.x, t.y, t.w, t.h, cfg.color_enemy, 0.0, null, null);
 live.push({ x: t.x, y: t.y, w: t.w, h: t.h });
 }
 Mod.Hooks.emit('sprite_tracks', live);

 // path 2: ws entities " only meaningful after a projection is known; here we
 // bound them to the tracker rects above when counts line up, otherwise skip.
 // (World->screen projection is pinned once the battle camera matrix is dumped.)
 }

 let hpTextCache = '';
 function drawBox(x, y, w, h, color, hp, name, dist) {
 octx.save();
 octx.strokeStyle = color;
 octx.lineWidth = 1.5;
 octx.strokeRect(x, y, w, h);
 if (C().esp.health && hp != null) {
 const bw = w, bh = 3;
 octx.fillStyle = 'rgba(0,0,0,0.6)';
 octx.fillRect(x, y - bh - 2, bw, bh);
 octx.fillStyle = hp > 0.5 ? '#4CE04C' : hp > 0.25 ? '#E0C24C' : '#E04C4C';
 octx.fillRect(x, y - bh - 2, bw * Math.max(0, Math.min(1, hp)), bh);
 }
 if (C().esp.name && name) {
 octx.font = '11px BaseFontMedium, monospace';
 octx.textAlign = 'center';
 octx.fillStyle = color;
 octx.fillText(name, x + w / 2, y - 6);
 }
 octx.restore();
 }

 function boot() {
 installCanvasHooks();
 mountOverlay();
 Mod.onFrame(render);
 Mod.Hooks.on('ws_frame', () => {}); // entities already in Mod.entities
 console.log('[mod] ESP layer up');
 }

 if (document.body) boot();
 else window.addEventListener('DOMContentLoaded', boot);
})();
