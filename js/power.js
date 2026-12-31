// What the guardian of a sign does when its player plays a super shot (v129: three to try; v130: all twelve, in real matches and online). Until v128 it only stood in the
// sky; now it helps, every sign in its own way, and every way has something it is not good at. The press of the button decides when (index.html: superPress), never the program.
//   dash  Aries        the ram carries him forward: he takes the ball as it comes up                butt  Taurus       the harder the ball came, the harder it goes back
//   twin  Gemini       another one of him keeps the empty half and saves one ball                   claw  Cancer       two claws hold the ball beside him: time to stand and to aim
//   roar  Leo          the other one sets off late                                                  guide Virgo        a light on the ground over there: the ball lands on it
//   tilt  Libra        after the bounce the ball slides away from the other one                     sting Scorpio      the other one gets slower and slower until the point is over
//   bow   Sagittarius  this ball and his next one are both super shots                              leap  Capricorn    the sea-goat throws the ball up, he jumps and smashes it
//   pour  Aquarius     a pool on the other side: balls stay low in it, feet are slow                fish  Pisces       two fish carry him to a ball he could not run to
// Both sides, the same rules; not in doubles. The feet belong to the stick at all times but three: while the fish, the ram or the sea-goat carry him.
// Online everybody plays his own power and tells the other phone what it does (tell, O.net). This file: the rules. How it looks: js/guards.js. The game hands over what it needs as X.
import { createGuards, FILE } from './guards.js?v=130';
import { fetchBeast } from './beast.js?v=130';
import { SIGNS } from './signs.js?v=130';
export const POWERS = {
  aries: { id: 'dash', n: '衝鋒', t: '公羊帶你往前衝，球一彈起就打，對手少半拍時間', w: '身後的球幫不上忙' },
  taurus: { id: 'butt', n: '頂回', t: '對手打得越重，公牛頂回去越重，大招也接得穩', w: '對手打輕球就不強' },
  gemini: { id: 'twin', n: '分身', t: '另一個你守住空的半場，替你救一球', w: '只救一次，回球普通' },
  cancer: { id: 'claw', n: '鉗住', t: '蟹螯夾住來球，讓你站好、瞄準再打', w: '對手也多了時間站好' },
  leo: { id: 'roar', n: '獅吼', t: '擊球時獅子吼一聲，對手起跑慢半拍', w: '對手已經站好就沒用' },
  virgo: { id: 'guide', n: '指引', t: '對面地上出現光點，移到哪，球就落在哪，壓線也不出界', w: '球速普通' },
  libra: { id: 'tilt', n: '傾斜', t: '球落地後往離對手遠的那邊滑走', w: '落在對手腳邊時滑得少' },
  scorpio: { id: 'sting', n: '毒尾', t: '蠍尾一刺，對手越跑越慢，直到這一分結束', w: '不會馬上得分，要打長' },
  sagittarius: { id: 'bow', n: '雙箭', t: '這一球和你的下一球都是大招', w: '每一支比平常弱一點' },
  capricorn: { id: 'leap', n: '登躍', t: '海羊把落地的球頂高，你跳起來殺下去', w: '對手看得到，會先退後' },
  aquarius: { id: 'pour', n: '傾瓶', t: '在對面倒一灘水：球落進去彈很低，踩到會變慢', w: '要把球打進那灘水' },
  pisces: { id: 'fish', n: '逐流', t: '兩條魚托著你游過去，很遠的球也救得到', w: '救回去的球不快' }
};
export const powerOf = sg => POWERS[SIGNS[sg] && SIGNS[sg].id] || null;
// how strong they are (s, m, m/s). HOLD: how long the claws have the ball, FAR: how far they reach; LEAD: from the start of the swing to the ball; TOP: how high the goat throws it; POOL, WADE: how wide the water is, how fast one is in it; SLOW: the poison, at first and at the end, after how long
export const SWIM = 10.5, DASH = 9.5, HOLD = 0.85, FAR = 3.2, STUN = 0.22, LEAD = 0.16, TOP = 3.2, POOL = 1.9, WADE = 0.5, LOW = 2.5, SLOW = [0.92, 0.62, 4], TWIN = 5.6, SLIDE = 3.7;
// what they make of the shot (computeShot): how fast, how sure, how much of the element; deep: how far from the line; wide: more to the side; arrow: the second one
export const SHOT = { fish: { sp: 0.76, deep: 1.0, err: 0.35, heavy: 0.9 }, claw: { sp: 1.36, err: 0.10, heavy: 1.45, wide: 1.27 }, roar: { sp: 1, err: 1, heavy: 1 }, dash: { sp: 1.17, err: 0.4, heavy: 1.15 }, butt: { sp: 1, err: 0.35, heavy: 1 }, twin: { sp: 0.95, err: 1, heavy: 0.95 }, guide: { sp: 0.62, err: 0, heavy: 0.6 }, tilt: { sp: 1.02, err: 0.8, heavy: 1.05 }, sting: { sp: 0.92, err: 1, heavy: 0.9 }, bow: { sp: 0.84, err: 1, heavy: 0.75 }, arrow: { sp: 0.84, err: 1, heavy: 0.75 }, leap: { sp: 0.62, err: 0.7, heavy: 0.5 }, pour: { sp: 1.12, err: 0.8, heavy: 1.05, wide: 1.08 } };
const LAST = { roar: 0.95, claw: 0.10, fish: 0.02, dash: 0.10, butt: 0.22, twin: 0.25, guide: 0.9, tilt: 1.5, sting: 0.45, bow: 0.5, leap: 0.05, pour: 1.3 };      // how long it stays after the shot
const VOICE = { roar: 'lion', butt: 'bull', dash: 'bull', leap: 'bull' };
export const CARRY = { fish: 1, dash: 1, leap: 1 }, INSKY = { guide: 1, tilt: 1, bow: 1, pour: 1 };      // INSKY: a figure, not an animal: it stays over the far stand and works from there
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, num = (v, d = 0) => typeof v === 'number' && isFinite(v) ? v : d, r3 = v => Math.round(v * 1000) / 1000;

