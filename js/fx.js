// What the particles are used for: hits, super shots, charging, the glow of a player whose super shot is ready, the ball's
// trail, bounces on each surface, slides, broken rackets, fountains of sparks, fireworks, confetti and what drifts in the air.
// Only pictures: nothing here is ever asked by the game itself.
import { createSparks } from './spark.js?v=109';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, rnd = () => Math.random(), TAU = Math.PI * 2, UP = { x: 0, y: 1, z: 0 };
// from the hottest colour to the edge: whose energy it is. A ball trail from the collection colours everything its owner does.
const TINT = { me: ['#ffeaa0', '#ff9c1f', '#ff3a10'], op: ['#ffe2ff', '#ff5fd8', '#8a3cff'], frost: ['#ffffff', '#8fdcff', '#3a7bff'], fire: ['#fff0a0', '#ff8a1f', '#ff2a10'], sakura: ['#fff0f6', '#ff9ccb', '#ff4a9a'], volt: ['#ffffff', '#3ff0ff', '#3a6bff'],
  toxic: ['#eaffb0', '#7dff3a', '#16b050'], rainbow: ['#ffffff', '#ffd23a', '#ff4fd8'], star: ['#fff6d0', '#ffd257', '#b56bff'] };
// (people: the sun, and the red of the other side)
const TINTP = { me: ['#fff4d6', '#ffc23c', '#ff8426'], op: ['#ffe9da', '#ff6a42', '#c4243c'] };
const HUES = ['#ff5a5a', '#ffb02e', '#ffe94a', '#5aff7a', '#3ff0ff', '#6a8bff', '#ff6ae0'], PARTY = ['#ff5a5a', '#ffd23a', '#7dff5a', '#3fd8ff', '#ff7ad9', '#ffffff', '#b58bff'];

