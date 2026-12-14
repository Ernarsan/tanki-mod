// JS / Tanki Online web mod
// loader.js " runs the mod stack in order, then drops a floating toggle button
// (mobile needs a tap target; Insert/F8 works on desktop). Auto-runs once.
(function () {
 'use strict';
 const Mod = window.__tankiMod;
 if (!Mod || Mod._loaderDone) return;
 Mod._loaderDone = true;

 // floating button
 function button() {
 const b = document.createElement('div');
 b.id = '__tankiBtn';
 b.textContent = 'TM';
    b.style.cssText = [
      'position:fixed', 'right:calc(14px + env(safe-area-inset-right))',
      'top:calc(14px + env(safe-area-inset-top))', 'width:44px', 'height:44px',
      'border-radius:50%', 'background:var(--tm-accent,#4B69FE)', 'color:#fff',
      'display:flex', 'align-items:center', 'justify-content:center',
      'font:700 13px BaseFontBold,Rubik,sans-serif', 'z-index:2147483647',
      'pointer-events:auto', 'box-shadow:0 8px 24px rgba(0,0,0,.5)',
      'cursor:pointer', 'user-select:none', '-webkit-tap-highlight-color:transparent',
    ].join(';');
 const acc = Mod.config.accent || '#4B69FE';
 b.style.background = acc;
 b.addEventListener('click', () => Mod.setMenu && Mod.setMenu(!Mod.config.menu_open));
 document.body.appendChild(b);
 }

 Mod.start();
 if (document.body) button();
 else window.addEventListener('DOMContentLoaded', button);

 console.log('[mod] loader done');
})();
