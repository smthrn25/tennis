// How an arm holds a racket. The racket is given (where the hand is on the handle, which way it points, and - near
// contact - which way the strings face); this finds the hand, wrist and elbow that hold it the way a person can.
// The hand is fixed to the handle by the grip, so its only freedom is to roll with the racket about the handle (psi)
// and to let the handle lie more or less diagonally across the palm (th); the elbow can swing about the line from
// shoulder to wrist (sig). Every combination is scored by how comfortable the joints are, and the best one is used:
//   wrist: bent back / forward, toward the little finger / the thumb;  forearm: pronation / supination;
//   upper arm: rotation, how high it is lifted;  and the arm must stay out of the ribs.
// Right-handed space: X = the body's left, U = up along the trunk, F = the chest's front. Angles in radians.
const cl = (x, a, b) => x < a ? a : x > b ? b : x, PI2 = Math.PI * 2;
// comfortable middle, and where it starts to hurt (measured ranges of motion, a little inside the limits)
export const LIM = {
  ext: [0.28, -0.6, 0.95],        // + bent back (extension)
  dev: [0.10, -0.32, 0.52],       // + toward the little finger (ulnar)
  roll: [0.0, -1.3, 1.3],         // + palm down (pronation)
  hum: [0.0, -1.3, 1.45],         // + forearm swung outward (external rotation of the upper arm)
};
const pay = (x, L, k) => { const q = (x - L[0]) / (L[2] - L[1]), o = x > L[2] ? x - L[2] : x < L[1] ? L[1] - x : 0; return k * q * q + 14 * o * o + 3 * o; };
const wrap = a => { a %= PI2; return a > Math.PI ? a - PI2 : a < -Math.PI ? a + PI2 : a; };
// scratch: the last pose evaluated
const Z0 = new Float64Array(3), L0 = new Float64Array(3), Nr = new Float64Array(3), E = new Float64Array(3), Wr = new Float64Array(3), Hd = new Float64Array(3), Sd = new Float64Array(3), Pn = new Float64Array(3);
let A_ = null;       // the problem being solved
const B1 = new Float64Array(3), B2 = new Float64Array(3);      // directions around the handle (psi = 0 is B1)
const P0 = new Float64Array(3);                                // the elbow's last direction (sig = 0)
let inf = { ext: 0, dev: 0, roll: 0, hum: 0, flex: 0 };
const norm = v => { const m = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= m; v[1] /= m; v[2] /= m; return v; };
function evalArm(sig, psi, th) {
  const o = A_, d = o.d, cp = Math.cos(psi), sp = Math.sin(psi), R = o.s === 'r' ? 1 : -1;
  const px = B1[0] * cp + B2[0] * sp, py = B1[1] * cp + B2[1] * sp, pz = B1[2] * cp + B2[2] * sp;      // palm normal
  let qx = (py * d[2] - pz * d[1]) * R, qy = (pz * d[0] - px * d[2]) * R, qz = (px * d[1] - py * d[0]) * R;      // across the handle, toward the knuckles
  let cost = 0, ext = 0, dev = 0, fx = 0, fy = 0, fz = 0, hx = 0, hy = 0, hz = 0, sx = 0, sy = 0, sz = 0, ux = 0, uy = 0, uz = 0, cf = 1;
  for (let it = 0; it < 2; it++) {
    const ct = Math.cos(th), st = Math.sin(th);
    hx = d[0] * ct + qx * st; hy = d[1] * ct + qy * st; hz = d[2] * ct + qz * st;
    sx = d[0] * st - qx * ct; sy = d[1] * st - qy * ct; sz = d[2] * st - qz * ct;
    let wx = o.G[0] - hx * o.A - px * o.B - o.sh[0], wy = o.G[1] - hy * o.A - py * o.B - o.sh[1], wz = o.G[2] - hz * o.A - pz * o.B - o.sh[2];
    const L = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1e-6, Lc = cl(L, o.min, o.max), k = Lc / L; if (it) cost += 40 * (L - Lc) * (L - Lc);
    const nx = wx / L, ny = wy / L, nz = wz / L; wx *= k; wy *= k; wz *= k;
    // the elbow
    let ax = P0[0], ay = P0[1], az = P0[2]; const dn = ax * nx + ay * ny + az * nz; ax -= dn * nx; ay -= dn * ny; az -= dn * nz; let m = Math.sqrt(ax * ax + ay * ay + az * az);
    if (m < 1e-4) { ax = -o.F[0]; ay = -o.F[1]; az = -o.F[2]; const d2 = ax * nx + ay * ny + az * nz; ax -= d2 * nx; ay -= d2 * ny; az -= d2 * nz; m = Math.sqrt(ax * ax + ay * ay + az * az) || 1; } ax /= m; ay /= m; az /= m;
    const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, cs = Math.cos(sig), ss = Math.sin(sig);
    const x = (o.a * o.a + Lc * Lc - o.b * o.b) / (2 * Lc), r = Math.sqrt(Math.max(0, o.a * o.a - x * x));
    const ex = nx * x + (ax * cs + bx * ss) * r, ey = ny * x + (ay * cs + by * ss) * r, ez = nz * x + (az * cs + bz * ss) * r;
    ux = ex / o.a; uy = ey / o.a; uz = ez / o.a; fx = (wx - ex) / o.b; fy = (wy - ey) / o.b; fz = (wz - ez) / o.b;
    // the handle settles across the palm so that the hand stays in line with the forearm
    if (!it) { const fd = fx * d[0] + fy * d[1] + fz * d[2], fq = fx * qx + fy * qy + fz * qz; th = cl(Math.atan2(fq, fd) + LIM.dev[0], o.t0, o.t1); continue; }
    E[0] = ex + o.sh[0]; E[1] = ey + o.sh[1]; E[2] = ez + o.sh[2]; Wr[0] = wx + o.sh[0]; Wr[1] = wy + o.sh[1]; Wr[2] = wz + o.sh[2];
  }
  const fp = fx * px + fy * py + fz * pz, fs = fx * sx + fy * sy + fz * sz, fh = fx * hx + fy * hy + fz * hz;
  ext = Math.asin(cl(fp, -1, 1)); dev = Math.atan2(fs, fh);
  cost += pay(ext, o.ext, 1.1) + pay(dev, LIM.dev, 0.9);
  // forearm turn: the thumb side against the way the elbow bends
  cf = ux * fx + uy * fy + uz * fz; const sf = Math.sqrt(Math.max(0, 1 - cf * cf)), wt = cl((sf - 0.12) / 0.3, 0, 1);
  let gx = -(ux - fx * cf), gy = -(uy - fy * cf), gz = -(uz - fz * cf); { const m = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= m; gy /= m; gz /= m; }
  const roll = Math.atan2(-(px * gx + py * gy + pz * gz), (sx * gx + sy * gy + sz * gz));
  cost += wt * pay(roll, LIM.roll, 0.8);
  // turn of the upper arm: where the forearm points, against the chest's front carried along with the arm
  const U = o.U, F = o.F, X = o.X, c0 = -(ux * U[0] + uy * U[1] + uz * U[2]), k = 1 / (1 + c0 + 1e-3), lat = -R;      // lat: which way is outward along X
  const vx = -(U[1] * uz - U[2] * uy), vy = -(U[2] * ux - U[0] * uz), vz = -(U[0] * uy - U[1] * ux);
  for (let j = 0; j < 2; j++) {
    const g = j ? X : F, m = j ? lat : 1, a = g[0] * m, b = g[1] * m, c = g[2] * m, dt = (vx * a + vy * b + vz * c) * k, o2 = j ? L0 : Z0;
    o2[0] = a * c0 + vy * c - vz * b + vx * dt; o2[1] = b * c0 + vz * a - vx * c + vy * dt; o2[2] = c * c0 + vx * b - vy * a + vz * dt;
  }
  const hum = Math.atan2(fx * L0[0] + fy * L0[1] + fz * L0[2], fx * Z0[0] + fy * Z0[1] + fz * Z0[2]);
  cost += wt * pay(hum, o.hum, 0.8);
  // a lifted elbow costs effort; an elbow pushed far behind the back or across the chest does too
  const uU = -c0, uF = ux * F[0] + uy * F[1] + uz * F[2], uL = (ux * X[0] + uy * X[1] + uz * X[2]) * lat;
  cost += o.lift * (1 + uU) + 2.5 * Math.max(0, -uF - 0.72) + 2.2 * Math.max(0, -uL - 0.35) + 0.25 * Math.max(0, 0.12 - uL);
  // keep out of the ribs: elbow, and the middle of the forearm
  for (let i = 0; i < 3; i++) {
    const t = i === 0 ? 0 : i === 1 ? 0.5 : 1, qx2 = E[0] + (Wr[0] - E[0]) * t - o.C[0], qy2 = E[1] + (Wr[1] - E[1]) * t - o.C[1], qz2 = E[2] + (Wr[2] - E[2]) * t - o.C[2];
    const a = (qx2 * X[0] + qy2 * X[1] + qz2 * X[2]) / o.rx, f = (qx2 * F[0] + qy2 * F[1] + qz2 * F[2]) / o.rz, y = qx2 * U[0] + qy2 * U[1] + qz2 * U[2];
    if (y < 0.16) { const e = Math.sqrt(a * a + f * f); if (e < 1) cost += 6 * (1 - e); }
  }
  // a woman's upper arm lies beside the bust, not in it
  if (o.bust) for (let i = 0; i < 2; i++) {
    const t = i ? 0.85 : 0.6, qx2 = o.sh[0] + (E[0] - o.sh[0]) * t - o.C[0], qy2 = o.sh[1] + (E[1] - o.sh[1]) * t - o.C[1], qz2 = o.sh[2] + (E[2] - o.sh[2]) * t - o.C[2];
    const a = (qx2 * X[0] + qy2 * X[1] + qz2 * X[2]) / 0.205, f = (qx2 * F[0] + qy2 * F[1] + qz2 * F[2]) / 0.215, e = Math.sqrt(a * a + f * f); if (e < 1) cost += o.bust * (1 - e);
  }
  // the strings' direction, when it matters
  const nr = o.phi, nx2 = px * Math.cos(nr) - R * (d[1] * pz - d[2] * py) * Math.sin(nr), ny2 = py * Math.cos(nr) - R * (d[2] * px - d[0] * pz) * Math.sin(nr), nz2 = pz * Math.cos(nr) - R * (d[0] * py - d[1] * px) * Math.sin(nr);
  if (o.wf > 0) { const c = nx2 * o.nf[0] + ny2 * o.nf[1] + nz2 * o.nf[2]; cost += o.wf * (o.two ? 1 - c * c : 1 - c); }
  if (o.pp) cost += o.wp * (1 - (px * o.pp[0] + py * o.pp[1] + pz * o.pp[2]));
  if (o.we > 0) { const a = E[0] - o.e0[0], b = E[1] - o.e0[1], c = E[2] - o.e0[2]; cost += o.we * (a * a + b * b + c * c) / (o.a * o.a); }
  Hd[0] = hx; Hd[1] = hy; Hd[2] = hz; Sd[0] = sx; Sd[1] = sy; Sd[2] = sz; Pn[0] = px; Pn[1] = py; Pn[2] = pz;
  inf.th = th; inf.ext = ext; inf.dev = dev; inf.roll = roll; inf.hum = hum; inf.flex = Math.acos(cl(cf, -1, 1)); Nr[0] = nx2; Nr[1] = ny2; Nr[2] = nz2;
  return cost;
}
const DEF = { give: 0, t0: 0.7, t1: 1.66, phi: 0, wf: 0, we: 0, wp: 0, lift: 0.35, rx: 0.17, rz: 0.13, ext: LIM.ext, hum: LIM.hum, two: true };
/* o: s 'r'|'l'; sh shoulder; a, b upper arm, forearm; G handle centre in the palm; d racket direction; A, B wrist to
   handle (along the hand, out of the palm); X, U, F, C chest frame and centre; nf, wf strings; phi grip; e0, we wanted
   elbow. st: this arm's memory. dt, rate: how fast it may turn to a new solution. Result: st.e, st.w, st.h, st.sd, st.p, st.n */
