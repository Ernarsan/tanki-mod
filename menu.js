// JS / Tanki Online web mod
// menu.js " ClickGUI ported from the ImGui source: same tabs (Aimbot / Render /
// Misc / Config), checkbox / slider / note widgets with descriptions, draggable,
// accent theming. Binds straight into Mod.config and saves on change.
(function () {
 'use strict';
 const Mod = window.__tankiMod;
 if (!Mod || Mod._menuInstalled) return;
 Mod._menuInstalled = true;
 const cfg = Mod.config;

 function el(tag, cls, html) {
 const e = document.createElement(tag);
 if (cls) e.className = cls;
 if (html != null) e.innerHTML = html;
 return e;
 }

 const root = el('div', 'hidden');
 root.id = '__tankiMenu';
 root.style.setProperty('--tm-accent', cfg.accent || '#4B69FE');

 const tabsDef = [
 { id: 'aimbot', name: 'Aimbot' },
 { id: 'render', name: 'Render' },
 { id: 'misc', name: 'Misc' },
 { id: 'radar', name: 'Radar' },
 { id: 'config', name: 'Config' },
 ];

 // sidebar
 const sidebar = el('div', 'tm-sidebar');
 const brand = el('div', 'tm-brand', 'TANKI <span>MOD</span>');
 sidebar.appendChild(brand);
 tabsDef.forEach((t, i) => {
 const tab = el('div', 'tm-tab' + (i === 0 ? ' active' : ''), t.name);
 tab.dataset.tab = t.id;
 tab.addEventListener('click', () => select(t.id));
 sidebar.appendChild(tab);
 });

 const content = el('div', 'tm-content');
 const panels = {};
 tabsDef.forEach((t) => {
 const p = el('div', 'tm-panel' + (t.id === 'aimbot' ? ' active' : ''));
 p.dataset.panel = t.id;
 panels[t.id] = p;
 content.appendChild(p);
 });

 root.appendChild(sidebar);
 root.appendChild(content);

 function select(id) {
 sidebar.querySelectorAll('.tm-tab').forEach((x) => x.classList.toggle('active', x.dataset.tab === id));
 Object.entries(panels).forEach(([k, p]) => p.classList.toggle('active', k === id));
 }

 // --- widgets --------------------------------------------------------------
 function rowToggle(panel, label, desc, get, set) {
 const row = el('div', 'tm-row');
 const left = el('div');
 left.appendChild(el('div', 'tm-label', label));
 if (desc) left.appendChild(el('div', 'tm-desc', desc));
 const tg = el('div', 'tm-toggle' + (get() ? ' on' : ''));
 tg.addEventListener('click', () => {
 const v = !get(); set(v); tg.classList.toggle('on', v); Mod.saveConfig();
 });
 row.appendChild(left); row.appendChild(tg);
 panel.appendChild(row);
 }

 function rowSlider(panel, label, desc, min, max, step, get, set) {
 const row = el('div', 'tm-row');
 const left = el('div');
 left.appendChild(el('div', 'tm-label', label));
 if (desc) left.appendChild(el('div', 'tm-desc', desc));
 const wrap = el('div', 'tm-slider');
 const val = el('div', 'tm-val', String(get()));
 const inp = document.createElement('input');
 inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = get();
 inp.addEventListener('input', () => { const v = parseFloat(inp.value); set(v); val.textContent = String(v); Mod.saveConfig(); });
 wrap.appendChild(inp); wrap.appendChild(val);
 row.appendChild(left); row.appendChild(wrap);
 panel.appendChild(row);
 }

 function note(panel, text) { panel.appendChild(el('div', 'tm-note', text)); }

 // --- Aimbot ---------------------------------------------------------------
 (() => {
 const p = panels.aimbot;
 p.appendChild(el('div', 'tm-head', 'Aiming'));
 rowToggle(p, 'Aimbot', 'Snap aim toward the nearest tracked target', () => cfg.aim.enabled, (v) => { cfg.aim.enabled = v; Mod.Hooks.emit('aim_toggle', v); });
 rowSlider(p, 'Field of View', 'Max screen radius to acquire a target', 20, 400, 5, () => cfg.aim.fov, (v) => (cfg.aim.fov = v));
 rowSlider(p, 'Smooth', 'Higher = slower, less visible snap', 1, 20, 1, () => cfg.aim.smooth, (v) => (cfg.aim.smooth = v));
 note(p, 'Aimbot needs the battle canvas projection. Works once sprite tracks are live.');
 })();

 // --- Render / ESP ---------------------------------------------------------
 (() => {
 const p = panels.render;
 p.appendChild(el('div', 'tm-head', 'ESP'));
 rowToggle(p, 'ESP', 'Master switch for visual overlays', () => cfg.esp.enabled, (v) => (cfg.esp.enabled = v));
 rowToggle(p, 'Box', 'Draw a box around each tank', () => cfg.esp.box, (v) => (cfg.esp.box = v));
 rowToggle(p, 'Name', 'Show the player name above the box', () => cfg.esp.name, (v) => (cfg.esp.name = v));
 rowToggle(p, 'Health Bar', 'Show current HP fill', () => cfg.esp.health, (v) => (cfg.esp.health = v));
 rowToggle(p, 'Distance', 'Show distance to target', () => cfg.esp.distance, (v) => (cfg.esp.distance = v));
  rowSlider(p, 'Max Distance', 'Ignore tanks beyond this range', 50, 1000, 10, () => cfg.esp.max_distance, (v) => (cfg.esp.max_distance = v));
  p.appendChild(el('div', 'tm-head', 'View'));
  rowSlider(p, 'Zoom', 'Scale the battle canvas (FOV)', 1.0, 2.0, 0.05, () => cfg.visual.zoom, (v) => { cfg.visual.zoom = v; Mod.Hooks.emit('config_change'); });
  rowToggle(p, 'Fullbright', 'Brighten and boost contrast of the battlefield', () => cfg.visual.fullbright, (v) => (cfg.visual.fullbright = v));
  rowSlider(p, 'Brightness', 'Fullbright brightness', 0.8, 2.0, 0.05, () => cfg.visual.brightness, (v) => (cfg.visual.brightness = v));
  rowSlider(p, 'Contrast', 'Fullbright contrast', 0.8, 2.0, 0.05, () => cfg.visual.contrast, (v) => (cfg.visual.contrast = v));
  rowToggle(p, 'Night Vision', 'Green-shift filter over the scene', () => cfg.visual.night_vision, (v) => (cfg.visual.night_vision = v));
  rowToggle(p, 'Thermal', 'Inverted heat-like filter', () => cfg.visual.thermal, (v) => (cfg.visual.thermal = v));
  p.appendChild(el('div', 'tm-head', 'Crosshair'));
  rowToggle(p, 'Crosshair', 'Draw a custom crosshair at screen centre', () => cfg.visual.crosshair, (v) => (cfg.visual.crosshair = v));
  note(p, 'Fullbright / zoom / filters hook the canvas CSS - client view only.');
  })();

  // --- Radar ----------------------------------------------------------------
  (() => {
  const p = panels.radar;
  p.appendChild(el('div', 'tm-head', 'Mini-map'));
  rowToggle(p, 'Radar', 'Top-down dots of tracked tanks around you', () => cfg.radar.enabled, (v) => (cfg.radar.enabled = v));
  note(p, 'Dots are positions decoded from websocket traffic. Identity (team) appears once the protocol is mapped.');
  })();

  // --- Misc -----------------------------------------------------------------
  (() => {
  const p = panels.misc;
  p.appendChild(el('div', 'tm-head', 'HUD'));
  rowToggle(p, 'HUD', 'On-screen stats panel', () => cfg.hud.enabled, (v) => (cfg.hud.enabled = v));
  rowToggle(p, 'FPS', 'Frames per second', () => cfg.hud.fps, (v) => (cfg.hud.fps = v));
  rowToggle(p, 'Ping', 'Network latency proxy', () => cfg.hud.ping, (v) => (cfg.hud.ping = v));
  rowToggle(p, 'Coordinates', 'Local X / Y', () => cfg.hud.coords, (v) => (cfg.hud.coords = v));
  rowToggle(p, 'Speed', 'Movement speed', () => cfg.hud.speed, (v) => (cfg.hud.speed = v));
  rowToggle(p, 'Timer', 'Battle elapsed time', () => cfg.hud.timer, (v) => (cfg.hud.timer = v));
  p.appendChild(el('div', 'tm-head', 'Lobby'));
  rowToggle(p, 'Auto Battle', 'Auto-click the play / ready buttons when idle', () => cfg.lobby.auto_battle, (v) => (cfg.lobby.auto_battle = v));
  rowToggle(p, 'Chat Macros', 'Hotkeys 1/2/3 send quick phrases', () => cfg.lobby.macro_chat, (v) => (cfg.lobby.macro_chat = v));
  p.appendChild(el('div', 'tm-head', 'Diagnostics'));
  rowToggle(p, 'WS Debug', 'Log decoded websocket frames to console', () => cfg.ws.debug, (v) => (cfg.ws.debug = v));
  const irow = el('div', 'tm-row');
  irow.appendChild(el('div', 'tm-label', 'Inspect'));
  const ibtn = el('div', 'tm-toggle');
  ibtn.style.cssText = 'background:#2a3a5a;border-radius:8px;width:auto;padding:4px 12px;height:auto;font-size:11px;';
  ibtn.textContent = 'RUN';
  ibtn.onclick = () => { const r = Mod.inspect && Mod.inspect(); if (r) { const n = document.createElement('div'); n.className = 'tm-note'; n.textContent = 'Canvases: ' + r.canvases.map(c => c.ctx + ' ' + c.cssW + 'x' + c.cssH + (c.visible?'':'(hidden)')).join(', ') + '\nWS ents: ' + r.entities + (r.entitySample[0] ? '\nsample: ' + JSON.stringify(r.entitySample[0]) : '\n(no positions decoded yet)'); panels.misc.appendChild(n); } };
  irow.appendChild(ibtn);
  p.appendChild(irow);
  note(p, 'Inspect: prints canvas types (2d/webgl) + WS entity count to console and here.');
  note(p, 'Damage / Godmode are server-authoritative in Tanki. A client cannot raise its own damage or HP without a server flaw " no client patch ships that.');
  })();

 // --- Config ---------------------------------------------------------------
 (() => {
 const p = panels.config;
 p.appendChild(el('div', 'tm-head', 'Theme'));
 const row = el('div', 'tm-row');
 const left = el('div');
 left.appendChild(el('div', 'tm-label', 'Accent'));
 const inp = document.createElement('input');
 inp.type = 'color'; inp.value = cfg.accent || '#4B69FE';
 inp.addEventListener('input', () => {
 cfg.accent = inp.value; root.style.setProperty('--tm-accent', inp.value); Mod.saveConfig();
 });
 row.appendChild(left); row.appendChild(inp);
 p.appendChild(row);

 const reset = el('div', 'tm-row');
 reset.appendChild(el('div', 'tm-label', 'Reset Config'));
 const btn = el('div', 'tm-toggle');
 btn.style.cssText = 'background:#5a2a2a;border-radius:8px;width:auto;padding:4px 12px;height:auto;font-size:11px;';
 btn.textContent = 'RESET';
 btn.onclick = () => { localStorage.removeItem('tankimod.config.v1'); location.reload(); };
 reset.appendChild(btn);
 p.appendChild(reset);
 })();

 // --- open/close + drag ----------------------------------------------------
 let open = !!cfg.menu_open;
 root.classList.toggle('hidden', !open);

 function setOpen(v) {
 open = v; cfg.menu_open = v; root.classList.toggle('hidden', !v); Mod.saveConfig();
 }
 Mod.setMenu = setOpen;

 // drag by sidebar
 let drag = null;
 sidebar.addEventListener('pointerdown', (e) => {
 if (e.target.classList.contains('tm-tab')) return;
 const r = root.getBoundingClientRect();
 drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
 sidebar.setPointerCapture(e.pointerId);
 });
 sidebar.addEventListener('pointermove', (e) => {
 if (!drag) return;
 const x = Math.max(0, Math.min(window.innerWidth - 560, e.clientX - drag.dx));
 const y = Math.max(0, Math.min(window.innerHeight - 360, e.clientY - drag.dy));
 root.style.left = x + 'px'; root.style.top = y + 'px';
 });
 sidebar.addEventListener('pointerup', () => { drag = null; });

 if (cfg.menu_pos) { root.style.left = cfg.menu_pos.x + 'px'; root.style.top = cfg.menu_pos.y + 'px'; }

 // self-inject at DOM ready
 function mount() { document.body.appendChild(root); }
 if (document.body) mount(); else window.addEventListener('DOMContentLoaded', mount);

 // keyboard toggle (desktop testing) + a tiny floating button (mobile)
 window.addEventListener('keydown', (e) => { if (e.key === 'Insert' || e.key === 'F8') setOpen(!open); });

 console.log('[mod] menu up');
})();
