// A tennis cap: six panels with stitched seams and eyelets, a badge, a strap under an opening at the back (a ponytail comes
// out there) and a curved peak that grows out of the rim. It is fitted to the head and the hair under it direction by
// direction, and it sits as caps do: above the brows in front, lower at the back.
import * as THREE from 'three';

const TAU = Math.PI * 2, TN = 60, NV = 14, DY = 0.011, SH = 3 / 8, wrap = n => (n % TN + TN) % TN;
let _cloth = null, _crest = null;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
// drawn once, in greys, for every cap (the colour comes from the material). The upper part is the crown, laid out from the front round to the front, the lower part the peak
function clothTex() {
  if (_cloth) return _cloth; const W = 1024, H = 512, T = H * (1 - SH), [c, g] = canvas(W, H), Y = y => T * (1 - y), at = a => a / 360 * W, dash = (x0, y0, x1, y1, d = [5, 3.5], s = 'rgba(255,255,255,.95)') => { g.setLineDash(d); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0 + 1); g.lineTo(x1, y1 + 1); g.stroke(); g.strokeStyle = s; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
  g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = i & 1 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.07)'; g.fillRect(Math.random() * W, Math.random() * H, 2, 1); }      // (woven cloth is never quite even)
  for (let k = 0; k < 6; k++) { const x = at(30 + k * 60); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, T); g.stroke(); for (const d of [-7, 7]) dash(x + d, 4, x + d, T); }
  for (const y of [0.045, 0.115]) dash(0, Y(y), W, Y(y)); { const q = g.createLinearGradient(0, Y(0.05), 0, T); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.20)'); g.fillStyle = q; g.fillRect(0, Y(0.05), W, T - Y(0.05)); }
  for (let k = 1; k < 6; k++) if (k !== 3) { const x = at(k * 60); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, Y(0.66), 7.5, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#26282e'; g.beginPath(); g.ellipse(x, Y(0.66), 3.6, 3, 0, 0, TAU); g.fill(); }
  // the opening at the back with the strap under it
  { const x = W / 2, w = 60, y0 = Y(0.13), y1 = Y(0.41); g.strokeStyle = 'rgba(0,0,0,.30)'; g.lineWidth = 13; const arch = () => { g.beginPath(); g.moveTo(x - w, y0); g.bezierCurveTo(x - w, y1 - 6, x - w * 0.55, y1, x, y1); g.bezierCurveTo(x + w * 0.55, y1, x + w, y1 - 6, x + w, y0); g.closePath(); }; arch(); g.stroke(); g.globalCompositeOperation = 'destination-out'; arch(); g.fill(); g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x - w, Y(0.115), w * 2, T - Y(0.115)); g.fillStyle = '#ffffff'; g.fillRect(x + 12, Y(0.118), 15, T - Y(0.118) - 3); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 16, Y(0.10), 7, T - Y(0.10) - 8); }
  for (let k = 1; k < 7; k++) { const y = H - 6 - (H - T - 14) * k / 7; dash(0, y, W, y, [9, 6], 'rgba(255,255,255,.8)'); }      // (rows of stitches along the peak)
  _cloth = new THREE.CanvasTexture(c); _cloth.colorSpace = THREE.SRGBColorSpace; _cloth.wrapS = THREE.RepeatWrapping; _cloth.anisotropy = 4; return _cloth;
}
export function crestTex() {
  if (_crest) return _crest; const [c, g] = canvas(128, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 12; for (const s of [-1, 1]) { g.beginPath(); g.arc(64 + s * 68, 64, 58, (s > 0 ? Math.PI : 0) - 0.95, (s > 0 ? Math.PI : 0) + 0.95); g.stroke(); }
  _crest = new THREE.CanvasTexture(c); _crest.colorSpace = THREE.SRGBColorSpace; return _crest;
}
function grid(nu, nv, f) {      // f(u, v) -> [x, y, z, u, v, shade]
  const P = [], U = [], C = [], I = []; for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) { const q = f(i / nu, k / nv); P.push(q[0], q[1], q[2]); U.push(q[3] || 0, q[4] || 0); const s = q[5] ?? 1; C.push(s, s, s); }
  for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const p = i * (nv + 1) + k, q = p + nv + 1; I.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function join(L) {
  const g = new THREE.BufferGeometry(), I = []; let n = 0; for (const q of L) { for (const i of q.index.array) I.push(i + n); n += q.attributes.position.count; }
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * s); let o = 0; for (const q of L) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  g.setIndex(I); for (const q of L) q.dispose(); return g;
}
// skin, hair: points of the head (y up, z forwards); front: how high the rim sits on the forehead; zc: the middle of the head; mat(colour, options): makes a material
export function makeCap({ skin, hair, front, zc, colour, trim, mat }) {
  const tilt = -0.15, ct = Math.cos(tilt), st = Math.sin(tilt), y0 = front - 0.015, LV = 16, gs = Array.from({ length: LV }, () => new Float32Array(TN)), gh = Array.from({ length: LV }, () => new Float32Array(TN)); let H = 0.1;
  for (const [arr, G, up] of [[skin, gs, 0.012], [hair || [], gh, 0.003]]) for (const q of arr) {
    const dy = q.y - y0, dz = q.z - zc, y = dy * ct + dz * st, z = dz * ct - dy * st, r = Math.hypot(q.x, z); if (y < -DY * 1.5) continue; if (r < 0.05 && y < 0.16) H = Math.max(H, y + up);
    const n = wrap(Math.round(Math.atan2(q.x, z) / TAU * TN)); for (const j of [Math.floor(y / DY), Math.ceil(y / DY)]) if (j >= 0 && j < LV) for (const d of [-1, 0, 1]) { const k = wrap(n + d); G[j][k] = Math.max(G[j][k], r); }
  }
  const need = gs.map((s, j) => s.map((v, n) => v ? Math.max(v, Math.min(gh[j][n], v + 0.013)) : 0)), m = a => 2.3 + 0.8 * Math.max(0, Math.cos(a)) ** 1.5, shape = (h, a) => Math.max(0, 1 - Math.min(1, h) ** m(a)) ** (1 / m(a));
  let R = Array.from({ length: TN }, (_, n) => { let r = need[0][n] || 0.09; for (let j = 1; j < LV; j++) { const s = shape(j * DY / H, n / TN * TAU); if (s > 0.35 && need[j][n]) r = Math.max(r, Math.min(need[j][n] / s, r * 1.12)); } return r + 0.0042; });
  for (let k = 0; k < 4; k++) R = R.map((v, n) => Math.max(v, (R[wrap(n - 1)] + R[wrap(n + 1)]) / 2) * 0.6 + (R[wrap(n - 1)] + R[wrap(n + 1)]) * 0.2);
  const rAt = a => { const t = a / TAU * TN, i = Math.floor(t), f = t - i; return R[wrap(i)] * (1 - f) + R[wrap(i + 1)] * f; };
  const crown = (a, y, out = 0) => { const r = rAt(a) * shape(y / H, a) + out; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  const cr = grid(TN, NV, (u, v) => { const a = u * TAU, f = v * Math.PI / 2, e = 2 / m(a), y = H * Math.sin(f) ** e, k = Math.cos(f) ** e, r = rAt(a) * (v === 1 ? 0 : k) * (1 - 0.012 * Math.abs(Math.sin(3 * a)) ** 60 * (1 - v ** 5)); return [Math.sin(a) * r, y, Math.cos(a) * r, u, SH + (1 - SH) * y / H]; });
  const A = 1.04, L = 0.072, peak = (u, v, up, sh) => { const q = u * 2 - 1, a = q * A, w = Math.abs(q), len = L * (1 - w ** 3) ** 0.62, b = rAt(a) * 0.997, o = v * len, x = Math.sin(a) * b * (1 + 0.14 * v * (1 - w * w)); return [x, 0.0035 + up - o * 0.30 - o / L * 0.026 * (x / 0.075) ** 2, Math.cos(a) * b + o, u, 0.012 + 0.34 * v, sh]; };
  const cloth = mat(colour, { roughness: 0.84, map: clothTex(), vertexColors: true, alphaTest: 0.5 }), inner = mat(colour, { roughness: 0.95, map: clothTex(), alphaTest: 0.5, side: THREE.BackSide }), edge = mat(trim, { roughness: 0.75 }); cloth.color.multiplyScalar(1.2); inner.color.multiplyScalar(0.42);
  const under = grid(28, 6, (u, v) => peak(1 - u, v, 0, 0.62)), g = new THREE.Group(), o = new THREE.Group(), add = (geo, m) => { const q = new THREE.Mesh(geo, m); o.add(q); return q; };
  add(join([cr, grid(28, 6, (u, v) => peak(u, v, 0.0034, 1 - 0.25 * (1 - v) ** 6)), under]), cloth);
  add(grid(TN, 6, (u, v) => { const a = u * TAU, y = H * 0.62 * v, r = rAt(a) * shape(y / H, a) - 0.0012; return [Math.sin(a) * r, y, Math.cos(a) * r, u, SH + (1 - SH) * y / H]; }), inner);
  const btn = new THREE.SphereGeometry(0.0085, 12, 8); btn.scale(1, 0.55, 1); btn.translate(0, H + 0.0005, 0); btn.setAttribute('color', new THREE.BufferAttribute(new Float32Array(btn.attributes.position.count * 3).fill(1), 3));
  add(join([grid(28, 2, (u, v) => { const q = peak(u, 1, 0.0036 * v - 0.0001); q[2] += 0.0009 * (1 - Math.abs(v * 2 - 1)); return q; }), btn]), edge);
  const badge = mat(trim, { roughness: 0.7, map: crestTex(), alphaTest: 0.45 }), S = 0.0145, yb = H * 0.43; add(grid(10, 8, (u, v) => [...crown((u - 0.5) * 2 * S / rAt(0), yb + (v - 0.5) * 2 * S, 0.0011), u, v]), badge);
  o.position.set(0, y0, zc); o.rotation.x = tilt; g.add(o); g.H = H; return g;
}