export function solveArm(o, st, dt, rate) {
  A_ = o; for (const k in DEF) if (o[k] == null) o[k] = DEF[k];
  o.min = Math.abs(o.a - o.b) + 0.09; o.max = (o.a + o.b) * 0.995;
  const d = o.d;
  // directions round the handle, starting from where the palm faced last time
  const p = st.p || (st.p = [-o.X[0] * (o.s === 'r' ? -1 : 1), -o.X[1] * (o.s === 'r' ? -1 : 1), -o.X[2] * (o.s === 'r' ? -1 : 1)]);
  let k = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; for (let i = 0; i < 3; i++) B1[i] = p[i] - k * d[i];
  if (Math.hypot(B1[0], B1[1], B1[2]) < 1e-3) { const q = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]; k = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; for (let i = 0; i < 3; i++) B1[i] = q[i] - k * d[i]; }
  norm(B1); B2[0] = d[1] * B1[2] - d[2] * B1[1]; B2[1] = d[2] * B1[0] - d[0] * B1[2]; B2[2] = d[0] * B1[1] - d[1] * B1[0];
  const po = st.po || (st.po = [-o.U[0], -o.U[1], -o.U[2]]); P0[0] = po[0]; P0[1] = po[1]; P0[2] = po[2];
  const th0 = st.th == null ? 1.1 : st.th;
  let bs = 0, bp = 0, bc = evalArm(0, 0, th0); const ov = o.give > 0 ? o.give * (Math.abs(past(inf.roll, HARD.roll)) * bent() + Math.abs(past(inf.ext, HARD.ext)) + Math.abs(past(inf.dev, HARD.dev))) : 0;      // how far beyond the joints' limits the hand is right now
  const first = !st.ok, near = first ? 0 : 0.012 * rate;      // (small preference for staying where it is, so it does not dither between two equal ways)
  // look everywhere, coarsely (every third frame is enough), then settle
  const all = first || !(st.fr = ((st.fr || 0) + 1) % 3);
  if (all) for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const s = wrap(i * PI2 / 12), q = wrap(j * PI2 / 12); if (!i && !j) continue; const c = evalArm(s, q, th0) + (first ? 0 : 0.05 * (Math.abs(s) + Math.abs(q))); if (c < bc) { bc = c; bs = s; bp = q; } }
  for (let h = 0.27; h > 0.02; h *= 0.5) for (let n = 0; n < 3; n++) { let go = false; for (const [x, y] of STEP) { const s = bs + x * h, q = bp + y * h, c = evalArm(s, q, th0) + (first ? 0 : 0.05 * (Math.abs(wrap(s)) + Math.abs(wrap(q)))); if (c < bc - 1e-7) { bc = c; bs = s; bp = q; go = true; } } if (!go) break; }
  // turn toward it
  const f = first ? 1 : 1 - Math.exp(-rate * dt * (1 + 3 * ov)), s = wrap(bs) * f, q = wrap(bp) * f;
  st.c = evalArm(s, q, th0); st.ok = true; st.th = inf.th; st.i = Object.assign({}, inf);
  st.p = [Pn[0], Pn[1], Pn[2]]; st.h = [Hd[0], Hd[1], Hd[2]]; st.sd = [Sd[0], Sd[1], Sd[2]]; st.e = [E[0], E[1], E[2]]; st.w = [Wr[0], Wr[1], Wr[2]]; st.n = [Nr[0], Nr[1], Nr[2]];
  st.g = null; if (o.give > 0) {
    const q = st.gv || (st.gv = [0, 0, 0]), k1 = first ? 1 : 1 - Math.exp(-42 * dt), k2 = first ? 1 : 1 - Math.exp(-16 * dt), T = [past(inf.roll, HARD.roll) * bent(), past(inf.ext, HARD.ext), past(inf.dev, HARD.dev)]; for (let i = 0; i < 3; i++) q[i] += (T[i] - q[i]) * (T[i] * q[i] >= 0 && Math.abs(T[i]) > Math.abs(q[i]) ? k1 : k2);      // (softly, and back again more softly still, or the racket would twitch)
    const r = q[0] * o.give, x = q[1] * o.give, y = q[2] * o.give;
    if (Math.abs(r) + Math.abs(x) + Math.abs(y) > 1e-4) {
      const g = st.g = { h: st.h.slice(), sd: st.sd.slice(), p: st.p.slice(), n: st.n.slice(), d: [d[0], d[1], d[2]] }, all = Object.values(g), rot = (a, t) => { a = a.slice(); for (const v of all) spin(v, a, t); }, m = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      if (r) rot(norm([Wr[0] - E[0], Wr[1] - E[1], Wr[2] - E[2]]), o.s === 'r' ? r : -r); if (y) rot(norm(m(g.h, g.sd)), y); if (x) rot(norm(m(g.h, g.p)), x);
    }
  }
  // remember which way the elbow pointed
  const nx = Wr[0] - o.sh[0], ny = Wr[1] - o.sh[1], nz = Wr[2] - o.sh[2], nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; k = ((E[0] - o.sh[0]) * nx + (E[1] - o.sh[1]) * ny + (E[2] - o.sh[2]) * nz) / nl / nl;
  const e = [E[0] - o.sh[0] - nx * k, E[1] - o.sh[1] - ny * k, E[2] - o.sh[2] - nz * k], m = Math.hypot(e[0], e[1], e[2]); if (m > 0.004) st.po = [e[0] / m, e[1] / m, e[2] / m];
  return st;
}
// Away from the ball the joints have the last word (o.give: how much): what they cannot do, the racket gives way. st.g: hand and racket after that.
const HARD = { ext: [-1.1, 1.2], dev: [-0.42, 0.70], roll: [-1.6, 1.6] }, past = (v, L) => v > L[1] ? v - L[1] : v < L[0] ? v - L[0] : 0, bent = () => cl((Math.sin(inf.flex) - 0.12) / 0.3, 0, 1);
function spin(v, a, t) { const c = Math.cos(t), s = Math.sin(t), k = (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * (1 - c), x = a[1] * v[2] - a[2] * v[1], y = a[2] * v[0] - a[0] * v[2], z = a[0] * v[1] - a[1] * v[0]; v[0] = v[0] * c + x * s + a[0] * k; v[1] = v[1] * c + y * s + a[1] * k; v[2] = v[2] * c + z * s + a[2] * k; }
const STEP = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
