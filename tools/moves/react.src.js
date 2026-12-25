// What people do after a point: moves by professional animators (Microsoft Rocketbox, MIT licence), bone by bone. Made by tools/moves/mk.sh from
// tools/moves/react.src.js and clips.json (change it there, not here). Two kinds: up - only the upper body, while the player walks on with the game's own
// steps (most points); the others - the whole figure, standing. The free left hand makes the fist, the right one holds the racket (th: how it lies in it).
const FPS = __FPS__, FF = __FF__, W = __W__, SEG = __SEG__, UPB = __UP__, FNB = __FN__;
const D = '__D__';
const F = '__F__';
// a, r: seconds to blend in and out; shout, smile: the face; h: where a close-up begins. up: 'l' the left arm, 'lr' both; sp, hd: how much trunk and head go along
const META = {
  u1: { up: 'l', a: 0.28, r: 0.42, sp: 0.8, hd: 0.8, shout: [[0, 0], [0.6, 0.35], [1.6, 0.25], [2.2, 0]] }, u2: { up: 'l', a: 0.28, r: 0.42, sp: 0.8, hd: 0.8, shout: [[0, 0], [0.6, 0.3], [1.6, 0.15], [2.2, 0]] },
  u3: { up: 'l', a: 0.22, r: 0.4, sp: 0.6, hd: 0.6, shout: [[0, 0], [0.4, 0.3], [0.9, 0.1], [1.3, 0]] }, u4: { up: 'l', a: 0.22, r: 0.4, sp: 0.8, hd: 0.7, shout: [[0, 0], [0.4, 0.45], [0.9, 0.2], [1.2, 0]] },
  r1: { a: 0.3, r: 0.5, h: 0.45, shout: [[0, 0.1], [0.35, 1], [1.5, 0.85], [2, 0.1]] }, r2: { a: 0.3, r: 0.5, h: 0.2, shout: [[0, 0.2], [0.3, 1], [1.2, 0.8], [1.6, 0.1]] }, r3: { a: 0.3, r: 0.5, h: 0.2, shout: [[0, 0.1], [0.35, 1], [1, 0.7], [1.4, 0.1]] },
  r4: { a: 0.3, r: 0.5, h: 0.2, shout: [[0, 0.1], [0.3, 0.9], [1.6, 0.6], [2.1, 0.1]] }, r5: { a: 0.3, r: 0.5, h: 0.2, shout: [[0, 0.1], [0.4, 0.9], [1.6, 0.6], [2.1, 0.1]] },
  w1: { a: 0.35, r: 0.5, h: 0.4, smile: 0.5, shout: [[0, 0.1], [0.5, 0.9], [2.4, 0.5], [3.4, 0.1]] }, w2: { a: 0.35, r: 0.5, h: 0.5, smile: 0.6, shout: [[0, 0.1], [0.7, 0.7], [2.4, 0.4], [3.8, 0]] },
  t3: { a: 0.3, r: 0.5, h: 0.4, smile: 0.3, shout: [[0, 0], [0.5, 0.7], [1.8, 0.6], [2.6, 0]] },
  im: { loop: 1, a: 0.4, r: 0.4 }, iw: { loop: 1, a: 0.4, r: 0.4 },      // standing at ease, round and round
  l1: { up: 'l', a: 0.3, r: 0.5, sp: 1, hd: 1 }, l2: { up: 'l', a: 0.25, r: 0.5, sp: 0.8, hd: 0.8 }, l5: { up: 'l', a: 0.35, r: 0.5, sp: 0.8, hd: 0.9 }, l6: { up: 'l', a: 0.35, r: 0.5, sp: 0.8, hd: 0.9 }, l3: { a: 0.3, r: 0.5, h: 0.3 }, l4: { a: 0.3, r: 0.5, h: 0.4 }
};
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new Int16Array(a.buffer); };
const open_ = (s, w) => { const q = bytes(s), n = q.length / w, M = new Float32Array(q.length); for (let c = 0; c < w; c++) { let s = 0; for (let i = 0; i < n; i++) { s = (s + q[c * n + i]) << 16 >> 16; M[i * w + c] = s / 4096; } } return M; };
let MB = null, MF = null; const body = () => MB || (MB = open_(D, W)), hand = () => MF || (MF = open_(F, FNB.length * 4));
const cl = (v, a, b) => v < a ? a : v > b ? b : v, es = t => t * t * (3 - 2 * t), lp = (a, b, k) => a + (b - a) * k;
const V = (x, y, d) => ({ x, y, d }), add = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.d + b.d * k), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.d - b.d), dot = (a, b) => a.x * b.x + a.y * b.y + a.d * b.d;
const unit = a => { const m = Math.sqrt(dot(a, a)) || 1; return V(a.x / m, a.y / m, a.d / m); }, mix = (a, b, k) => V(lp(a.x, b.x, k), lp(a.y, b.y, k), lp(a.d, b.d, k));
// a value over time: a number, or [time, value] pairs with soft corners
const env = (e, t) => { if (typeof e === 'number') return e; let i = 0; while (i < e.length - 2 && t > e[i + 1][0]) i++; const [a, x] = e[i], [b, y] = e[i + 1]; return lp(x, y, es(cl((t - a) / (b - a), 0, 1))); };
const R = new Float64Array(W), Q = new Float64Array(UPB.length * 4), Q0 = new Float64Array(UPB.length * 4), G = new Float64Array(FNB.length * 4), OQ = 8;
// the row at a moment, on a smooth curve through the frames
function row(m, w, o, n, f, out) {
  f = cl(f, 0, n - 1.0001); const i = f | 0, u = f - i, u2 = u * u, u3 = u2 * u, r = j => (o + cl(j, 0, n - 1)) * w, a = r(i - 1), b = r(i), c = r(i + 1), d = r(i + 2);
  const w0 = -0.5 * u3 + u2 - 0.5 * u, w1 = 1.5 * u3 - 2.5 * u2 + 1, w2 = -1.5 * u3 + 2 * u2 + 0.5 * u, w3 = 0.5 * u3 - 0.5 * u2; for (let j = 0; j < w; j++) out[j] = w0 * m[a + j] + w1 * m[b + j] + w2 * m[c + j] + w3 * m[d + j]; return out;
}
const at = (k, t) => row(body(), W, SEG[k][0], SEG[k][1], (META[k].loop ? t % reactLen(k) : t) * FPS / SEG[k][4], R);
export const REACTS = META, BONES = UPB, FINGERS_L = FNB;
export const reactLen = k => META[k] ? (SEG[k][1] - 1) / FPS * SEG[k][4] : 0;
// how much of the clip shows: it comes in fast and goes out over its last r seconds. reactOut: when that begins
export const reactOut = k => reactLen(k) - META[k].r, reactW = (k, t, cut) => { const T = reactLen(k); if (META[k] && META[k].loop) return 1; return !META[k] || t <= 0 || t >= T ? 0 : (cut ? 1 : es(cl(t / META[k].a, 0, 1))) * (1 - es(cl((t - T + META[k].r) / META[k].r, 0, 1))); };
// the feet take a little longer: they step from one stance into the other, one after the other, instead of sliding there
export const FEET = 0.42;
// where the figure has got to since the clip began: right, forward (metres, for legs of the length leg), and how far it has turned
export function reactRoot(k, t, leg) { if (META[k].up) return { x: 0, d: 0, yaw: 0 }; at(k, t); return { x: R[1] * leg, d: R[3] * leg, yaw: R[0] }; }
export function reactFace(k, t) { const c = META[k]; return { s: env(c.shout || 0, t), g: env(c.smile || 0, t) }; }
// the bones of a clip at a moment: q - turned against the bone they hang on, in the order of BONES; r - the same where the clip begins; f - the fingers of the left hand; th - how the racket lies in the hand
export function reactPose(k, t) { const s = SEG[k]; at(k, t); const o = OQ, th = R[W - 1]; for (let i = 0; i < Q.length; i++) Q[i] = R[o + i]; if (META[k].up) { const m = body(), b = s[0] * W + o; for (let i = 0; i < Q0.length; i++) Q0[i] = m[b + i]; } row(hand(), FNB.length * 4, s[2], s[3], t * FF / s[4], G); return { q: Q, r: Q0, f: G, th }; }
// the pelvis of a clip: which way an axis of it points (x left, y up, z ahead) -> body space (x right, y up, d ahead)
const axis = (x, y, z) => { const qx = R[4], qy = R[5], qz = R[6], qw = R[7], n = 1 / (Math.hypot(qx, qy, qz, qw) || 1), a = qx * n, b = qy * n, c = qz * n, w = qw * n, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); return [-(x + w * tx + b * tz - c * ty), y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx]; };
const L0 = OQ + UPB.length * 4, X0 = L0 + 16;      // (where legs and directions begin)
// lay the clip over the joints o of a figure with the measures B; the bones themselves are set later (o.mv). w: how much of it shows; y0: which way it was facing when the
// clip began; cut: it does not blend in; ox, od: how far the figure has walked on by itself since (a foot that still stands stays behind)
export function applyReact(o, k, t, w, B, ik, y0 = 0, cut = false, ox = 0, od = 0) {
  const c = META[k]; (o.mv || (o.mv = [])).push({ k, t, w }); if (c.up) return { y: 0, p: 0, r: 0 };
  at(k, t); const leg = B.thigh + B.shin, yaw = y0 + R[0], cy = Math.cos(yaw), sy = Math.sin(yaw), rv = (x, y, d) => V(x * cy + d * sy, y, -x * sy + d * cy), v3 = q => unit(rv(R[q], R[q + 1], R[q + 2]));
  const dir = (a, b, q) => unit(mix(unit(sub(o[b], o[a])), q, w)), mm = (a, b) => V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.d + b.d) / 2), fg = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  const pel = V(lp(o.pel.x, 0, w), lp(o.pel.y, 0.08 + R[2] * leg, w), lp(o.pel.d, 0, w)), hip = dir('hipL', 'hipR', unit(rv(...axis(-1, 0, 0)))), mid0 = mm(o.shL, o.shR), up0 = unit(sub(o.neck, o.pel));
  const upH = unit(mix(o.upH || up0, unit(rv(...axis(0, 1, 0))), w)), sh = dir('shL', 'shR', v3(X0)), upC = unit(mix(o.upC || up0, v3(X0 + 3), w)), tr = unit(mix(unit(sub(mid0, o.pel)), v3(X0 + 6), w)), hd = unit(mix(unit(sub(o.head, mid0)), v3(X0 + 9), w));
  const r = {}, mid = add(pel, tr, B.shUp); r.pel = pel; r.hipR = add(pel, hip, B.hw); r.hipL = add(pel, hip, -B.hw); r.shR = add(mid, sh, B.shW); r.shL = add(mid, sh, -B.shW); r.neck = add(mid, upC, B.neckUp); r.head = add(mid, hd, B.headUp);
  const uR = v3(X0 + 12), fR = v3(X0 + 15), uL = v3(X0 + 18), fL = v3(X0 + 21), a1 = dir('shR', 'elR', uR), a2 = dir('elR', 'hR', fR), b1 = dir('shL', 'elL', uL), b2 = dir('elL', 'hL', fL); r.elR = add(r.shR, a1, B.upper); r.hR = add(r.elR, a2, B.fore); r.elL = add(r.shL, b1, B.upper); r.hL = add(r.elL, b2, B.fore);
  r.dir = unit(mix(o.dir, v3(X0 + 24), w)); { const g = add(r.hR, a2, 0.06); r.grip = w > 0.999 ? g : mix(o.grip, g, w); }
  const rw = reactW(k, t, cut), wf = c.loop ? w : Math.min(cut ? 1 : cl(t / Math.max(c.a, FEET), 0, 1), 1 - cl((t - reactLen(k) + c.r) / c.r, 0, 1)) * (rw > 1e-6 ? cl(w / rw, 0, 1) : 0);
  for (const [s, i] of [['R', L0], ['L', L0 + 8]]) { const an = i, kp = i + 3, ft = i + 6;
    const wt = es(cl(wf * 1.9 - (s === 'L' ? 0.9 : 0), 0, 1)), far = Math.min(1, 0.55 / (Math.hypot(ox, od) || 1));
    const pt = cl(R[ft + 1], -0.3, 1.1), T = rv(R[an] * leg, 0.08 + Math.max(R[an + 1] * leg, pt > 0 ? 0.125 * Math.sin(pt) - 0.08 * (1 - Math.cos(pt)) : 0), R[an + 2] * leg); T.x -= ox * far; T.d -= od * far;
    const q = mix(o['an' + s], T, wt), f = s === 'L' ? -1 : 1; q.y += 4 * wt * (1 - wt) * Math.min(0.09, 0.3 * Math.hypot(o['an' + s].x - T.x, o['an' + s].d - T.d)); const p0 = unit(add(sub(o['kn' + s], mm(o['hip' + s], o['an' + s])), V(sy, 0, cy), 0.02)), l = ik(r['hip' + s], q, B.thigh, B.shin, unit(mix(p0, v3(kp), w))); r['kn' + s] = l.e; r['an' + s] = l.h;
    r['fy' + s] = fg(lp(0.55 * (o.twH || 0) + f * 0.16, o['fy' + s] || 0, o.fyW || 0), R[ft] + yaw, wt); r['pt' + s] = lp(o['pt' + s] || 0, pt, wt);
  }
  Object.assign(o, r); o.fh = null; o.upH = upH; o.upC = upC; o.upW = 1; o.fyW = 1; o.two = (o.two || 0) * (1 - w); o.cw = w; return { y: 0, p: 0, r: 0 };
}
