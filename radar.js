// JS / Tanki Online web mod
// radar.js - top-down mini-map drawn from ws.js entity positions. The radar maps
// the relative X/Y plane around the freshest entity (local tank proxy) to a small
// circle in the corner. Entity identities are heuristic until the protocol is
// mapped, so dots show presence/position, not team.
(function () {
  'use strict';
  const Mod = window.__tankiMod;
  if (!Mod || Mod._radarInstalled) return;
  Mod._radarInstalled = true;

  const SIZE = 168, RANGE = 300; // world units shown edge-to-edge
  // shrink on short (landscape phone) screens
  const disp = Math.min(SIZE, Math.max(110, Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.42)));
  const cv = document.createElement('canvas');
  cv.id = '__tankiRadar';
  cv.width = SIZE; cv.height = SIZE;
  cv.style.cssText = [
    'position:fixed', 'right:calc(10px + env(safe-area-inset-right))',
    'bottom:calc(10px + env(safe-area-inset-bottom))', 'width:' + disp + 'px',
    'height:' + disp + 'px', 'z-index:2147483600', 'pointer-events:none',
    'border-radius:50%', 'background:rgba(6,14,22,.78)',
    'box-shadow:0 0 0 1px rgba(90,150,255,.35),0 8px 24px rgba(0,0,0,.5)',
    'display:none',
  ].join(';');
  const ctx = cv.getContext('2d');

  function render() {
    const cfg = Mod.config.radar;
    cv.style.display = cfg.enabled ? 'block' : 'none';
    if (!cfg.enabled) return;

    ctx.clearRect(0, 0, SIZE, SIZE);
    const cx = SIZE / 2, cy = SIZE / 2, R = SIZE / 2 - 4;

    // rings
    ctx.strokeStyle = 'rgba(90,150,255,.25)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(cx, cy, (R * i) / 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();

    const ents = Mod.entities;
    if (!ents || !ents.size) return;
    // local proxy = freshest
    let local = null;
    for (const e of ents.values()) if (!local || e.t > local.t) local = e;
    if (!local) return;

    const scale = R / RANGE;
    for (const e of ents.values()) {
      if (e === local) continue;
      if (performance.now() - e.t > 3000) continue;
      const dx = (e.x - local.x) * scale;
      const dz = (e.z - local.z) * scale;
      const px = cx + dx, py = cy + dz;
      if (Math.hypot(dx, dz) > R) continue;
      ctx.fillStyle = cfg.color || '#ff4d4d';
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    }
    // local marker
    ctx.fillStyle = '#4CE04C';
    ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
    // facing tick (forward up)
    ctx.strokeStyle = '#4CE04C'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 9); ctx.stroke();
  }

  let idx = 0;
  Mod.onFrame(() => { if ((idx++ & 1) === 0) render(); }); // ~30fps

  function mount() { document.body.appendChild(cv); }
  if (document.body) mount(); else window.addEventListener('DOMContentLoaded', mount);

  console.log('[mod] radar up');
})();
