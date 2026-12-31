// The people far away: fewer triangles for whoever is only some thirty points high (v132).
//   npm i meshoptimizer ; node tools/crowd/lod.mjs models/crowd.bin
// Every piece of a figure (clothes, head, hair, legs ...) is done by itself: the head and what is on it are what one looks at and stay nearly as they are, the legs are behind the row
// in front. Only new lists of triangles are added (m1_2 ...); they use the points of the second level (m1_1), so the file hardly grows. Run it again after pack.py.
import fs from 'node:fs';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
const KEEP = { 0: 0.50, head: 0.82, 1: 0.42, 2: 0.78, 3: 0.40, 4: 0.40, 6: 0.0, 7: 0.62 };      // how much is kept of the top, the head, hands and arms, the hair, the legs, the shoes, a cup, a hat
const [, , file] = process.argv, B = fs.readFileSync(file), n = B.readUInt32LE(0), H = JSON.parse(B.subarray(4, 4 + n)); let D = B.subarray(4 + n); await MS.ready;
if (H.lod) { D = D.subarray(0, H.lod); for (const k in H.mesh) if (H.mesh[k].of) delete H.mesh[k]; } H.lod = D.length; const add = [];
for (const k of Object.keys(H.mesh).filter(k => k.endsWith('_1'))) {
  const m = H.mesh[k], p = new Int16Array(D.buffer.slice(D.byteOffset + m.p, D.byteOffset + m.p + m.n * 8)), N = new Int8Array(D.buffer.slice(D.byteOffset + m.N, D.byteOffset + m.N + m.n * 4)), I = new Uint16Array(D.buffer.slice(D.byteOffset + m.i, D.byteOffset + m.i + m.t * 2));
  const P = new Float32Array(m.n * 3), A = new Float32Array(m.n * 3), y0 = Math.max(...[...I].filter(i => p[i * 4 + 3] === 1).map(i => p[i * 4 + 1])) / 8192 - 0.30, set = {}; for (let i = 0; i < m.n; i++) for (let e = 0; e < 3; e++) { P[i * 3 + e] = p[i * 4 + e] / 8192; A[i * 3 + e] = N[i * 4 + e] / 127; }
  for (let i = 0; i < m.t; i += 3) { const q = [I[i], I[i + 1], I[i + 2]], c = p[q[0] * 4 + 3], h = c === 1 && q.every(v => P[v * 3 + 1] > y0 && Math.abs(P[v * 3]) < 0.13); (set[h ? 'head' : c] ||= []).push(...q); }
  const out = [], say = []; for (const c in set) { const t = set[c].length / 3, w = Math.max(1, Math.round(t * KEEP[c])); if (!KEEP[c]) continue; const J = w >= t ? set[c] : MS.simplifyWithAttributes(Uint32Array.from(set[c]), P, 3, A, 3, [0.05, 0.05, 0.05], null, w * 3, 0.5, [])[0]; out.push(...J); say.push(`${c}:${t}>${J.length / 3}`); }
  const q = Uint16Array.from(out), at = D.length + add.reduce((a, b) => a + b.length, 0), b = Buffer.alloc((q.byteLength + 3) & ~3); Buffer.from(q.buffer).copy(b); add.push(b);
  H.mesh[k.slice(0, -1) + '2'] = { of: k, i: at, t: q.length, n: m.n }; console.log(k, m.t / 3, '->', q.length / 3, 'points', new Set(I).size, '->', new Set(q).size, say.join(' '));
}
let j = Buffer.from(JSON.stringify(H)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(4); h.writeUInt32LE(j.length); fs.writeFileSync(file, Buffer.concat([h, j, D, ...add])); console.log(fs.statSync(file).size, 'bytes');
