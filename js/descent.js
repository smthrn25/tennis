// The descent (v118). Every ball hit clean lights a stretch of one's own sign. When all of its stars are lit the guardian comes down on the court
// - out of the light that has gathered on the player - and plays the point beside him as a partner whose every blow is a super shot. Then it goes back
// to the sky and the stars are dark again. The other side has its own stars and its own guardian: then it is two against two.
// This file: the stars, when it comes and goes, where it runs and which balls it takes, and the figure of the stars on the screen. How it looks and moves: js/avatar.js.
// The game hands over what it needs as X (see the end of index.html's particle section).
import * as THREE from 'three';
import { createAvatar, fetchAvatar, LIVE, strikeMix } from './avatar.js?v=118';
import { createPelt } from './pelt.js?v=118';
import { SIGNS, ELS, figure } from './signs.js?v=118';
export const NEED = 9, ANSWER = 6;      // how many clean hits fill a sign (the same for all: the figures have between 4 and 25 stars); from how many on it comes at once when the other side's comes: two against two
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const LEAD = 0.30, COME = 1.30, VMAX = 7.4, REACT = 0.16;      // seconds from the start of a blow to the ball; to gather and land; how fast it runs (m/s); before it sets off
// where the paw meets the ball, seen from the animal: beside it, before it (at the heights of its low, middle and high blow)
const PAWY = [0.38, 1.18, 2.75], PAWX = [0.52, 0.56, 0.42], PAWZ = [1.40, 1.52, 1.15], at3 = (A, y) => y <= PAWY[1] ? lerp(A[0], A[1], cl((y - PAWY[0]) / 0.8)) : lerp(A[1], A[2], cl((y - PAWY[1]) / 1.57));

