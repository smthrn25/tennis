// What happens in a match is written on the court itself (human edition). The shadows of an arcade shoot across it: after a point of mine they give way to noon and the word is
// sprayed on the ground, stroke by stroke, the right way up for whoever is looking; after one of the other side it is evening. After a game the boxes of the court light up one
// after the other first. And light runs along the white lines: a little with every bounce, a lot when a ball has landed on one. The shaders are in js/stage.js (onFloor,
// inStand, led); this is the clock, the words (sheets like cut-outs: how close a point is to a letter) and the drops.
import * as THREE from 'three';
import { U } from './stage.js?v=117';

export const WORDS = { pt: '得分', ace: 'ACE', brk: '破發', game: '拿下這局', set: '拿下這盤', match: '勝利', line: '壓線', gt: '過關', cup: '冠軍' };
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, out = t => 1 - Math.pow(1 - cl(t), 3), es = t => { t = cl(t); return t * t * (3 - 2 * t); }, FAR = 36, SW = 768, SH = 384, MX = 0.84, MY = 0.78;
const FONT = '500 300px Game,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';      // (the letters of the interface: a heavier one grows together on the ground)

// what makes paint look like paint. r: single drops, g: blots, b: soft clouds, a: the streaks of a roller; every channel spread evenly over 0..1, it repeats
function grit(n = 256) {
  let s = 90210; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, N = n * n, m = n - 1, px = new Uint8Array(N * 4);
  const blur = (a, r, dx) => { const b = new Float32Array(N), w = 1 / (2 * r + 1); for (let j = 0; j < n; j++) { const at = dx ? i => j * n + (i & m) : i => (i & m) * n + j; let q = 0; for (let i = -r; i <= r; i++) q += a[at(i)]; for (let i = 0; i < n; i++) { b[at(i)] = q * w; q += a[at(i + r + 1)] - a[at(i - r)]; } } return b; };
  [[1, 1, 1], [2, 2, 2], [14, 14, 3], [1, 20, 2]].forEach(([rx, ry, k], c) => { let a = new Float32Array(N), v = 0; for (let i = 0; i < N; i++) a[i] = rnd() - 0.5; while (k--) a = blur(blur(a, rx, true), ry, false); for (let i = 0; i < N; i++) v += a[i] * a[i]; v = 1.7 / Math.sqrt(v / N); for (let i = 0; i < N; i++) px[i * 4 + c] = 255 / (1 + Math.exp(-v * a[i])); });
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export class Paint {
  constructor() { U.uNz.value = grit(); this.sheets = {}; this.e = this.p = this.head = null; this.n = 0; }
  // a word on a sheet: red the letters, green a hand's breadth softer, blue much softer (that is where the drops fly). The letters fill it but for a margin; it lies on the ground 2 w x 2 h metres large
  sheet(w) {
    if (this.sheets[w]) return this.sheets[w]; const L = [...w], n = L.reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : 0.72), 0), mk = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; }, cv = mk(SW, SH), g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
    g.font = FONT; const m = g.measureText(w), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, kx = SW * MX / Math.max(1, l + r), ky = SH * MY / Math.max(1, a + d);
    ['#f00', '#0f0', '#00f'].forEach((col, i) => { const q = [1, 4, 32][i]; let c = mk(SW / q, SH / q), x = c.getContext('2d'); x.font = FONT; x.fillStyle = col; x.setTransform(kx / q, 0, 0, ky / q, (SW / 2 - (r - l) / 2 * kx) / q, (SH / 2 + (a - d) / 2 * ky) / q); x.fillText(w, 0, 0);
      while (c.width < SW) { const b = mk(c.width * 2, c.height * 2), y = b.getContext('2d'); y.imageSmoothingEnabled = true; y.drawImage(c, 0, 0, b.width, b.height); c = b; } g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0); });
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 8; return this.sheets[w] = { tx, n: L.length, w: Math.min(5.1, 1.7 + n * 0.98) / MX, h: (n > 3 ? 2.9 : 3.3) / MY };
  }
  // the words of a match, drawn and on the graphics chip before they are needed (when the letters have arrived)
  warm(r) { for (const k of ['pt', 'ace', 'brk', 'game', 'set', 'match']) r.initTexture(this.sheet(WORDS[k]).tx); r.initTexture(U.uNz.value); }
  // x, z: where it starts; side: the end of the court the picture is taken from (-1, 1); k: how big (1 a point .. 3 the match); col, dark: the two colours; word: '' for none; zones: seconds the boxes play before the word is there
  event({ x = 0, z = 0, side = -1, k = 1, col = '#fff1d8', dark = '#0e1f66', ink = '#f6f9ff', me = true, word = '', s = 1, hold = 1.05 + k * 0.45, boxes = false }) {
    this.e = { t: 0, x, z, side, k, s, me, ink, hold: hold + (boxes ? 0.45 : 0), boxes, q: null }; this.head = null; U.uWv.value.set(x, z, 0, -2); U.uWvC.value.set(col); U.uWvD.value.set(dark); U.uWdC.value.set(ink); U.uWdK.value.z = 0;
    if (word) { const q = this.e.q = this.sheet(word); U.uWdT.value = q.tx; U.uWdP.value.set(0, side * (q.n > 3 ? 5.3 : 5.6), q.w, q.h); U.uWdK.value.set(side, 0, 0, q.n); }
  }
  // light along the lines from x, z: k how bright, r how far (m), v how fast (m/s)
  line(x, z, k, r = 7, v = 26) { const p = this.p; if (p && p.k * (1 - p.t / p.T) > k * 1.6) return; this.p = { t: 0, T: r / v, k, v }; U.uLp.value.set(x, z, 0, k); }
  // the second splash, now
  end() { const e = this.e; if (e && e.t < e.hold) e.t = e.hold; }
  clear() { this.e = this.p = this.head = null; U.uGsK.value.z = 1; U.uSwK.value = 0; U.uWvK.value.set(0, 0, 0, -1); U.uWdK.value.z = 0; U.uLp.value.w = 0; }
  // q: how much of all this there is (0 none, 0.3 for those who asked for calm, 1). this.head: where the can is just now, this.n: how many words have been begun
  frame(dt, q = 1) {
    const p = this.p; if (p) { p.t += dt; const u = p.t / p.T; if (u >= 1) { this.p = null; U.uLp.value.w = 0; } else { U.uLp.value.z = p.t * p.v; U.uLp.value.w = p.k * q * (1 - u) * (1 - u); } }
    this.head = null; const e = this.e; if (!e) return; if (e.dim !== this.dim) { e.dim = this.dim; U.uWdC.value.set(e.ink).multiplyScalar(this.dim || 1); } const t0 = e.t;      // (dim: seen from close by in the winner's film, white paint would glare)
    e.t += dt; const t = e.t, v = U.uWv.value, K = U.uWvK.value, u = (t - e.hold) / 0.75;
    if (u >= 1 || q <= 0) { this.e = null; U.uGsK.value.z = 1; U.uSwK.value = 0; K.set(0, 0, 0, -1); U.uWdK.value.z = 0; return; }
    // the sun answers: for the one who has won, the shadows shoot across the court and are gone - noon; for the one who has lost it becomes evening
    { const a = 0.20, big = 2.6 + e.k * 0.8, w = es(cl(u)), z = e.me ? (t < a ? 1 + (big - 1) * out(t / a) : Math.exp(Math.log(big) + (Math.log(0.05) - Math.log(big)) * es(cl((t - a) / 0.5)))) : 1 + (3.4 + e.k * 0.7) * out(t / 0.8); U.uGsK.value.z = q < 1 ? 1 : z; U.uSwK.value = q < 1 ? 0 : e.me ? cl(t / a) * (1 - es(cl((t - a - 0.42) / 0.3))) : out(t / 0.45) * (1 - w) * 0.85; }
    v.z = FAR * out(t / 0.95); v.w = u > 0 ? FAR * es(u) * 1.05 : -2; K.x = 1 - es(cl(u * 1.15)); K.y = e.me ? e.s * (0.40 + 0.22 * e.k) * q : 0; K.z = (1.1 - 0.6 * cl(t / 0.95)) * q * Math.min(1, e.s * 1.2); K.w = e.boxes ? t : -1;
    if (e.q) { const n = e.q.n, w = e.boxes ? 0.36 : 0.12, T = 0.16 + 0.10 * n, a = cl((t - w) / T); U.uWdK.value.y = a * (1 + 0.5 / n); U.uWdK.value.z = 1 + Math.max(0, t - w - T); if (t0 < w && t >= w) this.n++;      // (z: 1 and the seconds since it was finished: it dries)
     
      if (a > 0 && a < 1) { const i = Math.floor(a * n), y = Math.floor(a * n * 4 - i * 4), f = a * n * 4 - i * 4 - y, P = U.uWdP.value, qx = ((i + (y & 1 ? 1 - f : f)) / n * 2 - 1) * MX, qy = (1 - (y + 0.5) / 2) * MY; this.head = { x: P.x - qx * P.z * e.side, z: P.y - qy * P.w * e.side }; } }
  }
}
