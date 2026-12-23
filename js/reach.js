// Balls that are too far away: the dive and the lunge. Both run on a clock on which t = 0 is the moment the ball is met,
// so the body is already on its way when the racket gets there.
//
// The dive (s = along the dive, y = up, n = sideways, toward the net): low last step onto the near foot, a push that
// stretches the body from the toes to the racket, the ball is met in the air, the hands take the fall, chest and belly
// slide, then up like an athlete: both hands under the shoulders, a foot under the hips, stand and turn to the net.
const RAD = Math.PI / 180, cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ez = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const m = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / m, a[1] / m, a[2] / m]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);

export const DIVE_T0 = 0.34, DIVE_END = 1.6, PUSH_S = -0.74;      // the clock starts this long before the ball; where the pushing foot stands (m behind the hips at contact)
const T = [-0.34, -0.18, -0.07, 0, 0.06, 0.13, 0.21, 0.36, 0.55, 0.74, 0.93, 1.12, 1.32, 1.55], N = T.length;
// how far the hips have come, counted from where they are at contact (the slide is shorter on a hard court: K)
const SP = [-1.32, -0.78, -0.32, 0, 0.26, 0.50, 0.71, 0.93, 1.02, 1.02, 1.05, 1.17, 1.26, 1.28];
const slope = (y, i) => {      // tangents of a curve that never overshoots its keys
  if (i <= 0) return (y[1] - y[0]) / (T[1] - T[0]); if (i >= N - 1) return (y[N - 1] - y[N - 2]) / (T[N - 1] - T[N - 2]);
  const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], d0 = (y[i] - y[i - 1]) / h0, d1 = (y[i + 1] - y[i]) / h1; if (d0 * d1 <= 0) return 0;
  const a = 2 * h1 + h0, b = h1 + 2 * h0; return (a + b) / (a / d0 + b / d1);
};
const seg = t => { let i = 0; while (i < N - 2 && t > T[i + 1]) i++; return i; };
const herm = (p0, m0, p1, m1, h, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * h * m1; };
export function diveS(t, K = 1) {
  t = cl(t, T[0], T[N - 1]); const i = seg(t), h = T[i + 1] - T[i], s = herm(SP[i], slope(SP, i), SP[i + 1], slope(SP, i + 1), h, (t - T[i]) / h);
  return s > 0.4 ? 0.4 + (s - 0.4) * K : s;
}
// per key: hip height (+ for a high ball), tilt of the hips and of the chest from upright, how far hips and chest are still turned to the net
const Y = [0.80, 0.655, 0.585, 0.50, 0.36, 0.24, 0.165, 0.155, 0.155, 0.33, 0.47, 0.66, 0.81, 0.89], YK = [0, 0.04, 0.12, 0.26, 0.22, 0.10, 0, 0, 0, 0, 0, 0, 0, 0];
const TH = [14, 31, 51, 67, 79, 88, 91, 91, 90, 78, 56, 31, 13, 4], TC = [26, 47, 63, 76, 81, 80, 83, 81, 83, 68, 66, 42, 20, 7], TK = [0, 3, 12, 27, 18, 6, 0, 0, 0, 0, 0, 0, 0, 0];
const RH = [0.4, 0.35, 0.4, 0.5, 0.35, 0.15, 0.04, 0, 0, 0, 0.03, 0.28, 0.7, 1], RC = [0.7, 0.8, 0.8, 0.76, 0.5, 0.22, 0.07, 0.03, 0, 0, 0.02, 0.2, 0.62, 1];
// legs: near leg (P, pushes off and later steps under the body), other leg (Q). [back swing of the thigh, spread, knee] in degrees,
// or a place for the ankle: 'push', 'ready' (where it stands at the end), or [s from the hips, y]
const LP = [[-28, 4, 62], 'push', 'push', 'push', [5, 4, 12], [9, 5, 26], [6, 6, 50], [2, 6, 44], [0, 5, 9], [-0.5, 0.16], 'ready', 'ready', 'ready', 'ready'];
const LQ = [[14, 5, 50], [16, 6, 72], [12, 9, 74], [8, 13, 52], [4, 12, 46], [6, 11, 60], [2, 11, 68], [0, 10, 40], [0, 9, 9], [-0.80, 0.17], [-0.72, 0.17], [-0.46, 0.25], [-0.27, 0.13], 'ready'];
// feet: how much they follow the shin (in the air) and how far the toes point away; standing: heel up (pitch)
const WP = [1, 0, 0, 0.1, 1, 1, 1, 1, 0.25, 0.3, 0, 0, 0, 0], FP = [0.3, 0.2, 0.2, 0.7, 0.85, 0.85, 0.8, 0.7, 0.4, 0.15, 0.1, 0, 0, 0], HP = [0.1, 0.12, 0.42, 0.95, 0.9, 0.9, 1.1, 1.25, 1.38, 0.5, 0.14, 0, 0, 0];
const WQ = [1, 1, 1, 1, 1, 1, 1, 1, 0.25, 0, 0, 0.6, 0.1, 0], FQ = [0.5, 0.5, 0.6, 0.7, 0.8, 0.85, 0.8, 0.7, 0.4, 0.2, 0.2, 0.35, 0.3, 0], HQ = [0.5, 0.5, 0.5, 0.6, 0.8, 0.9, 1.1, 1.25, 1.38, 1.3, 1.15, 0.9, 0.35, 0];
// the racket hand from its shoulder, and the racket: for a ball on the forehand side, and on the backhand side
const GF = [[0.10, -0.26, -0.16], [0.13, -0.12, -0.31], [0.36, -0.07, -0.24], null, [0.52, -0.14, 0.10]], DF = [[-0.05, 0.62, -0.78], [-0.22, 0.6, -0.77], [0.5, 0.16, -0.85], null, [0.86, -0.16, 0.48]];
const GB = [[0.30, -0.20, 0.16], [0.33, -0.17, 0.10], [0.45, -0.17, 0.02], null, [0.50, -0.24, 0.08]], DB = [[0.1, 0.78, -0.62], [0.18, 0.72, -0.67], [0.72, 0.28, -0.63], null, [0.86, -0.18, 0.47]];
// on the ground and up again (n = toward the racket side): [s, height above the court, n], racket
const GG = [[0.47, 0.06, 0.02], [0.49, 0.048, 0.05], [0.44, 0.048, 0.07], [0.05, 0.05, 0.17], [0.06, 0.05, 0.09], [0.13, 0.09, 0.05]], DG = [[0.86, -0.02, 0.42], [0.9, 0, 0.36], [0.94, 0, 0.3], [0.97, 0.01, -0.15], [0.97, 0.01, -0.2], [0.93, 0.12, -0.3]];
// the free hand: in the air from its shoulder; on the ground the palm takes the fall, then pushes
const FA = [[0.16, -0.26, 0.20], [0.20, -0.24, 0.24], [0.22, -0.28, 0.24], [0.26, -0.34, 0.20], [0.27, -0.40, 0.12]], FG = [[0.24, 0.035, 0.10], [0.15, 0.03, 0.17], [0.11, 0.03, 0.18], [-0.05, 0.03, 0.17], [0.00, 0.03, 0.09], [0.08, 0.05, 0.06]];

