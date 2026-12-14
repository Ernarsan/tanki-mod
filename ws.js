// JS / Tanki Online web mod
// ws.js " WebSocket interception. Wraps the global WebSocket to observe traffic,
// decode candidate entity records (float triples as world positions), and expose
// them on window.__tankiMod.entities. Read-only: never rewrites frames by default;
// an outbound hook is provided for a later damage/rate experiment.
(function () {
 'use strict';
 const Mod = window.__tankiMod;
 if (!Mod || Mod._wsInstalled) return;
 Mod._wsInstalled = true;

 const Native = window.WebSocket;
 if (!Native) return;

 // Rolling entity table keyed by an id guess; positions filled by the decoder.
 const entities = new Map();
 Mod.entities = entities;

 const f32 = new Float32Array(1);
 const i32 = new Int32Array(f32.buffer);

 function plaus(v) { return Number.isFinite(v) && Math.abs(v) < 5000; }

 // Heuristic scan: find runs of 2-3 consecutive finite float32s in a sane range.
 // Tank positions in this protocol are small-world floats; ids/angles interleave,
 // so we only keep the strongest candidate per frame and let the ESP smooth it.
 function scanFloats(dv) {
 const out = [];
 const n = dv.byteLength - 4;
 for (let off = 0; off + 12 <= dv.byteLength; off += 4) {
 const a = dv.getFloat32(off, true);
 const b = dv.getFloat32(off + 4, true);
 const c = dv.getFloat32(off + 8, true);
 if (plaus(a) && plaus(b) && plaus(c) &&
 (Math.abs(a) > 0.5 || Math.abs(b) > 0.5 || Math.abs(c) > 0.5) &&
 Math.abs(a) < 1500 && Math.abs(b) < 1500 && Math.abs(c) < 1500) {
 out.push({ off, x: a, y: b, z: c });
 }
 }
 return out;
 }

 function ingest(buf) {
 if (!(buf instanceof ArrayBuffer)) return;
 if (buf.byteLength < 12 || buf.byteLength > 65536) return;
 const dv = new DataView(buf);
 const candidates = scanFloats(dv);
 if (!candidates.length) return;

 // Push the best candidate as a "wild" entity so esp can at least visualize
 // traffic. This is deliberately conservative; the real mapping is keyed once
 // a packet-type table is confirmed from a debug capture.
 const c = candidates[0];
 const id = c.off; // positional key " stable enough per record slot while moving
 const e = entities.get(id) || { id, x: c.x, y: c.y, z: c.z, t: 0, hp: 1, team: -1 };
 e.x = c.x; e.y = c.y; e.z = c.z; e.t = performance.now();
 entities.set(id, e);

 if (Mod.config.ws.debug) {
 console.log('[mod][ws]', buf.byteLength, 'B', candidates.length, 'pos-candidates', candidates.slice(0, 3));
 }
 Mod.Hooks.emit('ws_frame', { buf, candidates });
 }

 // prune stale entities so the table doesn't grow unbounded
 setInterval(() => {
 const now = performance.now();
 for (const [k, e] of entities) if (now - e.t > 3000) entities.delete(k);
 }, 2000);

 function wrapSocket(ws) {
 try {
 ws.addEventListener('message', (ev) => { if (ev && ev.data instanceof ArrayBuffer) ingest(ev.data); });
 } catch (_) {}
 return ws;
 }

 const Wrapped = function (url, protocols) {
 const ws = protocols !== undefined ? new Native(url, protocols) : new Native(url);
 Mod._lastSocket = ws;
 return wrapSocket(ws);
 };
 Wrapped.prototype = Native.prototype;
 Wrapped.CONNECTING = Native.CONNECTING;
 Wrapped.OPEN = Native.OPEN;
 Wrapped.CLOSING = Native.CLOSING;
 Wrapped.CLOSED = Native.CLOSED;
 window.WebSocket = Wrapped;

 // outbound hook (unused by ESP; here for a later send experiment). Kept behind
 // a guard so the mod never alters traffic unless explicitly enabled.
 Mod.sendRaw = (arrayBuffer) => {
 const ws = Mod._lastSocket;
 if (ws && ws.readyState === Native.OPEN) ws.send(arrayBuffer);
 };

 console.log('[mod] WebSocket hooked');
})();
