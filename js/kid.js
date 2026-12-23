// The ball kids. When a racket lies on the court the nearer one of the two at the net runs out, scoops it up, brings it to its
// owner, hands it over handle first and runs off again; for a broken racket the kid takes a new one out of the bag beside
// the net post. Here: what the kid is doing and how it runs (kidStep), and the two poses nobody else needs (kidPick, KEYS).
const cl = (v, a, b) => v < a ? a : v > b ? b : v, ez = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export const KID_K = 0.86;                      // a kid of about 13 next to a grown player
const VMAX = 6.4, ACC = 8.5, DEC = 9, TURN = 8;   // m/s, m/s2, rad/s: a fit teenager
const PICK = { up: 0.26, at: 0.28, dn: 0.36, end: 0.66 }, GIVE = { up: 0.2, at: 0.26, dn: 0.34, end: 0.6 };
export const TAKE_T = 0.55;
export function newKid(home) { return { x: home.x, z: home.z, h: home.h, v: 0, vx: 0, vz: 0, home, st: 'home', cr: 1, t: 0, pt: 9, gt: 9, has: 0, d: 0, job: null, tg: null, eye: null }; }
// i: whose racket; fresh: bring a new one
export function kidJob(K, i, fresh, side) { K.side = side; K.job = { i, fresh, done: false, lit: false }; K.has = 0; K.st = fresh ? 'bag' : 'react'; K.t = 0; K.sp = null; }

// run toward a place: speed up, turn into it, slow down in time; the last half metre is stepped straight there
function run(K, tx, tz, dt, { vmax = VMAX, vend = 0, face = null, near = [] } = {}) {
  let dx = tx - K.x, dz = tz - K.z; const d = Math.hypot(dx, dz) || 1e-6;
  // round anybody standing in the way
  for (const q of near) { const ox = q.x - K.x, oz = q.z - K.z, s = (ox * dx + oz * dz) / d, l = (ox * dz - oz * dx) / d; if (s > 0.1 && s < Math.min(d - 0.7, 3.2) && Math.abs(l) < 0.85) { const k = (0.85 - Math.abs(l)) * (l > 0 ? -1 : 1) * d / Math.max(s, 0.8), nx = dz / d, nz = -dx / d; dx += nx * k; dz += nz * k; } }
  const m = Math.hypot(dx, dz) || 1e-6, far = d > 0.55, want = face != null && d < 1.3 ? face : far ? Math.atan2(dx, dz) : face ?? K.h, dh = wrap(want - K.h), r = TURN * dt;
  K.h = wrap(K.h + cl(dh * Math.min(1, dt * 12), -r, r));
  const al = Math.abs(wrap(Math.atan2(dx, dz) - K.h)), lim = Math.min(vmax, Math.sqrt(vend * vend + 2 * DEC * Math.max(0, d - 0.02))), v = far ? lim * (al > 1.3 ? 0.22 : 0.3 + 0.7 * Math.cos(al)) : Math.min(lim, 1.6 + vend);
  K.v += cl(v - K.v, -1.35 * DEC * dt, ACC * dt);
  // it runs where it is facing; close by, straight to the spot
  const k = far ? cl((d - 0.55) / 0.8, 0, 1) : 0, ux = dx / m * (1 - k) + Math.sin(K.h) * k, uz = dz / m * (1 - k) + Math.cos(K.h) * k, um = Math.hypot(ux, uz) || 1, st = Math.min(K.v * dt, d);
  K.vx = ux / um * st / dt; K.vz = uz / um * st / dt; K.x += ux / um * st; K.z += uz / um * st; return d;
}
function stand(K, dt, face) { K.v = Math.max(0, K.v - 1.5 * DEC * dt); const m = Math.hypot(K.vx, K.vz) || 1; K.vx = K.vx / m * K.v; K.vz = K.vz / m * K.v; K.x += K.vx * dt; K.z += K.vz * dt; if (face != null) { const r = TURN * dt; K.h = wrap(K.h + cl(wrap(face - K.h) * Math.min(1, dt * 12), -r, r)); } }

