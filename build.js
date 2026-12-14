// JS argv " run: node build.js ' writes dist/tanki_mod.user.js and dist/inject.txt
// Concatenates the mod stack into one userscript and one WKUserScript payload.
const fs = require('fs');
const path = require('path');

const order = ['core', 'ws', 'esp', 'aim', 'hud', 'visual', 'radar', 'lobby', 'inspect', 'menu', 'loader'];
const dir = __dirname;
const parts = order.map((n) => fs.readFileSync(path.join(dir, n + '.js'), 'utf8'));
const css = fs.readFileSync(path.join(dir, 'menu.css'), 'utf8');

const cssInject = `(function(){const s=document.createElement('style');s.textContent=${JSON.stringify(css)};(document.head||document.documentElement).appendChild(s);})();\n`;
const body = cssInject + parts.join('\n;\n');

const userscript =
`// ==UserScript==
// @name Tanki Online " Toker Mod
// @namespace toker.bench
// @version 1.0.0
// @description Menu + ESP + aim for tankionline.com/play
// @match https://tankionline.com/play/*
// @match https://*.tankionline.com/play/*
// @run-at document-idle
// @grant none
// ==/UserScript==
(function(){
'use strict';
${body}
})();
`;

fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
fs.writeFileSync(path.join(dir, 'dist', 'tanki_mod.user.js'), userscript);
fs.writeFileSync(path.join(dir, 'dist', 'inject.txt'), body);

// Frida runtime injector for a jailbroken device. Embeds the payload as a real
// JS string literal via JSON.stringify so the file is always valid.
const fridaTpl = `// Frida / jailbroken iOS / Tanki Online
// Injects the mod into the live WKWebView via evaluateJavaScript, or scripts
// WKUserContentController to persist across reloads.
// Usage: frida -U -f com.tankionline.mobile.production -l dist/frida_inject.js
'use strict';
const PAYLOAD = ${JSON.stringify(body)};
if (ObjC.available) {
 const WKWebView = ObjC.classes.WKWebView;
 const NSString = ObjC.classes.NSString;
 const hook = () => {
 try {
 const wvs = ObjC.chooseSync(WKWebView);
 wvs.forEach((wv) => {
 const s = NSString.stringWithString_(PAYLOAD);
 wv.evaluateJavaScript_completionHandler_(s, new ObjC.Block({ retType: 'void', argTypes: ['object'], implementation: () => {} }));
 console.log('[frida] injected into WKWebView');
 });
 } catch (e) { console.log('[frida] ' + e); }
 };
 setInterval(hook, 800);
}
`;
fs.writeFileSync(path.join(dir, 'dist', 'frida_inject.js'), fridaTpl);

console.log('built dist/tanki_mod.user.js (' + userscript.length + ' bytes), dist/inject.txt (' + body.length + ' bytes), dist/frida_inject.js');