export function createFx(G) {
  const P = createSparks(G.scene), { K, sty, put, flat, cone, ball, out, n } = P, sets = {};
  let big = true;      // big flashes and rays: not with the effects turned down
  // everything one colour family needs
  const set = id => sets[id] || (sets[id] = (([a, b, c]) => { const many = id === 'rainbow' ? HUES : [b]; return {
    a, b, c,
    spark: sty({ k: K.STREAK, c: id === 'rainbow' ? HUES : [a, b], e: id === 'rainbow' ? null : [c], hot: 4.5, l: [0.28, 0.62], s: [0.12, 0.03], g: -9.8, d: 2.6, st: 0.034, b: 1, m: 0.5 }),
    ember: sty({ k: K.GLOW, c: many, e: [c], hot: 5, l: [0.6, 1.4], s: [0.11, 0.02], g: 0.9, d: 1.7 }),
    bolt: sty({ k: K.BOLT, c: [a, b], hot: 6, l: [0.07, 0.16], s: [0.55, 0.8], sr: 0.5, m: 0.25 }),
    twk: sty({ k: K.TWINKLE, c: [a], e: [b], hot: 5, l: [0.22, 0.5], s: [0.34, 0.08], sp: 2 }),
    pull: sty({ k: K.STREAK, c: many, e: [a], hot: 3.4, l: [0.2, 0.36], s: [0.055, 0.03], st: 0.028, m: 0.25 }),
    wisp: sty({ k: K.STREAK, c: many, e: [c], hot: 4.5, l: [0.45, 1.0], s: [0.085, 0.03], g: 1.8, d: 0.7, st: 0.14, m: 0.25 }),
    lick: sty({ k: K.FLAME, c: [b], e: [c], hot: 2.6, l: [0.2, 0.4], s: [0.34, 0.1], g: 2.4, d: 1, up: 1, m: 0.25 }),
    halo: sty({ k: K.GLOW, c: [b], hot: 1.7, l: [0.05, 0.06], s: [0.5, 0.42], sr: 0.1, m: 0.25 }), glint: sty({ k: K.TWINKLE, c: [a], hot: 5, l: [0.05, 0.06], s: [0.95, 0.8], sr: 0.3 }),
    helix: sty({ k: K.GLOW, c: id === 'rainbow' ? HUES : [a, b], e: [c], hot: 4, l: [0.3, 0.46], s: [0.085, 0.01], sr: 0.2, d: 2 })
  }; })((!G.cat && TINTP[id]) || TINT[id] || (G.cat ? TINT : TINTP).me));
  /* people: no neon. What flies is matter - powder of pigment, chips of plaster - and what flashes is cut out of paper, all of it in the light of the day */
  const POW = {}, powder = (c, big = 0) => POW[c + big] || (POW[c + big] = sty({ k: K.SMOKE, c: [c], hot: 0.95, l: big ? [0.7, 1.5] : [0.4, 0.9], s: big ? [0.42, 1.7] : [0.20, 0.85], sr: 0.45, g: -0.35, d: 3.4, m: 0.75, h: 0.12, sp: 1.1 }));
  const CHP = {}, chips = c => CHP[c] || (CHP[c] = sty({ k: K.SHARD, c: ['#fff4e0', c, c], l: [0.5, 1.0], s: [0.085, 0.06], sr: 0.6, g: -9.8, d: 1.0, st: -1, sp: 14, m: 1, h: 0.75, b: 1 }));
  const flashOf = (c, m) => sty({ k: K.BURST, c: [c], hot: 1.15, l: [0.13, 0.14], s: [m * 0.7, m], sr: 0.12, m: 1, h: 0.98 }), FL = {}, cut = (c, m) => FL[c + m] || (FL[c + m] = flashOf(c, m));
  const HIT = {
    good: { s: sty({ k: K.STREAK, c: ['#fbffc8', '#e2f54a'], e: ['#7aa81a'], hot: 3.2, l: [0.18, 0.4], s: [0.085, 0.02], g: -9.8, d: 3.2, st: 0.03, b: 1, m: 0.5 }), f: '#f6ffd0' },
    perfect: { s: sty({ k: K.STREAK, c: ['#fff6c8', '#ffd23a'], e: ['#ff7a1a'], hot: 4.5, l: [0.28, 0.66], s: [0.13, 0.035], g: -9.8, d: 2.5, st: 0.042, b: 1, m: 0.5 }), f: '#ffe070', r: '#ffb01a' },
    smash: { s: sty({ k: K.STREAK, c: ['#ffe2b8', '#ff9a4a'], e: ['#ff3a1a'], hot: 4.5, l: [0.28, 0.66], s: [0.135, 0.035], g: -9.8, d: 2.4, st: 0.044, b: 1, m: 0.5 }), f: '#ffb45e', r: '#ff7a1f' },
    poor: { s: sty({ k: K.STREAK, c: ['#cfd6e6'], hot: 1.4, l: [0.12, 0.26], s: [0.045, 0.01], g: -9.8, d: 4, st: 0.016, b: 1, m: 0.5 }), f: '#c8d0e4' }
  };
  const FELT = sty({ k: K.GLOW, c: ['#e8ff5a', '#c8e83a'], l: [0.4, 0.9], s: [0.05, 0.035], g: -2.2, d: 5, m: 1, h: 0.4 });
  const GOLD = sty({ k: K.GLOW, c: ['#fff3c0', '#ffd23a'], e: ['#ff7a1a'], hot: 5, l: [0.5, 1.1], s: [0.075, 0.015], sr: 0.5, g: -9.8, d: 1.1, b: 1 });      // (people)
  const STARS = sty({ k: K.STAR, c: ['#ffd23a', '#ffe98a', '#ffffff', '#ff9ab8'], l: [0.5, 0.8], s: [0.36, 0.1], sr: 0.2, g: -5, d: 0.8, sp: 7, m: 1, h: 0.8 });
  const PUFF = {}, puffs = s => PUFF[s] || (PUFF[s] = sty({ k: K.CLOUD, c: s === 'clay' ? ['#dd9468', '#c97a4e'] : s === 'grass' ? ['#cfe6b0', '#b5d694'] : ['#e6edf6', '#cfd9e8'], l: [0.3, 0.6], s: [0.34, 0.12], sr: 0.45, g: 0.5, d: 5, m: 1, h: 0.55, sp: 0.8 }));
  // for people it is dust, not little clouds: soft, it grows and thins out while it drifts. A hard court gives off next to nothing, clay a lot, and the finest of it stays in the air for a while
  const DUST = {}, dusts = s => DUST[s] || (DUST[s] = s === 'clay' ? [sty({ k: K.SMOKE, c: ['#b8623c', '#a8542f'], hot: 0.5, l: [0.55, 1.0], s: [0.26, 0.95], sr: 0.5, g: 0.25, d: 4.2, m: 0.5, h: 0.05, sp: 1.2 }), sty({ k: K.SMOKE, c: ['#d08a5e'], hot: 0.25, l: [1.1, 2.0], s: [0.5, 1.7], sr: 0.4, g: 0.12, d: 2.6, m: 0.25, h: 0, sp: 0.5 })]
    : s === 'grass' ? [sty({ k: K.SMOKE, c: ['#c9c48e', '#a9b87a'], hot: 0.25, l: [0.4, 0.8], s: [0.2, 0.7], sr: 0.5, g: 0.2, d: 4.5, m: 0.25, h: 0, sp: 1 })] : [sty({ k: K.SMOKE, c: ['#dfe9f7'], hot: 0.2, l: [0.35, 0.7], s: [0.18, 0.75], sr: 0.5, g: 0.25, d: 4.5, m: 0.25, h: 0, sp: 1 })]);
  // m puffs going outwards / along (dx, dz)
  function dust(s, m, x, y, z, v, vy, k = 1) { if (G.cat) return out(puffs(s), m, x, y, z, v, vy, k); const D = dusts(s); out(D[0], m * (s === 'hard' ? 0.7 : 1), x, y, z, v, vy, k); if (D[1]) out(D[1], m * 0.45, x, y, z, v * 0.7, vy * 1.4, k); }
  function dustTo(s, x, z, vx, vz, k = 1) { if (G.cat) return put(puffs(s), x, 0.07, z, vx, 0.3, vz, k); const D = dusts(s); put(D[0], x, 0.06, z, vx, 0.25, vz, k); if (D[1] && rnd() < 0.5) put(D[1], x, 0.08, z, vx * 0.6, 0.4, vz * 0.6, k); }
  const BITS = {
    clay: sty({ k: K.SHARD, c: ['#c26a42', '#8f4526', '#e09668'], l: [0.45, 0.9], s: [0.11, 0.085], sr: 0.55, g: -9.8, d: 0.9, st: -1, sp: 13, m: 1, h: 0.7, b: 1 }),
    grass: sty({ k: K.BLADE, c: ['#7fcf55', '#3f9a3e', '#b4e276'], l: [0.6, 1.1], s: [0.21, 0.18], g: -8, d: 1.6, st: -1, sp: 11, m: 1, h: 0.7, b: 1 }),
    hard: sty({ k: K.GLOW, c: ['#ffffff', '#cfe4ff'], l: [0.24, 0.46], s: [0.06, 0.025], g: -9.8, d: 1.8, m: 0.75, h: 0.3, b: 1 })
  };
  const WOOD = {}, wood = c => WOOD[c] || (WOOD[c] = sty({ k: K.SHARD, c: [c, '#1d1d1d', '#f2f2f2'], l: [0.8, 1.4], s: [0.12, 0.1], sr: 0.6, g: -9.8, d: 0.5, st: -1, sp: 16, m: 1, h: 0.8, b: 1 }));
  const STRING = sty({ k: K.STREAK, c: ['#ffffff'], hot: 1.2, l: [0.4, 0.8], s: [0.03, 0.02], g: -6, d: 2.4, st: 0.05, m: 0.75, b: 1 });

  /* ---- the ball is hit ---- o: x y z, d (unit direction), sp m/s, cls, type, sup, mine, k (how big players are drawn there), id (whose colours), surf */
  function hit(o) {
    if (P.q <= 0) return; const { x, y, z, d, k } = o, me = o.mine ? 1 : 0.7;
    if (o.sup) return superHit(o);
    const w = o.type === 'smash' && o.cls !== 'poor' ? 'smash' : o.cls === 'perfect' ? 'perfect' : o.cls === 'poor' ? 'poor' : 'good', H = HIT[w], v = clamp(o.sp / 32, 0.45, 1.25), strong = w === 'smash' || w === 'perfect';
    if (!G.cat) return hitP(o, w, v, strong, me);
    put(sty({ k: K.TWINKLE, c: [H.f], hot: w === 'poor' ? 1.5 : strong ? 6 : 4, l: [0.12, 0.14], s: [strong ? 1.6 : 0.8, 0.4], sr: 0.1 }), x, y, z, 0, 0, 0, k * me);
    cone(H.s, { poor: 5, good: 12, perfect: 32, smash: 36 }[w] * me, x, y, z, d, (strong ? 12 : 8.5) * v, 0.5, k);
    if (w !== 'poor') out(FELT, 5 * me, x, y, z, 1.1, 0.8, k);
    if (w === 'perfect' && !G.cat) out(GOLD, 14 * me, x, y, z, 2.6, 2.2, k);
    else if (w === 'perfect') for (let i = n(7 * me), j = i, a0 = rnd() * TAU; i > 0; i--) { const a = a0 + i / j * TAU, v = 2.8 + rnd() * 1.2; put(STARS, x, y, z, Math.cos(a) * v, 1.1 + Math.sin(a) * v, (rnd() - 0.5) * 0.8, k); }
    if (strong && big) { flat(K.RING, x, y, z, d.x, d.y, d.z, 0.3, 0.25 * k, 1.9 * k, H.r, 2, 2.5, null, 0.5); put(sty({ k: K.RAYS, c: [H.f], e: [H.r], hot: 2.4, l: [0.17, 0.18], s: [0.5, w === 'smash' ? 2.3 : 1.7], sr: 0 }), x, y, z, 0, 0, 0, k * me); }
  }
  function hitP({ x, y, z, d, k, id }, w, v, strong, me) {
    const s = set(id), c = { good: '#fff4e0', perfect: '#ffd34d', smash: '#ff9a3c', poor: '#c9c0d8' }[w]; put(cut(w === 'poor' ? '#d8d0e4' : '#fffaf0', { poor: 0.5, good: 0.95, perfect: 1.55, smash: 1.8 }[w]), x, y, z, 0, 0, 0, k * me);
    cone(HIT[w].s, { poor: 4, good: 9, perfect: 20, smash: 22 }[w] * me, x, y, z, d, (strong ? 12 : 8.5) * v, 0.5, k); if (w === 'poor') return;
    out(FELT, 5 * me, x, y, z, 1.1, 0.8, k); if (!strong) return; cone(powder(c), 9 * me, x, y, z, d, 6.5 * v, 0.55, k); cone(chips(s.b), 9 * me, x, y, z, d, 7 * v, 0.8, k);
    if (big) flat(K.HOOP, x, y, z, d.x, d.y, d.z, 0.26, 0.25 * k, 1.9 * k, '#fff4e0', 1, 2.5, null, 1);
  }
  // a super shot: a bag of pigment bursts at the racket
  function superP({ x, y, z, d, k, mine, id, surf }) {
    const s = set(id), me = mine ? 1 : 0.75; put(cut('#fffaf0', 2.9), x, y, z, 0, 0, 0, k * me); put(cut(s.b, 3.7), x, y, z, 0, 0, 0, k * me, -0.03);
    if (big) { flat(K.HOOP, x, y, z, d.x, d.y, d.z, 0.34, 0.2 * k, 2.6 * k, '#fff4e0', 1, 3.5, null, 1); flat(K.HOOP, x + d.x * 0.5, y + d.y * 0.5, z + d.z * 0.5, d.x, d.y, d.z, 0.30, 0.15 * k, 1.6 * k, s.b, 1, 8, null, 1); flat(K.HOOP, x, 0.03, z, 0, 1, 0, 0.5, 0.4 * k, 5 * k, '#fff4e0', 1, 0, null, 1); }
    cone(powder(s.b, 1), 15 * me, x, y, z, d, 12, 0.42, k); cone(powder(s.c), 12 * me, x, y, z, d, 9, 0.6, k); ball(powder(s.a), 7 * me, x, y, z, 4, 0.8, k); cone(chips(s.b), 26 * me, x, y, z, d, 12, 0.6, k * 1.15); cone(s.spark, 20 * me, x, y, z, d, 14, 0.4, k); dust(surf, 10 * me, x, 0.08, z, 5.2, 0.5, k * 1.1);
  }
  function superHit({ x, y, z, d, k, mine, id, surf }) {
    if (!G.cat) return superP({ x, y, z, d, k, mine, id, surf });
    const s = set(id), me = mine ? 1 : 0.75;
    put(sty({ k: K.TWINKLE, c: [s.a], hot: 8, l: [0.17, 0.18], s: [2.1, 0.7], sr: 0 }), x, y, z, 0, 0, 0, k * me);
    if (big) { put(sty({ k: K.RAYS, c: [s.a], e: [s.c], hot: 3, l: [0.24, 0.25], s: [0.6, 2.9], sr: 0 }), x, y, z, 0, 0, 0, k * me); put(sty({ k: K.GLOW, c: [s.b], hot: 1.5, l: [0.18, 0.2], s: [2.2, 1.1], sr: 0, m: 0.25 }), x, y, z, 0, 0, 0, k * me); }
    flat(K.RING, x, y, z, d.x, d.y, d.z, 0.32, 0.2 * k, 2.3 * k, s.b, 3, 3.5, s.c, 0.5); flat(K.RING, x + d.x * 0.5, y + d.y * 0.5, z + d.z * 0.5, d.x, d.y, d.z, 0.3, 0.15 * k, 1.5 * k, s.b, 3, 8, s.c, 0.5);
    flat(K.RING, x, 0.03, z, 0, 1, 0, 0.5, 0.4 * k, 4.6 * k, s.b, 2.2, 0, s.c, 0.5); flat(K.GLOW, x, 0.025, z, 0, 1, 0, 0.34, 5 * k, 6 * k, s.b, 0.8, 0, null, 0.25);
    cone(s.spark, 46 * me, x, y, z, d, 13, 0.42, k * 1.15); ball(s.spark, 14 * me, x, y, z, 6, 1.5, k); ball(s.ember, 18 * me, x, y, z, 2.6, 0.6, k);
    for (let i = n(9 * me); i > 0; i--) put(s.bolt, x + (rnd() - 0.5) * 0.9 * k, y + (rnd() - 0.5) * 0.9 * k, z + (rnd() - 0.5) * 0.5, 0, 0, 0, k, -rnd() * 0.12);
    dust(surf, 12 * me, x, 0.08, z, 5.2, 0.5, k * 1.1);
  }

  /* ---- before the hit: energy runs into the racket while the button is held ---- */
  const full = [0, 0], acP = [0, 0];
  function charge(i, R, c, sup, dt, k, id) {
    if (P.q <= 0) return; P.anchor(i, R.x, R.y, R.z); const s = set(id);
    if (c < 0) { full[i] = 0; return; }
    acP[i] += dt * (sup ? 130 : 14 + 62 * c * c) * P.q; while (acP[i] >= 1) { acP[i]--; const a = rnd() * TAU, u = rnd() * 2 - 1, w = Math.sqrt(1 - u * u), r = (0.5 + 0.35 * rnd()) * k * (sup ? 1.35 : 1); put(s.pull, Math.cos(a) * w * r, u * r, Math.sin(a) * w * r, 0, 0, 0, k * (0.7 + 0.5 * c), 0, -1 - i); }
    if (c > 0.3) put(s.halo, 0, 0, 0, 0, 0, 0, k * (0.4 + 0.75 * c) * (0.92 + 0.16 * rnd()), 0, -11 - i);
    if (!G.cat) { if (c >= 1 && !full[i]) { full[i] = 1; put(sty({ k: K.HOOP, c: ['#fff4e0'], l: [0.24, 0.25], s: [1.5, 0.3], sr: 0, m: 1, h: 0.9 }), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); put(cut(s.b, 0.8), 0, 0, 0, 0, 0, 0, k, -0.2, -11 - i); } return; }
    if ((sup || c >= 1) && rnd() < dt * 26 * P.q) put(s.bolt, R.x + (rnd() - 0.5) * 0.4 * k, R.y + (rnd() - 0.5) * 0.4 * k, R.z + (rnd() - 0.5) * 0.3 * k, 0, 0, 0, k * 0.75);
    if (c >= 1 && !full[i]) { full[i] = 1; put(sty({ k: K.RING, c: [s.a], e: [s.b], hot: 3, l: [0.26, 0.27], s: [0.25, 1.5], sr: 0 }), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); put(sty({ k: K.TWINKLE, c: [s.a], hot: 6, l: [0.2, 0.21], s: [1.1, 0.3], sr: 0 }), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); }
  }
  /* ---- a super shot is ready: light rises around the player ---- */
  const acA = [0, 0], acR = [0, 0], MOTE = {};
  function aura(i, x, z, vx, vz, m, dt, k, id) {
    if (P.q <= 0) return; const s = set(id), f = clamp((m - 0.5) * 2, 0, 1);
    if (!G.cat) { acA[i] += dt * (9 + 15 * f) * P.q; while (acA[i] >= 1) { acA[i]--; const a = rnd() * TAU, r = (0.35 + 0.65 * Math.sqrt(rnd())) * k; put(rnd() < 0.6 ? MOTE[id] || (MOTE[id] = sty({ k: K.SHARD, c: ['#fff4e0', s.b, s.b], l: [0.8, 1.6], s: [0.065, 0.02], sr: 0.5, g: 0.5, d: 0.6, st: -1, sp: 6, m: 1, h: 0.5 })) : s.wisp, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, vx * 0.3, 0.5 + rnd() * 0.8, vz * 0.3, k * 0.9); } return; }
    acA[i] += dt * (30 + 34 * f) * P.q; flat(K.GLOW, x, 0.021, z, 0, 1, 0, 0.05, 2.1 * k, 2 * k, s.b, 0.3 + 0.35 * f); while (acA[i] >= 1) { acA[i]--; const a = rnd() * TAU, r = (0.34 + 0.24 * rnd()) * k; put(s.wisp, x + Math.cos(a) * r, 0.04 + rnd() * 0.5, z + Math.sin(a) * r, vx * 0.6 - Math.sin(a) * 0.5, 0.9 + rnd() * 0.9, vz * 0.6 + Math.cos(a) * 0.5, k * (0.8 + 0.4 * f)); if (rnd() < 0.3) put(s.ember, x + Math.cos(a) * r, 0.1 + rnd() * 1.1, z + Math.sin(a) * r, vx * 0.5, 0.5, vz * 0.5, k * 0.8); }
    acR[i] += dt; if (acR[i] > 0.85 - 0.3 * f) { acR[i] = 0; flat(K.RING, x + vx * 0.12, 0.022, z + vz * 0.12, 0, 1, 0, 0.75, 0.5 * k, 1.9 * k, s.b, 1.5 + 0.8 * f, 0, s.c, 0.5); }
    if (f >= 0.98 && rnd() < dt * 7 * P.q) { const a = rnd() * TAU; put(s.bolt, x + Math.cos(a) * 0.42 * k, 0.3 + rnd() * 1.3, z + Math.sin(a) * 0.42 * k, 0, 0, 0, k * 0.7); }
  }
  // a run of perfect hits: gold dust off the racket during the swing
  const DUSTG = sty({ k: K.TWINKLE, c: ['#fff6c8', '#ffd23a'], hot: 5, l: [0.3, 0.7], s: [0.2, 0.04], g: -1.6, d: 2.5, sp: 2 }), DUSTS = sty({ k: K.GLOW, c: ['#ffd23a'], e: ['#ff8a1a'], hot: 4, l: [0.3, 0.6], s: [0.06, 0.01], g: -2.4, d: 2.5 });
  function glitter(a, b, vx, vy, vz, dt, k, lv) { for (let i = n(dt * (70 + 25 * lv)); i > 0; i--) { const t = rnd(), g = rnd() * dt; put(rnd() < 0.4 ? DUSTG : DUSTS, a.x + (b.x - a.x) * t - vx * g, a.y + (b.y - a.y) * t - vy * g, a.z + (b.z - a.z) * t - vz * g, vx * 0.12 + (rnd() - 0.5) * 0.6, vy * 0.12 + (rnd() - 0.5) * 0.6, vz * 0.12 + (rnd() - 0.5) * 0.6, k, g); } }

  /* ---- the ball in the air ---- */
  const glow = (c, e, o) => sty(Object.assign({ k: K.GLOW, c, e, hot: 2.2, l: [0.3, 0.55], s: [0.2, 0.03], d: 1.5 }, o));
  const TRAIL = {
    frost: [[72, sty({ k: K.FLAKE, c: ['#ffffff', '#c8efff'], hot: 1.5, l: [0.5, 1.0], s: [0.24, 0.17], g: -0.9, d: 1.8, sp: 2.4, m: 0.75, h: 0.3 }), 0.5], [70, glow(['#9fe0ff'], ['#2a6bff'], { hot: 1.9, s: [0.3, 0.06] }), 0.3]],
    fire: [[105, sty({ k: K.FLAME, c: ['#ffd23a', '#ff8a1f'], e: ['#ff2a10'], hot: 2.6, l: [0.26, 0.52], s: [0.44, 0.12], g: 3.0, d: 1.2, up: 1, m: 0.5 }), 0.35], [60, sty({ k: K.STREAK, c: ['#fff0a0', '#ff8a1f'], e: ['#ff2a10'], hot: 5, l: [0.3, 0.7], s: [0.07, 0.015], g: 1.8, d: 2, st: 0.03 }), 1.3], [40, glow(['#ff7a1f'], ['#ff1a08'], { hot: 1.6, s: [0.4, 0.08], m: 0.25 }), 0.2]],
    sakura: [[84, sty({ k: K.PETAL, c: ['#ffd3e4', '#ff9cc8', '#ffb8d6'], l: [0.9, 1.7], s: [0.23, 0.2], g: -1.6, d: 2.2, st: -2, sp: 5, m: 1, h: 0.65 }), 0.8], [56, glow(['#ffa0cc'], ['#ff4a9a'], { hot: 1.7, s: [0.28, 0.05] }), 0.3]],
    volt: [[34, sty({ k: K.BOLT, c: ['#ffffff', '#7ff6ff'], e: ['#3a6bff'], hot: 6, l: [0.06, 0.15], s: [0.5, 0.75], sr: 0.5, m: 0.25 }), 0.1], [60, sty({ k: K.STREAK, c: ['#ffffff', '#3ff0ff'], e: ['#3a6bff'], hot: 5, l: [0.12, 0.28], s: [0.05, 0.01], d: 5, st: 0.03 }), 3.4], [56, glow(['#3ff0ff'], ['#2a4bff'], { hot: 1.8, s: [0.26, 0.05] }), 0.1]],
    toxic: [[38, sty({ k: K.BUBBLE, c: ['#b8ff6a', '#7dff3a'], hot: 1.7, l: [0.5, 1.1], s: [0.09, 0.27], sr: 0.5, g: 0.9, d: 2.4, m: 0.25, h: 0.6 }), 0.7], [46, sty({ k: K.SMOKE, c: ['#7dff3a'], e: ['#0f7a3a'], hot: 1.1, l: [0.5, 0.9], s: [0.26, 0.7], g: 0.5, d: 2, sp: 1 }), 0.3]],
    rainbow: [[140, sty({ k: K.GLOW, c: ['#ffffff'], hot: 2.6, l: [0.5, 0.85], s: [0.28, 0.07], d: 2, m: 0.25 }), 0.3], [30, sty({ k: K.TWINKLE, c: ['#ffffff'], hot: 5, l: [0.3, 0.7], s: [0.36, 0.08], g: -1, d: 2, sp: 2 }), 0.7]],
    star: [[60, sty({ k: K.STAR, c: ['#ffd257', '#fff0b8', '#c79bff'], l: [0.6, 1.1], s: [0.28, 0.12], g: -1.4, d: 1.8, sp: 4, m: 1, h: 0.6 }), 0.8], [54, sty({ k: K.TWINKLE, c: ['#fff6d0', '#ffd257', '#c79bff'], hot: 5, l: [0.4, 0.9], s: [0.36, 0.07], g: -0.6, d: 1.8, sp: 2 }), 0.6]]
  };
  if (!G.cat) {      // for people: a real blaze instead of little flames, gold dust instead of paper stars
    TRAIL.fire[0] = [120, sty({ k: K.SMOKE, c: ['#ffd060', '#ff8a1f'], e: ['#ff2206'], hot: 2.1, l: [0.24, 0.52], s: [0.36, 0.1], sr: 0.5, g: 2.8, d: 1.6, sp: 5 }), 0.55];
    TRAIL.star[0] = [96, sty({ k: K.GLOW, c: ['#ffd257', '#ffe9a8', '#c79bff'], e: ['#8a3cff'], hot: 3.2, l: [0.6, 1.3], s: [0.12, 0.02], g: -0.5, d: 1.8 }), 1];
  }
  const acT = [0, 0, 0], HEAT = [sty({ k: K.STREAK, c: ['#fff6b0'], e: ['#ffb02e'], hot: 4, l: [0.22, 0.45], s: [0.05, 0.01], g: -3, d: 3, st: 0.025 }), sty({ k: K.STREAK, c: ['#ffd23a', '#ff9a2e'], e: ['#ff3a1a'], hot: 5, l: [0.25, 0.55], s: [0.06, 0.01], g: -2, d: 3, st: 0.028 })];
  const hue = [0, 0, 0]; let acH = 0, acC = 0, acX = 0, phi = 0, acG = 0;
  function rainbow() { const h = (P.t * 2.4 + rnd() * 0.1) % 1, f = q => { const x = Math.abs(((h + q) % 1) * 6 - 3) - 1; return clamp(x, 0, 1) ** 2 * 2.8 + 0.08; }; hue[0] = f(0); hue[1] = f(2 / 3); hue[2] = f(1 / 3); return hue; }
  // o: x y z, vx vy vz, sup (the comet of a super shot), id (its owner's colours), tr (a trail from the collection or null), rally
  function fly(o, dt) {
    if (P.q <= 0 || !(dt > 0)) return; const { x, y, z, vx, vy, vz } = o, sp = Math.hypot(vx, vy, vz); if (sp < 4) return; const D = sp * dt;
    if (o.tr && TRAIL[o.tr]) TRAIL[o.tr].forEach(([r, q, w], i) => { acT[i] += r * dt * P.q * (o.sup ? 0.6 : 1); while (acT[i] >= 1) { acT[i]--; const g = rnd() * dt; put(q, x - vx * g + (rnd() - 0.5) * 0.09, y - vy * g + (rnd() - 0.5) * 0.09, z - vz * g + (rnd() - 0.5) * 0.09, vx * 0.05 + (rnd() - 0.5) * 2 * w, vy * 0.05 + (rnd() - 0.5) * 2 * w, vz * 0.05 + (rnd() - 0.5) * 2 * w, 1, g, 0, o.tr === 'rainbow' && i === 0 ? rainbow() : null); } });
    if (o.sup) {
      const s = set(o.id), ux = vx / sp, uy = vy / sp, uz = vz / sp, h = Math.hypot(ux, uz) || 1, ax = -uz / h, az = ux / h, nx = uy * az, ny = uz * ax - ux * az, nz = -uy * ax;
      if (!G.cat) {      // the ball draws a line of powder through the air
        acC += D * 5.5 * P.q; while (acC >= 1) { acC--; const g = rnd() * dt; put(powder(rnd() < 0.6 ? s.b : rnd() < 0.5 ? s.c : s.a), x - vx * g, y - vy * g, z - vz * g, vx * 0.05 + (rnd() - 0.5) * 0.7, vy * 0.05 + (rnd() - 0.5) * 0.7, vz * 0.05, 0.75, g); if (rnd() < 0.6) put(chips(s.b), x - vx * g, y - vy * g, z - vz * g, vx * 0.12 + (rnd() - 0.5) * 3, vy * 0.12 + rnd() * 2, vz * 0.12 + (rnd() - 0.5) * 3, 0.9, g); if (rnd() < 0.7) put(s.spark, x - vx * g, y - vy * g, z - vz * g, vx * 0.2 + (rnd() - 0.5) * 2, vy * 0.2, vz * 0.2 + (rnd() - 0.5) * 2, 0.8, g); }
        acX += D; if (acX > 3.6) { acX = 0; flat(K.HOOP, x, y, z, ux, uy, uz, 0.32, 0.2, 1.4, '#fff4e0', 1, 0, null, 1); } return;
      }
      put(s.halo, x, y, z, 0, 0, 0, 1.1); put(s.glint, x, y, z);
      acC += D * 9 * P.q; while (acC >= 1) { acC--; const g = rnd() * dt; put(s.lick, x - vx * g, y - vy * g, z - vz * g, vx * 0.1 + (rnd() - 0.5) * 0.7, vy * 0.1 + (rnd() - 0.5) * 0.7, vz * 0.1, 1, g); if (rnd() < 0.5) put(s.spark, x - vx * g, y - vy * g, z - vz * g, vx * 0.12 + (rnd() - 0.5) * 3, vy * 0.12 + rnd() * 2, vz * 0.12 + (rnd() - 0.5) * 3, 0.9, g); }
      acH += D * 11 * P.q; const m = Math.floor(acH); acH -= m; for (let i = 0; i < m; i++) { const g = (i + 0.5) / m * dt, a = phi - sp * g * 3.4; for (const e of [0, Math.PI]) { const c = Math.cos(a + e), q = Math.sin(a + e), r = 0.17; put(s.helix, x - vx * g + (ax * c + nx * q) * r, y - vy * g + ny * q * r, z - vz * g + (az * c + nz * q) * r, (ax * c + nx * q) * 0.9, ny * q * 0.9, (az * c + nz * q) * 0.9, 1, g); } } phi += D * 3.4;
      acX += D; if (acX > 3.4) { acX = 0; flat(K.RING, x, y, z, ux, uy, uz, 0.36, 0.2, 1.5, s.b, 1.8, 0, s.c); }
      flat(K.GLOW, x, 0.022, z, 0, 1, 0, 0.05, 2.2, 2, s.b, 0.32 * clamp(1.4 - y * 0.5, 0.2, 1));
    } else if (!o.tr) {      // the longer the rally, the hotter the ball
      const h = clamp((o.rally - 5) / 11, 0, 1), f = clamp((sp - 30) / 16, 0, 1); acG += dt * (70 * h + 26 * f) * P.q; while (acG >= 1) { acG--; const g = rnd() * dt; put(HEAT[rnd() < h * 1.3 - 0.3 ? 1 : 0], x - vx * g, y - vy * g, z - vz * g, vx * 0.1 + (rnd() - 0.5) * 1.8, vy * 0.1 + (rnd() - 0.5) * 1.8, vz * 0.1 + (rnd() - 0.5) * 1.8, 1, g); }
    }
  }

  /* ---- on the court ---- */
  function bounce(surf, x, z, vx, vz, sp, sup, id) {
    if (P.q <= 0) return; const v = clamp(sp / 20, 0.3, 1.3), B = BITS[surf] || BITS.hard, m = { clay: 16, grass: 12, hard: 9 }[surf] || 9; if (surf === 'clay') dust(surf, 5 * v, x, 0.06, z, 1.9, 0.5, 0.8);
    for (let i = n(m * v * (sup ? 2.2 : 1)); i > 0; i--) { const a = rnd() * TAU, w = 0.5 + rnd() * 1.3; put(B, x, 0.03, z, Math.cos(a) * w + vx * 0.10 * rnd(), (1.0 + rnd() * 1.9) * (0.6 + 0.6 * v), Math.sin(a) * w + vz * 0.10 * rnd(), sup ? 1.35 : 1); }
    if (G.cat) flat(K.RING, x, 0.02, z, 0, 1, 0, 0.24, 0.1, 0.42 + 0.35 * v, '#ffffff', surf === 'hard' ? 0.8 : 0.45); else flat(K.HOOP, x, 0.02, z, 0, 1, 0, 0.26, 0.12, 0.5 + 0.45 * v, '#fff4e0', 0.95, 0, null, 0.75);
    if (!sup) return; const s = set(id);
    if (!G.cat) { flat(K.HOOP, x, 0.03, z, 0, 1, 0, 0.45, 0.3, 4.4, '#fff4e0', 1, 0, null, 1); if (big) flat(K.BURST, x, 0.028, z, 0, 1, 0, 0.22, 2.2, 3.4, s.b, 1.1, 0, null, 1, 0.9); out(powder(s.b, 1), 11, x, 0.1, z, 5, 1.6); out(powder(s.c), 8, x, 0.1, z, 3, 2.6); cone(chips(s.b), 20, x, 0.06, z, UP, 7, 0.55, 1.1); dust(surf, 8, x, 0.08, z, 4.2, 0.9, 1.2); return; }
    flat(K.RING, x, 0.03, z, 0, 1, 0, 0.42, 0.3, 4.2, s.a, 3, 0, s.c); if (big) flat(K.RAYS, x, 0.028, z, 0, 1, 0, 0.5, 1.2, 4.0, s.b, 3, 0, s.c); flat(K.GLOW, x, 0.024, z, 0, 1, 0, 0.8, 2.4, 3.2, s.c, 1.2);
    cone(s.spark, 34, x, 0.06, z, UP, 7.5, 0.5, 1.1); out(s.ember, 14, x, 0.08, z, 2, 1.6); dust(surf, 12, x, 0.08, z, 4.2, 0.9, 1.2);
    for (let i = n(5); i > 0; i--) put(s.bolt, x + (rnd() - 0.5) * 1.2, 0.2 + rnd() * 0.5, z + (rnd() - 0.5) * 1.2, 0, 0, 0, 1, -rnd() * 0.1);
  }
  // paint from a can: a little mist where it hits the ground, and single drops
  const MIST = {};
  function mist(x, z, col, k = 1) {
    if (P.q <= 0) return; const s = MIST[col] || (MIST[col] = [sty({ k: K.SMOKE, c: [col], hot: 0.2, l: [0.3, 0.7], s: [0.4, 1.8], sr: 0.5, g: 0.3, d: 4, m: 0.25, h: 0, sp: 1.2 }), sty({ k: K.GLOW, c: [col], hot: 0.9, l: [0.25, 0.5], s: [0.05, 0.03], sr: 0.6, g: -5, d: 1.5, m: 1, h: 0 })]);
    for (let i = n(2.6 * k); i > 0; i--) put(s[0], x + (rnd() - 0.5) * 0.5, 0.12 + rnd() * 0.2, z + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 1.6, 0.4 + rnd() * 0.7, (rnd() - 0.5) * 1.6); for (let i = n(7 * k); i > 0; i--) put(s[1], x, 0.15, z, (rnd() - 0.5) * 5, 0.6 + rnd() * 1.6, (rnd() - 0.5) * 5);
  }
  // a ball on a line: white dust, thrown on the way the ball goes
  const CHALK = sty({ k: K.SMOKE, c: ['#ffffff'], hot: 0.95, l: [0.45, 1.0], s: [0.16, 0.95], sr: 0.5, g: 0.2, d: 3.6, m: 0.8, h: 0.1, sp: 1.2 }), SPECK = sty({ k: K.GLOW, c: ['#ffffff'], hot: 1.1, l: [0.3, 0.7], s: [0.05, 0.03], sr: 0.6, g: -9.8, d: 1.2, m: 1, h: 0.2, b: 1 });
  function chalk(x, z, vx, vz) {
    if (P.q <= 0) return; const v = Math.hypot(vx, vz) || 1, dx = vx / v, dz = vz / v, a = Math.min(1.4, v / 16);
    for (let i = n(12); i > 0; i--) { const f = rnd(), s = (rnd() - 0.5) * 1.8; put(CHALK, x + dx * f * 0.3, 0.05 + rnd() * 0.08, z + dz * f * 0.3, dx * f * 5 * a - dz * s, 0.4 + rnd() * 1.3, dz * f * 5 * a + dx * s); } for (let i = n(26); i > 0; i--) { const f = rnd(), s = (rnd() - 0.5) * 3; put(SPECK, x, 0.05, z, dx * f * 6 * a - dz * s, 0.8 + rnd() * 2.6, dz * f * 6 * a + dx * s); }
  }
  // a foot or a body scraping along; (dx, dz): which way, unit
  function skid(surf, x, z, dx, dz, m, sp = 3) { if (P.q <= 0) return; const B = BITS[surf] || BITS.hard; for (let i = n(m); i > 0; i--) { const v = sp * (0.3 + rnd()), s = (rnd() - 0.5) * 1.6; put(B, x + (rnd() - 0.5) * 0.25, 0.03, z + (rnd() - 0.5) * 0.25, dx * v - dz * s, 0.6 + rnd() * 1.7, dz * v + dx * s); } for (let i = n(m * (surf === 'hard' ? 0.5 : 0.35)); i > 0; i--) dustTo(surf, x, z, dx * sp * rnd() * 0.8, dz * sp * rnd() * 0.8); }
  function land(surf, x, z, k = 1) { if (P.q <= 0) return; flat(G.cat ? K.RING : K.HOOP, x, 0.025, z, 0, 1, 0, 0.3, 0.3 * k, 1.7 * k, '#ffffff', G.cat ? 0.6 : 0.9, 0, null, G.cat ? 0 : 0.75); dust(surf, 8, x, 0.06, z, 3, 0.3, k); out(BITS[surf] || BITS.hard, 8, x, 0.04, z, 2.2, 2, k); }
  function net(x, y, z) { if (P.q <= 0) return; ball(HIT.good.s, 9, x, y, z, 3.2, 1); out(FELT, 5, x, y, z, 0.8, 0.6); }
  function wreck(x, y, z, col, all) { if (P.q <= 0) return; out(wood(col), all ? 20 : 8, x, y, z, 2.6, 4.6); out(HIT.smash.s, all ? 22 : 12, x, y, z, 4.5, 4.5); out(STRING, all ? 10 : 4, x, y, z, 2, 3.4); flat(G.cat ? K.RING : K.HOOP, x, 0.03, z, 0, 1, 0, 0.3, 0.2, 1.8, '#ffffff', G.cat ? 1.2 : 0.95, 0, null, G.cat ? 0 : 0.75); }

  let pot = 0;
  /* ---- the big moments ---- */
  function fountain(x, z, T, id, k = 1, wait = 0, m = 1) {      // a cold spark machine beside the court
    if (!G.cat) { const s = set(id), c = (id === 'op' ? ['#c8372e', '#7a2a6e'] : ['#f7b420', '#e23f7e', '#2aa7a0'])[(pot++) % (id === 'op' ? 2 : 3)], A = [powder(c, 1), powder(c, 1), powder('#fff4e0', 1)]; let a = 0;      // people: three puffs out of a pot, one on top of the other, like a bang by day
      P.job(T, (dt, t) => { const beat = t % 0.42; a += dt * (beat < 0.12 ? 210 : 26) * m * P.q * Math.min(1, (T - t) * 4); while (a >= 1) { a--; const g = rnd() * dt, u = rnd(); put(A[u < 0.55 ? 0 : u < 0.85 ? 1 : 2], x + (rnd() - 0.5) * 0.2, 0.35, z + (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 1.6, (6.5 + rnd() * 7.5) * k, (rnd() - 0.5) * 1.6, 1.1 * Math.max(0.95, k), g); if (rnd() < 0.4) put(chips(s.b), x, 0.4, z, (rnd() - 0.5) * 3, (6 + rnd() * 4) * k, (rnd() - 0.5) * 3, 1.3, g); } }, wait); return; }
    const s = set(id), q = sty({ k: K.STREAK, c: [s.a, s.b], e: [s.c], hot: 5, l: [0.7, 1.15], s: [0.09, 0.035], g: -9.8, d: 0.55, st: 0.06, b: 1, m: 0.25 }); let a = 0;
    P.job(T, (dt, t) => { const u = Math.min(1, t * 5) * Math.min(1, (T - t) * 3); a += dt * 115 * m * u * P.q; while (a >= 1) { a--; const g = rnd() * dt; put(q, x + (rnd() - 0.5) * 0.08, 0.35, z + (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 1.9, (7.2 + rnd() * 2.6) * k, (rnd() - 0.5) * 1.9, 1.3 * Math.max(0.95, k), g); } if (u > 0.2) { flat(K.GLOW, x, 0.03, z, 0, 1, 0, 0.05, 2.4, 2.2, s.b, 0.3 * u); put(s.halo, x, 0.42, z, 0, 0, 0, 0.75 * u); } }, wait);
  }
  function rocket(x, y, z, id, wait = 0, k = 1, bang = null) {      // up from behind the stand, then a flower of light
    const s = set(id), T = 0.75, y0 = y * 0.35, q = sty({ k: K.STREAK, c: id === 'rainbow' ? HUES : [s.a, s.b], e: id === 'rainbow' ? null : [s.c], hot: 7, l: [1.1, 1.9], s: [0.34, 0.1], g: -2.6, d: 1.9, st: 0.1, m: 0.25 }), tail = sty({ k: K.GLOW, c: ['#ffe9b0'], e: ['#ff7a1a'], hot: 4, l: [0.2, 0.5], s: [0.3, 0.02], g: -2, d: 1 }), tw = sty({ k: K.TWINKLE, c: [s.a, '#ffffff'], hot: 7, l: [0.25, 0.6], s: [1.1, 0.2], g: -1 }); let done = false;
    P.job(T + 0.1, (dt, t) => { const u = Math.min(1, t / T), h = y0 + (y - y0) * (1 - (1 - u) * (1 - u)); if (u < 1) { for (let i = n(dt * 60); i > 0; i--) put(tail, x + (rnd() - 0.5) * 0.12, h, z, (rnd() - 0.5) * 0.6, -1.5, 0); return; } if (done) return; done = true; if (bang) bang();
      if (!G.cat && !F.night) { const A = [s.b, s.c, '#fff4e0', '#d4467a', '#2447b8'], c1 = A[(rnd() * 5) | 0], c2 = A[(rnd() * 5) | 0], p = c => sty({ k: K.SMOKE, c: [c], hot: 0.95, l: [1.3, 2.3], s: [1.1, 4.2], sr: 0.35, g: -0.5, d: 2.3, m: 0.75, h: 0.2, sp: 0.6 }), p1 = p(c1), p2 = p(c2);
        put(cut('#fffaf0', 6), x, y, z, 0, 0, 0, k); for (let i = n(26); i > 0; i--) { const a = rnd() * TAU, c = rnd() * 2 - 1, w = Math.sqrt(1 - c * c), v = 9 * k * (0.5 + 0.5 * rnd()); put(i % 3 ? p1 : p2, x, y, z, Math.cos(a) * w * v, c * v, Math.sin(a) * w * v * 0.5, k); } return; }
      put(sty({ k: K.GLOW, c: [s.b], hot: 1.1, l: [0.18, 0.2], s: [7, 4], sr: 0 }), x, y, z, 0, 0, 0, k); put(sty({ k: K.TWINKLE, c: [s.a], hot: 8, l: [0.2, 0.22], s: [7, 2], sr: 0 }), x, y, z, 0, 0, 0, k);
      for (let i = n(86); i > 0; i--) { const a = rnd() * TAU, c = rnd() * 2 - 1, w = Math.sqrt(1 - c * c), v = 13.5 * k * (0.82 + 0.25 * rnd()); put(q, x, y, z, Math.cos(a) * w * v, c * v, Math.sin(a) * w * v * 0.6, k); }
      for (let i = n(20); i > 0; i--) { const a = rnd() * TAU, r = (2.8 + rnd() * 3.8) * k; put(tw, x + Math.cos(a) * r, y + Math.sin(a) * r - 0.8, z, 0, 0, 0, k, -0.55 - rnd() * 0.7); } }, wait);
  }
  const PAPERS = sty({ k: K.PAPER, c: G.cat ? PARTY : ['#fff4e0', '#ffc23c', '#2447b8', '#d4467a', '#d2502e', '#7fb4d6', '#fff4e0'], l: [3.2, 5.6], s: [0.19, 0.19], g: -2.5, d: 1.9, st: -2, sp: 6, m: 1, h: 0.88 }), RIBBON = sty({ k: K.STREAK, c: G.cat ? PARTY : ['#fff4e0', '#ffc23c', '#ff6a42'], hot: 1.3, l: [1.6, 2.6], s: [0.07, 0.05], g: -4, d: 1.5, st: 0.09, m: 0.75, h: 0.6 });
  function cannon(x, z, dx, dz, m, wait = 0) {      // confetti shot in over the court
    P.job(0.12, (dt, t) => { for (let i = n(m * dt / 0.12); i > 0; i--) { const v = 7 + rnd() * 9, s = (rnd() - 0.5) * 6; put(rnd() < 0.86 ? PAPERS : RIBBON, x, 0.6, z, dx * v * 0.75 - dz * s, 7 + rnd() * 8, dz * v * 0.75 + dx * s); } if (t < 0.03) { ball(HIT.perfect.s, 18, x, 0.7, z, 7, 5); flat(K.GLOW, x, 0.03, z, 0, 1, 0, 0.2, 4, 3, '#ffd23a', 0.8); } }, wait);
  }
  function rain(x, z, w, m, wait = 0) { for (let i = n(m); i > 0; i--) put(PAPERS, x + (rnd() - 0.5) * w, 3 + rnd() * 5, z + (rnd() - 0.5) * w, 0, -0.6, 0, 1, -wait - rnd() * 1.6); }
  let acS = 0; const SHINE = sty({ k: K.TWINKLE, c: ['#fff6d0', '#ffe08a'], hot: 6, l: [0.35, 0.8], s: [0.3, 0.06], sr: 0.5, sp: 1.5 });
  function shine(x, y, z, r, dt, m = 14) { acS += dt * m * P.q; while (acS >= 1) { acS--; const a = rnd() * TAU; put(SHINE, x + Math.cos(a) * r * rnd(), y + (rnd() - 0.5) * r * 1.8, z + Math.sin(a) * r * rnd(), 0, 0.15, 0); } }

  /* ---- what is in the air of each venue ---- c: a point in front of the camera; w: wind */
  const AIR = {
    hard: { day: [[5, sty({ k: K.GLOW, c: ['#ffffff', '#dff2ff'], hot: 1.0, l: [4, 7], s: [0.075, 0.06], sr: 0.5, d: 0.05, m: 0.5 })]], night: [[11, sty({ k: K.GLOW, c: ['#9fc8ff', '#ff9ae6', '#ffffff'], hot: 2.2, l: [4, 7], s: [0.095, 0.07], sr: 0.6, d: 0.05 })]] },
    clay: { day: [[12, sty({ k: K.GLOW, c: ['#ffe2b0', '#ffd08a'], hot: 1.8, l: [4, 7], s: [0.09, 0.07], sr: 0.6, d: 0.05, m: 0.25 })]], night: [[10, sty({ k: K.GLOW, c: ['#ffb56a', '#ff8a4a'], hot: 3, l: [3, 6], s: [0.09, 0.05], sr: 0.6, d: 0.05 })]] },
    grass: { day: [[4, sty({ k: K.PETAL, c: ['#ffffff', '#ffd0e2', '#fff2c8'], l: [6, 9], s: [0.19, 0.19], g: -0.5, d: 1.0, st: -2, sp: 2.2, m: 1, h: 0.85 })], [4, sty({ k: K.GLOW, c: ['#fffbd8'], hot: 1.1, l: [4, 7], s: [0.045, 0.04], d: 0.05, m: 0.5 })]], night: [[8, sty({ k: K.GLOW, c: ['#e4ff7a', '#c8ff5a'], hot: 3.6, l: [3, 6], s: [0.17, 0.15], sr: 0.3, d: 0.05 }), 1], [3, sty({ k: K.GLOW, c: ['#ffe2b8'], hot: 1.4, l: [4, 7], s: [0.05, 0.04], d: 0.05 })]] }
  }, acV = [0, 0];
  function air(surf, night, c, w, dt) {
    if (P.q <= 0 || !(dt > 0)) return; const V = (AIR[surf] || AIR.hard)[night ? 'night' : 'day'];
    V.forEach(([r, q, low], i) => { acV[i] += r * dt * P.q; while (acV[i] >= 1) { acV[i]--; let x = c.x + (rnd() - 0.5) * 17; const y = low ? 0.2 + rnd() * 1.6 : 0.4 + rnd() * 5.5, z = c.z + (rnd() - 0.5) * 15; if (y < 3.6 && q.k !== K.PETAL && Math.abs(x) < 7 && Math.abs(z) < 14.5) x = (x < 0 ? -1 : 1) * (7 + rnd() * 5);      // (glowing dots stay off the court: nothing there may look like the ball)
      put(q, x, y, z, w.x * 0.15 + (rnd() - 0.5) * 0.3, (rnd() - 0.4) * 0.22, w.z * 0.4 + (rnd() - 0.5) * 0.5); } });
  }

  const F = { P, set, hit, charge, aura, glitter, fly, bounce, mist, chalk, skid, land, net, wreck, fountain, rocket, cannon, rain, shine, air, get big() { return big; }, set big(v) { big = v; }, night: false }; return F;
}