/* E: kb (size of the kid here), rk: where the racket is to be grabbed {x, y, z} or null when it is gone, bag {x, z},
   to: its owner {x, z, f (which way he faces, +-1 along z), kb, busy}, near: people and things to run round,
   lit: where a broken racket lies (after the new one has been handed over), on(what): 'grab' | 'give' | 'sweep'.
   Returns true once the kid is back at its post. */
export function kidStep(K, dt, E) {
  K.t += dt; K.pt += dt; K.gt += dt; const kb = E.kb, J = K.job, R = J.lit ? E.lit : K.st === 'bag' ? { x: E.bag.x, y: 0.2, z: E.bag.z } : E.rk;
  // where to stand so that the right hand comes down on it
  const stop = (C, a) => ({ x: C.x - Math.sin(a) * 0.5 * kb - Math.cos(a) * 0.13 * kb, z: C.z - Math.cos(a) * 0.5 * kb + Math.sin(a) * 0.13 * kb, h: a }), off = () => { K.st = 'off'; K.t = 0; };
  // round the end of the net when the way leads into the other half
  const sx = Math.sign(K.home.x), post = { x: K.home.x + sx * 0.07, z: K.side * 0.75 }, go = (x, z, o) => K.z * K.side < 0.3 && z * K.side > 0 ? (run(K, post.x, post.z, dt, { vend: 4, near: [] }), 9) : run(K, x, z, dt, o);
  // waiting at the post it crouches a little; it gets up while it sets off
  const low = K.st === 'home' && Math.hypot(K.home.x - K.x, K.home.z - K.z) < 0.12 && K.v < 0.6; K.cr = cl(K.cr + (low ? dt / 0.3 : -dt / 0.26), 0, 1);
  K.eye = null;
  if (K.st === 'react') { stand(K, dt, R ? Math.atan2(R.x - K.x, R.z - K.z) : null); if (R) K.eye = R; if (K.t > 0.16) K.st = 'go'; }
  if (K.st === 'go' || K.st === 'bag') {
    if (!R || (J.done && !J.lit)) off();
    else {
      const d0 = Math.hypot(R.x - K.x, R.z - K.z); if (!K.sp || d0 > 1.4) K.sp = stop(R, Math.atan2(R.x - K.x, R.z - K.z)); K.eye = R;
      const d = go(K.sp.x, K.sp.z, { near: E.near, vend: 0.9, face: d0 < 1.4 ? K.sp.h : null });
      if (d < 0.2 && Math.abs(wrap(K.sp.h - K.h)) < 0.45) { K.st = 'pick'; K.t = 0; K.pt = 0; K.tw = { x: R.x, y: R.y, z: R.z }; }
    }
  }
  if (K.st === 'pick') {
    if (R && !K.has) K.tw = { x: R.x, y: R.y, z: R.z }; stand(K, dt, K.sp.h); K.eye = K.tw;
    if (!K.has && K.t >= PICK.at) {
      if (J.lit) { K.has = 2; E.on('sweep'); } else if (J.done || (!J.fresh && !E.rk)) off(); else { K.has = 1; E.on('grab'); }
    }
    if (K.st === 'pick' && K.t >= PICK.dn + 0.04) { if (J.lit) off(); else { K.st = 'bring'; K.t = 0; } }
  }
  if (K.st === 'bring' || K.st === 'give') {
    const q = E.to, side = q.f, F = (0.59 + 0.47 * KID_K) * q.kb, S = (0.22 + 0.2 * KID_K) * q.kb, tz = q.z + side * F, x = q.x + side * S, z = K.side * Math.max(0.5, K.side * tz), face = side > 0 ? Math.PI : 0;      // in front of the owner, right hand to right hand
    if (K.st === 'bring') {
      const d = go(x, z, { near: E.near, face, vend: 0.4 }); K.eye = { x: q.x, y: 1.35 * q.kb, z: q.z };
      if (J.done) off(); else if (d < 0.3 && Math.abs(wrap(face - K.h)) < 0.6 && !q.busy) { K.st = 'give'; K.t = 0; K.gt = 0; }
    } else {
      const k = Math.min(1, dt * 9), dx = (x - K.x) * k, dz = (z - K.z) * k, r = TURN * dt; K.vx = dx / dt; K.vz = dz / dt; K.v = Math.hypot(K.vx, K.vz); K.x += dx; K.z += dz; K.h = wrap(K.h + cl(wrap(face - K.h) * Math.min(1, dt * 14), -r, r));
      K.eye = { x: q.x + side * 0.3 * q.kb, y: 1.1 * q.kb, z: q.z + side * 0.4 * q.kb };
      if (!J.done && K.t >= GIVE.at) { J.done = true; K.has = 0; E.on('give'); }
      if (K.t >= GIVE.dn + 0.06) { if (E.lit) { J.lit = true; K.sp = null; K.st = 'go'; K.t = 0; } else off(); K.v = 0; }
    }
  }
  if (K.st === 'off') {      // out of the court by the shortest way, then along the line
    const hz = K.home.z * K.side < 0 ? post.z : K.home.z; if (sx * K.x > sx * K.home.x - 0.35 || Math.abs(K.z - hz) < 1.2) K.st = 'home'; else if (sx * K.x > sx * K.home.x - 1.6 || Math.abs(K.z - hz) < 2.5) run(K, post.x, hz, dt, { near: E.near, vend: 4 }); else run(K, post.x, hz + (K.z - hz) * 0.62, dt, { near: E.near, vend: VMAX });
  }
  if (K.st === 'home') {
    if (K.home.z * K.side < 0 && K.z * K.side > 0 && sx * K.x < sx * K.home.x - 0.1) { run(K, post.x, post.z, dt, { near: E.near, vend: 3 }); return false; }
    const d = run(K, K.home.x, K.home.z, dt, { near: E.near, face: Math.hypot(K.home.x - K.x, K.home.z - K.z) < 0.5 ? K.home.h : null });
    if (d < 0.05 && Math.abs(wrap(K.home.h - K.h)) < 0.05 && K.v < 0.3 && K.cr >= 1) { K.v = 0; K.has = 0; return true; }
  }
  K.pk = K.pt < PICK.end ? ez(K.pt / PICK.up) * (1 - ez((K.pt - PICK.dn) / (PICK.end - PICK.dn))) : 0;
  K.gv = K.gt < GIVE.end ? ez(K.gt / GIVE.up) * (1 - ez((K.gt - GIVE.dn) / (GIVE.end - GIVE.dn))) : 0;
  return false;
}
export const PICK_T = 0.8, PICK_AT = 0.34, pickW = t => ez(t / 0.3) * (1 - ez((t - 0.42) / (PICK_T - 0.42)));      // (the player's own way of doing it, a little slower)
export const takeW = t => ez(t / 0.2) * (1 - ez((t - 0.36) / (TAKE_T - 0.36)));

