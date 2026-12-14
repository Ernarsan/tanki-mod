// JS / WKWebView / Tanki Online (tankionline.com/play) web mod
// core.js " module bus, config, lifecycle. Loaded first by the userscript.
// Nothing here touches the game until the battle canvas exists.
(function () {
 'use strict';
 if (window.__tankiMod) return;

 const CFG_KEY = 'tankimod.config.v1';
 const defaultConfig = {
 menu_open: false,
 menu_pos: { x: 24, y: 90 },
 accent: '#4B69FE',
 esp: {
 enabled: false,
 box: true, name: true, health: true, distance: true, team_check: true,
 max_distance: 300,
 color_enemy: '#FF4D4D', color_team: '#4B69FE',
 },
 aim: { enabled: false, fov: 120, smooth: 4, auto_fire: false },
 hud: {
  enabled: true, fps: true, ping: true, coords: true, speed: true, timer: true,
 },
 visual: {
  zoom: 1.0, fullbright: false, brightness: 1.15, contrast: 1.05, saturate: 1.15,
  night_vision: false, thermal: false, crosshair: true, cross_color: '#00ff88',
 },
 radar: { enabled: false, color: '#ff4d4d' },
 lobby: { auto_battle: false, macro_chat: false, macros: { '1': 'gg', '2': 'wp', '3': 'wait' } },
 ws: { debug: false },
 };

 function deepMerge(base, over) {
 if (!over || typeof over !== 'object') return base;
 for (const k of Object.keys(over)) {
 if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object') {
 deepMerge(base[k], over[k]);
 } else {
 base[k] = over[k];
 }
 }
 return base;
 }

 let config = JSON.parse(JSON.stringify(defaultConfig));
 try {
 const saved = localStorage.getItem(CFG_KEY);
 if (saved) config = deepMerge(config, JSON.parse(saved));
 } catch (_) {}

 const Hooks = {
 // name -> [fn]
 _map: {},
 on(name, fn) { (this._map[name] ||= []).push(fn); },
 emit(name, ...args) { (this._map[name] || []).forEach((f) => { try { f(...args); } catch (e) { console.warn('[mod] hook', name, e); } }); },
 };

 const Mod = {
 version: '1.0.0',
 config,
 Hooks,
 saveConfig() {
  try { localStorage.setItem(CFG_KEY, JSON.stringify(this.config)); } catch (_) {}
  this.Hooks.emit('config_change', this.config);
 },
 // shared frame clock " one rAF loop the whole mod rides on
 _frameCbs: [],
 onFrame(fn) { this._frameCbs.push(fn); },
 _tick() {
 const t = performance.now();
 for (const f of this._frameCbs) { try { f(t); } catch (e) { console.warn('[mod] frame', e); } }
 requestAnimationFrame(() => this._tick());
 },
 start() {
 requestAnimationFrame(() => this._tick());
 Hooks.emit('ready', this);
 console.log('[mod] Tanki mod', this.version, 'ready');
 },
 };

 window.__tankiMod = Mod;
})();
