const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new Int16Array(a.buffer); };
let M = null; const N = () => { if (M) return M; const q = bytes(D), n = q.length / W; M = new Float32Array(q.length); for (let c = 0; c < W; c++) { let s = 0; for (let i = 0; i < n; i++) { s = (s + q[c * n + i]) << 16 >> 16; M[i * W + c] = s / 4096; } } return M; };
const cl = (v, a, b) => v < a ? a : v > b ? b : v, es = t => t * t * (3 - 2 * t), lp = (a, b, k) => a + (b - a) * k;
const V = (x, y, d) => ({ x, y, d }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.d + b.d * k), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.d - b.d), dot = (a, b) => a.x * b.x + a.y * b.y + a.d * b.d;
const unit = a => { const m = Math.sqrt(dot(a, a)) || 1; return V(a.x / m, a.y / m, a.d / m); }, mix = (a, b, k) => V(lp(a.x, b.x, k), lp(a.y, b.y, k), lp(a.d, b.d, k)), cross = (a, b) => V(a.y * b.d - a.d * b.y, a.d * b.x - a.x * b.d, a.x * b.y - a.y * b.x);
// a value over time: a number, or [time, value] pairs with soft corners
const env = (e, t) => { if (typeof e === 'number') return e; let i = 0; while (i < e.length - 2 && t > e[i + 1][0]) i++; const [a, x] = e[i], [b, y] = e[i + 1]; return lp(x, y, es(cl((t - a) / (b - a), 0, 1))); };
const R = new Float64Array(W);
function at(k, t) {      // the row at a moment, on a smooth curve through the frames
  const [o, n] = SEG[k], m = N(), f = cl(t * FPS, 0, n - 1.0001), i = f | 0, u = f - i, u2 = u * u, u3 = u2 * u, r = j => (o + cl(j, 0, n - 1)) * W, a = r(i - 1), b = r(i), c = r(i + 1), d = r(i + 2);
  const w0 = -0.5 * u3 + u2 - 0.5 * u, w1 = 1.5 * u3 - 2.5 * u2 + 1, w2 = -1.5 * u3 + 2 * u2 + 0.5 * u, w3 = 0.5 * u3 - 0.5 * u2; for (let j = 0; j < W; j++) R[j] = w0 * m[a + j] + w1 * m[b + j] + w2 * m[c + j] + w3 * m[d + j]; return R;
}
export const REACTS = META;
export const reactLen = k => META[k] ? (SEG[k][1] - 1) / FPS : 0;
// how much of the clip shows: it comes in fast and goes out over its last r seconds. reactOut: when that begins
export const reactOut = k => reactLen(k) - META[k].r, reactW = (k, t, cut) => { const T = reactLen(k); return !META[k] || t <= 0 || t >= T ? 0 : (cut ? 1 : es(cl(t / META[k].a, 0, 1))) * (1 - es(cl((t - T + META[k].r) / META[k].r, 0, 1))); };
// the feet take a little longer: they step from one stance into the other, one after the other, instead of sliding there
export const FEET = 0.42;
// where the figure has got to since the clip began: right, forward (metres, for legs of the length leg), and how far it has turned
export function reactRoot(k, t, leg) { at(k, t); return { x: R[1] * leg, d: R[3] * leg, yaw: R[0] }; }
export function reactFace(k, t) { const c = META[k]; return { s: env(c.shout || 0, t), g: env(c.smile ?? 0.5, t) }; }
// lay the clip over the joints o of a figure with the measures B. w: how much of it shows; y0: which way it was facing when the clip began; cut: it does not blend in;
// ox, od: how far the figure has walked on by itself since (a foot that still stands stays behind)
export function applyReact(o, k, t, w, B, ik, y0 = 0, cut = false, ox = 0, od = 0) {
  at(k, t); const c = META[k], leg = B.thigh + B.shin, yaw = y0 + R[0], cy = Math.cos(yaw), sy = Math.sin(yaw), rv = (x, y, d) => V(x * cy + d * sy, y, -x * sy + d * cy), v3 = q => unit(rv(R[q], R[q + 1], R[q + 2]));
  const dir = (a, b, q) => unit(mix(unit(sub(o[b], o[a])), q, w)), mm = (a, b) => V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.d + b.d) / 2), fg = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  const pel = V(lp(o.pel.x, 0, w), lp(o.pel.y, 0.08 + R[2] * leg, w), lp(o.pel.d, 0, w)), hip = dir('hipL', 'hipR', v3(4)), mid0 = mm(o.shL, o.shR), up0 = unit(sub(o.neck, o.pel));
  const upH = unit(mix(o.upH || up0, v3(7), w)), tr = unit(mix(unit(sub(mid0, o.pel)), v3(10), w)), sh = dir('shL', 'shR', v3(13)), upC = unit(mix(o.upC || up0, v3(16), w)), hd = unit(mix(unit(sub(o.head, mid0)), v3(19), w));
  const r = {}, mid = add(pel, tr, B.shUp); r.pel = pel; r.hipR = add(pel, hip, B.hw); r.hipL = add(pel, hip, -B.hw);
  const uR = v3(28), fR = v3(31), rk = v3(34), uL = v3(37), fL = v3(40), tL = v3(43), lift = u => cl((u.y + 0.35) / 1.1, 0, 1);      // (a raised arm lifts the shoulder and brings it in)
  const S = (s, u) => add(add(mid, sh, s * (B.shW - 0.018 * lift(u) * w)), upC, 0.045 * lift(u) * w); r.shR = S(1, uR); r.shL = S(-1, uL); r.neck = add(mid, upC, B.neckUp); r.head = add(mid, hd, B.headUp);
  const a1 = dir('shR', 'elR', uR), a2 = dir('elR', 'hR', fR), b1 = dir('shL', 'elL', uL), b2 = dir('elL', 'hL', fL); r.elR = add(r.shR, a1, B.upper); r.hR = add(r.elR, a2, B.fore); r.elL = add(r.shL, b1, B.upper); r.hL = add(r.elL, b2, B.fore);
  r.dir = unit(mix(o.dir, rk, w)); { const g = add(r.hR, a2, 0.06); r.grip = w > 0.999 ? g : mix(o.grip, g, w); }
  const rw = reactW(k, t, cut), wf = Math.min(cut ? 1 : cl(t / Math.max(c.a, FEET), 0, 1), 1 - cl((t - reactLen(k) + c.r) / c.r, 0, 1)) * (rw > 1e-6 ? cl(w / rw, 0, 1) : 0);
  for (const [s, an, kp, ft] of [['R', 46, 49, 52], ['L', 54, 57, 60]]) {
    const wt = es(cl(wf * 1.9 - (s === 'L' ? 0.9 : 0), 0, 1)), far = Math.min(1, 0.55 / (Math.hypot(ox, od) || 1));
    const pt = cl(R[ft + 1], -0.3, 1.1), T = rv(R[an] * leg, 0.08 + Math.max(R[an + 1] * leg, pt > 0 ? 0.125 * Math.sin(pt) - 0.08 * (1 - Math.cos(pt)) : 0), R[an + 2] * leg); T.x -= ox * far; T.d -= od * far;
    const q = mix(o['an' + s], T, wt), f = s === 'L' ? -1 : 1; q.y += 4 * wt * (1 - wt) * Math.min(0.09, 0.3 * Math.hypot(o['an' + s].x - T.x, o['an' + s].d - T.d)); const p0 = unit(add(sub(o['kn' + s], mm(o['hip' + s], o['an' + s])), V(sy, 0, cy), 0.02)), l = ik(r['hip' + s], q, B.thigh, B.shin, unit(mix(p0, v3(kp), w))); r['kn' + s] = l.e; r['an' + s] = l.h;
    r['fy' + s] = fg(lp(0.55 * (o.twH || 0) + f * 0.16, o['fy' + s] || 0, o.fyW || 0), R[ft] + yaw, wt); r['pt' + s] = lp(o['pt' + s] || 0, pt, wt);
  }
  Object.assign(o, r); o.fh = { t: tL, m: tL, k: env(c.fist ?? 0.9, t), b: 0, w }; o.upH = upH; o.upC = upC; o.upW = 1; o.fyW = 1; o.two = (o.two || 0) * (1 - w); o.cw = w;
  // the face, seen from the chest
  const F = v3(22), Hu = v3(25), Z = unit(cross(v3(13), v3(16))), X = v3(13), Y = v3(16), h = c.hd || [1, 0], z = rv(0, 0, 1), sg = dot(Z, z) < 0 ? -1 : 1; return { y: Math.atan2(dot(F, X), sg * dot(F, Z)), p: h[0] * Math.asin(cl(dot(F, Y), -1, 1)) + env(h[1], t), r: 0.7 * Math.asin(cl(dot(Hu, X), -1, 1)) };
}
