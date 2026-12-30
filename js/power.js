// What the guardian of a sign does when its player plays a super shot (v129). Until now it only stood in the sky; now it comes down for two seconds and helps,
// every sign in its own way, and every way has something it is not good at. The press of the button decides when (js/index: superPress), never the program.
//   fish   Pisces   two fish carry the player to a ball he could not run to; the return is deep and safe, but not fast
//   claw   Cancer   two claws catch the ball and hold it for half a second beside him: time to stand and to aim; the other one has that time too
//   roar   Leo      the lion roars as the ball leaves the racket: the other player sets off late; no use if he stands where the ball goes
// Both sides, the same rules. The feet belong to the stick at all times but one: while the fish carry him.
// This file: what they do and how they are shown (the animals themselves: js/beast.js). The game hands over what it needs as X. So far only in a trial (cfg.ab).
import * as THREE from 'three';
import { createBeast, fetchBeast } from './beast.js?v=129';
import { SIGNS } from './signs.js?v=129';
export const POWERS = {
  pisces: { id: 'fish', n: '逐流', t: '兩條魚托著你游過去，很遠的球也救得到', w: '救回去的球不快' },
  cancer: { id: 'claw', n: '鉗住', t: '蟹螯夾住來球半秒，讓你站好、瞄準再打', w: '對手也多了時間站好' },
  leo: { id: 'roar', n: '獅吼', t: '擊球時獅子吼一聲，對手起跑慢半拍', w: '對手已經站好就沒用' }
};
export const powerOf = sg => POWERS[SIGNS[sg] && SIGNS[sg].id] || null;
export const SWIM = 10.5, HOLD = 0.52, FAR = 3.2, STUN = 0.30, LEAD = 0.16;      // how fast the fish carry him on the average (m/s); how long the claws hold the ball (s), how far they reach (m); how much later the other one sets off (s)
const FILE = { fish: ['fish', 'fish'], claw: ['claw', 'claw'], roar: ['lion'] };      // (LEAD: from the start of the swing to the ball)
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), to = (a, b, k, dt) => a + (b - a) * Math.min(1, dt * k);