// ready at the net: knees bent, hands in front
export function kidLow(o, w, D, ik, V) {
  w = ez(w); const L = (a, b) => V(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w, a.d + (b.d - a.d) * w), ad = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.d + b.d * k), th = 0.46, u = V(0, Math.cos(th), Math.sin(th)), P = V(0, 0.8, -0.16), X = V(1, 0, 0), Sc = ad(P, u, D.shUp);
  const q = { pel: P, hipR: ad(P, X, D.hw), hipL: ad(P, X, -D.hw), shR: ad(Sc, X, D.shW), shL: ad(Sc, X, -D.shW), neck: ad(Sc, u, D.neckUp) }; q.head = ad(q.neck, V(0, Math.cos(0.12), Math.sin(0.12)), D.headUp);
  for (const [k, m] of [['R', 1], ['L', -1]]) { const l = ik(q['hip' + k], V(m * 0.2, 0.08, -0.04), D.thigh, D.shin, V(m * 0.3, 0.1, 1)); q['kn' + k] = l.e; q['an' + k] = l.h; const a = ik(q['sh' + k], ad(l.e, V(m * -0.03, 0.2, 0.14)), D.upper, D.fore, V(m, 0.1, -0.6)); q['el' + k] = a.e; q['h' + k] = a.h; } q.grip = q.hR;
  for (const k in q) o[k] = L(o[k], q[k]); const f = V(0, Math.cos(0.4 * th), Math.sin(0.4 * th)), up = V(0, 1, 0); o.upH = L(o.upH || up, f); o.upC = L(o.upC || up, u); o.upW = 1;
  const W = o.fyW || 0; for (const [k, m] of [['L', -1], ['R', 1]]) { o['fy' + k] = ((o['fy' + k] || 0) * W + m * 0.16 * (1 - W)) * (1 - w) + m * 0.3 * w; o['pt' + k] = (o['pt' + k] || 0) * (1 - w); } o.fyW = 1; return o;
}

