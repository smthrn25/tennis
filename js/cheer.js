// Celebrations, written as joint angles instead of places for the hands: a fist pump is an elbow that snaps shut and
// opens again, with the palm turned to the face, and that is what the eye checks. Everything is body space
// (x right, y up, d to the net). Arm directions are [out, up, forward] seen from the chest, out = away from the body
// for either arm, so they follow the trunk when it leans or turns.
//   dy how far the hips drop, px pd hip shift, hy ty hip and chest turn (+ = to the right), ln lean, sb side bend,
//   hp hw head up / to the right, la lb upper arm and forearm of the free arm, lr its roll (0 thumb up, + palm to the
//   face), lk 1 = fist, 0 = loose, -1 = open hand, lw wrist (+ = bent to the palm), ra rb the racket arm, rd the
//   racket's shaft (40-95 deg from the forearm), fl fr feet, hl hr heels up, ht head tilted to the side, yw a turn of
//   the whole figure. hops: [from, to, height] - off the ground on a real parabola, the knees giving before and after
const F = { dy: 1, px: 1, pd: 1, hy: 1, ty: 1, ln: 1, sb: 1, hp: 1, hw: 1, la: 3, lb: 3, lr: 1, lk: 1, lw: 1, ra: 3, rb: 3, rd: 3, fl: 3, fr: 3, hl: 1, hr: 1, ht: 1, yw: 1 };
const AT = {}; let NF = 0; for (const k in F) { AT[k] = NF; NF += F[k]; }
const STAND = { dy: 0.02, px: 0, pd: 0, hy: 0, ty: 0, ln: 0.03, sb: 0, hp: 0, hw: 0, la: [0.16, -0.98, 0.06], lb: [0.06, -0.9, 0.42], lr: 0, lk: 0, lw: 0,
  ra: [0.2, -0.97, -0.04], rb: [0.04, -0.72, 0.69], rd: [-0.12, 0.2, 0.97], fl: [-0.18, 0.08, 0.05], fr: [0.18, 0.08, -0.02], hl: 0, hr: 0, ht: 0, yw: 0 };