export function createPower(X) {
  const S = () => X.S(), pl = i => S().players[i], side = i => ({ i, k: null, el: 0, ph: 'off', t: 0, hit: false, A: [], v: {}, dark: 0 });
  const O = { on: false, s: [side(0), side(1)], POWERS, powerOf };
  O.start = cfg => {
    O.stop(); O.on = !!cfg.ab; O.pt = -1; if (!O.on) return;
    for (const q of O.s) {
      const A = q.A, sg = S().sg[q.i], P = powerOf(sg); Object.assign(q, side(q.i), { A, el: SIGNS[sg].el, k: P ? P.id : null }); if (!P) continue;
      FILE[P.id].forEach((f, j) => { const a = A[j] || (A[j] = createBeast({ scene: X.scene, tex: X.tex })); a.set(f, q.el).then(ok => { if (ok) { a.u.uGo.value = 0; q.warm = 3; } }); }); if (P.id === 'roar') X.voice('lion');
    }
  };
  O.stop = () => { if (!O.on) return; O.on = false; for (const q of O.s) { q.ph = 'off'; q.dark = 0; q.A.forEach(a => { a.G.visible = false; }); } const s = S(); if (s) for (const p of s.players) p.ride = null; };
  O.fetch = sg => { const P = powerOf(sg); if (P) fetchBeast(FILE[P.id][0]); };
  const mine = p => { const q = O.on && p && !p.mate ? O.s[p.i] : null; return q && q.k ? q : null; };
  O.kind = p => { const q = mine(p); return q ? q.k : null; };
  O.live = p => { const q = mine(p); return !!q && q.ph === 'on'; };
  O.any = () => O.on && (O.s[0].ph !== 'off' || O.s[1].ph !== 'off');

  /* ---- what they do ---- */
  // the best place on the way of the ball to be carried to: at a good height, after the bounce, and there in time
  function plan(p) {
    const b = X.ball(), o = X.cloneBall(), s = p.s, dt = 1 / 90, rs = X.rightSign(p); let bn = b.bounces, sv = b.serve, best = null;
    for (let t = dt; t < 3.2; t += dt) {
      if (X.simStep(o, dt) && o.z * s > 0) { if (sv) { sv = false; bn = 1; } else bn++; if (bn >= 2) break; } if (o.z * s < 0.55 || (sv && bn === 0) || o.y < 0.22 || o.y > 2.6) continue; if (Math.abs(o.x) > 11 || Math.abs(o.z) > X.HL + 5.8) break;
      const sd = (o.x - p.x) * rs >= -0.3 ? 1 : -1, x = o.x - sd * rs * 0.74, z = o.z + s * 0.30, d = Math.hypot(x - p.x, z - p.z), v = d / Math.max(0.06, t - 0.05), late = Math.max(0, v - SWIM);
      const cost = Math.abs(o.y - 0.95) * 1.3 + (bn ? 0 : 1.4) + t * 0.25 + Math.max(0, v - 6) * 0.10 + late * 3; if (!best || cost < best.cost) best = { cost, t, x, z, d, v, sd, bx: o.x, by: o.y, bz: o.z, bn };
    }
    return best;
  }
  // the button has been pressed and the ball is on its way: what is his helps from now on. Gives back its name (or null: he has none, or it cannot help here)
  O.begin = p => {
    const q = mine(p), s = S(); if (!q) return null; let r = null; if (q.k === 'fish' && !(r = plan(p))) return null;
    Object.assign(q, { ph: 'on', t: 0, hit: false, seq: s.hitSeq, v: {}, x: p.x, z: p.z }); if (r) ride(q, p, r); X.onBegin(p, q.k, r); return q.k;
  };
  function ride(q, p, r) { const T = Math.min(Math.max(0.05, r.t - 0.05), Math.max(0.34, r.d / 8, Math.min(r.d / 5.5, r.t - 0.28))); p.ride = Object.assign(r, { a: 0, at: S().time + r.t, T: Math.max(T, r.d / SWIM), x0: p.x, z0: p.z, vx: p.mvx || 0, vz: p.mvz || 0, seq: S().hitSeq, chk: 0.12 }); }
  // the fish carry him: along a smooth way, fast in the middle, and he stands when the ball comes. True as long as they do
  O.move = (p, dt) => {
    const r = p.ride; if (!r) return false; const s = S(), b = X.ball(), q = O.s[p.i]; if (!O.on || s.phase !== 'inPlay' || !b.act || b.dead || b.lh === p.i || r.seq !== s.hitSeq || p.down || s.time > r.at + 0.25) { p.ride = null; return false; }
    if ((r.chk -= dt) < 0 && r.at - s.time > 0.22) { r.chk = 0.12; const n = plan(p); if (n && Math.hypot(n.x - r.x, n.z - r.z) > 0.25 && n.cost < r.cost + 2) ride(q, p, n); }      // (it has touched the net, or the wind has it)
    const w = p.ride; w.a += dt; const u = cl(w.a / w.T), dx = w.x - w.x0, dz = w.z - w.z0, x0 = p.x, z0 = p.z, h1 = u * u * (3 - 2 * u), h0 = u * (1 - u) * (1 - u), h2 = u * u * (u - 1);
    p.x = w.x0 + dx * h1 + (0.35 * w.vx * w.T + 0.75 * dx) * h0 + 0.12 * dx * h2; p.z = w.z0 + dz * h1 + (0.35 * w.vz * w.T + 0.75 * dz) * h0 + 0.12 * dz * h2; X.clampPlayer(p); p.mvx = (p.x - x0) / dt; p.mvz = (p.z - z0) / dt; if (u >= 1) p.mvx = p.mvz = 0; return true;
  };
  // the swing of the local player when his guardian leads it. True: nothing else has to be done in this step
  O.lead = (p, dt) => {
    const q = mine(p), s = S(), b = X.ball(); if (!q || q.ph !== 'on') return false;
    if (q.k === 'fish') { const r = p.ride; if (!r) return false; const left = r.at - s.time; p.chg.side = r.sd > 0 ? 'fh' : 'bh'; if (left <= LEAD) X.swing(p, Math.max(0.03, left), p.chg.side, r.by > X.smashY(p)); return true; }
    if (q.k === 'claw') { if (b.hold) return true; const c = X.contact(p); if (!c || c.d > FAR) return false; const d = Math.hypot(b.x - p.x, b.z - p.z); if (X.canHit(p) && (c.t <= dt * 1.5 || d < 1.7 || (d < FAR && b.bounces && b.vy < 0 && b.y < 0.4))) O.grab(p); return true; }      // (as soon as it is near: they pull it in)
    return false;
  };
  // the claws have the ball
  O.grab = p => {
    const b = X.ball(), q = O.s[p.i], sd = (b.x - p.x) * X.rightSign(p) >= -0.12 ? 1 : -1; b.hold = { i: p.i, t: 0, x: b.x, y: b.y, z: b.z, sd, sp: Math.hypot(b.vx, b.vz) }; b.vx = b.vy = b.vz = 0; b.g = b.w = b.sd = b.heavy = 0; b.hel = -1; b.sgn = -1; b.bounces = 1; b.serve = false; b.bnc = true; q.th = 0; X.onGrab(p, b);
  };
  // where they hold it: beside him, at the height of his hip, a little in front. It goes along when he moves
  const spot = (p, h) => [p.x + h.sd * X.rightSign(p) * 0.72, 1.04, p.z - p.s * 0.42];
  // one step of a ball that is held (instead of its flight)
  O.hold = dt => {
    const b = X.ball(), h = b.hold, s = S(), p = h && pl(h.i); if (!h) return; if (!O.on || !p || s.phase !== 'inPlay' || b.dead || p.down) { O.free(); return; }
    h.t += dt; const u = sm(h.t / 0.20), t = spot(p, h); b.x = lerp(h.x, t[0], u); b.y = lerp(h.y, t[1], u) + 0.012 * Math.sin(h.t * 60) * (1 - cl(h.t / 0.25)); b.z = lerp(h.z, t[2], u);
    if (!h.sw && h.t >= HOLD - LEAD) { h.sw = true; X.swing(p, HOLD - h.t, h.sd > 0 ? 'fh' : 'bh', false); } if (h.t > HOLD + 0.2) O.free();
  };
  O.free = () => { const b = X.ball(); if (b.hold) { b.hold = null; b.g = X.G; b.vy = 1; } };      // (nobody has struck it: it falls down)
  // the shot has left the racket
  O.hit = p => {
    const q = mine(p), s = S(); X.ball().hold = null; if (!q || q.ph !== 'on') return; q.hit = true; q.th = 0; p.ride = null; const o = pl(1 - p.i);
    if (q.k === 'roar') { o.stun = s.time + STUN; o.stunAt = s.time; X.onRoar(p, o); } q.out = q.k === 'roar' ? 0.95 : q.k === 'claw' ? 0.10 : 0.02;
  };
  O.drop = p => { const q = mine(p); if (p) p.ride = null; const b = X.ball(); if (b && b.hold && p && b.hold.i === p.i) O.free(); if (q && q.ph === 'on' && !q.hit) { q.hit = true; q.th = 0; q.out = 0; } };
  // what it makes of the shot (computeShot): k: how fast, how deep, how sure, how much of the element
  const SHOT = { fish: { sp: 0.76, deep: 1.0, err: 0.35, heavy: 0.9 }, claw: { sp: 1.18, err: 0.12, heavy: 1.25, wide: 1.16 }, roar: { sp: 1, err: 1, heavy: 1 } };
  O.shot = p => { const q = mine(p); return q && q.ph === 'on' ? SHOT[q.k] : null; };
  O.SHOT = SHOT;
  O.tick = dt => {
    if (!O.on) return; const s = S(); if (O.pt !== s.ptN) { O.pt = s.ptN; s.mom = [0, 1].map(i => Math.max((s.mom && s.mom[i]) || 0, i === s.local ? 1 : 0.5)); }      // (the trial: enough strength for it in every point)
    for (const q of O.s) {
      if (q.ph === 'off') continue; q.t += dt; if (q.ph === 'on') { if (q.hit) { q.th += dt; if (q.th >= q.out) { q.ph = 'out'; q.t = 0; } } else if (s.phase !== 'inPlay' || s.hitSeq !== q.seq || X.ball().dead) O.drop(pl(q.i)); } else if (q.t > 1.15) q.ph = 'off';
    }
  };

  /* ---- how it looks ---- */
  const at = p => ({ x: p.wx ?? p.x, z: p.wz ?? p.z }), show = (q, v) => q.A.forEach(a => { a.G.visible = v && !!a.ready; });
  const CHAIN = [['head', -0.12, 0.6], ['b1', 0.10, 0], ['b2', 0.18, -0.7], ['b3', 0.24, -1.4], ['t1', 0.30, -2.1], ['t2', 0.30, -2.9], ['t3', 0.26, -3.7]];
  // the two fish: beside him while they carry him, round him when he is there, and on their way when the ball is gone
  function fish(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), r = p.ride, out = q.ph === 'out'; if (!v.on) { const h = r ? Math.atan2(r.x - p.x, r.z - p.z) : p.s < 0 ? 0 : Math.PI; Object.assign(v, { on: 1, h, w: 0, a: 0, sp: 6, go: 0, T: q.t, px: P.x, pz: P.z, f: q.A.map((_, j) => ({ ph: j * 2.2, x: P.x, y: 0.5, z: P.z, yaw: h, pi: 0, ro: 0 })) }); }
    v.go = Math.min(1, v.go + dt / 0.30); v.T += dt; const mx = P.x - v.px, mz = P.z - v.pz, sp = dt > 0 ? Math.min(16, Math.hypot(mx, mz) / dt) : 0; v.px = P.x; v.pz = P.z; v.sp = to(v.sp, sp, 9, dt); if (sp > 2.5) v.h += wrap(Math.atan2(mx, mz) - v.h) * Math.min(1, dt * 12); const run = r && r.a < r.T && r.d > 0.7 ? 1 : 0; v.w = to(v.w, run ? 0 : 1, 6, dt); if (r) v.sd = r.sd * X.rightSign(p);
    const fw = p.s < 0 ? 0 : Math.PI, sd = v.sd || 1;
    v.f.forEach((f, j) => {
      const A = q.A[j], k = j ? 1 : -1, c = Math.cos(v.h), n = Math.sin(v.h); let x, y, z, yaw, pi = 0, ro = 0;
      if (out || q.hit) { if (!f.o) { const e = f.x > P.x ? 1 : -1; f.o = { yaw: f.yaw, v: 4.0, e, to: e * Math.PI / 2 - e * Math.cos(fw) * 0.45 }; } f.o.v = Math.max(2.6, f.o.v - dt * 2); f.o.yaw += wrap(f.o.to - f.o.yaw) * Math.min(1, dt * 5); f.pi = to(f.pi, -0.30, 3, dt);      // (off to the sides: never up in front of the camera)
        x = f.x + Math.sin(f.o.yaw) * f.o.v * Math.cos(f.pi) * dt; z = f.z + Math.cos(f.o.yaw) * f.o.v * Math.cos(f.pi) * dt; y = f.y - Math.sin(f.pi) * f.o.v * dt; f.yaw = f.o.yaw; f.ro = to(f.ro, -k * 0.3, 4, dt); }
      else {
        const L = k * (0.78 + 0.07 * Math.sin(v.T * 5 + j * 2)), F = 0.30 + 0.16 * Math.sin(v.T * 3.3 + j * 2.4), x1 = P.x + c * L + n * F, z1 = P.z - n * L + c * F, y1 = 0.56 + 0.10 * Math.sin(v.T * 4.4 + j * 1.8), o = (Math.cos(v.h) * k > 0 ? 1 : -1) === sd, x2 = P.x + sd * (o ? 0.42 : -1.12) + 0.05 * Math.sin(v.T * 2.6 + j), z2 = P.z + p.s * (o ? 1.02 : -0.10) + 0.10 * Math.sin(v.T * 2.1 + j * 2), y2 = (o ? 0.34 : 0.50) + 0.07 * Math.sin(v.T * 3.1 + j * 2.6);      // (he waits for the ball: one lies behind his feet, one on the side where the racket is not)
        const w = sm(v.w); x = lerp(x1, x2, w); z = lerp(z1, z2, w); y = lerp(y1, y2, w); yaw = v.h + k * 0.06 * Math.sin(v.T * 6 + j) + wrap(fw + (o ? sd : -sd) * Math.sign(Math.cos(fw)) * (o ? 0.75 : 0.10) - v.h) * w; ro = -k * 0.30 * (1 - w); pi = 0.10 * Math.cos(v.T * 4.4 + j * 1.8); f.yaw += wrap(yaw - f.yaw) * Math.min(1, dt * 14); f.pi = to(f.pi, pi, 8, dt); f.ro = to(f.ro, ro, 8, dt);
      }
      f.x = x; f.y = y; f.z = z; const sw = out || q.hit ? 6 : lerp(v.sp, 4.5, v.w); f.ph += dt * (5 + 1.15 * sw); const am = 0.75 + 0.035 * sw;
      A.turns(t => { for (const [b, a, o] of CHAIN) t(b, 0, a * am * Math.sin(f.ph + o)); const s1 = Math.sin(f.ph * 0.5 + 1); t('finL', 0.10 * s1, 0, -0.18 - 0.22 * s1); t('finR', 0.10 * s1, 0, 0.18 + 0.22 * s1); t('tipL', 0.2 * s1, 0, -0.3 * Math.sin(f.ph * 0.5)); t('tipR', 0.2 * s1, 0, 0.3 * Math.sin(f.ph * 0.5)); t('dor', 0, 0, 0.12 * Math.sin(f.ph - 1)); t('dot', 0, 0.22 * Math.sin(f.ph - 1.6), 0.16 * Math.sin(f.ph - 1.8)); }, dt);
      A.place(f.x, f.y, f.z, f.yaw, f.pi, f.ro, 0.80); A.u.uWind.value.set(0, 0, -0.03 * sw); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, r && r.a < r.T ? 0.55 : 0.2, 6, dt);
    });
  }
  // the two claws: open at his shoulders, then at the ball from both sides, then off
  function claw(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), b = X.ball(), h = b.hold && b.hold.i === q.i ? b.hold : null, B = X.ballAt(), f = -p.s, done = q.hit || q.ph === 'out'; if (!v.on) Object.assign(v, { on: 1, go: 0, g: 0, op: 0.62, t: 0, r: 0, c: q.A.map(() => ({})) });
    v.go = Math.min(1, v.go + dt / 0.26); v.t += dt; v.g = done ? v.g : to(v.g, h ? 1 : 0, h ? 24 : 8, dt); if (done) v.r = Math.min(1, v.r + dt / 0.5); const shut = h ? cl(1 - (h.t - 0.02) / 0.07) : 1; v.op = done ? to(v.op, 0.7, 18, dt) : h ? 0.115 + 0.50 * shut + 0.014 * Math.sin(v.t * 55) : to(v.op, 0.70 + 0.10 * Math.sin(v.t * 7), 10, dt);
    if (!done || !v.B) v.B = [B.x, B.y, B.z];
    q.A.forEach((A, j) => {
      const k = j ? 1 : -1, c = v.c[j], K = 1.06, sd = h ? h.sd * X.rightSign(p) : v.sd || 1; v.sd = sd; const o = k === Math.sign(sd) ? 1 : 0;      // (o: the one on the outer side; the other comes over his shoulder)
      const hx = P.x + k * 1.22, hy = 1.02 + 0.06 * Math.sin(v.t * 5 + j * 2), hz = P.z - f * 0.35, aim = (x, y, z) => { const dx = v.B[0] - x, dy = v.B[1] - y, dz = v.B[2] - z; return [Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))]; };
      const fy = f > 0 ? 0 : Math.PI, near = cl(1 - (Math.hypot(v.B[0] - P.x, v.B[2] - P.z) - 2.5) / 5), yw = fy - k * f * (0.10 + 0.30 * near), pi = -1.02 + 0.55 * near + 0.05 * Math.sin(v.t * 3 + j);      // waiting: raised at his sides, open, the way a crab threatens; they come down as the ball comes near
      const ex = k * (o ? 0.90 : 0.55), ey = o ? 0.10 : 0.72, ez = f * (o ? -0.25 : 0.42), m = Math.hypot(ex, ey, ez), D = 1.13 * K, gx = v.B[0] + ex / m * D, gy = v.B[1] + ey / m * D, gz = v.B[2] + ez / m * D, [y2, p2] = aim(gx, gy, gz);      // at the ball: its two points meet there
      const w = sm(v.g), bk = sm(v.r) * 0.75; let x = lerp(hx, gx, w), y = lerp(hy, gy, w), z = lerp(hz, gz, w); const yaw = yw + wrap(y2 - yw) * w, pit = lerp(pi, p2, w); x -= Math.sin(yaw) * Math.cos(pit) * bk; z -= Math.cos(yaw) * Math.cos(pit) * bk; y += Math.sin(pit) * bk + 0.5 * bk; c.ro = to(c.ro || 0, w > 0.5 ? k * (o ? 0.25 : -0.2) : k * 1.45, 9, dt);
      A.turns(t => { t('fing', -v.op, 0); t('wrist', 0.10 * Math.sin(v.t * 4 + j), k * 0.12); t('arm', -0.30 - 0.05 * Math.sin(v.t * 3 + j), k * 0.55); }, dt); A.place(x, y, z, yaw, pit, c.ro, K, k); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, h ? 0.75 : 0.25, 12, dt);
    });
  }
  // the lion: beside him, on the side where the ball is not
  function lion(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), A = q.A[0], b = X.ball(), f = -p.s, fy = f > 0 ? 0 : Math.PI; if (!v.on) { const c = X.contact(p), x = c ? c.x : b.x, sd = x >= P.x ? -1 : 1; Object.assign(v, { on: 1, go: 0, sd, x: P.x + sd * 2.05, z: P.z + f * 0.75 }); A.ST.act.length = 0; A.G.scale.set(1, 1, 1); }
    v.go = Math.min(1, v.go + dt / (q.hit ? 0.16 : 0.42)); if (q.hit && !v.ro) { v.ro = 1; A.play('roar', { at: 0.42, rate: 1.15, fin: 0.10, out: 0.3 }); }
    if (!q.hit) { v.x = to(v.x, P.x + v.sd * 2.05, 6, dt); v.z = to(v.z, P.z + f * 0.75, 6, dt); } const o = pl(1 - q.i); A.step(dt, { x: v.x, y: 0, z: v.z, yaw: fy - v.sd * f * 1.18, sp: 0, look: q.hit ? [o.x, 1.4, o.z] : [b.x, b.y, b.z], lk: q.hit ? 0.35 : 0.8 }); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, q.hit ? 0.9 : 0.35, 10, dt);
  }
  const DRAW = { fish, claw, roar: lion };
  // one picture. Gives back how dark it is and where their light falls
  O.frame = dt => {
    if (!O.on || !S()) return null; let dark = 0, lamp = null; const rp = X.replaying();
    for (const q of O.s) {
      if (q.warm > 0 && q.A.every(a => a.ready)) { q.warm--; if (q.ph === 'off') { q.A.forEach(a => { a.u.uGo.value = 1; a.u.uK.value = 0; a.place(0, -20, 0, 0); a.G.visible = q.warm > 0; }); continue; } }      // (what the graphics chip has to know about them is sent before they are needed)
      if (rp) continue; const on = q.ph !== 'off' && q.A.length > 0; if (!on) { q.dark = to(q.dark, 0, 5, dt); show(q, false); dark = Math.max(dark, q.dark); continue; }
      const c = at(pl(q.i)), out = q.ph === 'out'; q.dark = to(q.dark, out ? 0 : 0.52, out ? 3 : 9, dt); dark = Math.max(dark, q.dark); show(q, true);
      for (const a of q.A) { a.u.uK.value = 1; a.u.uOff.value = out ? cl(q.t / 1.1) : 0; a.u.uFrom.value.set(-c.x, q.k === 'fish' ? 0.45 : 1.25, c.z); } DRAW[q.k](q, dt); const g = q.A[0].G.position, g2 = (q.A[1] || q.A[0]).G.position; lamp = { x: (g.x + g2.x) / 2, z: (g.z + g2.z) / 2, i: q.i, k: out ? 1 - cl(q.t / 1.1) : 1 };
    }
    return { dark, lamp };
  };
  O.rec = () => { if (!O.on) return null; const a = O.s.map(q => q.ph !== 'off' ? q.A.map(b => b.G.visible ? b.snap() : null) : null); return a[0] || a[1] ? a : null; };
  O.replay = (a, b, w) => { if (!O.on) return; O.s.forEach((q, i) => q.A.forEach((A, j) => { const f = a && a[i] && a[i][j], g = b && b[i] && b[i][j]; A.G.visible = !!(f || g) && !!A.ready; if (f || g) A.show(f || g, f && g ? g : null, w); })); };
  return O;
}
