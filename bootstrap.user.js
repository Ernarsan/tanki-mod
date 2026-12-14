// ==UserScript==
// @name Tanki Online " Toker Mod (desktop test)
// @namespace toker.bench
// @version 1.0.0
// @description Menu + ESP + aim for tankionline.com/play " desktop harness
// @match https://tankionline.com/play/*
// @match https://*.tankionline.com/play/*
// @run-at document-end
// @grant none
// ==/UserScript==
// Desktop harness: bundles core/ws/esp/aim/menu/loader inline so it runs in a
// plain browser via Tampermonkey/Violentmonkey for testing before the WKWebView
// build. The iOS build injects the same files as a WKUserScript instead.
(function () {
 'use strict';
 const FILES = ['core', 'ws', 'esp', 'aim', 'menu', 'loader'];
 let idx = 0;
 function next() {
 if (idx >= FILES.length) return;
 const name = FILES[idx++];
 const s = document.createElement('script');
 s.src = `https://localhost.invalid/tanki_mod/${name}.js`; // @FILL: host or inline
 s.onload = next; s.onerror = next;
 document.head.appendChild(s);
 }
 next();
})();