/* Picking something up off the court on the run: the left foot in front, down on the back leg, the trunk over the front thigh, the left hand on
   the knee, the right hand down to T (body space, m). Laid over the finished pose with weight w. */
export function kidPick(o, w, T, D, ik, V) {
  const L = (a, b, k) => V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.d + (b.d - a.d) * k), ad = (a, b, k = 1) => V(a.x + b.x * k, a.y + b.y * k, a.d + b.d * k), dt = (a, b) => a.x * b.x + a.y * b.y + a.d * b.d, nm = a => { const m = Math.sqrt(dt(a, a)) || 1; return V(a.x / m, a.y / m, a.d / m); };
  const P = V(-0.02, 0.53, 0.02), th = 1.12, u = nm(V(0.06, Math.cos(th), Math.sin(th))), uh = nm(V(0, Math.cos(0.55 * th), Math.sin(0.55 * th))), across = (v, up) => nm(ad(v, up, -dt(v, up))), X = across(V(0.9, -0.34, 0.40), u), Xh = across(V(0.94, -0.06, -0.32), uh);
  const Sc = ad(P, u, D.shUp), q = { pel: P, hipR: ad(P, Xh, D.hw), hipL: ad(P, Xh, -D.hw), shR: ad(Sc, X, D.shW), shL: ad(Sc, X, -D.shW), neck: ad(Sc, u, D.neckUp) }; q.head = ad(q.neck, nm(V(0.04, Math.cos(0.8 * th), Math.sin(0.8 * th))), D.headUp);
  const fL = V(-0.13, 0.08, 0.36), fR = V(0.12, 0.2, -0.56), lL = ik(q.hipL, fL, D.thigh, D.shin, V(-0.18, 0.15, 1)), lR = ik(q.hipR, fR, D.thigh, D.shin, V(0.12, -0.62, 0.72)); q.knL = lL.e; q.anL = lL.h; q.knR = lR.e; q.anR = lR.h;
  const v = ad(T, q.shR, -1), m = Math.sqrt(dt(v, v)) || 1, G = ad(q.shR, v, Math.min(1, (D.upper + D.fore) * 1.08 / m)), aR = ik(q.shR, ad(G, v, -0.06 / m), D.upper, D.fore, V(0.75, 0.1, -0.7)), aL = ik(q.shL, ad(q.knL, V(-0.01, 0.075, -0.03)), D.upper, D.fore, V(-1, 0.1, -0.1)); q.elR = aR.e; q.hR = aR.h; q.elL = aL.e; q.hL = aL.h; q.grip = G;
  const up = nm(ad(o.neck, o.pel, -1)); for (const k in q) o[k] = L(o[k], q[k], w); o.upH = nm(L(o.upH || up, uh, w)); o.upC = nm(L(o.upC || up, u, w)); o.upW = 1;
  o.dir = nm(L(o.dir, V(0.1, -0.35, 0.93), w)); const f0 = s => s * 0.16 + 0.55 * (o.twH || 0), W = o.fyW || 0; for (const [k, s, y, p] of [['L', -1, -0.04, 0], ['R', 1, 0.12, 1.05]]) { const a = o['fy' + k] || 0; o['fy' + k] = (a * W + f0(s) * (1 - W)) * (1 - w) + y * w; o['pt' + k] = (o['pt' + k] || 0) * (1 - w) + p * w; } o.fyW = 1;
  return o;
}