const up = a => [Math.sin(a), Math.cos(a), 0], fwd = (a, r) => [Math.cos(r) * Math.cos(a), -Math.cos(r) * Math.sin(a), Math.sin(r)];
function ik2(H, F, a, b, pole) {      // knee and foot for a hip, a place for the ankle and a direction for the knee
  const v = sub(F, H), l = len(v) || 1e-4, L = cl(l, Math.abs(a - b) + 0.03, (a + b) * 0.998), u = [v[0] / l, v[1] / l, v[2] / l], x = (a * a + L * L - b * b) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
  const q = nrm(add(pole, u, -dot(pole, u))); return [add(add(H, u, x), q, h), add(H, u, L)];
}
const tall = (h) => cl((h - 0.35) / 1.0, 0, 1);
// where the ball is on the line of the dive when the arm is stretched to it: hips to ball, along the court
function trunk(i, c) {
  const th = (TH[i] - TK[i] * c.k) * RAD, tc = (TC[i] - TK[i] * c.k) * RAD, uh = up(th), uc = up(tc), fh = fwd(th, RH[i] * c.aa), fc = fwd(tc, RC[i] * c.aa);
  const pel = [diveS(T[i], c.K), Y[i] + YK[i] * c.k + (i > 11 ? (c.D.hipY - 0.93) : 0), 0], D = c.D, C = add(pel, nrm(add(add([0, 0, 0], uh, 0.4), uc, 0.6)), D.shUp);
  return { pel, uh, uc, fh, fc, lh: cross(uh, fh), lc: cross(uc, fc), C };
}
const armL = D => (D.upper + D.fore) * 0.97 + 0.055 + 0.47;
export function diveReach(h, a, D) {
  const c = { k: tall(h), aa: Math.min(1.9, Math.abs(a)), K: 1, D }, q = trunk(3, c), sR = add(q.C, q.lc, (a < 0 ? -1 : 1) * D.shW), y = h - sR[1], l = armL(D);
  return sR[0] + Math.sqrt(Math.max(0.3, l * l - y * y - sR[2] * sR[2]));
}
const stand = (c, right) => { const x = right ? 0.21 : -0.21, d = 0.03; return [c.fin + x * c.sa + d * c.ca, 0.085, c.sd * (-x * c.ca + d * c.sa)]; };
function key(i, c) {
  const { D, sd } = c, q = trunk(i, c), P = add(q.pel, q.lh, D.hw), Q = add(q.pel, q.lh, -D.hw), o = [];
  const leg = (H, g, sg, right) => {
    if (typeof g === 'string' || g.length === 2) {
      const F = g === 'push' ? [PUSH_S + 0.06 * HP[i], 0.085 + 0.1 * Math.sin(Math.min(1.3, HP[i])), 0.02 * sg] : g === 'ready' ? stand(c, right) : [q.pel[0] + g[0], g[1], q.lh[2] * sg * 0.1];
      const pole = nrm(add(add(q.fh, [0.35, 0, 0]), q.lh, 0.22 * sg)), [k, a] = ik2(H, F, D.thigh, D.shin, pole); return [nrm(sub(k, H)), nrm(sub(a, k))];
    }
    const e = g[0] * RAD, b = g[1] * RAD, k = g[2] * RAD, t = nrm(add(add(add([0, 0, 0], q.uh, -Math.cos(e) * Math.cos(b)), q.fh, -Math.sin(e)), q.lh, sg * Math.sin(b) * Math.cos(e)));
    const bk = [-q.fh[0], -q.fh[1], -q.fh[2]], B = nrm(add(bk, t, -dot(bk, t))); return [t, add(add([0, 0, 0], t, Math.cos(k)), B, Math.sin(k))];
  };
  const lp = leg(P, LP[i], 1, sd > 0), lq = leg(Q, LQ[i], -1, sd < 0);
  // arms: rt = toward the racket side
  const rt = [q.lc[0] * sd, q.lc[1] * sd, q.lc[2] * sd], sR = add(q.C, rt, D.shW), sL = add(q.C, rt, -D.shW), ak = (D.upper + D.fore) / 0.6; let G, dir, H, pole;
  if (i === 3) { const v = nrm(sub(c.ball, sR)), m = Math.min(len(sub(c.ball, sR)), armL(D)); G = add(sR, v, m - 0.47); dir = v; }
  else if (i < 5) { const g = (sd > 0 ? GF : GB)[i]; G = add(sR, g, ak); dir = nrm((sd > 0 ? DF : DB)[i]); if (i === 4 || i === 2) dir = nrm([dir[0], dir[1] + (c.h - 0.6) * 0.35, dir[2]]); }
  else if (i < 11) { const g = GG[i - 5], d = DG[i - 5], z = Math.sign(rt[2]) || -sd; G = [sR[0] + g[0] * ak, g[1], sR[2] + g[2] * z]; dir = nrm([d[0], d[1], i < 8 ? d[2] : d[2] * z]); }
  else { const w = i === 11 ? 0.55 : 1; G = add(add(add(q.C, q.fc, 0.30), [0, -1, 0], mix(0.42, 0.40, w)), rt, mix(0.16, 0.06, w)); dir = nrm(add(add(add([0, 0, 0], q.fc, 0.72), [0, 1, 0], mix(0.25, 0.62, w)), rt, -0.1)); }
  if (i < 5) { H = add(sL, FA[i], ak); H = [H[0], Math.max(i > 3 ? 0.05 : 0.1, H[1]), H[2] - rt[2] * 0.06]; pole = nrm(add([-0.3, -0.5, 0], rt, -0.6)); }
  else if (i < 11) { const g = FG[i - 5], z = -(Math.sign(rt[2]) || -sd); H = [sL[0] + g[0] * ak, g[1], sL[2] + g[2] * z]; pole = nrm([-0.55, 0.45, 0.65 * z]); }
  else { const w = i === 11 ? 0.4 : 1; H = add(add(add(q.C, q.fc, mix(0.26, 0.36, w)), [0, -1, 0], mix(0.44, 0.30, w)), rt, mix(-0.16, 0.0, w)); pole = nrm(add([0, -1, 0], rt, -0.5)); }
  o.push(q.pel[1], ...q.uh, ...q.uc, ...q.fh, ...q.fc, ...lp[0], ...lp[1], ...lq[0], ...lq[1], ...sub(G, q.C), ...dir, ...sub(H, q.C), ...pole, WP[i], FP[i], HP[i], WQ[i], FQ[i], HQ[i]);
  return o;
}
const NRM = [1, 4, 7, 10, 13, 16, 19, 22, 28, 34];      // directions
/* t: the clock; o: a = direction (0 straight at the net, + to the racket side), h = height of the ball, ps = where the hips are now
   (s, measured from where they should be at contact), K = slide, e = [s, y, n] how far off the ball is from where the arm expects it.
   Everything comes back as seen from the player's own place: x to the racket side, y up, d toward the net. */