// a clip: length, seconds to blend in and out, the pose it starts from, keys [time, what changes]. Each key keeps
// what the one before it said. Between keys: a monotone cubic (it passes through every key and never swings past one)
function clip(T, a, r, base, keys, o = {}) {
  const x = [], y = []; let p = Object.assign({}, STAND, base);
  for (const [t, k] of keys) { p = Object.assign({}, p, k); const v = new Float64Array(NF); for (const f in F) if (F[f] === 1) v[AT[f]] = p[f]; else for (let j = 0; j < F[f]; j++) v[AT[f] + j] = p[f][j]; x.push(t); y.push(v); }
  const n = x.length, m = y.map(() => new Float64Array(NF));
  for (let i = 1; i < n - 1; i++) for (let c = 0; c < NF; c++) {
    const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], d0 = (y[i][c] - y[i - 1][c]) / h0, d1 = (y[i + 1][c] - y[i][c]) / h1;
    if (d0 * d1 > 0) { const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; m[i][c] = (w0 + w1) / (w0 / d0 + w1 / d1); }
  }
  return Object.assign({ T, a, r, x, y, m, shout: 0, smile: 1 }, o);
}
// the racket arm while the other one celebrates: elbow bent, racket up and out of the way
const CARRY = { ra: [0.3, -0.93, -0.2], rb: [0.2, -0.3, 0.93], rd: [0.1, 0.72, 0.68] };
// both fists up by the cheeks, the racket held upright (how the bouncy ones begin)
const FISTS = { la: [0.24, -0.86, 0.44], lb: [-0.14, 0.86, 0.5], lr: 0.75, lk: 1, ra: [0.3, -0.86, 0.4], rb: [0.1, 0.66, 0.74], rd: [-0.04, 0.88, -0.46], fl: [-0.13, 0.08, 0.02], fr: [0.13, 0.08, 0] };
const DOWN = { la: [0.24, -0.93, 0.26], lb: [-0.08, 0.5, 0.86], ra: [0.3, -0.93, 0.2], rb: [0.1, 0.3, 0.95], rd: [0, 0.95, -0.2] };
// arms thrown wide and high
const WIDE = { la: [0.74, 0.58, 0.34], lb: [0.5, 0.85, 0.16], lr: -0.5, lk: -0.8, ra: [0.74, 0.54, 0.4], rb: [0.5, 0.82, 0.27], rd: [0.3, 0.94, -0.16] };
export const CLIPS = {
  // yay, yay, yay: three little hops with both fists by the cheeks, the head tipping from side to side
  h0: clip(1.55, 0.1, 0.32, FISTS, [
    [0, { ...DOWN, dy: 0.05 }], [0.14, { ...DOWN, dy: 0.06, ln: 0.09, hp: -0.06 }], [0.3, { ...FISTS, la: [0.28, -0.66, 0.7], lb: [-0.12, 0.93, 0.34], ra: [0.34, -0.68, 0.65], ln: 0, dy: 0.02, ht: 0.2, hp: 0.12 }],
    [0.47, { ...DOWN, dy: 0.05, ln: 0.08, ht: 0.05, hp: -0.05 }], [0.62, { ...FISTS, la: [0.28, -0.66, 0.7], lb: [-0.12, 0.93, 0.34], ra: [0.34, -0.68, 0.65], ln: 0, dy: 0.02, ht: -0.2, hp: 0.12 }],
    [0.79, { ...DOWN, dy: 0.05, ln: 0.08, ht: -0.05, hp: -0.05 }], [0.95, { ...FISTS, la: [0.3, -0.6, 0.74], lb: [-0.1, 0.95, 0.3], ra: [0.36, -0.62, 0.7], ln: -0.02, dy: 0.01, ht: 0.2, hp: 0.16 }],
    [1.14, { ...DOWN, dy: 0.06, ln: 0.08, ht: 0.06, hp: 0 }], [1.32, { ...FISTS, dy: 0.02, ln: 0.03, ht: 0.08, hp: 0.06 }], [1.55, { la: STAND.la, lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0.2, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd, ht: 0 }]],
    { shout: 0.95, hops: [[0.18, 0.44, 0.13], [0.5, 0.76, 0.13], [0.82, 1.1, 0.17]] }),
  // a happy wiggle: hips one way, fists the other, twice each way
  h1: clip(1.7, 0.12, 0.34, FISTS, (() => {
    const A = { px: 0.095, hy: -0.26, ty: 0.26, sb: -0.15, ht: 0.22, la: [0.3, -0.66, 0.68], lb: [-0.1, 0.94, 0.32], ra: [0.3, -0.94, 0.14], rb: [0.1, 0.34, 0.93], rd: [0, 0.94, -0.28] }, B = { px: -0.095, hy: 0.26, ty: -0.26, sb: 0.15, ht: -0.22, la: [0.26, -0.95, 0.16], lb: [-0.06, 0.42, 0.9], ra: [0.36, -0.66, 0.66], rb: [0.08, 0.88, 0.46], rd: [-0.04, 0.72, -0.69] }, M = { dy: 0.085, px: 0, hy: 0, ty: 0, sb: 0, ht: 0 };
    const k = [[0, { ...DOWN, dy: 0.04, fl: [-0.2, 0.08, 0.04], fr: [0.2, 0.08, 0] }]]; let t = 0.18; for (const q of [A, B, A, B, A]) { k.push([t, { ...q, dy: 0.02, hl: q === A ? 0.5 : 0, hr: q === A ? 0 : 0.5 }]); if (t < 1.2) k.push([t + 0.12, { ...M, hl: 0.1, hr: 0.1 }]); t += 0.25; }
    k.push([1.42, { ...M, dy: 0.03, hl: 0, hr: 0 }], [1.7, { la: STAND.la, lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0.2, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd }]); return k; })()),
  // a big wave to everybody, up on the toes of one foot and then the other
  h2: clip(1.85, 0.16, 0.36, {}, (() => {
    const O = { la: [0.46, 0.7, 0.36], lb: [0.55, 0.83, 0.1], sb: 0.07, px: -0.03, ht: -0.16, hl: 0, hr: 0.45 }, I = { la: [0.4, 0.76, 0.36], lb: [-0.2, 0.96, 0.16], sb: 0.02, px: 0.01, ht: 0.12, hl: 0.45, hr: 0 };
    const k = [[0, { la: [0.3, -0.7, 0.62], lb: [0, 0.7, 0.7], lr: 0, lk: -0.2, dy: 0.05 }]]; let t = 0.24; for (const q of [O, I, O, I, O, I]) { k.push([t, { ...q, lr: -0.7, lk: -0.9, dy: q === O ? 0 : 0.03, hp: 0.12, ty: q === O ? -0.1 : 0.06 }]); t += 0.2; }
    k.push([1.5, { la: [0.38, -0.3, 0.86], lb: [0, 0.9, 0.42], lk: -0.4, lr: -0.2, sb: 0, px: 0, ht: 0, hl: 0, hr: 0, hp: 0, ty: 0, dy: 0.03 }], [1.85, { la: STAND.la, lb: STAND.lb, lr: 0, lk: 0 }]); return k; })(), { shout: 0.95 }),
  // round in the air once and - ta-da! - landed with the arms wide open
  h3: clip(1.6, 0.1, 0.3, FISTS, [
    [0, { ...DOWN, dy: 0.05 }], [0.17, { la: [0.1, -0.9, 0.42], lb: [-0.45, 0.2, 0.87], ra: [0.34, -0.9, -0.1], rb: [0.2, 0.1, 0.97], rd: [0.1, 0.9, -0.3], ty: 0.4, hy: 0.16, dy: 0.11, ln: 0.1, yw: 0 }], [0.36, { ...FISTS, ty: 0, hy: 0, dy: 0, ln: 0, hp: 0.06, yw: 2.6 }],
    [0.62, { ...DOWN, dy: 0.05, ln: 0.06, yw: 6.2832 }], [0.8, { ...WIDE, dy: 0.03, ln: -0.08, hp: 0.2, ht: 0.14, fl: [-0.24, 0.08, 0.1], fr: [0.24, 0.08, -0.06] }], [0.95, { dy: 0.05, hp: 0.16 }], [1.08, { dy: 0.02, ht: -0.1, hp: 0.2 }], [1.22, { dy: 0.04, ht: -0.1 }],
    [1.6, { la: STAND.la, lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd, ht: 0, hp: 0, ln: 0.03, dy: 0.02, fl: STAND.fl, fr: STAND.fr }]], { shout: 0.95, hops: [[0.2, 0.6, 0.26]] }),
  // two star jumps: arms and legs flung out in the air, everything in again on the ground
  h4: clip(1.6, 0.1, 0.3, FISTS, [
    [0, { ...DOWN, dy: 0.05 }], [0.17, { ...DOWN, dy: 0.12, ln: 0.14, hp: -0.1 }], [0.36, { ...WIDE, la: [0.88, 0.36, 0.3], lb: [0.72, 0.66, 0.2], ra: [0.88, 0.34, 0.34], rb: [0.7, 0.64, 0.3], rd: [0.62, 0.78, 0.05], dy: -0.01, ln: -0.06, hp: 0.16, fl: [-0.36, 0.08, 0.02], fr: [0.36, 0.08, 0] }],
    [0.58, { ...DOWN, dy: 0.12, ln: 0.13, hp: -0.06, fl: [-0.17, 0.08, 0.03], fr: [0.17, 0.08, 0] }], [0.68, { ...DOWN, dy: 0.13, ln: 0.14 }], [0.9, { ...WIDE, la: [0.88, 0.36, 0.3], lb: [0.72, 0.66, 0.2], ra: [0.88, 0.34, 0.34], rb: [0.7, 0.64, 0.3], rd: [0.62, 0.78, 0.05], dy: -0.01, ln: -0.06, hp: 0.2, fl: [-0.38, 0.08, 0.02], fr: [0.38, 0.08, 0] }],
    [1.15, { ...DOWN, dy: 0.1, ln: 0.1, hp: 0.04, fl: [-0.18, 0.08, 0.04], fr: [0.18, 0.08, -0.01] }], [1.32, { dy: 0.03, ln: 0.03 }], [1.6, { la: STAND.la, lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0.1, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd }]], { shout: 0.95, hops: [[0.21, 0.54, 0.24], [0.73, 1.09, 0.27]] }),
  // look at these arms! both flexed, a dip, and once more to the other side
  h5: clip(1.6, 0.14, 0.32, {}, (() => {
    const X = { la: [0.95, 0.16, 0.26], lb: [-0.3, 0.92, 0.26], lr: 1.2, lk: 1, lw: 0.3, ra: [0.95, 0.12, 0.28], rb: [-0.18, 0.94, 0.3], rd: [0.42, 0.52, 0.74], ln: -0.07, hp: 0.1 };
    return [[0, { la: [0.4, -0.8, 0.45], lb: [0, 0.4, 0.92], lr: 0.6, lk: 0.8, ra: [0.4, -0.82, 0.4], rb: [0.1, 0.3, 0.95], rd: [0, 0.9, 0.2], dy: 0.06 }], [0.26, { ...X, dy: -0.01, ty: 0.26, hy: 0.1, hw: 0.3, ht: 0.1, hl: 0.4, hr: 0.4, fl: [-0.22, 0.08, 0.06], fr: [0.22, 0.08, -0.04] }], [0.42, { dy: 0.09, hl: 0, hr: 0 }], [0.56, { dy: 0.02 }], [0.7, { la: [0.92, -0.1, 0.36], ra: [0.92, -0.12, 0.36], dy: 0.1, ty: 0, hy: 0, hw: 0 }],
      [0.88, { ...X, dy: -0.01, ty: -0.26, hy: -0.1, hw: -0.3, ht: -0.1, hl: 0.4, hr: 0.4 }], [1.04, { dy: 0.09, hl: 0, hr: 0 }], [1.18, { dy: 0.03, hp: 0.14 }], [1.6, { la: STAND.la, lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0.2, lw: 0, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd, ty: 0, hy: 0, hw: 0, ht: 0, hp: 0, ln: 0.03, dy: 0.02 }]]; })()),
  // the match is won: hopping round on the spot with both arms in the air, on and on
  yay: clip(3.3, 0.12, 0.4, { ...FISTS }, (() => {
    const U = { la: [0.5, 0.78, 0.36], lb: [0.22, 0.95, 0.2], lr: 0.3, lk: 0.8, ra: [0.52, 0.76, 0.38], rb: [0.26, 0.94, 0.22], rd: [-0.2, 0.84, -0.5], fl: [-0.14, 0.08, 0.02], fr: [0.14, 0.08, 0] }, L = { la: [0.56, 0.44, 0.7], lb: [0.1, 0.96, 0.24], ra: [0.58, 0.42, 0.7], rb: [0.14, 0.94, 0.3] };
    const k = [[0, { ...DOWN, dy: 0.05 }], [0.17, { ...DOWN, dy: 0.13, ln: 0.12, hp: -0.05 }]]; let t = 0.38; for (let i = 0; i < 6; i++) { k.push([t, { ...U, dy: 0, ln: -0.04, hp: 0.26, ht: i % 2 ? -0.18 : 0.18 }], [t + 0.21, { ...L, dy: 0.08, ln: 0.03, hp: 0.12, ht: 0 }]); t += 0.42; }
    k.push([2.95, { ...L, dy: 0.03, hp: 0.1 }], [3.3, { la: STAND.la, lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0.1, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd, hp: 0 }]); return k; })(), { shout: 0.95, hops: [0, 1, 2, 3, 4, 5].map(i => [0.21 + i * 0.42, 0.56 + i * 0.42, i ? 0.18 : 0.24]) }),
  // all the air goes out: bent over, the arms dangling, a sigh, and it sinks a little further
  d0: clip(2.2, 0.32, 0.5, { fl: [-0.16, 0.08, 0.05], fr: [0.16, 0.08, -0.01] }, [
    [0, { la: [0.12, -0.97, 0.16], lb: [0.04, -0.88, 0.48] }], [0.18, { ln: -0.05, hp: 0.12, dy: 0 }], [0.55, { ln: 0.42, hp: -0.5, dy: 0.08, la: [0.16, -0.95, 0.22], lb: [0.02, -0.8, 0.6], ra: [0.18, -0.95, 0.2], rb: [0.02, -0.82, 0.57], rd: [0.02, -0.72, 0.68], ht: 0.05 }], [0.8, { la: [0.16, -0.97, 0.12], lb: [0.02, -0.86, 0.5], ra: [0.18, -0.97, 0.12], rb: [0.02, -0.87, 0.49], ln: 0.39 }], [1.02, { la: [0.16, -0.95, 0.2], lb: [0.02, -0.82, 0.57], ra: [0.18, -0.95, 0.2], ln: 0.34, dy: 0.05, hp: -0.42, ht: -0.05 }], [1.34, { ln: 0.48, dy: 0.1, hp: -0.55, la: [0.16, -0.93, 0.3], lb: [0.02, -0.76, 0.65], ra: [0.18, -0.93, 0.28], rb: [0.02, -0.78, 0.62] }], [1.6, { ln: 0.45, ht: 0 }],
    [2.2, { ln: 0.06, dy: 0.02, hp: -0.12, la: STAND.la, lb: STAND.lb, ra: STAND.ra, rb: STAND.rb, rd: [0.02, -0.2, 0.98] }]], { smile: 0 }),
  // not fair! fists down at the sides, a foot stamped twice, the head shaken
  d1: clip(1.75, 0.16, 0.42, { ra: [0.3, -0.95, -0.08], rb: [0.1, -0.86, 0.5], rd: [0.05, 0.1, 0.99] }, [
    [0, { la: [0.2, -0.97, 0.05], lb: [0.04, -0.7, 0.71] }], [0.2, { la: [0.4, -0.9, -0.18], lb: [0.12, -0.9, 0.42], lr: 0.1, lk: 1, ra: [0.4, -0.9, -0.16], rb: [0.14, -0.88, 0.46], rd: [0.1, 0.06, 0.99], ln: 0.08, hp: -0.14, dy: 0.02, sb: 0.05, fr: [0.18, 0.27, 0.16], hr: 0.3 }], [0.34, { fr: [0.19, 0.08, 0.05], hr: 0, dy: 0.09, ln: 0.17, hp: -0.26, hw: 0.2, sb: 0 }], [0.5, { dy: 0.03, ln: 0.1, sb: 0.05, fr: [0.18, 0.29, 0.16], hr: 0.3, hw: -0.22 }], [0.64, { fr: [0.19, 0.08, 0.05], hr: 0, dy: 0.1, ln: 0.18, hp: -0.28, hw: 0.2, sb: 0 }],
    [0.84, { dy: 0.05, hw: -0.26, ln: 0.12 }], [1.04, { hw: 0.2 }], [1.22, { hw: -0.1, dy: 0.04 }], [1.75, { la: STAND.la, lb: STAND.lb, lr: 0, lk: 0, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd, hw: 0, hp: -0.06, ln: 0.04, dy: 0.02, fr: STAND.fr }]], { smile: 0 }),
  // after most points: two short, tight pumps in front of the shoulder
  s0: clip(1.45, 0.12, 0.4, {}, [
    [0, { la: [0.14, -0.97, 0.18], lb: [-0.02, 0.05, 1], lr: 0.3, lk: 0.5 }],
    [0.15, { la: [0.1, -0.93, 0.35], lb: [-0.12, 0.84, 0.53], lr: 0.75, lk: 1, lw: 0.1, ty: 0.12, hw: -0.1, hp: 0.03 }],
    [0.25, { la: [0.15, -0.97, 0.17], lb: [-0.1, 0.52, 0.85], dy: 0.055, ln: 0.08, hp: -0.1 }],
    [0.39, { la: [0.1, -0.92, 0.38], lb: [-0.12, 0.86, 0.5], dy: 0.025, ln: 0.04, hp: 0 }],
    [0.49, { la: [0.15, -0.965, 0.2], lb: [-0.1, 0.56, 0.82], dy: 0.06, ln: 0.08, hp: -0.12 }],
    [0.65, { la: [0.12, -0.945, 0.3], lb: [-0.12, 0.72, 0.69], dy: 0.03, ln: 0.04, hp: 0.04 }],
    [1.0, { hw: 0.1 }],
    [1.35, { la: [0.15, -0.97, 0.18], lb: [0, 0.05, 1], lr: 0.3, lk: 0.3, lw: 0, ty: 0.04, hp: 0, dy: 0.02 }]]),
  // "yes!": the fist is pulled down hard to the ribs
  s1: clip(1.4, 0.12, 0.4, {}, [
    [0, { la: [0.14, -0.9, 0.42], lb: [-0.02, 0.4, 0.9], lr: 0.4, lk: 0.6 }],
    [0.17, { la: [0.14, -0.72, 0.68], lb: [-0.04, 0.95, 0.31], lr: 0.7, lk: 1, lw: 0.1, dy: 0, ty: 0.14, hp: 0.06, hw: -0.1 }],
    [0.29, { la: [0.24, -0.95, -0.2], lb: [-0.08, 0.3, 0.95], dy: 0.085, ln: 0.13, ty: -0.1, hp: -0.16, hw: 0.06 }],
    [0.42, { la: [0.2, -0.97, -0.06], lb: [-0.09, 0.44, 0.89], dy: 0.055, ln: 0.09, ty: -0.06, hp: -0.06 }],
    [0.8, { la: [0.18, -0.97, 0.02], lb: [-0.1, 0.5, 0.86], dy: 0.03, ln: 0.05, ty: 0, hp: 0.04 }],
    [1.3, { la: [0.16, -0.98, 0.08], lb: [0.02, -0.3, 0.95], lr: 0.2, lk: 0.2, lw: 0, dy: 0.02, hp: 0 }]]),
  // the fist held up to the team in the stands, shaken twice
  s2: clip(1.5, 0.16, 0.42, {}, [
    [0, { la: [0.2, -0.95, 0.24], lb: [0, 0.2, 0.98], lr: 0.2, lk: 0.5 }],
    [0.22, { la: [0.3, -0.84, 0.45], lb: [0.04, 0.93, 0.36], lr: 0.55, lk: 1, ty: -0.12, hw: -0.42, hp: 0.12, ln: 0.01 }],
    [0.33, { la: [0.32, -0.88, 0.34], lb: [0.04, 0.76, 0.65], dy: 0.04, hp: 0.02 }],
    [0.46, { la: [0.3, -0.83, 0.47], lb: [0.04, 0.93, 0.36], dy: 0.02, hp: 0.12 }],
    [0.56, { la: [0.32, -0.87, 0.36], lb: [0.04, 0.79, 0.61], dy: 0.04, hp: 0.03 }],
    [0.72, { la: [0.31, -0.85, 0.42], lb: [0.04, 0.88, 0.47], dy: 0.02, hp: 0.1 }],
    [1.05, {}],
    [1.4, { la: [0.2, -0.96, 0.18], lb: [0.02, 0, 1], lr: 0.2, lk: 0.3, ty: 0, hw: -0.1, hp: 0 }]]),
  // "come on!": low and wide, two big pumps from the hip with the whole body, then held with a roar
  b0: clip(1.6, 0.12, 0.34, CARRY, [
    [0, { la: [0.22, -0.95, -0.1], lb: [0, -0.1, 0.99], lr: 0.1, lk: 0.6 }],
    [0.17, { la: [0.32, -0.86, -0.4], lb: [0.02, -0.2, 0.98], lr: 0.15, lk: 1, dy: 0.12, ln: 0.26, ty: -0.1, hy: 0.05, hp: -0.12, fl: [-0.25, 0.08, 0.16], fr: [0.24, 0.08, -0.14] }],
    [0.32, { la: [0.36, -0.6, 0.72], lb: [0.14, 0.95, 0.28], lr: 0.75, lw: 0.1, dy: 0.07, ln: 0.14, ty: 0.34, hy: 0.16, hp: 0.12, hw: -0.2, ra: [0.36, -0.86, -0.36], rb: [0.25, -0.2, 0.95], rd: [0.16, 0.8, 0.58] }],
    [0.44, { la: [0.32, -0.92, 0.24], lb: [0.04, 0.58, 0.81], dy: 0.145, ln: 0.27, ty: 0.2, hp: -0.02, ra: [0.32, -0.92, -0.22], rb: [0.22, -0.32, 0.92], rd: [0.12, 0.7, 0.7] }],
    [0.58, { la: [0.36, -0.67, 0.65], lb: [0.13, 0.93, 0.34], dy: 0.09, ln: 0.17, ty: 0.32, hp: 0.12, ra: [0.36, -0.86, -0.36], rb: [0.25, -0.2, 0.95], rd: [0.16, 0.8, 0.58] }],
    [0.69, { la: [0.32, -0.91, 0.28], lb: [0.04, 0.6, 0.8], dy: 0.15, ln: 0.26, ty: 0.22, hp: 0.02, ra: [0.32, -0.92, -0.22], rb: [0.22, -0.32, 0.92], rd: [0.12, 0.7, 0.7] }],
    [0.86, { la: [0.32, -0.87, 0.38], lb: [0.05, 0.72, 0.69], dy: 0.12, ln: 0.2, ty: 0.24, hp: 0.14 }],
    [1.2, { dy: 0.1, ln: 0.16, hp: 0.16 }],
    [1.6, { la: [0.18, -0.96, 0.2], lb: [0, 0.1, 0.99], lr: 0.3, lk: 0.4, dy: 0.04, ln: 0.06, ty: 0.06, hy: 0.04, hp: 0, hw: 0 }]], { shout: 1, smile: 0 }),
  // "vamos!": wound up low, an uppercut with the knee coming up, stamped down again
  b1: clip(1.6, 0.12, 0.34, CARRY, [
    [0, { la: [0.22, -0.95, -0.1], lb: [0, -0.1, 0.99], lr: 0.1, lk: 0.6 }],
    [0.2, { la: [0.34, -0.8, -0.5], lb: [0.06, -0.42, 0.9], lr: 0.1, lk: 1, dy: 0.13, ln: 0.2, ty: -0.42, hy: -0.16, sb: -0.06, hp: -0.1, hw: 0.3, fl: [-0.22, 0.08, 0.12], fr: [0.22, 0.08, -0.12] }],
    [0.4, { la: [0.46, -0.2, 0.87], lb: [0.2, 0.97, 0.12], lr: 0.7, lw: 0.1, dy: -0.01, ln: -0.09, ty: 0.42, hy: 0.2, sb: 0.05, hp: 0.16, hw: -0.32, fr: [0.15, 0.4, 0.24], hl: 0.25, hr: 0.5, ra: [0.42, -0.86, -0.28], rb: [0.3, -0.35, 0.89], rd: [0.2, 0.66, 0.72] }],
    [0.5, { la: [0.45, -0.28, 0.85], lb: [0.18, 0.97, 0.15], hp: 0.14 }],
    [0.64, { la: [0.3, -0.95, 0.1], lb: [0.02, 0.46, 0.89], dy: 0.12, ln: 0.2, ty: 0.16, hy: 0.08, sb: 0, hp: -0.04, hw: -0.1, fr: [0.22, 0.08, -0.04], hl: 0, hr: 0 }],
    [0.79, { la: [0.32, -0.83, 0.46], lb: [0.08, 0.86, 0.51], dy: 0.07, ln: 0.12, ty: 0.26, hp: 0.1 }],
    [0.9, { la: [0.31, -0.91, 0.26], lb: [0.04, 0.6, 0.8], dy: 0.11, ln: 0.17, hp: 0.04 }],
    [1.05, { la: [0.32, -0.88, 0.36], lb: [0.05, 0.7, 0.71], dy: 0.08, ln: 0.12, hp: 0.14 }],
    [1.25, {}],
    [1.6, { la: [0.18, -0.96, 0.2], lb: [0, 0.1, 0.99], lr: 0.3, lk: 0.4, dy: 0.03, ln: 0.05, ty: 0.05, hy: 0.03, hp: 0, hw: 0 }]], { shout: 1, smile: 0 }),
  // "louder!": both arms lift the noise out of the stands, twice, the head going round
  up: clip(1.6, 0.16, 0.34, {}, [
    [0, { la: [0.3, -0.94, 0.12], lb: [0.35, -0.45, 0.82], lr: 0.9, lk: -0.3, ra: [0.3, -0.94, 0.05], rb: [0.3, -0.4, 0.86], rd: [0.05, 0.6, 0.8] }],
    [0.2, { la: [0.42, -0.9, 0.12], lb: [0.55, -0.2, 0.81], lr: 1.3, lk: -0.7, lw: -0.15, dy: 0.05, hp: 0.05, hw: -0.3, ra: [0.4, -0.91, 0.08], rb: [0.5, -0.22, 0.84], rd: [0.15, 0.7, 0.7], fl: [-0.23, 0.08, 0.05], fr: [0.23, 0.08, -0.03] }],
    [0.48, { la: [0.74, -0.52, 0.42], lb: [0.55, 0.68, 0.48], lw: -0.3, dy: 0, hp: 0.2, hw: -0.42, ln: -0.02, ra: [0.7, -0.58, 0.4], rb: [0.5, 0.66, 0.56], rd: [0.1, 0.96, -0.26] }],
    [0.72, { la: [0.5, -0.84, 0.2], lb: [0.6, 0, 0.8], lw: -0.15, dy: 0.04, hp: 0.08, hw: 0.1, ln: 0.03, ra: [0.46, -0.87, 0.16], rb: [0.54, -0.06, 0.84], rd: [0.15, 0.78, 0.6] }],
    [1.0, { la: [0.78, -0.42, 0.44], lb: [0.52, 0.76, 0.4], lw: -0.3, dy: 0, hp: 0.24, hw: 0.42, ln: -0.03, ra: [0.74, -0.5, 0.42], rb: [0.48, 0.72, 0.5], rd: [0.08, 0.95, -0.3] }],
    [1.22, { hw: 0.36 }],
    [1.6, { la: [0.26, -0.95, 0.12], lb: [0.2, -0.5, 0.84], lr: 0.4, lk: 0, lw: 0, dy: 0.02, hp: 0, hw: 0, ln: 0.03, ra: [0.22, -0.97, 0], rb: [0.1, -0.65, 0.75], rd: [-0.05, 0.3, 0.95] }]], { shout: 0.45 }),
  // the match is won: both arms go up, the head goes back
  won: clip(1.6, 0.14, 0.36, {}, [
    [0, { la: [0.25, -0.9, 0.35], lb: [0.05, 0.3, 0.95], lr: 0.4, lk: 0.7, ra: [0.25, -0.92, 0.3], rb: [0.1, 0.1, 0.99], rd: [0, 0.9, 0.4] }],
    [0.14, { la: [0.3, -0.72, 0.62], lb: [0.06, 0.8, 0.6], lk: 1, dy: 0.08, ln: 0.1, hp: -0.05, ra: [0.3, -0.72, 0.62], rb: [0.1, 0.75, 0.65], rd: [-0.05, 0.9, -0.43] }],
    [0.36, { la: [0.52, 0.8, 0.28], lb: [0.26, 0.95, 0.16], lr: 0.5, dy: -0.03, ln: -0.07, hp: 0.42, ra: [0.55, 0.78, 0.28], rb: [0.28, 0.95, 0.14], rd: [-0.45, 0.72, -0.52], hl: 0.5, hr: 0.5, fl: [-0.2, 0.08, 0.04], fr: [0.2, 0.08, -0.02] }],
    [0.52, { la: [0.56, 0.72, 0.38], lb: [0.2, 0.96, 0.2], dy: 0.03, hl: 0, hr: 0, hp: 0.36, ra: [0.58, 0.7, 0.38], rb: [0.24, 0.95, 0.2] }],
    [0.68, { la: [0.52, 0.8, 0.28], lb: [0.26, 0.95, 0.16], dy: 0, hp: 0.44, ra: [0.55, 0.78, 0.28], rb: [0.28, 0.95, 0.14] }],
    [1.15, { hp: 0.38, la: [0.54, 0.77, 0.32], lb: [0.24, 0.95, 0.18] }],
    [1.6, { la: [0.3, -0.7, 0.62], lb: [0.04, 0.8, 0.6], lr: 0.6, dy: 0.03, ln: 0.03, hp: 0.05, ra: [0.3, -0.85, 0.4], rb: [0.1, 0.1, 0.99], rd: [0, 0.9, 0.4] }]], { shout: 0.7 }),
  // the loser of the point: the head drops, a hand goes to the hip, a slow shake of the head
  l0: clip(1.9, 0.3, 0.5, { ra: [0.15, -0.985, 0.08], rb: [0.03, -0.92, 0.39], rd: [0.08, -0.3, 0.95] }, [
    [0, { la: [0.2, -0.97, 0.05], lb: [0.04, -0.85, 0.52] }],
    [0.3, { la: [0.42, -0.88, -0.05], lb: [-0.1, -0.6, 0.79], lr: -0.3, hp: -0.3, dy: 0.03, ln: 0.08 }],
    [0.55, { la: [0.55, -0.8, -0.24], lb: [-0.5, -0.78, 0.36], lr: -0.5, lk: 0.35, lw: -0.4, hp: -0.42, hw: 0.14, ln: 0.09, px: 0.02, sb: 0.03 }],
    [0.85, { hw: -0.16 }],
    [1.12, { hw: 0.12, hp: -0.4 }],
    [1.4, { hw: -0.05, hp: -0.36 }],
    [1.9, { la: [0.3, -0.94, 0], lb: [0, -0.8, 0.6], lr: 0, lk: 0, lw: 0, hp: -0.1, hw: 0, ln: 0.04, px: 0, sb: 0 }]], { smile: 0 }),
  // or it was the strings' fault: they are looked at, and straightened with the fingers
  l1: clip(1.9, 0.3, 0.5, {}, [
    [0, { la: [0.16, -0.97, 0.18], lb: [0, -0.4, 0.92] }],
    [0.42, { ra: [0.25, -0.96, 0.05], rb: [0.05, -0.13, 0.985], rd: [-0.82, 0.3, 0.48], la: [0.22, -0.94, 0.26], lb: [-0.2, 0.2, 0.96], lr: -0.85, lk: 0.1, lw: 0.35, hp: -0.42, hw: -0.1, ln: 0.07, ty: 0.05 }],
    [0.62, { lb: [-0.28, 0.2, 0.94], lk: 0.3, hw: -0.05 }],
    [0.8, { lb: [-0.15, 0.24, 0.96], lk: 0.05 }],
    [1.0, { lb: [-0.25, 0.17, 0.95], lk: 0.3, hw: -0.12 }],
    [1.2, { lb: [-0.17, 0.2, 0.96], lk: 0.05, hp: -0.4 }],
    [1.4, {}],
    [1.9, { la: [0.17, -0.98, 0.1], lb: [0.02, -0.7, 0.71], lr: 0, lk: 0, lw: 0, ra: STAND.ra, rb: STAND.rb, rd: STAND.rd, hp: -0.1, hw: 0, ln: 0.04, ty: 0 }]], { smile: 0 })
};
const cl = (v, a, b) => v < a ? a : v > b ? b : v, es = t => t * t * (3 - 2 * t);
export function cheerLen(k) { return CLIPS[k] ? CLIPS[k].T : 0; }
export function cheerW(k, t) { const c = CLIPS[k]; return !c || t <= 0 || t >= c.T ? 0 : es(cl(t / c.a, 0, 1)) * (1 - es(cl((t - c.T + c.r) / c.r, 0, 1))); }
const Q = new Float64Array(NF);
export function cheerAt(k, t) {
  const c = CLIPS[k], x = c.x, n = x.length; let i = 0; t = cl(t, x[0], x[n - 1]); while (i < n - 2 && t > x[i + 1]) i++;
  const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s, a = 2 * s3 - 3 * s2 + 1, b = s3 - 2 * s2 + s, d = -2 * s3 + 3 * s2, e = s3 - s2;
  for (let j = 0; j < NF; j++) Q[j] = a * c.y[i][j] + b * h * c.m[i][j] + d * c.y[i + 1][j] + e * h * c.m[i + 1][j];
  const o = {}; for (const f in F) o[f] = F[f] === 1 ? Q[AT[f]] : [Q[AT[f]], Q[AT[f] + 1], Q[AT[f] + 2]];
  o.jy = 0; if (c.hops) for (const [t0, t1, h] of c.hops) {
    const u = (t - t0) / (t1 - t0); if (u > 0 && u < 1) { o.jy = 4 * h * u * (1 - u); const w = Math.sin(Math.PI * u), up = 0.35 * h * w; o.fl[1] += up; o.fr[1] += up; o.hl = Math.max(o.hl, 0.95 * w); o.hr = Math.max(o.hr, 0.95 * w); }
    for (const [q, w] of [[t - t0, 0.06], [t - t1 - 0.03, 0.075]]) o.dy += 0.055 * Math.exp(-(q * q) / (w * w));
  }
  return o;
}
const P = (x, y, d) => ({ x, y, d }), add = (a, b, k) => P(a.x + b.x * k, a.y + b.y * k, a.d + b.d * k), sub = (a, b) => P(a.x - b.x, a.y - b.y, a.d - b.d);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.d * b.d, unit = a => { const m = Math.sqrt(dot(a, a)) || 1; return P(a.x / m, a.y / m, a.d / m); };
const mix = (a, b, k) => P(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.d + (b.d - a.d) * k), cross = (a, b) => P(a.y * b.d - a.d * b.y, a.d * b.x - a.x * b.d, a.x * b.y - a.y * b.x);

