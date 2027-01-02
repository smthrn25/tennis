// The figures again, simpler, for whoever is small in the picture (v137). A player has 34 000 triangles and is drawn three times: in the picture, in the shadow and in the mirror of the floor. That
// is right for a face that fills the screen; on the other side of the net a whole player is a hundred points high, and dozens of triangles share one point. So every mesh gets five more lists of
// triangles over the same points, in which nothing has moved by more than 0.6, 1.2, 2.5, 5 and 8 millimetres, and each time it is drawn the simplest one is taken that is not off by more than a
// fifth of a point there. Close up it is always the whole figure. The lists are worked out while the game goes on (js/lodwork.js); until they are there, or if the phone cannot do it, everything is as before.
const E = [0.0006, 0.0012, 0.0025, 0.005, 0.008], ROOM = 1.8;
export const LOD = { on: true, tol: 0.2, all: 0, done: 0, full: false, err: '', pick: null };      // tol: how far off it may be, in points of the picture that is being drawn
const jobs = new Map(); let W = null, id = 0, T = null;
const q = []; function send() {
  T = null; const g = q.shift(); if (!g) return; if (!LOD.on) { q.length = 0; return; }
  if (!W) { try { W = new Worker(new URL('./lodwork.js?v=139', import.meta.url), { type: 'module' }); } catch (e) { LOD.on = false; LOD.err = 'no worker'; return; } W.onerror = e => { LOD.on = false; LOD.err = String(e && e.message || 'worker'); }; W.onmessage = e => take(e.data); }
  const at = {}, bufs = new Map(); for (const k of ['position', 'normal', 'color', 'uv', 'skinIndex', 'skinWeight']) { const a = g.g.attributes[k]; if (!a || (k === 'color' && a.itemSize < 3)) continue; const src = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (!bufs.has(src)) bufs.set(src, src.slice()); at[k] = { b: bufs.get(src), s: a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, o: a.isInterleavedBufferAttribute ? a.offset : 0, n: a.normalized ? (src instanceof Int8Array ? 127 : src instanceof Uint8Array ? 255 : src instanceof Int16Array ? 32767 : src instanceof Uint16Array ? 65535 : 0) : 0 }; }
  const i = ++id, u = g.g.userData.lod; jobs.set(i, g.g); W.postMessage({ id: i, n: g.g.attributes.position.count, at, rest: g.rest, idx: Uint32Array.from(g.g.index.array.subarray(0, u.len[0])), E }, [...bufs.values()].map(b => b.buffer));
  if (q.length) T = setTimeout(send, 60);
}
// the lists lie behind the whole figure in the same buffer, where room was kept for them
function take({ id, L, err }) {
  const g = jobs.get(id); jobs.delete(id); if (!g || err) { if (err) LOD.err = err; return; } const u = g.userData.lod, ix = g.index, A = ix.array; let o = u.len[0], last = o; const from = o;
  L.forEach((l, k) => { if (!l.length || l.length > last * 0.85 || o + l.length > A.length) return; A.set(l, o); u.at.push(o); u.len.push(l.length); u.e.push(E[k]); last = l.length; o += l.length; });
  if (o > from) { ix.addUpdateRange(from, o - from); ix.needsUpdate = true; } LOD.done++;
}
// g: a mesh that is often far away; sk: its skeleton, if it has one; f: how much more exact it has to be than others (skin that lies close under cloth would come through it)
export function simpler(g, sk, f = 1) {
  if (!LOD.on || !g || !g.index || g.userData.lod || g.index.count < 900 || typeof Worker === 'undefined') return g; const ix = g.index, n = ix.count, a = new ix.array.constructor(Math.ceil(n * (1 + ROOM) / 3) * 3); a.set(ix.array.subarray(0, n));
  const B = ix.constructor; g.setIndex(new B(a, 1)); g.setDrawRange(0, n); g.userData.lod = { at: [0], len: [n], e: [0], f }; LOD.all++;
  let rest = null; if (sk) { rest = new Float32Array(sk.boneInverses.length * 3); sk.boneInverses.forEach((m, i) => { const e = m.clone().invert().elements; rest[i * 3] = e[12]; rest[i * 3 + 1] = e[13]; rest[i * 3 + 2] = e[14]; }); }
  q.push({ g, rest }); if (!T) T = setTimeout(send, 400); return g;
}
// px: how many points a metre of this mesh takes up
function pick(g, px, tol) { const u = g.userData.lod; let k = LOD.full ? 0 : u.e.length - 1; while (k > 0 && u.e[k] * px > tol) k--; g.drawRange.start = u.at[k]; g.drawRange.count = u.len[k]; if (LOD.pick) LOD.pick(g, k, px); }
// every mesh asks just before it is drawn (the draw range belongs to the geometry, which several figures share)
export function install(THREE) {
  const M = THREE.Mesh.prototype;
  M.onBeforeRender = function (r, scene, cam) {
    if (!this.geometry.userData.lod) return; const e = this.matrixWorld.elements, c = cam.matrixWorld.elements, t = r.getRenderTarget(), ht = t ? t.height : r.domElement.height, s = Math.hypot(e[0], e[1], e[2]); let d = 1e9;
    if (this.isInstancedMesh) { const a = this.instanceMatrix.array; for (let i = 0; i < this.count; i++) { const o = i * 16, x = a[o + 12], y = a[o + 13], z = a[o + 14]; d = Math.min(d, Math.hypot(e[0] * x + e[4] * y + e[8] * z + e[12] - c[12], e[1] * x + e[5] * y + e[9] * z + e[13] - c[13], e[2] * x + e[6] * y + e[10] * z + e[14] - c[14])); } } else d = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]);
    pick(this.geometry, s * cam.projectionMatrix.elements[5] * ht / 2 / Math.max(0.2, d - 1.2), LOD.tol / this.geometry.userData.lod.f);      // (1.2: it may reach out towards the camera)
  };
  M.onBeforeShadow = function (r, o, cam, sc) { if (!this.geometry.userData.lod) return; const e = this.matrixWorld.elements, t = r.getRenderTarget(); pick(this.geometry, Math.hypot(e[0], e[1], e[2]) * sc.projectionMatrix.elements[0] * (t ? t.height : 2048) / 2, 0.5); };      // (half a point of the shadow, which is two points soft)
}
