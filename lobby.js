// JS / Tanki Online web mod
// lobby.js - DOM helpers for out-of-battle QoL: auto-enter-battle (click the play
// button when idle), and a hotkey macro panel. Pure clicks/timers on the page's
// own buttons; nothing here talks to the server beyond what the UI already does.
(function () {
  'use strict';
  const Mod = window.__tankiMod;
  if (!Mod || Mod._lobbyInstalled) return;
  Mod._lobbyInstalled = true;
  const cfg = Mod.config.lobby;

  function visible(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  }

  // Text matchers kept ASCII (English + romanized). Extend per-locale as needed.
  function findByText(re) {
    const nodes = document.querySelectorAll('button, [role="button"], a, div');
    for (const n of nodes) {
      if (!visible(n)) continue;
      const t = (n.innerText || n.textContent || '').trim();
      if (t && t.length < 40 && re.test(t)) return n;
    }
    return null;
  }

  // auto battle: when enabled, periodically look for a play/battle/ready CTA
  let lastAuto = 0;
  Mod.onFrame((t) => {
    if (!cfg.auto_battle) return;
    if (t - lastAuto < 2500) return;
    lastAuto = t;
    const btn = findByText(/^(play|battle|to battle|fight|ready|enter)$/i);
    if (btn) { btn.click(); console.log('[mod][lobby] auto battle click'); }
    const ready = findByText(/^(ready|confirm|ok|start)$/i);
    if (ready) ready.click();
  });

  // macro hotkeys: number keys fire configured chat/quick phrases if the chat
  // input is present. Disabled unless macro_chat is on.
  function typeChat(text) {
    const inp = document.querySelector('input[type="text"], textarea, [contenteditable="true"]');
    if (!inp) return false;
    inp.focus();
    if (inp.isContentEditable) { document.execCommand('insertText', false, text); }
    else { inp.value = text; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    const form = inp.closest('form');
    if (form) {
      const send = form.querySelector('button[type="submit"]') || findByText(/^(send)$/i);
      if (send) send.click(); else inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
    }
    return true;
  }

  window.addEventListener('keydown', (e) => {
    if (!cfg.macro_chat) return;
    if (document.activeElement && /input|textarea/i.test(document.activeElement.tagName)) return;
    const map = cfg.macros || {};
    if (map[e.key]) { if (typeChat(map[e.key])) e.preventDefault(); }
  });

  console.log('[mod] lobby up');
})();