export function diveJoints(t, o, D) {
  const a = o.a, sd = a < 0 ? -1 : 1, sa = Math.sin(a), ca = Math.cos(a), c = { a, aa: Math.min(1.9, Math.abs(a)), sd, sa, ca, h: o.h, k: tall(o.h), K: o.K, D, fin: diveS(9, o.K) }, e = o.e || [0, 0, 0];
  c.ball = [diveReach(o.h, a, D) + e[0], o.h + e[1], e[2]];
  t = cl(t, T[0], T[N - 1]); const i = seg(t), h = T[i + 1] - T[i], u = (t - T[i]) / h, k = [i - 1, i, i + 1, i + 2].map(j => key(cl(j, 0, N - 1), c)), W = k[1].length, r = new Array(W);
  const tang = (j, w) => { if (j < 0 || j > N - 1) return 0; const y = [k[cl(j - 1, 0, N - 1) - i + 1], k[j - i + 1], k[cl(j + 1, 0, N - 1) - i + 1]].map(q => q && q[w]);
    if (j === 0) return (y[2] - y[1]) / (T[1] - T[0]); if (j === N - 1) return (y[1] - y[0]) / (T[N - 1] - T[N - 2]); const h0 = T[j] - T[j - 1], h1 = T[j + 1] - T[j], d0 = (y[1] - y[0]) / h0, d1 = (y[2] - y[1]) / h1; if (d0 * d1 <= 0) return 0; const A = 2 * h1 + h0, B = h1 + 2 * h0; return (A + B) / (A / d0 + B / d1); };
  for (let w = 0; w < W; w++) r[w] = herm(k[1][w], tang(i, w), k[2][w], tang(i + 1, w), h, u);
  for (const j of NRM) { const v = nrm([r[j], r[j + 1], r[j + 2]]); r[j] = v[0]; r[j + 1] = v[1]; r[j + 2] = v[2]; }
  const g = j => [r[j], r[j + 1], r[j + 2]], ps = o.ps, V = v => { const s = v[0] - ps, n = v[2] * sd; return { x: s * sa - n * ca, y: v[1], d: s * ca + n * sa }; }, Vd = v => ({ x: v[0] * sa - v[2] * sd * ca, y: v[1], d: v[0] * ca + v[2] * sd * sa });
  const uh = g(1), uc = g(4), ortho = (f, q) => nrm(add(f, q, -dot(f, q))), fh = ortho(g(7), uh), fc = ortho(g(10), uc), lh = cross(uh, fh), lc = cross(uc, fc), rt = [lc[0] * sd, lc[1] * sd, lc[2] * sd];
  const pel = [ps, r[0], 0], C = add(pel, nrm(add(add([0, 0, 0], uh, 0.4), uc, 0.6)), D.shUp), hP = add(pel, lh, D.hw), hQ = add(pel, lh, -D.hw), sR = add(C, rt, D.shW), sL = add(C, rt, -D.shW);
  // legs; a foot that stands on the court stays exactly where it is
  const plant = (H, th, sh, F, w, pole) => { let kn = add(H, th, D.thigh), an = add(kn, sh, D.shin); if (w > 0) { const pl = sub(kn, add(H, sub(an, H), 0.5)), [k2, a2] = ik2(H, F, D.thigh, D.shin, pole || (len(pl) > 0.02 ? nrm(pl) : fh)); kn = add(kn, sub(k2, kn), w); an = add(an, sub(a2, an), w); } return [kn, an]; };
  const pitP = r[39], wPush = t < 0 ? ez((t + 0.27) / 0.09) : 1 - ez((t - 0.012) / 0.03), st1 = stand(c, sd > 0);
  let F1 = [PUSH_S + 0.06 * pitP, 0.085 + 0.1 * Math.sin(Math.min(1.3, pitP)), 0.02], w1 = wPush, po1 = null;
  if (t > 0.5) {      // getting up: this foot swings from behind to under the chest
    const w = ez((t - 0.58) / 0.35), P0 = hP; F1 = [mix(ps - 0.84, st1[0], w), mix(0.15, st1[1], w) + 0.11 * Math.sin(Math.PI * w), mix(P0[2] * 1.4, st1[2], w)]; w1 = ez((t - 0.54) / 0.1);
    const q = ez((t - 0.78) / 0.25); po1 = nrm(add([mix(0.25, 1, q), mix(0.45, 0.2, q), 0], lh, mix(1, 0.25, q)));      // the knee goes out to the side, then up under the shoulder
  }
  const legP = plant(hP, g(13), g(16), F1, w1, po1), legQ = plant(hQ, g(19), g(22), stand(c, sd < 0), ez((t - 1.32) / 0.12));
  // neither knee nor foot goes into the court: a foot that would is lifted, and the leg bends for it
  const clear = (H, [kn, an], W, fp, hp) => {
    kn[1] = Math.max(0.085, kn[1]); const sh = nrm(sub(an, kn)), m = sub(kn, add(H, sub(an, H), 0.5)), q = add(m, sh, -dot(m, sh)), kf = nrm(len(q) > 0.06 ? q : add(fh, sh, -dot(fh, sh))), a = 1.15 * fp, zy = mix(-Math.sin(hp), kf[1] * Math.cos(a) + sh[1] * Math.sin(a), W), yy = mix(Math.cos(hp), kf[1] * Math.sin(a) - sh[1] * Math.cos(a), W);
    const need = 0.03 - (an[1] + Math.min(0.14 * zy, W * 0.2 * zy) - 0.06 * yy); if (need <= 0) return [kn, an]; const F = [an[0], an[1] + need, an[2]], z = ik2(H, F, D.thigh, D.shin, len(q) > 0.03 ? nrm(q) : kf); z[0][1] = Math.max(0.07, z[0][1]); return z;
  };
  const [kP, aP] = clear(hP, legP, r[37], r[38], r[39]), [kQ, aQ] = clear(hQ, legQ, r[40], r[41], r[42]);
  // racket arm: through the ball at contact, wherever it really is; never through the court
  let G = add(C, g(25)), dir = g(28), H = add(C, g(31)); const hit = t < 0 ? ez((t + 0.05) / 0.05) : 1 - ez(t / 0.05);
  if (hit > 0) { const v = sub(c.ball, sR), l = len(v), m = Math.min(l, armL(D)) - 0.47, n = nrm(v); G = add(G, sub(add(sR, n, m), G), hit); dir = nrm(add(dir, sub(n, dir), hit)); }
  G[1] = Math.max(0.045, G[1]); if (G[1] + dir[1] * 0.64 < 0.02) dir = nrm([dir[0], (0.02 - G[1]) / 0.64, dir[2]]);
  H[1] = Math.max(0.03, H[1]);
  const arm = (S, X, pole) => ik2(S, X, D.upper, D.fore, pole), [eL, wL] = arm(sL, H, g(34)), eR = arm(sR, G, nrm(add(add([-0.35, t > 0.1 ? 0.35 : -0.5, 0], rt, 0.6), [0, 0, 0])))[0];
  const floor = ez((0.22 - wL[1]) / 0.14) * (t > 0 ? 1 : 0), f = nrm(sub(wL, eL)), out = { w: 1, sd, pel: V(pel), hipR: V(sd > 0 ? hP : hQ), hipL: V(sd > 0 ? hQ : hP), shR: V(sR), shL: V(sL), neck: V(add(C, uc, D.neckUp)), head: V(add(add(C, uc, D.headUp * 0.96), fc, 0.03)),
    elR: V(eR), hR: V(add(G, dir, -0.05)), elL: V(eL), hL: V(wL), knR: V(sd > 0 ? kP : kQ), anR: V(sd > 0 ? aP : aQ), knL: V(sd > 0 ? kQ : kP), anL: V(sd > 0 ? aQ : aP), grip: V(G), dir: Vd(dir), upH: Vd(uh), upC: Vd(uc) };
  const ft = sd > 0 ? { R: [r[37], r[38], r[39]], L: [r[40], r[41], r[42]] } : { L: [r[37], r[38], r[39]], R: [r[40], r[41], r[42]] };
  out.fa = { L: ft.L[0], R: ft.R[0], pL: ft.L[1], pR: ft.R[1] }; out.ptL = ft.L[2]; out.ptR = ft.R[2];
  // toes: along the dive while down, turned out for the push, to the net at the end
  const tn = ez((t - 0.95) / 0.45), yw = a * mix(t < 0.02 ? 0.72 : 1, 0, tn); out.fyR = yw + 0.16 * tn; out.fyL = yw - 0.16 * tn;
  // the strings: to the net at contact, flat on the court afterwards
  const fl = ez((t - 0.03) / 0.09) * (1 - ez((t - 0.86) / 0.15)); { const q = nrm([0, mix(0.16 * sd, -1, fl), sd * (1 - fl)]); out.nf = { x: q[0], y: q[1], d: q[2] }; } out.wf = t < 0.03 ? 2.6 * hit : 1.6 * fl;
  // the free palm: flat on the court, fingers ahead
  if (floor > 0) out.fh = { w: floor, b: -Math.asin(cl(-f[1], 0, 0.97)), t: Vd(rt), k: -0.8 };
  return out;
}

/* The lunge: a long last step toward the ball, the foot lands as the racket gets there, the hips sink, the other leg stays
   behind on its toes; then the near leg pushes the body back. */
export const LUNGE_T0 = 0.32, LUNGE_END = 0.78;
export function lungeAt(t) { return t < 0 ? ez((t + LUNGE_T0) / (LUNGE_T0 - 0.02)) : t < 0.27 ? 1 : 1 - ez((t - 0.27) / (LUNGE_END - 0.3)); }
// how long a step a ball at this distance needs (0..1)
export function lungeSize(d, far) { return cl((d - 1.12) / (far - 1.12), 0, 1); }
// which foot leads: the near one, or (backhand with one hand, slices, volleys) the other one crosses over: 1 = right, -1 = left
export function lungeLeg(kind, type, oneH) { return kind === 'fh' ? 1 : kind === 'vfh' ? -1 : kind === 'bh' && !oneH && type !== 'slice' && type !== 'drop' ? -1 : 1; }
