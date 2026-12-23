// The strokes: where the hands are, which way the racket points and how far the shoulders are turned, from the first
// turn (u = 0) through contact (u = 1) to the finish (u = 2) and back to ready (2.6). Body space: x right, y up,
// d toward the net, metres on a figure whose shoulders are 1.47 high. `rh` is the middle of the handle in the right
// palm, `lh` the left wrist when that hand is free, `two` how much the left hand is on the racket (and `lo` how far up
// the handle it sits: 0.10 two-handed, 0.19 at the throat). The arms themselves are worked out in arms.js.
// Shapes follow coaching descriptions and rough published values (from search summaries): shoulders ~95 deg turned at the
// top of the backswing, elbow ~140 deg and wrist laid back 20-30 deg at contact (see README, v89).
const K = (tw, rh, lh, two, dir, cr, lean, lo = 0.19) => ({ tw, rh, lh, two, dir, cr, lean, lo });
export const READY = K(0, [0.13, 1.02, 0.38], [-0.14, 1.06, 0.36], 1, [-0.12, 0.62, 0.77], 0.045, 0.09);
const T = {
  // topspin forehand: turn with both hands on the racket, the left arm goes across for balance as the racket goes back and up,
  // the racket head drops below the hand and lags behind it, meets the ball out in front, and wraps over the left shoulder
  fh: [[0, READY],
    [0.28, K(0.95, [0.35, 1.18, 0.2], [0.3, 1.24, 0.34], 1, [0.06, 0.92, 0.2], 0.07, 0.06)],
    [0.52, K(1.6, [0.38, 1.33, -0.4], [0.47, 1.33, 0.44], 0, [0.16, 0.92, -0.32], 0.11, 0.05)],
    [0.8, K(1.12, [0.47, 0.99, -0.31], [0.36, 1.22, 0.46], 0, [0.32, -0.42, -0.85], 0.15, 0.08)],
    [1.0, K(0.18, [0.36, 1.0, 0.44], [-0.16, 1.16, 0.33], 0, [0.97, 0, 0.2], 0.09, 0.11)],
    [1.18, K(-0.15, [0.22, 1.2, 0.58], [-0.25, 1.13, 0.27], 0, [0.62, 0.45, 0.64], 0.07, 0.12)],
    [1.5, K(-0.62, [-0.12, 1.43, 0.46], [-0.31, 1.13, 0.22], 0, [-0.7, 0.5, -0.34], 0.06, 0.11)],
    [2.0, K(-0.95, [-0.27, 1.44, 0.22], [-0.36, 1.15, 0.14], 0, [-0.46, -0.24, -0.85], 0.06, 0.09)],
    [2.14, K(-0.72, [-0.22, 1.36, 0.32], [-0.28, 1.13, 0.24], 0.1, [-0.8, 0.48, -0.36], 0.07, 0.09)],
    [2.32, K(-0.34, [-0.05, 1.17, 0.4], [-0.14, 1.1, 0.34], 0.7, [-0.46, 0.76, 0.44], 0.08, 0.08)],
    [2.6, READY]],
  // two-handed backhand: both arms stay with the racket all the way round to the other shoulder
  bh: [[0, READY],
    [0.28, K(-1.0, [-0.2, 1.1, 0.27], [0, 0, 0], 1, [-0.12, 0.9, 0.3], 0.07, 0.06, 0.13)],
    [0.52, K(-1.7, [-0.37, 1.15, -0.03], [0, 0, 0], 1, [-0.12, 0.84, -0.5], 0.11, 0.05, 0.1)],
    [0.8, K(-1.22, [-0.33, 0.97, 0.06], [0, 0, 0], 1, [-0.34, -0.42, -0.84], 0.15, 0.08, 0.1)],
    [1.0, K(-0.36, [-0.24, 1.0, 0.48], [0, 0, 0], 1, [-0.97, 0, 0.2], 0.1, 0.11, 0.1)],
    [1.18, K(0.02, [-0.08, 1.2, 0.58], [0, 0, 0], 1, [-0.62, 0.45, 0.64], 0.07, 0.12, 0.1)],
    [1.5, K(0.6, [0.2, 1.4, 0.44], [0, 0, 0], 1, [0.66, 0.6, -0.3], 0.06, 0.11, 0.1)],
    [2.0, K(0.92, [0.3, 1.4, 0.27], [0, 0, 0], 1, [0.5, 0.02, -0.86], 0.06, 0.09, 0.1)],
    [2.14, K(0.7, [0.27, 1.33, 0.35], [0, 0, 0], 1, [0.7, 0.62, -0.34], 0.07, 0.09, 0.11)],
    [2.32, K(0.32, [0.16, 1.16, 0.41], [0, 0, 0], 1, [0.3, 0.8, 0.46], 0.08, 0.08, 0.14)],
    [2.6, READY]],
  // one-handed backhand: the left hand draws the racket back by the throat; it stays behind as the arm swings out straight
  bh1: [[0, READY],
    [0.28, K(-1.05, [-0.2, 1.12, 0.26], [0, 0, 0], 1, [-0.14, 0.9, 0.24], 0.07, 0.06)],
    [0.52, K(-1.82, [-0.35, 1.2, -0.03], [0, 0, 0], 1, [-0.06, 0.88, -0.45], 0.11, 0.05)],
    [0.8, K(-1.5, [-0.33, 0.98, 0.06], [-0.44, 1.02, -0.1], 0.9, [-0.3, -0.4, -0.86], 0.15, 0.08)],
    [1.0, K(-0.92, [-0.2, 1.02, 0.6], [-0.42, 1.06, -0.12], 0, [-0.96, -0.02, 0.24], 0.1, 0.12)],
    [1.18, K(-0.72, [0.06, 1.3, 0.72], [-0.46, 1.06, -0.22], 0, [-0.6, 0.52, 0.6], 0.07, 0.12)],
    [1.5, K(-0.42, [0.44, 1.68, 0.52], [-0.54, 1.08, -0.2], 0, [0.3, 0.92, 0.2], 0.05, 0.09)],
    [2.0, K(-0.22, [0.58, 1.72, 0.32], [-0.54, 1.06, -0.12], 0, [0.6, 0.76, -0.24], 0.05, 0.07)],
    [2.3, K(-0.05, [0.3, 1.2, 0.36], [-0.2, 1.06, 0.26], 0.6, [0.12, 0.8, 0.5], 0.07, 0.08)],
    [2.6, READY]],
  // slices (continental grip): from up by the shoulder, through the ball with an open face, out in front
  fhs: [[0, READY],
    [0.28, K(0.8, [0.34, 1.24, 0.22], [0.28, 1.28, 0.34], 1, [0.1, 0.92, 0.2], 0.07, 0.06)],
    [0.52, K(1.25, [0.4, 1.46, -0.16], [0.36, 1.3, 0.46], 0, [0.12, 0.92, -0.3], 0.1, 0.05)],
    [0.8, K(0.85, [0.46, 1.24, 0.0], [0.22, 1.24, 0.46], 0, [0.55, 0.7, -0.4], 0.13, 0.09)],
    [1.0, K(0.35, [0.38, 1.0, 0.44], [-0.1, 1.18, 0.36], 0, [0.93, 0.2, 0.22], 0.12, 0.13)],
    [1.25, K(0.05, [0.26, 0.9, 0.62], [-0.28, 1.16, 0.26], 0, [0.8, 0.22, 0.52], 0.12, 0.15)],
    [2.0, K(-0.2, [0.06, 1.0, 0.6], [-0.38, 1.14, 0.12], 0, [0.35, 0.5, 0.78], 0.1, 0.12)],
    [2.3, K(-0.1, [0.1, 1.04, 0.44], [-0.2, 1.08, 0.3], 0.6, [0.05, 0.6, 0.76], 0.08, 0.1)],
    [2.6, READY]],
  bhs: [[0, READY],
    [0.28, K(-1.0, [-0.18, 1.2, 0.28], [0, 0, 0], 1, [-0.06, 0.92, 0.1], 0.07, 0.06)],
    [0.52, K(-1.6, [-0.24, 1.42, 0.06], [0, 0, 0], 1, [0.06, 0.8, -0.58], 0.1, 0.05)],
    [0.8, K(-1.3, [-0.34, 1.22, 0.16], [-0.44, 1.24, -0.06], 0.7, [-0.4, 0.66, -0.62], 0.13, 0.09)],
    [1.0, K(-0.92, [-0.26, 1.0, 0.52], [-0.46, 1.16, -0.14], 0, [-0.92, 0.22, 0.24], 0.12, 0.13)],
    [1.25, K(-0.74, [-0.06, 0.9, 0.68], [-0.5, 1.12, -0.28], 0, [-0.8, 0.2, 0.55], 0.12, 0.15)],
    [2.0, K(-0.5, [0.2, 1.02, 0.6], [-0.5, 1.08, -0.26], 0, [-0.3, 0.42, 0.85], 0.1, 0.12)],
    [2.3, K(-0.2, [0.18, 1.04, 0.44], [-0.22, 1.06, 0.2], 0.6, [-0.05, 0.6, 0.76], 0.08, 0.1)],
    [2.6, READY]],
  // volleys: a short turn, the racket head above the wrist, a punch to the ball and nothing more
  vfh: [[0, READY],
    [0.55, K(0.62, [0.4, 1.24, 0.22], [0.1, 1.2, 0.46], 0, [0.36, 0.88, 0.02], 0.16, 0.1)],
    [1.0, K(0.28, [0.36, 1.12, 0.52], [-0.12, 1.16, 0.4], 0, [0.76, 0.58, 0.24], 0.13, 0.16)],
    [1.35, K(0.16, [0.31, 1.06, 0.6], [-0.2, 1.14, 0.36], 0, [0.7, 0.58, 0.42], 0.13, 0.17)],
    [2.0, K(0.05, [0.2, 1.05, 0.46], [-0.16, 1.08, 0.36], 0.6, [0.2, 0.7, 0.66], 0.08, 0.1)], [2.6, READY]],
  vbh: [[0, READY],
    [0.55, K(-0.85, [-0.2, 1.24, 0.3], [0, 0, 0], 1, [-0.26, 0.92, -0.06], 0.16, 0.1)],
    [1.0, K(-0.58, [-0.24, 1.12, 0.56], [-0.48, 1.18, -0.02], 0, [-0.76, 0.58, 0.26], 0.13, 0.16)],
    [1.35, K(-0.48, [-0.16, 1.05, 0.64], [-0.5, 1.14, -0.12], 0, [-0.7, 0.55, 0.45], 0.13, 0.17)],
    [2.0, K(-0.2, [0.04, 1.05, 0.48], [-0.3, 1.1, 0.16], 0.5, [-0.25, 0.7, 0.66], 0.08, 0.1)], [2.6, READY]]
};
const lp = (a, b, t) => a + (b - a) * t, lp3 = (a, b, t) => [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)];
const cl = (x, a, b) => x < a ? a : x > b ? b : x, nm = v => { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
const mixK = (A, B, t) => ({ tw: lp(A.tw, B.tw, t), rh: lp3(A.rh, B.rh, t), lh: lp3(A.lh, B.lh, t), two: lp(A.two, B.two, t), dir: lp3(A.dir, B.dir, t), cr: lp(A.cr, B.cr, t), lean: lp(A.lean, B.lean, t), lo: lp(A.lo, B.lo, t) });
const edit = (list, f) => list.map(([u, k]) => { const q = { tw: k.tw, rh: k.rh.slice(), lh: k.lh.slice(), two: k.two, dir: k.dir.slice(), cr: k.cr, lean: k.lean, lo: k.lo }; f(q, u); return [u, q]; });
export const isStroke = k => k === 'fh' || k === 'bh' || k === 'vfh' || k === 'vbh';
const cache = {};
function table(kind, type, oneH) {
  const id = kind + type + (oneH ? 1 : 0); if (cache[id]) return cache[id];
  let L;
  if (kind[0] === 'v') L = T[kind];
  else if (type === 'slice' || type === 'drop') {
    L = T[kind + 's']; if (type === 'drop') L = edit(L, (q, u) => { if (u > 0 && u < 1) { q.rh = lp3(READY.rh, q.rh, 0.72); q.tw *= 0.8; } if (u > 1 && u < 2.2) { q.rh[2] -= 0.12; q.tw += (kind === 'fh' ? 0.1 : -0.1); q.dir[1] += 0.12; } });
  } else {
    L = T[kind === 'bh' && oneH ? 'bh1' : kind];
    if (type === 'flat') L = edit(L, (q, u) => { if (u === 0.8) q.rh[1] += 0.05; if (u > 1 && u < 1.4) { q.rh[2] += 0.06; q.rh[1] -= 0.05; } if (u === 1.5) { q.rh[1] -= 0.08; q.rh[2] += 0.08; } });
    else if (type === 'lob') L = edit(L, (q, u) => { if (u === 0.8) { q.rh[1] -= 0.08; q.cr += 0.05; } if (u > 1 && u < 1.4) { q.rh[1] += 0.14; q.dir[1] += 0.3; } if (u === 1.5) { q.rh[1] += 0.12; q.dir[1] += 0.5; } });
  }
  return cache[id] = L;
}
/* where the ball should be when it is hit (relative to the body), for a natural arm: the drawn player is moved so
   that it is (index.html, meetShift). y is the ball's height. */
export function idealContact(kind, type, oneH, y) {
  const v = kind[0] === 'v', bh = kind === 'bh' || kind === 'vbh', s = bh ? -1 : 1, sl = type === 'slice' || type === 'drop';
  const dr = droop(kind, type, y), c = Math.sqrt(1 - dr * dr);
  const h = v ? (bh ? [0.22, 0.56] : [0.43, 0.57]) : bh ? (sl ? [0.24, 0.54] : oneH ? [0.2, 0.6] : [0.24, 0.47]) : sl ? [0.44, 0.48] : [0.46, 0.48];
  { const lw = cl(0.8 - y, 0, 0.5); h[0] -= lw * (bh ? 0.24 : 0.08); h[1] -= lw * 0.14; }      // low ball: closer to the feet
  return [s * (h[0] + 0.46 * c), h[1] + 0.1 * c - (y > 1.35 ? 0.06 : 0)];
}
// how far the racket head hangs below (-) or stands above (+) the hand for a ball at this height
function droop(kind, type, y) { const v = kind[0] === 'v', sl = type === 'slice' || type === 'drop'; return v ? cl(0.5 + (y - 1.2) * 1.15, -0.6, 0.8) : cl((y - (sl ? 0.86 : 0.97)) * 1.05, -0.74, sl ? 0.6 : 0.55); }
/* C: the ball at contact in key space ({x, y, d}), or null: the stroke then goes through it exactly at u = 1,
   and the keys before and after bend toward it */
export function strokeAt(kind, type, oneH, u, amp, C) {
  let L = table(kind, type, !!oneH); const n = L.length, s = kind === 'bh' || kind === 'vbh' ? -1 : 1;
  let D = null, kc = null;
  if (C) {
    const i1 = L.findIndex(q => q[0] === 1), k1 = L[i1][1], y = cl(C.y, 0.15, 2.2), dr = droop(kind, type, y), c = Math.sqrt(1 - dr * dr), dir = [s * c * 0.978, dr, c * 0.208];
    const rk = C.r || 0.47;      // from the middle of the grip to the middle of the strings
    kc = Object.assign({}, k1, { dir, rh: [C.x - dir[0] * rk, C.y - dir[1] * rk, C.d - dir[2] * rk], cr: k1.cr + cl((0.86 - y) * 0.5, 0, 0.2), lean: k1.lean + cl((0.8 - y) * 0.16, 0, 0.07), tw: k1.tw - (s < 0 ? cl((0.8 - y) * 0.6, 0, 0.25) : 0) });
    D = [cl(kc.rh[0] - k1.rh[0], -0.3, 0.3), cl(kc.rh[1] - k1.rh[1], -0.4, 0.5), cl(kc.rh[2] - k1.rh[2], -0.3, 0.3), kc.cr - k1.cr];
  }
  const at = i => {
    i = cl(i, 0, n - 1); const [ui, ki] = L[i]; let k = ki;
    if (ui > 0 && ui < 1 && amp < 1) k = mixK(READY, ki, amp);
    if (D && ui === 1) k = kc;
    else if (D && ui > 0.6 && ui < 1.4) { const w = ui < 1 ? 0.55 : 0.6; k = Object.assign({}, k, { rh: [k.rh[0] + w * D[0], k.rh[1] + w * D[1], k.rh[2] + w * D[2] * 0.5], cr: k.cr + 0.8 * D[3] }); }
    return [ui, k];
  };
  u = cl(u, 0, 2.6); let i = 0; while (i < n - 2 && u > L[i + 1][0]) i++;
  const [u1, k1] = at(i), [u2, k2] = at(i + 1), h = Math.max(1e-4, u2 - u1), t = cl((u - u1) / h, 0, 1);
  const [u0, k0] = i > 0 ? at(i - 1) : [u1, k1], [u3, k3] = i + 2 < n ? at(i + 2) : [u2, k2], c1 = i > 0 ? h / (u2 - u0) : 0, c2 = i + 2 < n ? h / (u3 - u1) : 0;
  const t2 = t * t, t3 = t2 * t, w = [[2 * t3 - 3 * t2 + 1, k1], [3 * t2 - 2 * t3, k2], [(t3 - 2 * t2 + t) * c1, k2], [-(t3 - 2 * t2 + t) * c1, k0], [(t3 - t2) * c2, k3], [-(t3 - t2) * c2, k1]];
  const o = { tw: 0, rh: [0, 0, 0], lh: [0, 0, 0], two: 0, dir: [0, 0, 0], cr: 0, lean: 0, lo: 0 };
  for (const [a, k] of w) { o.tw += a * k.tw; o.two += a * k.two; o.cr += a * k.cr; o.lean += a * k.lean; o.lo += a * k.lo; for (let j = 0; j < 3; j++) { o.rh[j] += a * k.rh[j]; o.lh[j] += a * k.lh[j]; o.dir[j] += a * k.dir[j]; } }
  o.two = cl(o.two, 0, 1); o.dir = nm(o.dir); return o;
}
// grip: how far the palm is turned round the handle from the strings (+ under it: semi-western; - on top: continental)
export function gripOf(kind, type) { return kind === 'fh' && type !== 'slice' && type !== 'drop' ? 0.6 : kind === 'ready' ? -0.1 : -0.55; }
// which way the strings face at contact: level for a drive, tilted back for a slice, more for a lob
export function faceOf(kind, type) { const s = kind === 'bh' || kind === 'vbh' ? -1 : 1, t = type === 'slice' || type === 'drop' ? 0.26 : type === 'lob' ? 0.45 : kind[0] === 'v' ? 0.16 : -0.04; return [0, s * t, s]; }
// how far into the stroke a player is, by the time left until the ball arrives: turned at once, the racket back around the
// bounce, dropping into the slot just before the hit - always on the move, never frozen halfway
const PRE_G = [[0, 1], [0.12, 0.8], [0.28, 0.6], [0.45, 0.52], [0.8, 0.34], [1.15, 0.26], [1.5, 0]], PRE_V = [[0, 1], [0.15, 0.6], [0.35, 0.5], [0.7, 0.22], [1.1, 0]];
export function preU(tt, vol) {
  const T = vol ? PRE_V : PRE_G, n = T.length; if (tt <= 0) return 1; if (tt >= T[n - 1][0]) return 0;
  if (tt < T[1][0]) return T[1][1] + (1 - T[1][1]) * Math.pow(1 - tt / T[1][0], 1.5);      // the forward swing speeds up into the ball
  let i = 1; while (tt > T[i + 1][0]) i++;
  const m = j => { if (j <= 1 || j >= n - 1) return 0; const a = (T[j][1] - T[j - 1][1]) / (T[j][0] - T[j - 1][0]), b = (T[j + 1][1] - T[j][1]) / (T[j + 1][0] - T[j][0]); return 2 * a * b / (a + b || 1); };
  const h = T[i + 1][0] - T[i][0], t = (tt - T[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * T[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * T[i + 1][1] + (t3 - t2) * h * m(i + 1);
}