export function createPower(X) {
  const S = () => X.S(), pl = i => S().players[i], side = i => ({ i, k: null, el: 0, ph: 'off', t: 0, hit: false, v: {}, r: null, dark: 0, dot: null, arrow: 0, tw: null, pud: null, tl: null });
  const O = { on: false, s: [side(0), side(1)], POWERS, powerOf, SHOT, CARRY }, G = createGuards(X, O);
  O.start = cfg => {
    O.stop(); O.on = !!cfg.ab; O.pt = -1; if (!O.on) return;
    for (const q of O.s) { const sg = S().sg[q.i], P = powerOf(sg); Object.assign(q, side(q.i), { el: SIGNS[sg].el, k: P ? P.id : null }); G.wear(q); const V = VOICE[q.k]; if (V) X.voice(V); }
  };
  O.stop = () => { if (!O.on) return; O.on = false; for (const q of O.s) { q.ph = 'off'; q.dark = 0; } G.hide(); const s = S(); if (s) for (const p of s.players) p.ride = null; };
  O.fetch = sg => { const P = powerOf(sg); if (P) (FILE[P.id] || []).slice(0, 1).forEach(fetchBeast); };
  const mine = p => { const q = O.on && p && !p.mate ? O.s[p.i] : null; return q && q.k ? q : null; }, far = p => !!p.remote, tell = (p, e, o) => X.tell(p, Object.assign({ t: 'ab', i: p.i, e }, o));
  O.kind = p => { const q = mine(p); return q ? q.k : null; };
  O.live = p => { const q = mine(p); return !!q && q.ph === 'on'; };
  O.any = () => O.on && (O.s[0].ph !== 'off' || O.s[1].ph !== 'off');
  O.sky = p => { const q = mine(p); return !!q && !!INSKY[q.k]; };
  O.arrow = p => { const q = mine(p); return !!q && !!q.arrow && q.ph !== 'on'; };      // (Sagittarius: the second one is ready)

  /* ---- where they carry him ---- */
  // every place at which the ball can be met on its way, handed to f(o, t, how often it has bounced): the best (smallest) wins
  function along(p, T, f) { const b = X.ball(), o = X.cloneBall(), s = p.s, dt = 1 / 90; let bn = b.bounces, sv = b.serve, best = null; for (let t = dt; t < T; t += dt) { if (X.simStep(o, dt) && o.z * s > 0) { if (sv) { sv = false; bn = 1; } else bn++; if (bn >= 2) break; } if (o.z * s < 0.55 || (sv && bn === 0)) continue; if (Math.abs(o.x) > 11 || Math.abs(o.z) > X.HL + 5.8) break; const c = f(o, t, bn); if (c && (!best || c.cost < best.cost)) best = c; } return best; }
  const stand = (p, o, t, bn) => { const rs = X.rightSign(p), sd = (o.x - p.x) * rs >= -0.3 ? 1 : -1, x = o.x - sd * rs * 0.74, z = o.z + p.s * 0.30, d = Math.hypot(x - p.x, z - p.z); return { t, x, z, d, v: d / Math.max(0.06, t - 0.05), sd, bx: o.x, by: o.y, bz: o.z, bn }; };
  // the fish: at a good height, after the bounce, and there in time
  const swim = p => along(p, 3.2, (o, t, bn) => { if (o.y < 0.22 || o.y > 2.6) return null; const c = stand(p, o, t, bn), late = Math.max(0, c.v - SWIM); c.cost = Math.abs(o.y - 0.95) * 1.3 + (bn ? 0 : 1.4) + t * 0.25 + Math.max(0, c.v - 6) * 0.10 + late * 3; return c; });
  // the ram: as early as can be after the bounce, and only forward: what is behind him it does not see
  const rush = p => along(p, 2.6, (o, t, bn) => { if (!bn || o.y < 0.42 || o.y > 1.9 || (p.z - o.z) * p.s < -0.2) return null; const c = stand(p, o, t, bn); if (c.v > DASH) return null; c.cost = t + Math.abs(o.y - 0.85) * 0.12; return c; });
  // the sea-goat: comes up where the ball lands (or, if it has landed, where it is in a moment) and throws it up between there and him; he is carried under it
  function leap(p) {
    const b = X.ball(), o = X.cloneBall(), s = p.s, dt = 1 / 120, now = b.bounces >= 1 && !b.serve; let t = 0, B = null;
    if (now) { for (; t < 0.16; t += dt) if (X.simStep(o, dt)) return null; if (o.z * s < 0.4) return null; B = { x: o.x, y: o.y, z: o.z, t }; } else for (; t < 2.8; t += dt) if (X.simStep(o, dt) && o.z * s > 0) { B = { x: o.x, y: o.y, z: o.z, t }; break; }
    if (!B || Math.abs(B.z) > X.HL + 4.5 || Math.abs(B.x) > 8.5) return null; const dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz), m = Math.min(d, 1.5) / Math.max(d, 0.01), up = rise(B.y), bx = B.x + dx * m, bz = cl(Math.abs(B.z + dz * m) - 0.7, 2.6, X.HL + 0.4) * s, x = bx - X.rightSign(p) * 0.30, z = bz + s * 0.42, D = Math.hypot(x - p.x, z - p.z), T = B.t + up; if (D / Math.max(0.1, T - 0.30) > SWIM) return null;
    return { t: T, x, z, d: D, sd: 1, bx, by: TOP, bz, bn: 1, now: now ? 1 : 0, tt: B.t, tx: B.x, tz: B.z };
  }
  const rise = y => Math.sqrt(2 * Math.max(0.3, TOP - y) / X.G) / X.clock();
  function toss(q, p) {      // the ball goes up from its horns; whoever sent it sees it, too
    const b = X.ball(), r = q.r, up = rise(b.y), c = X.clock(), T = up * c, D = (1 - Math.exp(-X.DRAG * T)) / X.DRAG; r.up = S().time; Object.assign(b, { vx: (r.bx - b.x) / D, vz: (r.bz - b.z) / D, vy: X.G * T, g: X.G, w: 0, sd: 0, tl: 0, heavy: 0, hel: -1, sgn: -1, bounces: 1, serve: false, bnc: true, pk: b.y, ts: 1 }); if (p.ride) p.ride.at = S().time + up; X.onToss(p, b); tell(p, 't', { b: [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(r3) });
  }
  function ride(q, p, r) { const lead = q.k === 'leap' ? 0.34 : 0.28, T = Math.min(Math.max(0.05, r.t - 0.05), Math.max(0.34, r.d / 8, Math.min(r.d / 5.5, r.t - lead))); q.r = Object.assign(r, { a: 0, at: S().time + r.t, T: Math.max(T, r.d / SWIM) }); if (!far(p)) p.ride = Object.assign(r, { x0: p.x, z0: p.z, vx: p.mvx || 0, vz: p.mvz || 0, seq: S().hitSeq, chk: 0.12 }); }
  // along a smooth way, fast in the middle, and he stands when the ball comes. True as long as he is carried
  O.move = (p, dt) => {
    const r = p.ride; if (!r) return false; const s = S(), b = X.ball(), q = O.s[p.i], k = q.k; if (!O.on || s.phase !== 'inPlay' || !b.act || b.dead || b.lh === p.i || r.seq !== s.hitSeq || p.down || s.time > r.at + 0.25) { p.ride = null; return false; }
    if (k !== 'leap' && (r.chk -= dt) < 0 && r.at - s.time > 0.22) { r.chk = 0.12; const n = k === 'dash' ? rush(p) : swim(p); if (n && Math.hypot(n.x - r.x, n.z - r.z) > 0.25 && (k === 'dash' || n.cost < r.cost + 2)) ride(q, p, n); }      // (it has touched the net, or the wind has it)
    const w = p.ride, left = w.at - s.time; if (k === 'leap' && left < 0.34 && !p.jp) X.jump(p);
    w.a += dt; const u = cl(w.a / w.T), dx = w.x - w.x0, dz = w.z - w.z0, x0 = p.x, z0 = p.z, h1 = u * u * (3 - 2 * u), h0 = u * (1 - u) * (1 - u), h2 = u * u * (u - 1);
    p.x = w.x0 + dx * h1 + (0.35 * w.vx * w.T + 0.75 * dx) * h0 + 0.12 * dx * h2; p.z = w.z0 + dz * h1 + (0.35 * w.vz * w.T + 0.75 * dz) * h0 + 0.12 * dz * h2; X.clampPlayer(p); p.mvx = (p.x - x0) / dt; p.mvz = (p.z - z0) / dt; if (u >= 1) p.mvx = p.mvz = 0; return true;
  };

  /* ---- the press ---- */
  function open(q, p, r) { Object.assign(q, { ph: 'on', t: 0, hit: false, miss: false, late: 0, seq: S().hitSeq, v: {}, x: p.x, z: p.z, r: null, dot: null, tl: null }); if (r) ride(q, p, r); X.onBegin(p, q.k, r); }
  // the button has been pressed and the ball is on its way: what is his helps from now on. Gives back its name (or null: he has none, or it cannot help here)
  O.begin = p => {
    const q = mine(p); if (!q || q.arrow) return null; let r = null; if (CARRY[q.k] && !(r = (q.k === 'fish' ? swim : q.k === 'dash' ? rush : leap)(p))) return null;
    open(q, p, r); if (q.k === 'guide' && p.cpu) { const o = pl(1 - p.i); q.dot = { x: (o.x > 0 ? -1 : 1) * (X.W() - 0.12), z: 8.2 + 3.4 * Math.random() }; } tell(p, 'b', r ? { r: Object.fromEntries(['t', 'x', 'z', 'd', 'sd', 'bx', 'by', 'bz', 'now', 'tt', 'tx', 'tz'].filter(k => r[k] !== undefined).map(k => [k, r3(r[k])])) } : null); return q.k;
  };
  // the swing of the local player when his guardian leads it. True: nothing else has to be done in this step
  O.lead = (p, dt) => {
    const q = mine(p), s = S(), b = X.ball(); if (!q || q.ph !== 'on') return false;
    if (CARRY[q.k]) { const r = p.ride; if (!r) return false; const left = r.at - s.time, hi = q.k === 'leap'; p.chg.side = r.sd > 0 ? 'fh' : 'bh'; if (hi && !r.up) return true; if (left <= (hi ? 0.26 : LEAD)) X.swing(p, Math.max(0.03, left), p.chg.side, hi ? 'js' : r.by > X.smashY(p) ? 'oh' : ''); return true; }
    if (q.k === 'claw') { if (b.hold) return true; const c = X.contact(p); if (!c || c.d > FAR) return false; const d = Math.hypot(b.x - p.x, b.z - p.z); if (X.canHit(p) && (c.t <= dt * 1.5 || d < 1.7 || (d < FAR && b.bounces && b.vy < 0 && b.y < 0.4))) O.grab(p); return true; }      // (as soon as it is near: they pull it in)
    return false;
  };
  /* ---- the claws have the ball ---- */
  function seize(p, h) { const b = X.ball(), q = O.s[p.i]; b.hold = Object.assign({ i: p.i, t: 0 }, h); b.vx = b.vy = b.vz = 0; b.g = b.w = b.sd = b.tl = b.heavy = 0; b.hel = -1; b.sgn = -1; b.bounces = 1; b.serve = false; b.bnc = true; q.th = 0; X.onGrab(p, b); }
  O.grab = p => { const b = X.ball(), h = { x: r3(b.x), y: r3(b.y), z: r3(b.z), sd: (b.x - p.x) * X.rightSign(p) >= -0.12 ? 1 : -1 }; seize(p, h); tell(p, 'g', { h }); };
  // where they hold it: beside him, at the height of his hip, a little in front. It goes along when he moves
  const spot = (p, h) => [p.x + h.sd * X.rightSign(p) * 0.72, 1.04, p.z - p.s * 0.42];
  // one step of a ball that is held (instead of its flight)
  O.hold = dt => {
    const b = X.ball(), h = b.hold, s = S(), p = h && pl(h.i); if (!h) return; if (!O.on || !p || s.phase !== 'inPlay' || b.dead || p.down) { O.free(); return; }
    h.t += dt; const u = sm(h.t / 0.20), t = spot(p, h); b.x = lerp(h.x, t[0], u); b.y = lerp(h.y, t[1], u) + 0.012 * Math.sin(h.t * 60) * (1 - cl(h.t / 0.25)); b.z = lerp(h.z, t[2], u);
    if (!far(p) && !h.sw && h.t >= HOLD - LEAD) { h.sw = true; X.swing(p, HOLD - h.t, h.sd > 0 ? 'fh' : 'bh', ''); } if (h.t > HOLD + (far(p) ? 0.7 : 0.2)) O.free();
  };
  O.free = () => { const b = X.ball(); if (b.hold) { b.hold = null; b.g = X.G; b.vy = 1; } };      // (nobody has struck it: it falls down)

  /* ---- the shot has left the racket ---- */
  // what follows from it: for the other one, or for the rest of the point. m: how it was on the other phone
  function effect(q, p, m) {
    const s = S(), o = pl(1 - p.i), k = q.k;
    if (k === 'roar') { o.stun = s.time + STUN; o.stunAt = s.time; X.onRoar(p, o); }
    if (k === 'butt') { const u = m ? cl(num(m.u)) : q.u || 0; if (u > 0.1) { o.stun = s.time + 0.24 * u; o.stunAt = s.time; } X.onButt(p); return { u: r3(u) }; }      // (as heavy as it came: the ground shakes under him, he sets off later)
    if (k === 'sting' && o.psn == null) { o.psn = s.time; X.onSting(p, o); }
    if (k === 'twin') q.tw = { t: 0, x: p.x, z: p.z, x0: p.x, seq: -1 };
    if (k === 'bow') q.arrow = 1;
    if (k === 'pour') { const l = m ? null : X.landing(), sd = l && Math.abs(l.x) > 0.3 ? -Math.sign(l.x) : o.x > 0 ? -1 : 1; q.pud = { t: 0, x: m ? cl(num(m.x), -5, 5) : sd * 2.35, z: m ? cl(num(m.z), -12, 12) : o.s * (7.2 + 1.8 * Math.random()), r: POOL }; X.onPour(p, q.pud); }      // (never under the shot that brings it: it has to be used)
    return q.pud && k === 'pour' ? { x: r3(q.pud.x), z: r3(q.pud.z) } : null;
  }
  O.hit = p => {
    const q = mine(p); X.ball().hold = null; if (!q) return; if (q.ph !== 'on') { if (q.arrow) { q.arrow = 0; q.v.fly = 2; X.onArrow(p); tell(p, 'a'); } return; }
    q.hit = true; q.th = 0; p.ride = null; q.out = LAST[q.k]; if (q.k === 'tilt') q.tl = { s: Math.sign(X.ball().tl) || 1, t: 0 }; tell(p, 'h', effect(q, p) || (q.tl ? { s: q.tl.s } : null));
  };
  O.drop = p => { const q = mine(p); if (p) p.ride = null; const b = X.ball(); if (b && b.hold && p && b.hold.i === p.i) O.free(); if (q && q.ph === 'on' && !q.hit) { q.hit = true; q.th = 0; q.out = 0; q.miss = true; if (!far(p)) tell(p, 'd'); } };
  // what it makes of the shot (computeShot)
  O.shot = p => {
    const q = mine(p); if (!q) return null; if (q.ph !== 'on') return q.arrow ? SHOT.arrow : null; const a = SHOT[q.k], b = X.ball();
    if (q.k === 'butt') { const u = cl((num(b.v0) * 3.6 - 50) / 60); q.u = u; return Object.assign({}, a, { sp: lerp(1.0, 1.50, u), heavy: lerp(1.0, 1.7, u), wide: lerp(1.05, 1.40, u) }); }      // (v0: how fast the other one sent it)
    if (q.k === 'guide' && q.dot) return Object.assign({ at: q.dot }, a); return a;
  };
  // Libra: how far to the side the ball will slide: away from him, and little if it comes down at his feet
  O.tilt = (p, x) => { const q = mine(p); if (!q || q.k !== 'tilt' || q.ph !== 'on') return 0; const d = x - pl(1 - p.i).x; return (Math.sign(d) || 1) * SLIDE * cl(0.35 + Math.abs(d) / 4); };
  // Aquarius: is this place in the water? and how fast can he run where he is, with what he has in his blood
  O.wet = (x, z) => { if (!O.on) return false; for (const q of O.s) if (q.pud && !q.pud.off && Math.hypot(x - q.pud.x, z - q.pud.z) < q.pud.r) return true; return false; };
  O.slow = p => { if (!O.on || S().phase !== 'inPlay' || p.mate) return 1; let k = 1; if (p.psn != null) k = lerp(SLOW[0], SLOW[1], cl((S().time - p.psn) / SLOW[2])); if (O.wet(p.x, p.z)) k *= WADE; return k; };

  /* ---- Gemini: the other one of him ---- */
  // it waits in the half he does not cover; a ball that he cannot get to it plays back, as late as it can (he has the first right to it), once
  function twin(q, p, dt) {
    const w = q.tw, s = S(), b = X.ball(); w.t += dt; if (w.done != null) { w.done += dt; if (w.done > 0.9) q.tw = null; return; } if (s.phase !== 'inPlay') { w.done = 0; return; }
    let tx = cl(p.x + (p.x > 0 ? -4.6 : 4.6), -3.4, 3.4), tz = p.s * (X.HL + 0.3); const come = b.act && !b.dead && b.lh === 1 - p.i && !b.hold;
    if (come && w.seq !== s.hitSeq) { w.seq = s.hitSeq; w.pl = null; w.chk = 0; }
    if (come && (w.chk -= dt) <= 0) { w.chk = 0.1; w.pl = along(p, 3, (o, t, bn) => { if (!bn || o.y < 0.42 || o.y > 1.5) return null; const rs = X.rightSign(p), sd = (o.x - w.x) * rs >= -0.2 ? 1 : -1, x = o.x - sd * rs * 0.70, z = o.z + p.s * 0.25, d = Math.hypot(x - w.x, z - w.z); if (d / Math.max(0.05, t) > TWIN + 0.4) return null; return { cost: -t, x, z, sd, at: s.time + t, bx: o.x, bz: o.z }; }); }
    const c = come ? w.pl : null; if (c) { tx = c.x; tz = c.z; } const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), v = Math.min(TWIN, d * 7) * dt; if (d > 1e-3) { w.x += dx / d * Math.min(d, v); w.z += dz / d * Math.min(d, v); } w.mv = v / Math.max(dt, 1e-4);
    if (!c) { w.sw = null; return; } const left = c.at - s.time, his = Math.hypot(b.x - p.x, b.z - p.z) < 2.3 || !!p.ride || !!(p.sw && !p.sw.hit), near = Math.hypot(b.x - w.x, b.z - w.z);
    if (left < 0.42 && !his && w.sw == null) { w.sw = -left; w.sd = c.sd; } if (w.sw != null) { if (his) w.sw = null; else w.sw += dt; }
    if (!far(p) && left <= 0.012 && !his && near < 1.5 && X.canHit(p)) { w.done = 0; w.sw = 0; w.sd = c.sd; tell(p, 'w', { x: r3(w.x), z: r3(w.z), s: w.sd }); X.save(p, w); }
  }

  O.tick = dt => {
    if (!O.on) return; const s = S(), b = X.ball(), live = s.phase === 'inPlay';
    if (O.pt !== s.ptN || s.phase === 'serveReady' && O.was !== 'serveReady') { O.pt = s.ptN; if (s.cfg.tryAb) s.mom = [0, 1].map(i => Math.max((s.mom && s.mom[i]) || 0, i === s.local ? 1 : 0.5)); for (const p of s.players) p.psn = p.stun = null; for (const q of O.s) { q.arrow = 0; q.tw = null; if (q.pud && !q.pud.off) q.pud.off = 1e-3; } } O.was = s.phase;      // (tryAb: the trial: enough strength for it in every point)
    for (const q of O.s) {
      const p = pl(q.i); if (q.pud) { q.pud.t += dt; if (!live && !q.pud.off) q.pud.off = 1e-3; if (q.pud.off && (q.pud.off += dt) > 1.2) q.pud = null; } if (!live) q.arrow = 0; if (q.tl) q.tl.t += dt; if (q.tw) twin(q, p, dt);
      if (q.ph === 'off') continue; q.t += dt;
      if (q.ph === 'on') {
        if (q.r && far(p)) q.r.a += dt; if (q.k === 'leap' && q.r && !q.r.up && !q.hit && !far(p) && live && b.act && !b.dead && b.lh !== q.i && (q.r.now ? q.t >= q.r.tt : b.bounces >= 1)) toss(q, p);
        if (q.k === 'guide' && !q.hit && !p.cpu && !far(p)) { const a = X.aim(), x = -p.s * cl(a.x, -1, 1) * (X.W() - 0.10), z = lerp(5.0, X.HL - 0.10, cl(a.y * 0.5 + 0.5)), k = Math.min(1, dt * 13); if (!q.dot) q.dot = { x: 0, z: 8.4 }; q.dot.x += (x - q.dot.x) * k; q.dot.z += (z - q.dot.z) * k; }
        if (q.hit) { q.th += dt; if (q.th >= q.out) { q.ph = 'out'; q.t = 0; } } else if (!live || b.dead || (s.hitSeq !== q.seq && (!far(p) || (q.late = (q.late || 0) + dt) > 0.4))) O.drop(p);      // (far: his hit is here before the word of what his guardian did)
      } else if (q.t > 1.15) q.ph = 'off';
    }
  };
  /* ---- the other phone says what its player's guardian does ---- */
  O.net = m => {
    if (!O.on) return; const p = pl(m.i === 1 ? 1 : 0), q = mine(p), b = X.ball(), P5 = v => cl(num(v), -14, 14); if (!q || !far(p)) return;
    switch (m.e) {
      case 'b': { const r = m.r && CARRY[q.k] ? { t: cl(num(m.r.t, 0.5), 0.05, 4), x: P5(m.r.x), z: P5(m.r.z), d: cl(num(m.r.d), 0, 20), sd: m.r.sd < 0 ? -1 : 1, bx: P5(m.r.bx), by: cl(num(m.r.by, 1), 0, 4), bz: P5(m.r.bz), now: m.r.now ? 1 : 0, tt: cl(num(m.r.tt), 0, 4), tx: P5(m.r.tx), tz: P5(m.r.tz) } : null; if (!CARRY[q.k] || r) open(q, p, r); break; }
      case 'g': if (q.k === 'claw' && s0() && m.h) { X.wait(); seize(p, { x: P5(m.h.x), y: cl(num(m.h.y, 1), 0, 3), z: P5(m.h.z), sd: m.h.sd < 0 ? -1 : 1 }); } break;
      case 't': if (q.k === 'leap' && s0() && Array.isArray(m.b)) { X.wait(); const c = m.b.map(v => cl(num(v), -20, 20)); if (q.r) q.r.up = S().time; X.setBall({ x: c[0], y: Math.max(0.03, c[1]), z: c[2], vx: c[3], vy: c[4], vz: c[5], g: X.G, w: 0, sd: 0, tl: 0, heavy: 0, hel: -1, sgn: -1, bounces: 1, serve: false, bnc: true, pk: c[1], ts: 1 }); X.onToss(p, b); } break;
      case 'h': if (q.ph !== 'on') open(q, p, null); q.hit = true; q.th = 0; q.out = LAST[q.k]; if (q.k === 'tilt') q.tl = { s: m.s < 0 ? -1 : 1, t: 0 }; effect(q, p, m); break;
      case 'a': q.arrow = 0; X.onArrow(p); break;
      case 'w': if (q.k === 'twin') { q.tw = Object.assign(q.tw || { t: 1, seq: -1 }, { x: P5(m.x), z: P5(m.z), sd: m.s < 0 ? -1 : 1, done: 0, sw: 0 }); X.onSave(p, q.tw); } break;
      case 'd': O.drop(p); break;
    }
  };
  const s0 = () => { const b = X.ball(); return S().phase === 'inPlay' && b.act && !b.dead; };
  O.onSaved = (p, w) => X.onSave(p, w);
  O.frame = G.frame; O.rec = G.rec; O.replay = G.replay; O.G = G;
  return O;
}