// lay a celebration over the joints o of a figure with the measures D. w: how much of it shows, wl: the same for hips
// and legs (they keep running when the player runs), ik: the game's two-bone solver
export function applyCheer(o, q, w, wl, D, ik) {
  const lp = (a, b, k) => a + (b - a) * k;
  const pel = mix(o.pel, P(q.px, D.hipY - q.dy, q.pd), wl), hx = P(Math.cos(q.hy), 0, -Math.sin(q.hy));
  const hR = mix(sub(o.hipR, o.pel), P(hx.x * D.hw, 0, hx.d * D.hw), wl), hL = mix(sub(o.hipL, o.pel), P(-hx.x * D.hw, 0, -hx.d * D.hw), wl);
  // the chest: its own up, right and front
  const c0 = P(Math.cos(q.ty), 0, -Math.sin(q.ty)), f0 = P(Math.sin(q.ty), 0, Math.cos(q.ty));
  const U = unit(P(c0.x * Math.tan(q.sb) + f0.x * Math.tan(q.ln), 1, c0.d * Math.tan(q.sb) + f0.d * Math.tan(q.ln)));
  const Fw = unit(add(f0, U, -dot(f0, U))), X = unit(add(add(c0, U, -dot(c0, U)), Fw, -dot(c0, Fw)));
  const dir = (a, s) => unit(P(X.x * a[0] * s + U.x * a[1] + Fw.x * a[2], X.y * a[0] * s + U.y * a[1] + Fw.y * a[2], X.d * a[0] * s + U.d * a[1] + Fw.d * a[2]));
  const up = a => cl((a[1] / Math.hypot(...a) + 0.35) / 1.1, 0, 1);      // a raised arm lifts the shoulder and brings it in
  const off = (a, s) => P(X.x * (D.shW - 0.018 * up(a)) * s + U.x * (D.shUp + 0.045 * up(a)), X.y * (D.shW - 0.018 * up(a)) * s + U.y * (D.shUp + 0.045 * up(a)), X.d * (D.shW - 0.018 * up(a)) * s + U.d * (D.shUp + 0.045 * up(a)));
  const base = o.pel, r = {};
  for (const [k, v] of [['shR', off(q.ra, 1)], ['shL', off(q.la, -1)], ['neck', add(P(U.x * D.neckUp, U.y * D.neckUp, U.d * D.neckUp), P(U.x * D.shUp, U.y * D.shUp, U.d * D.shUp), 1)], ['head', add(add(P(0, 0, 0), U, D.shUp + D.headUp), Fw, 0.03)]]) r[k] = add(pel, mix(sub(o[k], base), v, w), 1);
  const arm = (S, s, A, B) => { const u = unit(mix(unit(sub(o['el' + S], o['sh' + S])), dir(A, s), w)), f = unit(mix(unit(sub(o['h' + S], o['el' + S])), dir(B, s), w)); r['el' + S] = add(r['sh' + S], u, D.upper); r['h' + S] = add(r['el' + S], f, D.fore); return [u, f]; };
  arm('R', 1, q.ra, q.rb); const [lu, lf] = arm('L', -1, q.la, q.lb);
  o.dir = unit(mix(o.dir, dir(q.rd, 1), w));
  // where the thumb of the free hand points: straight up the bend of the elbow, then rolled
  const n = unit(add(P(-lu.x, -lu.y, -lu.d), lf, dot(lu, lf))), side = cross(lf, n), rol = a => P(n.x * Math.cos(a) + side.x * Math.sin(a), n.y * Math.cos(a) + side.y * Math.sin(a), n.d * Math.cos(a) + side.d * Math.sin(a));
  o.fh = { t: rol(q.lr), m: rol(q.lr * 0.55), k: q.lk, b: q.lw, w };
  o.pel = pel; o.hipR = add(pel, hR, 1); o.hipL = add(pel, hL, 1); Object.assign(o, r); o.grip = o.hR; o.two = lp(o.two, 0, w); o.twH = lp(o.twH, q.hy, wl); o.cw = w;
  if (wl > 0.001) for (const [an, kn, hip, pt, t, h, s] of [['anL', 'knL', 'hipL', 'ptL', q.fl, q.hl, -1], ['anR', 'knR', 'hipR', 'ptR', q.fr, q.hr, 1]]) {
    const a = h * 0.85, T = mix(o[an], P(t[0], Math.max(t[1], 0.08 + 0.125 * Math.sin(a) - 0.08 * (1 - Math.cos(a))), t[2]), wl), l = ik(o[hip], T, D.thigh, D.shin, P(s * 0.1 + Math.sin(q.hy) * 0.6, 0, Math.cos(q.hy)));
    o[kn] = l.e; o[an] = l.h; o[pt] = lp(o[pt], a, wl);
  }
  return o;
}
