// JS / Tanki Online web mod
// visual.js - client view controls: canvas zoom/FOV scale, fullbright + color
// filters (night vision, thermal, contrast) via CSS filter, custom crosshair and
// a hitmarker flash. All overlay/CSS only; never touches game state.
(function () {
  'use strict';
  const Mod = window.__tankiMod;
  if (!Mod || Mod._visualInstalled) return;
  Mod._visualInstalled = true;
  const cfg = Mod.config.visual;

  // --- filter layer on the battle canvas -----------------------------------
  let filterStyle = null;
  function applyFilter() {
    const f = [];
    if (cfg.fullbright) {
      f.push(`brightness(${cfg.brightness.toFixed(2)})`);
      f.push(`contrast(${cfg.contrast.toFixed(2)})`);
      f.push(`saturate(${cfg.saturate.toFixed(2)})`);
    }
    if (cfg.night_vision) f.push('hue-rotate(90deg) saturate(2.2) brightness(1.4)');
    if (cfg.thermal) f.push('invert(1) hue-rotate(180deg) saturate(3) contrast(1.4)');
    const filter = f.length ? f.join(' ') : 'none';
    // apply to every large canvas (the battle render target)
    document.querySelectorAll('canvas').forEach((cv) => {
      if (cv.id === '__tankiOverlay' || cv.id === '__tankiRadar') return;
      if (cv.width < 200 || cv.height < 200) return;
      cv.style.filter = filter;
    });
  }

  // zoom: scale the battle canvas about center via CSS transform
  function applyZoom() {
    const z = cfg.zoom || 1.0;
    document.querySelectorAll('canvas').forEach((cv) => {
      if (cv.id === '__tankiOverlay' || cv.id === '__tankiRadar') return;
      if (cv.width < 200 || cv.height < 200) return;
      cv.style.transformOrigin = '50% 50%';
      cv.style.transform = z !== 1.0 ? `scale(${z})` : 'none';
    });
  }

  // --- crosshair + hitmarker ------------------------------------------------
  const cross = document.createElement('div');
  cross.id = '__tankiCross';
  cross.style.cssText = [
    'position:fixed', 'left:50%', 'top:50%', 'transform:translate(-50%,-50%)',
    'width:22px', 'height:22px', 'pointer-events:none', 'z-index:2147483600',
    'display:none',
  ].join(';');
  cross.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 22 22">' +
    `<path d="M11 2 V7 M11 15 V20 M2 11 H7 M15 11 H20" stroke="${cfg.cross_color || '#00ff88'}" stroke-width="1.6" fill="none"/>` +
    '<circle cx="11" cy="11" r="1.4" fill="' + (cfg.cross_color || '#00ff88') + '"/></svg>';
  let hitT = 0;
  const hit = document.createElement('div');
  hit.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;z-index:2147483600;font:700 20px BaseFontBold,sans-serif;color:#ff4d4d;opacity:0;transition:opacity .08s;text-shadow:0 0 6px #000;';
  hit.textContent = 'X';

  function drawCross() {
    cross.style.display = cfg.crosshair ? 'block' : 'none';
    const c = cfg.cross_color || '#00ff88';
    cross.querySelector('path').setAttribute('stroke', c);
    cross.querySelector('circle').setAttribute('fill', c);
  }

  // expose a hitmarker trigger other modules (aim) can call
  Mod.hitmarker = () => { hit.style.opacity = '1'; hitT = performance.now(); };

  Mod.onFrame((t) => {
    if (hitT && t - hitT > 120) { hit.style.opacity = '0'; hitT = 0; }
  });

  function mount() {
    document.body.appendChild(cross);
    document.body.appendChild(hit);
    drawCross();
    applyFilter();
    applyZoom();
  }

  // re-apply filter/zoom when canvases appear or config changes
  Mod.Hooks.on('config_change', () => { applyFilter(); applyZoom(); drawCross(); });
  setInterval(() => { applyFilter(); applyZoom(); }, 1500);

  if (document.body) mount(); else window.addEventListener('DOMContentLoaded', mount);

  console.log('[mod] visual up');
})();
