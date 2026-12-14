// JS / Tanki Online web mod
// aim.js " magnetic assist toward the nearest tracked sprite rect, applied to
// pointer moves over the battle canvas. Reads tracks published by esp.js through
// a shared registry. This is aim-assist, not a server cheat; the server still
// decides hits.
(function () {
 'use strict';
 const Mod = window.__tankiMod;
 if (!Mod || Mod._aimInstalled) return;
 Mod._aimInstalled = true;

 const target = { x: 0, y: 0, valid: false };

 // esp.js exposes the tracked rects on Mod.spriteTracks (added below if absent)
 Mod.Hooks.on('sprite_tracks', (list) => {
 const cfg = Mod.config.aim;
 if (!cfg.enabled || !list || !list.length) { target.valid = false; return; }
 const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
 let best = null, bestD = Infinity;
 for (const t of list) {
 const px = t.x + t.w / 2, py = t.y + t.h / 2;
 const d = Math.hypot(px - cx, py - cy);
 if (d < bestD && d < cfg.fov) { bestD = d; best = { x: px, y: py }; }
 }
 if (best) { target.x = best.x; target.y = best.y; target.valid = true; }
 else target.valid = false;
 });

 // Smooth crosshair pull: listen on the battle canvas. We only nudge, we don't
 // teleport pointer " a real snap would break touch controls.
 let curX = 0, curY = 0;
 Mod.onFrame(() => {
 const cfg = Mod.config.aim;
 if (!cfg.enabled || !target.valid) return;
 const s = Math.max(1, cfg.smooth);
 curX += (target.x - curX) / s;
 curY += (target.y - curY) / s;
 Mod.aimPoint = { x: curX, y: curY };
 Mod.Hooks.emit('aim_point', Mod.aimPoint);
 });

 console.log('[mod] aim up');
})();
