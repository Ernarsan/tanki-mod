// JS / Tanki Online web mod
// hud.js - on-screen diagnostics: FPS, ping (WS timing), coordinates + speed from
// the local entity, battle timer. Pure DOM overlay, always safe.
(function () {
  'use strict';
  const Mod = window.__tankiMod;
  if (!Mod || Mod._hudInstalled) return;
  Mod._hudInstalled = true;

  const cfg = Mod.config.hud;

  const box = document.createElement('div');
  box.id = '__tankiHud';
  box.style.cssText = [
    'position:fixed', 'left:calc(12px + env(safe-area-inset-left))',
    'top:calc(12px + env(safe-area-inset-top))',
    'z-index:2147483600',
    'font:600 12px/1.45 BaseFontMedium,Rubik,monospace', 'color:#d6e4ff',
    'text-shadow:0 1px 2px rgba(0,0,0,.9)', 'pointer-events:none',
    'white-space:pre', 'letter-spacing:.2px',
  ].join(';');

  let fps = 0, frameAcc = 0, fpsAcc = 0;
  let ping = 0;
  let coordX = 0, coordY = 0, speed = 0;
  let battleStart = 0, battleElapsed = 0;

  // FPS + timer on the shared clock
  let lastT = 0;
  Mod.onFrame((t) => {
    if (lastT) frameAcc += t - lastT;
    lastT = t;
    fpsAcc++;
    if (frameAcc >= 500) {
      fps = Math.round((fpsAcc * 1000) / frameAcc);
      frameAcc = 0; fpsAcc = 0;
    }
    if (cfg.enabled && cfg.timer && battleStart) battleElapsed = (performance.now() - battleStart) / 1000;
    render();
  });

  // local entity from WS traffic (closest to origin / freshest) gives coords/speed
  let lastPos = null, lastPosT = 0;
  Mod.Hooks.on('ws_frame', () => {
    const ents = Mod.entities && window.__tankiMod.entities;
    if (!ents || !ents.size) return;
    // pick the freshest entity as a stand-in for the local tank
    let best = null;
    for (const e of ents.values()) if (!best || e.t > best.t) best = e;
    if (!best) return;
    if (lastPos && lastPosT) {
      const dt = (best.t - lastPosT) / 1000;
      if (dt > 0.01) speed = Math.hypot(best.x - lastPos.x, best.y - lastPos.y) / dt;
    }
    lastPos = { x: best.x, y: best.y }; lastPosT = best.t;
    coordX = best.x; coordY = best.y;
    if (!battleStart) battleStart = performance.now();
  });

  // ping: measure round trip of our own timestamped no-op is unreliable; instead
  // report the gap between consecutive WS frames as a proxy when moving.
  Mod.Hooks.on('ws_frame', () => {});
  setInterval(() => {
    if (!lastPosT) return;
    ping = Math.min(999, Math.round(performance.now() - lastPosT));
  }, 500);

  function fmtTime(s) {
    s = Math.max(0, Math.floor(s));
    const m = Math.floor(s / 60), ss = s % 60;
    return `${m}:${String(ss).padStart(2, '0')}`;
  }

  function render() {
    if (!cfg.enabled) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    const lines = [];
    if (cfg.fps) lines.push(`FPS  ${fps}`);
    if (cfg.ping) lines.push(`PING ${ping} ms`);
    if (cfg.coords) lines.push(`X    ${coordX.toFixed(1)}`);
    if (cfg.coords) lines.push(`Y    ${coordY.toFixed(1)}`);
    if (cfg.speed) lines.push(`SPD  ${speed.toFixed(1)}`);
    if (cfg.timer && battleStart) lines.push(`TIME ${fmtTime(battleElapsed)}`);
    box.textContent = lines.join('\n');
  }

  function mount() { document.body.appendChild(box); }
  if (document.body) mount(); else window.addEventListener('DOMContentLoaded', mount);

  console.log('[mod] HUD up');
})();
