// Works out the simpler figures for js/lod.js, on its own so that the game never waits for it. One message in: the points of a mesh as they lie in memory and what else belongs to them (which way
// the surface looks, which bones hold it, colours, where it lies in its photograph); one message out for every mesh: lists of triangles, each simpler than the last, over the same points.
import { MeshoptSimplifier as MS } from './simplify.js?v=138';
const num = (a, i, k) => { const v = a.b[i * a.s + a.o + k]; return a.n ? v / a.n : v; };
onmessage = async e => {
  const { id, n, at, rest, idx, E } = e.data; await MS.ready; const L = [];
  try {
    const P = new Float32Array(n * 3), K = [['normal', 3, 0.05], ['color', 3, 0.02], ['uv', 2, 2]].filter(k => at[k[0]]), bone = at.skinIndex && at.skinWeight && rest, W = bone ? [0.3, 0.3, 0.3] : []; for (const k of K) for (let i = 0; i < k[1]; i++) W.push(k[2]);
    const m = W.length, A = new Float32Array(n * m);
    for (let i = 0; i < n; i++) { let o = i * m; for (let k = 0; k < 3; k++) P[i * 3 + k] = num(at.position, i, k);
      if (bone) { for (let q = 0; q < 4; q++) { const w = num(at.skinWeight, i, q); if (w > 0) { const b = num(at.skinIndex, i, q) * 3; A[o] += w * rest[b]; A[o + 1] += w * rest[b + 1]; A[o + 2] += w * rest[b + 2]; } } o += 3; }      // (where the bones that hold a point are: points that move differently are not put together)
      for (const k of K) for (let q = 0; q < k[1]; q++) A[o++] = num(at[k[0]], i, q); }
    for (const d of E) L.push(MS.simplifyWithAttributes(idx, P, 3, A, m, W, null, 3, d, ['ErrorAbsolute'])[0]);      // (every list straight from the whole figure; asking for even triangles would take three times as many)
  } catch (x) { postMessage({ id, err: String(x && x.message || x) }); return; }
  postMessage({ id, L }, L.map(l => l.buffer));
};