export function createDescent(X) {
  const L = X.L, side = i => ({ i, k: 0, show: 0, ph: 'off', t: 0, x: 0, z: 0, yaw: 0, vx: 0, vz: 0, sp: 0, turn: 0, px: 0, pz: 0, pyaw: 0, hits: 0, plan: null, seen: -1, react: 0, blow: null, from: null, born: 0, hot: 0, pal: 0, off: [0, 0, 0], flash: 0, A: null, pl: null, can: false, gone: 0 });
  const D = { on: false, s: [side(0), side(1)], fly: [], NEED }, tex = X.tex; let made = null;
  const S = () => X.S(), fwdYaw = q => q.pl.s < 0 ? 0 : Math.PI, meP = q => S().players[q.i];
  // a match in which the guardians may come: their bodies are fetched, their places prepared
  D.start = cfg => {
    D.on = !!cfg.av; D.fly = []; for (const i of [0, 1]) { const o = D.s[i], A = o.A, F = o.F; D.s[i] = Object.assign(side(i), { A, F }); if (A) A.G.visible = false; if (F) F.m.visible = false; } if (!D.on) return;
    for (const q of D.s) { const sg = S().sg[q.i]; q.can = !!LIVE[SIGNS[sg].g]; q.pl = Object.assign(X.mkPlayer(q.i, q.i ? 1 : -1), { av: true, mate: true }); q.k = q.show = Math.min(NEED - 1, (cfg.av0 || [0, 0])[q.i] || 0); if (!q.can) continue; if (!q.A) q.A = createAvatar({ scene: X.scene, tex }); if (!q.F) q.F = createPelt(X.scene); q.F.set(sg); q.A.set(sg).then(ok => { if (!ok) return; q.A.u.uGo.value = 0; q.warm = 3; X.onReady(q); }); }
  };
  D.stop = () => { D.on = false; for (const q of D.s) { if (q.A) q.A.G.visible = false; if (q.F) q.F.m.visible = false; } };
  D.send = () => { if (D.on) for (const q of D.s) if (q.F) q.F.send(); };      // (once everybody stands where he will be drawn)
  D.live = i => D.on && (D.s[i].ph === 'live' || D.s[i].ph === 'come');
  D.power = i => { const q = D.s[i]; return !D.on || !q.can ? 0 : q.ph === 'off' ? q.show / NEED : 0; };      // (how far the animal shows on the player's own body)
  // a clean hit: v is how much of a star it is worth; b: where the ball was
  D.light = (i, v, b) => { if (!D.on || !(v > 0)) return; const q = D.s[i]; if (!q.can || q.ph !== 'off') return; const k0 = q.k; q.k = Math.min(NEED, q.k + v); D.fly.push({ i, x: b.x, y: b.y, z: b.z, t: 0, a: k0, b: q.k }); if (q.k >= NEED - 1e-6) call(q); };
  function call(q) {      // it comes down
    const s = S(), p = meP(q), f = -q.pl.s, sd = p.x > 0 ? -1 : 1; Object.assign(q, { ph: 'come', t: 0, x: cl(p.x + sd * 2.3, -3.6, 3.6), z: p.z + f * 4.2, yaw: fwdYaw(q), vx: 0, vz: 0, sp: 0, turn: 0, hits: 0, plan: null, blow: null, seen: s.hitSeq, born: s.ptN, end: 0, off: [0, 0, 0], land: false }); if (q.z * q.pl.s < 3.2) q.z = 3.2 * q.pl.s;
    q.px = q.x; q.pz = q.z; q.pyaw = q.yaw; q.from = p; const A = q.A; A.ST.act.length = 0; A.play('land', { hold: 0.50, fin: 0.001, out: 0.3 }); X.onCome(q); const o = D.s[1 - q.i]; if (!q.reply && o.can && o.ph === 'off' && o.k >= ANSWER) o.soon = 0.55; q.reply = false;
  }
  D.call = i => { const q = D.s[i]; if (D.on && q.can && q.ph === 'off') { q.k = NEED; call(q); } };
  function leave(q) { if (q.ph !== 'live' && q.ph !== 'come') return; q.ph = 'go'; q.t = 0; q.plan = q.blow = null; const a = q.A.play('leave', { fin: 0.12 }); a.stay = true; }
  /* ---- the ball: where along its way it can be met, and which of these places is the best ---- */
  function choose(q) {
    const b = X.ball(), o = X.cloneBall(), s = q.pl.s, dt = 1 / 60; if (b.wasServe) return null; let bn = b.bounces, best = null, since = 9;      // (the serve belongs to the receiver)
    for (let t = dt; t < 2.6; t += dt) {
      since += dt; if (X.simStep(o, dt)) { if (o.z * s > 0) bn++; since = 0; if (bn >= 2) break; } if (o.z * s < 0.55 || o.y < 0.22 || o.y > 3.1 || t < 0.10 || since < 0.05) continue; if (Math.abs(o.x) > 9 || Math.abs(o.z) > 17) break;
      const fy = fwdYaw(q), f = -s, dx = o.x - q.x, sd = dx * f >= 0 ? 1 : -1;      // sd: which of its own sides (its x goes with the game's when it looks to +z)
      const yw = fy + cl(Math.atan2(dx * f, Math.max(1.2, (o.z - q.z) * f)), -0.55, 0.55) * 0.7 + sd * 0.34, c = Math.cos(yw), n = Math.sin(yw), lx = at3(PAWX, o.y) * sd, lz = at3(PAWZ, o.y), x = o.x - (lx * c + lz * n), z = o.z - (-lx * n + lz * c); if (z * s < 0.9) continue; const me = meP(q), mx = Math.abs(x - me.x), mz = (z - me.z) * s, by = mx < 1.7 && mz > -0.7 ? 0.8 : 0; if (mx < 1.0 && Math.abs(mz) < 1.0) continue;      // (never where its partner stands, and not behind him if it can be helped: there it would hide him from his own eyes)
     
      const d = Math.hypot(x - q.x, z - q.z), need = Math.max(0, d - 0.7) / VMAX + (d > 1.5 && (z - q.z) * f < -1.2 ? 0.16 : 0.04); if (need > t) continue;
      const cost = need / t * 0.7 + Math.abs(o.y - 1.25) * 0.16 + t * 0.55 + bn * 0.22 + by; if (!best || cost < best.cost) best = { cost, need, t, at: s_().time + t, x, z, yaw: yw, sd, bx: o.x, by: o.y, bz: o.z, bn };
    }
    if (!best) return null; const pc = X.predictContact(meP(q), 2.6); if (pc && pc.d < 1.0 && best.need / best.t > 0.45 && !q.rush) return null;      // (a ball straight to the player is the player's)
    return best;
  }
  const s_ = () => S();
  function strike(q) {      // the paw is at the ball
    const s = S(), b = X.ball(), P = q.pl, op = s.players[1 - q.i], oa = D.s[1 - q.i]; P.x = q.x; P.z = q.z; q.blow = null; q.plan = null; if (!X.canHit(P) || Math.hypot(b.x - q.hb[0], b.z - q.hb[2]) > 1.3) return;
    let bx = 0, bs = -9; for (const x of [-3.5, -2.2, 0, 2.2, 3.5]) { const m = Math.min(Math.abs(x - op.x), oa.ph === 'live' ? Math.abs(x - oa.x) * 0.8 + 0.5 : 9) + Math.random() * 1.2; if (m > bs) { bs = m; bx = x; } }
    const type = b.y > 1.95 ? 'smash' : b.bounces === 0 ? 'volley' : Math.random() < 0.5 ? 'flat' : 'drive', sup = X.hit(P, type, cl(-P.s * bx / 3.3, -1, 1), Math.random() * 0.9 + 0.1, q.sd > 0 ? 'fh' : 'bh'); q.hits++; q.hot = 1; X.onStrike(q, sup);
  }
  /* ---- one step of the match ---- */
  D.tick = dt => {
    if (!D.on) return; const s = S(), b = X.ball();
    for (const q of D.s) {
      if (q.ph === 'pose') continue;
      q.px = q.x; q.pz = q.z; q.pyaw = q.yaw; if (q.soon > 0 && (q.soon -= dt) <= 0 && q.ph === 'off') { q.reply = true; q.k = NEED; call(q); } if (q.ph === 'off') continue; q.t += dt; const P = q.pl, f = -P.s, me = meP(q), fy = fwdYaw(q); let tx = q.x, tz = q.z, v = 0, ty = fy, free = true;
      if (q.ph === 'come') { if (!q.land && q.t > 0.92) { q.land = true; X.onLand(q); } if (q.t >= COME) { q.ph = 'live'; q.t = 0; if (s.phase !== 'inPlay' && !s.score.done) { q.A.play('roar'); X.onRoar(q); } } continue; }
      if (q.ph === 'go') { if (q.t > 1.5) { q.ph = 'off'; q.k = 0; } continue; }
      const inc = s.phase === 'inPlay' && b.act && !b.dead && b.lh === 1 - q.i;
      if (s.phase === 'pointOver' || s.phase === 'fault') {
        if (s.phase === 'pointOver' && !q.end) { q.end = 0.01; q.blow = q.plan = null; q.last = q.hits > 0 || s.ptN > q.born; const w = s.lastW === q.i; if (s.score.done && w) { q.stay = true; } else if (q.last && !w) q.wait = 0.9; else q.wait = q.last ? 2.3 : 9; if (w) { q.say = 0.35; q.act = s.score.done ? 'rear' : 'roar'; } else { q.say = -1; } }
        if (q.end) { q.end += dt; if (q.say > 0 && q.end > q.say) { q.say = -1; q.A.play(q.act); X.onRoar(q); } if (q.end > q.wait && !q.stay) { leave(q); continue; } }
      } else if (q.end) { if (q.last && !q.stay) { leave(q); continue; } q.end = 0; }
      if (inc) {
        if (q.seen !== s.hitSeq) { q.seen = s.hitSeq; q.react = REACT; q.plan = null; q.planT = 0; } q.react -= dt; q.planT -= dt;
        if (!q.blow && q.react <= 0 && q.planT <= 0) { q.plan = choose(q); q.planT = 0.12; }
      } else if (!q.blow || q.blow.done) q.plan = null;
      if (q.blow) {      // in the leap: it ends exactly where the paw meets the ball
        const w = q.blow; w.t += dt; free = false; const u = cl(w.t / w.T), e = u * (1.5 - 0.5 * u * u), x0 = q.x, z0 = q.z; q.x = lerp(w.x0, w.x, e); q.z = lerp(w.z0, w.z, e); q.yaw = w.y0 + wrap(w.yaw - w.y0) * sm(u); q.vx = (q.x - x0) / dt; q.vz = (q.z - z0) / dt;
        if (!w.done && w.t >= w.T - 1e-6) { w.done = true; if (inc || w.seq === s.hitSeq) strike(q); q.blow = null; q.vx *= 0.3; q.vz *= 0.3; q.rest = 0.30; }
      } else if (q.plan) {
        const p = q.plan, rem = p.at - s.time, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
        if (rem <= LEAD) { q.blow = { t: 0, T: Math.max(dt, rem), x0: q.x, z0: q.z, y0: q.yaw, x: p.x, z: p.z, yaw: p.yaw, seq: s.hitSeq }; q.hb = [p.bx, p.by, p.bz]; q.sd = p.sd; const A = q.A, r = A.paw(p.sd, p.by), c = Math.cos(p.yaw), n = Math.sin(p.yaw), ex = p.x + r[0] * c + r[2] * n, ez = p.z - r[0] * n + r[2] * c; q.off = [p.bx - ex, p.by - r[1], p.bz - ez]; q.offT = 0; q.offC = Math.max(dt, rem); A.play(strikeMix(p.sd, p.by), { at: LEAD - Math.max(dt, rem), fin: Math.min(0.09, rem * 0.5 + 0.02), out: 0.26 }); X.onLeap(q); }
        else { tx = p.x; tz = p.z; v = Math.min(VMAX * 1.12, Math.max(1.2, d / Math.max(0.05, rem - LEAD * 0.75))); ty = d > 2.2 && dz * f < -0.8 ? Math.atan2(dx, dz) : d > 1.2 && rem > 0.55 ? fy + cl(wrap(Math.atan2(dx, dz) - fy), -1.5, 1.5) * 0.85 : p.yaw; }
      } else {      // no ball for it: its place at the net, over against the other one; between the points right up to the net, eye to eye
        const oa = D.s[1 - q.i], face = oa.ph === 'live' || oa.ph === 'come', wait = s.phase !== 'inPlay'; if (wait && q.ph === 'live' && s.phase === 'serveReady' && !face && s.time - (q.rT || -9) > 5 && Math.random() < dt * 0.25) { q.rT = s.time; }
        tx = wait ? (face ? 0 : -Math.sign(me.x || 1) * 2.2) : cl(-Math.sign(me.x || 1) * 1.9 + (b.x - me.x) * 0.12, -3.2, 3.2); tz = P.s * Math.min(wait ? face ? 2.7 : 4.2 : 4.4, Math.max(2.2, Math.abs(me.z) - 0.6)); if (Math.abs(tx - me.x) < 2.0 && Math.abs(tz - me.z) < 2.2) tx = me.x + ((tx - me.x || -me.x || 1) > 0 ? 2.1 : -2.1); if (Math.abs(tx) > 4.6) tx = me.x - Math.sign(tx) * 2.1;
        const d = Math.hypot(tx - q.x, tz - q.z); v = (q.rest = Math.max(0, (q.rest || 0) - dt)) > 0 ? 0 : Math.min(wait ? 3.0 : 5.0, d * 2.2); if (d < 0.25) v = 0; const st = fy - (Math.sign(q.x) || 1) * f * (wait && face ? 0.55 : 0.80); ty = d > 1.6 ? Math.atan2(tx - q.x, tz - q.z) : st;      // (it stands half turned, its head to the ball: the whole animal is seen)
        if (d > 1.6 && Math.abs(wrap(ty - fy)) > 2.4 && d < 4) ty = st;
      }
      if (free) { const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz) || 1, gx = dx / d * v, gz = dz / d * v, a = 30 * dt, m = Math.hypot(gx - q.vx, gz - q.vz), k = m > a ? a / m : 1; q.vx += (gx - q.vx) * k; q.vz += (gz - q.vz) * k; q.x += q.vx * dt; q.z += q.vz * dt; const w = wrap(ty - q.yaw), r = cl(w * 7, -8, 8); q.turn += (r - q.turn) * Math.min(1, dt * 14); q.yaw += q.turn * dt; }
      else q.turn *= 0.9; if (free) { const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz); if (d < 1.55) { const w = (1.55 - d) * Math.min(1, dt * 9), sx = Math.abs(dx) > 0.05 ? Math.sign(dx) : 1; q.x += w * (0.8 * sx + 0.2 * dx / (d || 1)); q.z += w * 0.35 * f; } }      // (it makes room for its partner)
      if (q.z * P.s < 0.95) q.z = 0.95 * P.s; q.sp = Math.hypot(q.vx, q.vz); P.x = q.x; P.z = q.z;
    }
  };
  // the match is won: the winner's animal stands beside him before the camera, the other one is gone
  D.win = (w, p, cam) => { if (!D.on) return false; for (const q of D.s) { q.ph = 'off'; q.k = q.show = 0; if (q.A) q.A.G.visible = false; } const q = D.s[w]; if (!q.can || !q.A || q.A.ready < 0) return false; q.A.ST.act.length = 0; Object.assign(q, { ph: 'pose', t: 0, p, cam, say: 0, offC: 0 }); return true; };
  function pose(q, dt) {
    const u = q.A.u, p = q.p, s = p.s, t0 = q.t; q.t += dt; const x = p.x - 1.75 * s, z = p.z + 0.95 * s, at = v => t0 < v && q.t >= v, c = X.chest(q.i); if (c) u.uFrom.value.set(-c.x, c.y, c.z); u.uGo.value = sm(q.t / 0.9); u.uOff.value = 0; u.uK.value = 1; u.uHot.value += ((q.t < 3.2 ? 0.45 : 0.1) - u.uHot.value) * Math.min(1, dt * 5);
    if (at(0.9) || at(9)) { q.A.play('roar'); X.onRoar(Object.assign(q, { x, z })); } if (at(4.4)) q.A.play('rear'); q.A.G.visible = true; q.A.step(dt, { x, y: 0, z, yaw: (s < 0 ? 0 : Math.PI) - 0.45, sp: 0, look: q.cam(), lk: 0.8 });
  }
  /* ---- one picture. al: how far between the last two steps ---- */
  const V = new THREE.Vector3();
  D.frame = (dt, al) => {
    let dark = 0, lamp = null; if (!D.on) return null; const s = S(); if (!s) return null; const rp = !!L.replay;
    for (const q of D.s) {
      q.show += (q.k - q.show) * Math.min(1, dt * 5); if (Math.abs(q.k - q.show) < 0.01) q.show = q.k; q.flash = Math.max(0, q.flash - dt * 1.4); const A = q.A; if (!A) continue; if (q.F) q.F.frame(dt, X.body(q.i), D.power(q.i), q.ph === 'come' && q.t < 0.2); if (rp) continue;
      if (q.warm > 0 && A.ready >= 0) { q.warm--; A.u.uK.value = 0; A.u.uGo.value = 1; A.G.visible = true; A.G.position.set(0, -20, 0); if (!q.warm) A.G.visible = q.ph !== 'off'; if (q.ph === 'off') continue; }
      if (q.ph === 'pose') { pose(q, dt); continue; } const on = q.ph !== 'off' && A.ready >= 0; A.G.visible = on; if (!on) continue; const u = A.u, x = lerp(q.px, q.x, al), z = lerp(q.pz, q.z, al), yaw = q.pyaw + wrap(q.yaw - q.pyaw) * al;
      u.uK.value = 1; q.hot = Math.max(q.blow ? 1 : 0, q.hot - dt * 1.6); u.uHot.value += ((q.ph === 'come' ? 0.5 : q.hot) - u.uHot.value) * Math.min(1, dt * 14);
      if (q.ph === 'come') { const c = X.chest(q.i); if (c) u.uFrom.value.set(-c.x, c.y, c.z); u.uGo.value = sm(q.t / 0.95); u.uOff.value = 0; dark = Math.max(dark, 0.62 * cl(q.t * 4)); } else if (q.ph === 'go') { u.uOff.value = cl(q.t / 1.45); u.uK.value = 1; dark = Math.max(dark, 0.36 * (1 - cl(q.t))); } else { u.uGo.value = 1; u.uOff.value = 0; dark = Math.max(dark, 0.36); }
      // the small difference between the blow as it was drawn and where the ball really is: put right for the moment of the blow
      let ox = 0, oy = 0, oz = 0; if (q.offC) { q.offT += dt; const w = q.offT < q.offC ? sm(q.offT / q.offC) : sm(1 - (q.offT - q.offC) / 0.22); if (w <= 0 && q.offT > q.offC) q.offC = 0; ox = q.off[0] * w; oy = q.off[1] * w; oz = q.off[2] * w; }
      const b = X.ball(), oa = D.s[1 - q.i], look = q.ph === 'go' || q.ph === 'come' ? null : s.phase === 'inPlay' && b.act ? [b.x, b.y, b.z] : oa.ph === 'live' ? [oa.x, 1.6, oa.z] : [s.players[1 - q.i].x, 1.3, s.players[1 - q.i].z];
      A.step(dt, { x: x + ox, y: oy, z: z + oz, yaw, sp: q.ph === 'live' ? q.sp : 0, turn: q.turn, look, lk: 0.9 }); if (!lamp || q.hot > 0.5) lamp = { x, z, i: q.i, k: q.ph === 'come' ? u.uGo.value : 1 - u.uOff.value };
    }
    return { dark, lamp, k: 1 };
  };
  D.rec = () => { if (!D.on) return null; const a = D.s.map(q => q.A && q.A.G.visible && q.ph !== 'off' ? q.A.snap() : null); return a[0] || a[1] ? a : null; };
  D.replay = (a, b, w) => { if (!D.on) return; D.s.forEach((q, i) => { if (!q.A) return; const f = a && a[i], g = b && b[i]; q.A.G.visible = !!(f || g) && q.A.ready >= 0; if (f || g) q.A.show(f || g, f && g ? g : null, w); }); };
  /* ---- the stars on the screen: mine under the score, the other one's across from it ---- */
  D.draw = (c, dt, o) => {
    if (!D.on) return; const s = S(), me = s.local;
    for (const q of D.s) {
      if (!q.can) continue; if (q.ph === 'pose') continue; const mine = q.i === me, sg = s.sg[q.i], E = ELS[SIGNS[sg].el], { p, l } = figure(sg), n = p.length / 3, r = mine ? 36 : 26, cx = mine ? o.x0 + r : o.x1 - r, cy = o.y0, out = q.ph !== 'off', lit = out ? q.ph === 'go' ? n * (1 - cl(q.t / 1.2)) : n : q.show / NEED * n, T = s.time, PX = k => cx + p[k * 3] * r, PY = k => cy - p[k * 3 + 1] * r, br = out ? 0.75 + 0.25 * Math.sin(T * 4) : 1; q.scr = k => { const j = Math.min(n - 1, Math.max(0, Math.ceil(k / NEED * n) - 1)); return [PX(j), PY(j)]; };
      { const G = c.createRadialGradient(cx, cy, 0, cx, cy, r * 1.35); G.addColorStop(0, 'rgba(4,9,20,.50)'); G.addColorStop(0.6, 'rgba(4,9,20,.30)'); G.addColorStop(1, 'rgba(4,9,20,0)'); c.globalAlpha = 1; c.save(); c.translate(cx, cy); c.scale(1, 0.62); c.translate(-cx, -cy); c.fillStyle = G; c.beginPath(); c.arc(cx, cy, r * 1.35, 0, 7); c.fill(); c.restore(); }      // (a breath of dark behind it: the town is full of lights)
      c.lineCap = 'round'; for (let k = 0; k < l.length; k += 2) { const a = l[k], b = l[k + 1], w = cl(lit - Math.max(a, b)), x0 = PX(a), y0 = PY(a), dx = PX(b) - x0, dy = PY(b) - y0, d = Math.hypot(dx, dy) || 1, g = Math.min(0.3, 3.2 / d); c.beginPath(); c.moveTo(x0 + dx * g, y0 + dy * g); c.lineTo(x0 + dx * (1 - g), y0 + dy * (1 - g)); c.globalAlpha = mine ? 0.34 : 0.26; c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke(); if (w > 0) { c.globalAlpha = w * (0.85 * br); c.strokeStyle = E.ui; c.lineWidth = mine ? 1.6 : 1.2; c.stroke(); } }
      for (let k = 0; k < n; k++) { const w = cl(lit - k), x = PX(k), y = PY(k), z = (mine ? 1.7 : 1.3) * (0.7 + p[k * 3 + 2] * 0.7); c.globalAlpha = 0.45; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, z * 0.75, 0, 7); c.fill(); if (w > 0) { const G = c.createRadialGradient(x, y, 0, x, y, z * 5.5); G.addColorStop(0, E.ui); G.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.55 * w * br + 0.4 * q.flash; c.fillStyle = G; c.beginPath(); c.arc(x, y, z * 5.5, 0, 7); c.fill(); c.globalAlpha = w; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, z * (1.05 + 0.5 * q.flash), 0, 7); c.fill(); } }
      c.globalAlpha = 1;
    }
    for (let i = D.fly.length - 1; i >= 0; i--) {      // the light of a clean hit on its way to its star
      const f = D.fly[i], q = D.s[f.i]; f.t += dt / 0.55; if (f.t >= 1 || !q.scr) { q.flash = 1; D.fly.splice(i, 1); continue; } const a = X.proj(f.x, f.y, f.z), b = q.scr(f.b), g = u => { const e = u * u * (3 - 2 * u), m = Math.sin(Math.PI * u) * 34; return [lerp(a.x, b[0], e), lerp(a.y, b[1], e) - m]; }, col = ELS[SIGNS[s.sg[f.i]].el].ui; c.lineCap = 'round'; for (let k = 0; k < 7; k++) { const u1 = cl(f.t - k * 0.022), u0 = cl(f.t - (k + 1) * 0.022), P = g(u1), Q = g(u0); c.globalAlpha = 0.9 * (1 - k / 7); c.strokeStyle = k ? col : '#ffffff'; c.lineWidth = (f.i === me ? 3.2 : 2.2) * (1 - k / 8); c.beginPath(); c.moveTo(Q[0], Q[1]); c.lineTo(P[0], P[1]); c.stroke(); } c.globalAlpha = 1;
    }
  };
  return D;
}
