// What the particles of the human edition are used for (engine: js/vfx.js; the cats have js/fx.js). Real things first: felt off the ball, clay that
// is thrown up and lies down again, chalk, cut grass, splinters. An everyday hit is only a hit: felt and a white tick, whatever the sign (v119: fire round
// every ball was in the way). The elements belong to the super shots. Nothing glows that would not glow, nothing covers the ball. Only pictures: the game never asks.
import { createVfx } from './vfx.js?v=131';

const rnd = Math.random, TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, UP = { x: 0, y: 1, z: 0 }, pick = a => a[(rnd() * a.length) | 0];

export function createEffects(G) {
  const P = createVfx(G.scene, G), { sty, put, cone, ball, out, n, gs, K } = P, B = K.puff, D = K.dot, F = K.leaf; let big = true, dark = false;
  const puff = (k, o) => sty(Object.assign({ p: 'puff', k: B[k], h: 0.35, sr: 0.3 }, o)), dot = o => sty(Object.assign({ p: 'dot' }, o)), thread = o => sty(Object.assign({ p: 'thread', sr: 0.45, y: 1 }, o)), leaf = o => sty(Object.assign({ p: 'leaf', h: 0.85, sr: 0.3 }, o)), chunk = o => sty(Object.assign({ p: 'chunk', h: 0.8, sr: 0.2 }, o));
  /* ---- a wave in the air: the picture behind it bends for a moment (js/post.js) ---- */
  const wave = { t: 9, T: 1, x: 0, y: 0, z: 0, R: 1, k: 0 }, shock = (x, y, z, R, k, T) => { if (big && P.q > 0) Object.assign(wave, { x, y, z, R, k, T, t: 0 }); };

  /* ---- the ground of each surface ---- roll: low along the ground; haze: the finest of it, stays in the air; bits: what falls down again */
  const GROUND = {
    clay: { roll: puff('ground', { c: ['#b4775a', '#a86746'], l: [0.7, 1.3], s: [0.36, 1.0], x: 0.40, d: 3.4, f: 0.7, b: 0.16 }), haze: puff('wisp', { c: ['#b98766', '#ab7655'], l: [1.0, 2.1], s: [0.22, 0.95], x: 0.24, d: 3.0, g: 0.06, f: 0.6, sp: 0.10 }), clod: puff('burst', { c: ['#aa6c4a', '#9c5c3b'], l: [0.40, 0.80], s: [0.11, 0.44], x: 0.62, d: 4.8, g: -0.5, f: 0.6, b: 0.06 }),
      bits: chunk({ c: ['#a5522c', '#8b4122', '#bd6b42'], l: [0.8, 1.7], s: [0.006, 0.021], g: -9.8, d: 0.35, b: 0.30, sp: 5 }) },
    grass: { roll: puff('ground', { c: ['#a3a283', '#8f9470'], l: [0.45, 0.8], s: [0.24, 0.62], x: 0.14, d: 3.8, f: 0.7, b: 0.16 }), haze: puff('wisp', { c: ['#aeb096'], l: [0.6, 1.2], s: [0.16, 0.66], x: 0.09, d: 3.2, g: 0.05, f: 0.6 }), clod: puff('burst', { c: ['#9d9c78'], l: [0.3, 0.6], s: [0.09, 0.32], x: 0.22, d: 4.8, f: 0.6, b: 0.06 }),
      bits: leaf({ k: F.BLADE, c: ['#4f7a2c', '#6d9440', '#97a45a', '#3f6a28'], l: [1.2, 2.3], s: [0.050, 0.011], x: 0.35, g: -6.5, d: 2.6, w: null, b: 0.02, sp: 2.2, f: 0.03 }) },
    hard: { roll: puff('ground', { c: ['#c3cddb'], l: [0.35, 0.65], s: [0.22, 0.56], x: 0.10, d: 4.0, f: 0.6 }), haze: puff('wisp', { c: ['#ccd6e4'], l: [0.45, 0.9], s: [0.14, 0.55], x: 0.085, d: 3.4, g: 0.05, f: 0.6 }), clod: puff('burst', { c: ['#c6d0de'], l: [0.25, 0.5], s: [0.09, 0.30], x: 0.16, d: 5.0, f: 0.5 }),
      bits: chunk({ c: ['#dfe6ee', '#c9d2dc', '#dbe37e'], l: [0.35, 0.7], s: [0.0035, 0.0085], g: -9.8, d: 0.9, b: 0.4, sp: 5 }) }
  }, gr = s => GROUND[s] || GROUND.hard, MANY = { clay: 1, grass: 0.55, hard: 0.35 }, many = s => MANY[s] || 0.35;
  // thrown up at a place, on the way (dx, dz), v m/s
  function kick(surf, x, z, dx, dz, v, m, k = 1) {
    const g = gr(surf), q = many(surf); if (m >= 1) put(g.roll, x + dx * 0.05, 0.01, z + dz * 0.05, dx * v * 0.30, 0, dz * v * 0.30, k * (0.8 + 0.1 * Math.min(4, m)));
    for (let i = n(1.6 * m * q); i > 0; i--) { const f = 0.15 + 0.85 * rnd(), s = gs() * 0.35; put(g.clod, x, 0.05, z, (dx * f + dz * s) * v, 0.5 + rnd() * 1.5, (dz * f - dx * s) * v, k); } for (let i = n(0.9 * m * q); i > 0; i--) put(g.haze, x + gs() * 0.06, 0.08, z + gs() * 0.06, dx * v * 0.45 * rnd() + gs() * 0.25, 0.25 + rnd() * 0.6, dz * v * 0.45 * rnd() + gs() * 0.25, k);
    for (let i = n(5 * m * (surf === 'grass' ? 0.45 : surf === 'clay' ? 1 : 0.6)); i > 0; i--) { const f = rnd() ** 0.7, s = gs() * 0.45; put(g.bits, x + gs() * 0.03, 0.03, z + gs() * 0.03, (dx * f + dz * s) * v * 1.1, 0.7 + rnd() * 2.3, (dz * f - dx * s) * v * 1.1, 1); }
  }
  function ringOf(surf, x, z, m, v, k = 1) { for (let i = 0, a0 = rnd() * TAU; i < m; i++) { const a = a0 + (i + 0.6 * rnd()) / m * TAU; kick(surf, x + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12, Math.cos(a), Math.sin(a), v * (0.7 + 0.6 * rnd()), 1, k); } }

  /* ---- the four elements ---- spark: thrown out fast; ember: small, stays a while; body: the mass of it (with a super shot: mass); veil: what hangs in the air afterwards; pull: drawn into the racket; rise: round the feet of whoever has a super shot ready */
  const FIRE = (o) => sty(Object.assign({ p: 'puff', k: B.fire, c: ['#ffffff'], h: 0.75, sr: 0.35, x: 1.0, soot: 0.9, heat: 1, wide: 1 }, o));
  const E = [
    { lit: '#ff9a3c', ring: '#ff8a30',
      spark: thread({ c: ['#ffe0a8', '#ffb65a'], e: ['#ff4210'], hot: 7, eh: 3, l: [0.22, 0.62], s: [0.009, 0.003], sr: 0.6, x: 0.055, g: -5, d: 2.0, w: [0.14, 1.1], b: 0.35, h: 0.3 }), ember: dot({ c: ['#ffb768', '#ff8a34'], e: ['#ff2c08'], hot: 7, eh: 2, l: [0.6, 1.7], s: [0.020, 0.008], sr: 0.6, g: 1.1, d: 1.5, w: [0.22, 0.7], h: 0.4, f: 0.55 }),
      body: FIRE({ l: [0.22, 0.42], s: [0.42, 0.95], g: 2.0, d: 4.8, wide: 0.85, b: 0.10, soot: 0.6 }), mass: FIRE({ l: [0.32, 0.62], s: [0.60, 1.50], g: 2.6, d: 3.6, wide: 0.92 }), lick: FIRE({ l: [0.30, 0.62], s: [0.55, 1.05], g: 1.6, d: 2.6, wide: 0.55, b: 0.03, soot: 0.5 }), veil: puff('wisp', { c: ['#4a443f'], l: [0.7, 1.4], s: [0.28, 1.15], x: 0.26, g: 1.3, d: 2.2, f: 0.6, sp: 0.1 }), pull: thread({ c: ['#ffb060', '#ff8434'], e: ['#ffe0b0'], hot: 2.4, eh: 2.4, l: [0.24, 0.42], s: [0.0074, 0.0039], sr: 0.6, x: 0.068, h: 0.8 }), rise: dot({ c: ['#ffb768', '#ff8a34'], e: ['#ff2c08'], hot: 6, eh: 2, l: [0.9, 2.0], s: [0.020, 0.008], sr: 0.6, g: 0.7, d: 0.8, w: [0.16, 0.6], h: 0.4, f: 0.5 }) },
    { lit: '#ffcf8a', ring: '#e8bc6a',
      spark: chunk({ c: ['#75604a', '#5b4a39', '#8d765a', '#4a3c2f'], l: [1.0, 2.0], s: [0.014, 0.062], x: 0.8, y: 0.65, g: -9.8, d: 0.12, b: 0.28, sp: 2.4 }), ember: chunk({ c: ['#a58b68', '#8a7152'], l: [0.7, 1.5], s: [0.005, 0.014], g: -9.8, d: 0.5, b: 0.3, sp: 5 }),
      body: puff('burst', { c: ['#a98e6a', '#94795a'], l: [0.35, 0.75], s: [0.13, 0.52], x: 0.55, g: -0.2, d: 4.6, f: 0.6, sp: 0.06 }), mass: puff('burst', { c: ['#a98e6a', '#94795a'], l: [0.7, 1.3], s: [0.22, 0.92], x: 0.70, g: -0.2, d: 3.6, f: 0.5, sp: 0.06, b: 0.04 }), veil: puff('wisp', { c: ['#b39c7a'], l: [1.1, 2.2], s: [0.35, 1.5], x: 0.42, g: 0.04, d: 2.2, f: 0.5, sp: 0.06 }), pull: chunk({ c: ['#9a8464', '#76624a'], l: [0.24, 0.40], s: [0.006, 0.020], sp: 3, h: 0.9 }), rise: chunk({ c: ['#8d765a', '#66543f', '#a58b68'], l: [1.2, 2.3], s: [0.006, 0.026], g: 0.30, d: 1.0, w: [0.05, 0.4], sp: 0.8, h: 0.7 }) },
    { lit: '#d8fff2', ring: '#a8f4d8',
      spark: thread({ c: ['#eefff8', '#b4e4d0'], hot: 1.15, l: [0.20, 0.48], s: [0.0065, 0.002], sr: 0.6, x: 0.17, d: 1.9, w: [0.24, 0.9], h: 0 }), ember: leaf({ k: F.BLADE, c: ['#8aa06a', '#b7b98a', '#6f8650'], l: [0.9, 1.8], s: [0.040, 0.016], x: 0.4, g: -1.2, d: 1.6, w: [0.3, 0.8], sp: 2.5, f: 0.05, b: 0.02 }),
      body: puff('wisp', { c: ['#dcece6'], l: [0.30, 0.65], s: [0.18, 0.85], x: 0.085, d: 3.4, f: 0.7, sp: 0.7 }), mass: puff('wisp', { c: ['#dcece6'], l: [0.45, 0.95], s: [0.35, 1.7], x: 0.14, d: 2.8, f: 0.7, sp: 0.8 }), veil: puff('wisp', { c: ['#d4ebe2'], l: [0.7, 1.3], s: [0.4, 1.5], x: 0.10, d: 2.0, f: 0.6, sp: 0.4 }), pull: thread({ c: ['#d6f6ea', '#9fdcc4'], hot: 0.9, l: [0.24, 0.44], s: [0.0068, 0.0026], sr: 0.6, x: 0.120, h: 0.8 }), rise: thread({ c: ['#e2fbf1', '#aee4cf'], hot: 0.8, l: [0.6, 1.1], s: [0.005, 0.002], x: 0.20, g: 0.5, d: 0.6, w: [0.25, 0.8], h: 0.1 }) },
    { lit: '#bfe4ff', ring: '#8cd0ff',
      spark: dot({ k: D.DROP, c: ['#eaf6ff', '#d3eafa'], l: [0.45, 1.05], s: [0.017, 0.014], sr: 0.75, x: 0.0045, g: -9.8, d: 0.35, h: 0.9 }), ember: thread({ c: ['#f2faff', '#c4e2f7'], hot: 1.15, l: [0.22, 0.60], s: [0.010, 0.003], sr: 0.6, x: 0.030, g: -9.8, d: 0.7, h: 0.3 }),
      body: puff('wisp', { c: ['#e2f0fa'], l: [0.28, 0.60], s: [0.14, 0.62], x: 0.20, g: -2.5, d: 4.0, f: 0.7, b: 0.10 }), mass: puff('wisp', { c: ['#e4f1fa', '#d6e8f5'], l: [0.45, 0.9], s: [0.24, 1.10], x: 0.20, g: -2.8, d: 3.2, f: 0.7, b: 0.08 }), veil: puff('wisp', { c: ['#dcebf6'], l: [0.8, 1.6], s: [0.3, 1.3], x: 0.18, g: -0.1, d: 2.4, f: 0.6, sp: 0.06 }), pull: dot({ k: D.DROP, c: ['#d8eefc'], l: [0.24, 0.40], s: [0.020, 0.012], sr: 0.5, x: 0.012, h: 0.9 }), rise: dot({ k: D.DROP, c: ['#e0f1fd'], l: [1.0, 1.9], s: [0.016, 0.013], sr: 0.7, g: 0.35, d: 0.8, w: [0.05, 0.5], h: 0.7 }) }
  ];

  /* ---- the ball is hit ---- o: x y z, d (unit direction), sp m/s, cls, type, sup, mine, k (how big players are drawn there), el, heat (the element and how much of it), surf */
  const FELT = leaf({ k: F.FIBRE, c: ['#dbe85e', '#c5d63f', '#eef3a6'], l: [0.5, 1.1], s: [0.030, 0.0035], x: 0.9, g: -1.6, d: 5, w: [0.05, 1], sp: 2, h: 0.5 }), FUZZ = puff('wisp', { c: ['#e6ec9a', '#f1f3d2'], l: [0.18, 0.36], s: [0.07, 0.30], x: 0.24, d: 5, f: 0.6, sp: 0.2 }), GLINT = {}, glint = (c, s, hot, T) => GLINT[c + s] || (GLINT[c + s] = dot({ k: D.GLINT, c: [c], hot, l: [T, T * 1.15], s: [s, s * 0.7], sr: 0.08 }));
  const FLASH = {}, flash = (c, s, hot, T = 0.09) => FLASH[c + s] || (FLASH[c + s] = dot({ c: [c], hot, l: [T, T * 1.2], s: [s, s * 0.6], sr: 0.1 })), RAY = [['#fff7e6', '#ffe6b8', '#ffb868'], ['#fff7e6', '#ffe6b8', '#ffb868'], ['#ffffff', '#e2fff4', '#a8e4cc'], ['#ffffff', '#e0f2ff', '#9ccbf0']].map(([a, b, c], i) => thread({ c: [a, b], e: [c], hot: i > 1 ? 2.6 : 5, l: [0.10, 0.24], s: [0.008, 0.003], sr: 0.6, x: 0.035, d: 3.4, g: -4, h: 0.2 })), TICK = thread({ c: ['#ffffff', '#e8eefc'], hot: 1.3, l: [0.07, 0.16], s: [0.006, 0.002], sr: 0.6, x: 0.03, d: 3.4, g: -4, h: 0.2 }), PATCH = {}, patch = (c, hot, T) => PATCH[c + T] || (PATCH[c + T] = dot({ k: D.PATCH, c: [c], hot, l: [T, T], s: [1, 1], sr: 0 }));
  const lay = (c, x, z, s, hot, T) => put(patch(c, hot, T), x, 0.022, z, 0, 0, 0, s);
  function hit(o) {
    if (P.q <= 0) return; if (o.sup) return burst(o); const { x, y, z, d, k } = o, me = o.mine ? 1 : 0.75, v = cl(o.sp / 32, 0.45, 1.25), poor = o.cls === 'poor', strong = !poor && (o.type === 'smash' || o.cls === 'perfect');
    put(FUZZ, x, y, z, d.x * 1.6, d.y * 1.6, d.z * 1.6, k * me * (strong ? 1.25 : 1)); out(FELT, (poor ? 2 : 6) * me, x, y, z, 1.3, 0.9, k); if (poor) return;
    if (strong) { put(glint('#ffffff', 0.40, 6, 0.08), x, y, z, 0, 0, 0, k * me); cone(TICK, 7 * me, x, y, z, d, 11 * v, 0.55, k); shock(x, y, z, 0.7 * k, 0.32, 0.2); }
  }
  // a super shot leaves the racket. The ground answers too: flames run out over it, stones jump, air turns round the player, water is thrown up in a crown
  function burst({ x, y, z, d, k, mine, el, surf, front }) {      // front: seen from in front in slow motion, so there is less of it between the camera and the player
    const me = front ? 0.6 : mine ? 1 : 0.8, e = E[el] || E[0]; put(flash(e.lit, 0.8, 1.4, 0.08), x, y, z, 0, 0, 0, k * me); put(glint('#ffffff', 1.0, 10, 0.10), x, y, z, 0, 0, 0, k * me); shock(x, y, z, 3.4 * k, 1.5, 0.42); P.flare(x, y + 0.2, z, e.lit, 3.2, 0.9); lay(e.lit, x, z, 5.5 * k, 0.55, 0.45);
    cone(RAY[el] || RAY[0], 12 * me, x, y, z, d, 17, 0.7, k); ball(e.spark, 26 * me, x, y, z, 7, 0.6, k); ball(e.mass, 5 * me, x, y - 0.35, z, 2.4, 0.3, k * 0.8); ball(e.ember, 22 * me, x, y, z, 4.5, 0.8, k); round(el, x, z, k, me); if (surf) ringOf(surf, x, z, Math.round(5 * me * P.q), 3.4, k);
  }
  // two super shots meet (only a picture): what the one element does to the other. fire and water: steam; wind and anything: it is whirled round; stone and fire: glowing rock
  const STEAM = puff('burst', { c: ['#eef3f8', '#dfe8f0'], l: [0.8, 1.7], s: [0.35, 1.9], x: 0.42, g: 1.5, d: 2.4, f: 0.6, sp: 0.08 }), SLAG = chunk({ c: ['#ffb060', '#ff7a30', '#6a4a34'], l: [0.9, 1.7], s: [0.012, 0.045], g: -9.8, d: 0.2, b: 0.3, sp: 3, hot: 3 });
  function clash(x, y, z, a, b, k = 1) {
    if (P.q <= 0) return; const A = E[a] || E[0], B = E[b] || E[0], w = a === 2 || b === 2, o = a === 2 ? B : A; shock(x, y, z, 5.2 * k, 2.0, 0.55); put(glint('#ffffff', 1.9, 14, 0.16), x, y, z, 0, 0, 0, k); P.flare(x, y + 0.2, z, A.lit, 3.4, 1.0); P.flare(x, y + 0.6, z, B.lit, 3.4, 1.1); lay(A.lit, x, z, 7 * k, 0.6, 0.6);
    round(a, x, z, k * 1.15, 1); ball(A.mass, 14, x, y, z, 8, 0.8, k * 1.1); ball(A.spark, 50, x, y, z, 12, 0.7, k * 1.1); ball(A.ember, 34, x, y, z, 7, 0.8, k);      // (what belongs to the hitter himself is in burst())
    if (a + b === 3 && a !== b && (a === 0 || b === 0)) { out(STEAM, 16, x, y, z, 5.5, 2.4, k); P.job(0.9, dt => { for (let i = n(dt * 26); i > 0; i--) { const q = rnd() * TAU; put(STEAM, x + Math.cos(q) * 0.7 * k, 0.15, z + Math.sin(q) * 0.7 * k, Math.cos(q) * 1.4, 1.8 + rnd() * 1.4, Math.sin(q) * 1.4, k); } }); }
    else if (a + b === 1) { ball(SLAG, 110, x, y + 0.2, z, 9, 0.9, k * 1.8); P.job(0.8, dt => { for (let i = n(dt * 40); i > 0; i--) put(B.body, x + gs() * 0.7 * k, 0.2, z + gs() * 0.7 * k, gs() * 0.8, 1.6 + rnd() * 1.6, gs() * 0.8, k); }); }
    if (w) P.job(1.1, (dt, t) => { for (let i = n(dt * 260 * (1 - t / 1.1)); i > 0; i--) { const q = rnd() * TAU, r = (0.6 + 2.2 * t + rnd() * 0.5) * k, c = Math.cos(q), s = Math.sin(q), v = 8 - t * 4, u = rnd(); put(u < 0.45 ? E[2].spark : u < 0.75 ? o.ember : u < 0.88 ? o.spark : o.body, x + c * r, 0.1 + rnd() * 2.4, z + s * r, -s * v, 0.8 + rnd() * 1.6, c * v, k); } });
  }
  // whoever played a super shot back: the element gets at his feet
  // something falls into the water that lies on the court (Aquarius): a small crown of drops
  function splash(x, z, v = 12) { if (P.q <= 0) return; const k = cl(v / 22, 0.45, 1.1); for (let i = n(9 * k), a0 = rnd() * TAU; i > 0; i--) { const a = a0 + i * 2.4, s = (0.7 + 0.9 * rnd()) * k; put(E[3].spark, x + Math.cos(a) * 0.06, 0.05, z + Math.sin(a) * 0.06, Math.cos(a) * s, 1.4 + 1.9 * rnd() * k, Math.sin(a) * s, 0.8); } }
  function hurt(surf, x, z, el, k) { if (P.q <= 0) return; const e = E[el] || E[0]; lay(e.lit, x, z, 3.6 * k, 0.6, 0.6); P.flare(x, 0.5, z, e.lit, 2.2, 0.7); shock(x, 0.15, z, 2.6 * k, 1.0, 0.40); round(el, x, z, 0.80 * k, 0.8); ringOf(surf, x, z, Math.round((el === 1 ? 12 : 7) * P.q), el === 1 ? 3.6 : 2.6, k); }
  // as long as the feet are slow it hangs on to them, no higher than the shins
  const acD = [0, 0]; function drag(i, x, z, dt, k, v, el) { if (P.q <= 0 || v <= 0.02) return; const e = E[el] || E[1]; acD[i] += dt * (el === 1 ? 16 : 40) * v * P.q; while (acD[i] >= 1) { acD[i]--; const a = rnd() * TAU, r = (0.25 + 0.45 * rnd()) * k, c = Math.cos(a), s = Math.sin(a); if (el === 2) put(e.spark, x + c * r, 0.05 + rnd() * 0.4, z + s * r, -s * 3.2, 0.2 + rnd() * 0.5, c * 3.2, 0.8 * k); else if (el === 3) put(rnd() < 0.7 ? e.spark : e.ember, x + c * r, 0.04, z + s * r, c * 1.1, 1.0 + rnd() * 1.3, s * 1.1, 0.8 * k); else put(rnd() < 0.6 ? e.ember : e.mass, x + c * r, 0.05, z + s * r, c * 0.7, 0.4 + rnd() * 0.9, s * 0.7, 0.6 * k); } }
  // the hand that was burnt: a few embers off the racket until the next stroke
  const acB = [0, 0]; function burn(i, R, dt, k, v) { if (P.q <= 0 || v <= 0) return; acB[i] += dt * 34 * v * P.q; while (acB[i] >= 1) { acB[i]--; put(rnd() < 0.75 ? E[0].ember : E[0].spark, R.x + gs() * 0.10 * k, R.y + gs() * 0.12 * k, R.z + gs() * 0.10 * k, gs() * 0.3, 0.3 + rnd() * 0.5, gs() * 0.3, 0.8 * k); } }
  function round(el, x, z, k, me) {
    const e = E[el] || E[0], at = (r, f) => { const a = rnd() * TAU, c = Math.cos(a), s = Math.sin(a); f(x + c * r, z + s * r, c, s); };
    if (el === 0) P.job(0.62, (dt, t) => { const q = 1 - t / 0.62; for (let i = n(dt * 95 * me * q); i > 0; i--) at((0.35 + 4.0 * t + 0.5 * rnd()) * k, (X, Z, c, s) => { put(e.lick, X, 0.0, Z, c * 0.9, 0.7 + rnd() * 1.1, s * 0.9, k * (0.55 + 0.8 * rnd())); if (rnd() < 0.3) put(e.veil, X, 0.3, Z, c * 0.6, 0.8, s * 0.6, k * 0.7); }); for (let i = n(dt * 170 * me * q); i > 0; i--) at((0.35 + 4.0 * t + 0.5 * rnd()) * k, (X, Z, c, s) => put(rnd() < 0.6 ? e.ember : e.spark, X, 0.08, Z, c * 1.8 + gs() * 0.5, 1.4 + rnd() * 3.0, s * 1.8 + gs() * 0.5, k)); });
    else if (el === 1) { for (let i = n(64 * me); i > 0; i--) at((0.4 + 1.9 * rnd()) * k, (X, Z, c, s) => { const v = 0.4 + 0.6 * rnd(); put(e.spark, X, 0.04, Z, c * 1.3 * v + gs() * 0.3, (1.8 + rnd() * 3.4) * v, s * 1.3 * v + gs() * 0.3, k * (0.9 + 2.0 * rnd() ** 3), -Math.hypot(X - x, Z - z) * 0.05); }); out(e.ember, 60 * me, x, 0.05, z, 3.6, 3.4, k, 0.8); for (let i = n(10 * me); i > 0; i--) at((0.5 + 1.2 * rnd()) * k, (X, Z, c, s) => put(e.mass, X, 0.12, Z, c * 3.2, 0.3 + rnd() * 0.7, s * 3.2, k * 1.15)); out(e.veil, 6 * me, x, 0.3, z, 2.2, 0.8, k, 0.6); }
    else if (el === 2) P.job(0.80, (dt, t) => { for (let i = n(dt * 190 * me * (1 - t / 0.8)); i > 0; i--) at((0.5 + 1.7 * rnd()) * k, (X, Z, c, s) => { const v = 7.0 - t * 4, y = 0.04 + rnd() * 1.9, u = rnd(); put(u < 0.80 ? e.spark : u < 0.93 ? e.ember : e.mass, X, y, Z, -s * v - c * 1.4, 0.5 + rnd() * 1.1, c * v - s * 1.4, k); }); });
    else { for (let i = n(110 * me); i > 0; i--) { const a = rnd() * TAU, r = (0.42 + 0.16 * rnd()) * k, v = 1.9 + rnd() * 1.7; put(rnd() < 0.72 ? e.spark : e.ember, x + Math.cos(a) * r, 0.04, z + Math.sin(a) * r, Math.cos(a) * v, 2.2 + rnd() * 3.4, Math.sin(a) * v, k * (0.7 + 0.7 * rnd())); } for (let i = n(9 * me); i > 0; i--) at(0.45 * k, (X, Z, c, s) => put(e.mass, X, 0.08, Z, c * 2.4, 1.6 + rnd() * 1.8, s * 2.4, k)); out(e.veil, 5 * me, x, 0.25, z, 1.8, 0.7, k, 0.5); }
  }

  /* ---- before the hit: it runs into the racket while the button is held ---- */
  const full = [0, 0], acP = [0, 0], HALO = E.map(e => dot({ c: [e.ring], hot: 1.25, l: [0.05, 0.06], s: [0.36, 0.32], sr: 0.1 })), PULL = thread({ c: ['#ffffff', '#dfe8fb'], hot: 1.1, l: [0.24, 0.42], s: [0.0055, 0.0025], sr: 0.6, x: 0.05, h: 0.8 }), MOTE = E.map(e => dot({ c: [e.lit, '#ffffff'], hot: 3.2, l: [0.30, 0.55], s: [0.013, 0.006], sr: 0.6, h: 0.85 }));
  function charge(i, R, c, sup, dt, k, id, el) {
    if (P.q <= 0) return; P.anchor(i, R.x, R.y, R.z); const e = E[el] || E[0]; if (c < 0) { full[i] = 0; return; } if (!sup) { acP[i] += dt * 46 * c * c * P.q; while (acP[i] >= 1) { acP[i]--; const a = rnd() * TAU, u = rnd() * 2 - 1, w = Math.sqrt(1 - u * u), r = (0.35 + 0.35 * rnd()) * k; put(PULL, Math.cos(a) * w * r, u * r, Math.sin(a) * w * r, 0, 0, 0, k * 0.8, 0, -1 - i); } if (c >= 1 && !full[i]) { full[i] = 1; put(glint('#ffffff', 0.55, 7, 0.12), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); } return; }
    acP[i] += dt * 150 * P.q; while (acP[i] >= 1) { acP[i]--; const a = rnd() * TAU, u = rnd() * 2 - 1, w = Math.sqrt(1 - u * u), r = (0.45 + 0.55 * rnd()) * k * 1.5; put(rnd() < 0.62 ? e.pull : MOTE[el] || MOTE[0], Math.cos(a) * w * r, u * r, Math.sin(a) * w * r, 0, 0, 0, k * (0.8 + 0.4 * c), 0, -1 - i); }
    if (c > 0.3) put(HALO[el] || HALO[0], 0, 0, 0, 0, 0, 0, k * (0.3 + 0.7 * c) * (0.94 + 0.12 * rnd()), 0, -11 - i); if (c >= 1 && !full[i]) { full[i] = 1; put(glint('#ffffff', 0.75, 9, 0.14), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); put(flash(e.lit, 1.1, 1.3, 0.16), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); cone(e.spark, 9, R.x, R.y, R.z, UP, 2.4, 1.1, 0.7); }
  }
  /* ---- a super shot is ready: it rises round the feet (the star map on the ground is in js/stage.js) ---- */
  const acA = [0, 0];
  function aura(i, x, z, vx, vz, m, dt, k, id, el) {
    if (P.q <= 0) return; const f = cl((m - 0.5) * 2), e = E[el] || E[0]; acA[i] += dt * (14 + 24 * f) * P.q; while (acA[i] >= 1) { acA[i]--; const a = rnd() * TAU, r = (0.40 + 0.95 * Math.sqrt(rnd())) * k, c = Math.cos(a), s = Math.sin(a); if (el === 2) put(e.rise, x + c * r, 0.05 + rnd() * 0.6, z + s * r, vx * 0.4 - s * 2.6, 0.3 + rnd() * 0.5, vz * 0.4 + c * 2.6, k); else put(e.rise, x + c * r, 0.03, z + s * r, vx * 0.3, 0.35 + rnd() * 0.8, vz * 0.3, k); }
  }
  // off the racket during a swing, after a run of perfect hits
  function glitter(a, b, vx, vy, vz, dt, k, lv) { if (P.q <= 0) return; for (let i = n(dt * (18 + 8 * lv)); i > 0; i--) { const t = rnd(), g = rnd() * dt; put(TICK, a.x + (b.x - a.x) * t - vx * g, a.y + (b.y - a.y) * t - vy * g, a.z + (b.z - a.z) * t - vz * g, vx * 0.14 + gs() * 0.4, vy * 0.14 + gs() * 0.4, vz * 0.14 + gs() * 0.4, k * 0.8, g); } }

  /* ---- the ball in the air: the trails of the collection ---- [how many a second, what, how far it is scattered (m/s), how much of the ball's speed it keeps] */
  const TRAIL = {
    frost: [[95, leaf({ k: F.FLAKE, c: ['#cfe6f7', '#e8f4fd'], e: ['#7fa6c8'], l: [0.6, 1.3], s: [0.024, 0.024], sr: 0.55, g: -1.1, d: 2.0, sp: 2.6, h: 0.5 }), 0.8, 0.05], [58, puff('wisp', { c: ['#d9ebf8'], l: [0.40, 0.80], s: [0.13, 0.40], far: 1.5, x: 0.13, d: 2, f: 0.7, sp: 0.1 }), 0.12, 0.05], [22, dot({ k: D.GLINT, c: ['#eaf6ff'], hot: 5, l: [0.10, 0.24], s: [0.20, 0.12], f: 1 }), 0.6, 0.03]],
    fire: [[105, FIRE({ l: [0.18, 0.36], s: [0.26, 0.50], g: 1.4, d: 2.2, soot: 0.35, wide: 0.75, b: 0.05 }), 0.25, 0.14], [90, thread({ c: ['#ffd9a0', '#ffa850'], e: ['#ff3a0c'], hot: 6, eh: 2.5, l: [0.25, 0.7], s: [0.008, 0.003], sr: 0.6, x: 0.04, g: 0.6, d: 1.8, w: [0.12, 1] }), 1.5, 0.12], [26, puff('wisp', { c: ['#4a443f'], l: [0.5, 1.0], s: [0.14, 0.50], far: 1.5, x: 0.13, g: 0.9, d: 2, f: 0.7 }), 0.15, 0.05]],
    sakura: [[84, leaf({ k: F.PETAL, c: ['#f3d3da', '#efc0cb', '#f8e6e9'], e: ['#f7b9c6'], l: [1.4, 2.6], s: [0.058, 0.047], sr: 0.35, x: 0.30, g: -2.0, d: 2.6, sp: 0.9, f: 0.10, b: 0.02, h: 0.8 }), 0.9, 0.07], [18, puff('wisp', { c: ['#f6dfe4'], l: [0.35, 0.7], s: [0.12, 0.36], far: 1.5, x: 0.07, d: 2, f: 0.7 }), 0.1, 0.05]],
    volt: [[95, thread({ k: 1, c: ['#eef3ff', '#b9ceff'], e: ['#7f9dff'], hot: 9, l: [0.05, 0.14], s: [0.012, 0.007], sr: 0.6, y: 0.4, h: 0.5 }), 0, 0], [100, thread({ c: ['#e6eeff', '#a9c2ff'], e: ['#5f7dff'], hot: 5, l: [0.10, 0.30], s: [0.007, 0.002], x: 0.03, d: 4 }), 3.6, 0.10], [40, dot({ c: ['#a9c2ff'], hot: 1.1, l: [0.10, 0.2], s: [0.20, 0.06] }), 0, 0]],
    toxic: [[74, puff('wisp', { c: ['#7d9a62', '#67885a'], e: ['#16300a'], eh: 0.45, l: [0.55, 1.05], s: [0.12, 0.42], far: 1.5, x: 0.26, g: 0.25, d: 2.2, w: [0.08, 0.6], f: 0.6, sp: 0.15 }), 0.25, 0.05], [40, dot({ k: D.DROP, c: ['#b7e070'], l: [0.4, 0.8], s: [0.016, 0.012], sr: 0.6, x: 0.006, g: -8, d: 0.6, h: 0.8 }), 0.9, 0.10]],
    rainbow: [[260, thread({ c: ['#ffffff'], hot: 1, l: [0.30, 0.50], s: [0.009, 0.005], sr: 0.3, x: 0.11, d: 1.4, h: 0 }), 0, 0.42]],
    star: [[260, dot({ c: ['#fff0cf', '#ffe0a0', '#e6e9ff'], hot: 6, l: [0.5, 1.4], s: [0.022, 0.010], sr: 0.7, g: -0.35, d: 2.2, w: [0.16, 0.5], f: 0.8, h: 0.3 }), 0.8, 0.06]]
  };
  // star dust: every few steps a star stays behind, and a line joins it to the one before: a figure in the sky
  const STAR = [dot({ k: D.GLINT, c: ['#fff6e2'], hot: 6, l: [0.9, 1.3], s: [0.19, 0.12], sr: 0.45, h: 0.4 }), dot({ c: ['#fff1d0'], hot: 6, l: [0.9, 1.3], s: [0.036, 0.024], h: 0.4 }), thread({ k: 2, c: ['#cfd8f4'], hot: 0.6, l: [0.8, 1.1], s: [0.0045, 0.003], sr: 0, y: 0, h: 0.35 })]; let st0 = null, stD = 0;
  const acT = [0, 0, 0], sp3 = [0, 0, 0]; let acC = 0;
  function spectrum(h) { const f = q => { const x = Math.abs(((h * 0.83 + q) % 1) * 6 - 3) - 1; return 0.30 + 1.3 * cl(x) ** 1.5; }; sp3[0] = f(0); sp3[1] = f(2 / 3); sp3[2] = f(1 / 3); return sp3; }
  // o: x y z, vx vy vz, sup, tr (a trail from the collection or null), el, h (the element of whoever hit it and how much of it)
  function fly(o, dt) {
    if (P.q <= 0 || !(dt > 0)) return; const { x, y, z, vx, vy, vz } = o, sp = Math.hypot(vx, vy, vz); P.see(x, y, z); if (sp < 4) return; const Dm = sp * dt;
    if (o.tr && TRAIL[o.tr]) { const ux = vx / sp, uy = vy / sp, uz = vz / sp, l = Math.hypot(ux, uz) || 1, ax = -uz / l, az = ux / l, nx = -uy * az, ny = uz * ax - ux * az, nz = uy * ax; TRAIL[o.tr].forEach(([r, q, w, keep], i) => { acT[i] += r * dt * P.q * (o.sup ? 0.5 : 1); while (acT[i] >= 1) { acT[i]--; const g = rnd() * dt, X = x - vx * g, Y = y - vy * g, Z = z - vz * g;
      if (o.tr === 'rainbow') { const a = rnd() * 2 - 1, s = 0.085 * a; put(q, X + ax * s, Y + Math.abs(ny) * 0.02 * a, Z + az * s, vx * keep, vy * keep, vz * keep, 1, g, 0, spectrum((a + 1) / 2)); }
      else if (o.tr === 'volt' && i === 0) { const a = rnd() * TAU, L = 0.18 + 0.5 * rnd(), c = Math.cos(a) * 0.7, s = Math.sin(a) * 0.7, b = rnd() < 0.6 ? 1 : 0.35; put(q, X - ux * 0.05, Y - uy * 0.05, Z - uz * 0.05, (-ux * b + (ax * c + nx * s) * (1.1 - b)) * L, (-uy * b + Math.abs(ny) * s * (1.1 - b)) * L, (-uz * b + (az * c + nz * s) * (1.1 - b)) * L, 1, g); }
      else put(q, X + gs() * 0.02, Y + gs() * 0.02, Z + gs() * 0.02, vx * keep + gs() * w * 0.5, vy * keep + gs() * w * 0.5, vz * keep + gs() * w * 0.5, 1, g); } }); }
    if (o.tr === 'star') { stD += Dm; if (stD > 0.62) { stD = 0; const q = { x: x + gs() * 0.13, y: y + gs() * 0.13, z: z + gs() * 0.13 }; put(STAR[0], q.x, q.y, q.z); put(STAR[1], q.x, q.y, q.z); if (st0 && Math.hypot(q.x - st0.x, q.y - st0.y, q.z - st0.z) < 1.7) put(STAR[2], st0.x, st0.y, st0.z, q.x - st0.x, q.y - st0.y, q.z - st0.z); st0 = q; } }
    if (!o.sup) return; const e = E[o.el] || E[0]; acC += Dm * 4 * P.q;      // what comes loose on the way (the tail itself is a ribbon in js/elem.js)
    while (acC >= 1) { acC--; const g = rnd() * dt, X = x - vx * g, Y = y - vy * g, Z = z - vz * g; put(rnd() < 0.55 ? e.ember : e.spark, X, Y, Z, vx * 0.12 + gs() * 0.7, vy * 0.12 + gs() * 0.7, vz * 0.12 + gs() * 0.7, 0.9, g); }
  }

  /* ---- on the court ---- */
  function bounce(surf, x, z, vx, vz, sp, sup, id, el, h) {
    if (P.q <= 0) return; const v = Math.hypot(vx, vz) || 1, dx = vx / v, dz = vz / v, a = cl(sp / 20, 0.3, 1.3); kick(surf, x, z, dx, dz, 1.4 + 2.2 * a, 1 + 2.4 * a * (sup ? 1.6 : 1), 0.75 + 0.3 * a); const e = E[el] || E[0];
    if (!sup) return;
    put(flash(e.lit, 0.9, 1.5, 0.10), x, 0.2, z); lay(e.lit, x, z, 5, 0.6, 0.5); shock(x, 0.15, z, 3.0, 1.2, 0.40); P.flare(x, 0.4, z, e.lit, 3.2, 0.9); cone(e.spark, 30, x, 0.06, z, UP, 7, 0.7, 1.1); cone(e.mass, 5, x, 0.1, z, UP, 3.0, 1.0, 1.0); ball(e.ember, 18, x, 0.2, z, 4, 2.4); ringOf(surf, x, z, Math.round(6 * P.q), 3.4, 1); round(el, x, z, 0.85, 0.75);
  }
  // paint from a can: a little mist where it hits the ground, and single drops
  const MIST = {};
  function mist(x, z, col, k = 1) {
    if (P.q <= 0) return; const s = MIST[col] || (MIST[col] = [puff('wisp', { c: [col], l: [0.3, 0.7], s: [0.22, 1.1], x: 0.16, g: 0.2, d: 3.6, f: 0.6, sp: 0.15 }), thread({ c: [col], hot: 0.8, l: [0.18, 0.4], s: [0.008, 0.004], x: 0.02, g: -5, d: 1.6 })]);
    for (let i = n(2.2 * k); i > 0; i--) put(s[0], x + gs() * 0.2, 0.12 + rnd() * 0.2, z + gs() * 0.2, gs() * 0.8, 0.3 + rnd() * 0.6, gs() * 0.8); for (let i = n(9 * k); i > 0; i--) put(s[1], x, 0.15, z, gs() * 1.6, 0.6 + rnd() * 1.6, gs() * 1.6);
  }
  // a ball on a line: white dust, thrown on the way the ball goes
  const CHALK = [puff('burst', { c: ['#efeee8', '#e2e1da'], l: [0.30, 0.65], s: [0.08, 0.40], x: 0.55, d: 5.2, g: -0.8, f: 0.7, b: 0.08 }), puff('wisp', { c: ['#efeee9'], l: [0.6, 1.3], s: [0.16, 0.80], far: 1, x: 0.26, d: 3.0, g: 0.05, f: 0.7 }), chunk({ c: ['#f4f3ee', '#dcdbd4'], l: [0.6, 1.3], s: [0.004, 0.014], g: -9.8, d: 0.7, b: 0.3, sp: 5 }), thread({ c: ['#f4f4f0'], hot: 0.9, l: [0.16, 0.36], s: [0.007, 0.003], sr: 0.6, x: 0.03, g: -6, d: 2.4, h: 0.1 })];
  function chalk(x, z, vx, vz) {
    if (P.q <= 0) return; const v = Math.hypot(vx, vz) || 1, dx = vx / v, dz = vz / v, a = Math.min(1.4, v / 16), go = (q, m, sp, up, wide, k = 1) => { for (let i = n(m); i > 0; i--) { const f = 0.15 + 0.85 * rnd(), s = gs() * wide; put(q, x + dx * f * 0.1, 0.03, z + dz * f * 0.1, (dx * f - dz * s) * sp * a, (0.25 + rnd()) * up * f, (dz * f + dx * s) * sp * a, k); } };
    go(CHALK[0], 9, 8, 1.7, 0.16); go(CHALK[1], 4, 3.4, 0.7, 0.2); go(CHALK[2], 34, 7, 2.4, 0.3); go(CHALK[3], 16, 11, 2.6, 0.24);
  }
  // a foot or a body scraping along; (dx, dz): which way, unit
  function skid(surf, x, z, dx, dz, m, sp = 3) { if (P.q <= 0) return; const g = gr(surf), q = many(surf); for (let i = n(m * 0.9 * (surf === 'grass' ? 0.4 : surf === 'clay' ? 1 : 0.5)); i > 0; i--) { const v = sp * (0.3 + rnd()), s = gs() * 0.5; put(g.bits, x + gs() * 0.08, 0.03, z + gs() * 0.08, dx * v - dz * s, 0.4 + rnd() * 1.7, dz * v + dx * s); } for (let i = n(m * 0.22 * q); i > 0; i--) { const v = sp * rnd() * 0.7; put(rnd() < 0.55 ? g.clod : g.haze, x + gs() * 0.07, 0.06, z + gs() * 0.07, dx * v, 0.25 + rnd() * 0.5, dz * v, 0.95); } if (surf === 'clay' && rnd() < m * 0.05 * P.q) put(g.roll, x, 0.01, z, dx * sp * 0.4, 0, dz * sp * 0.4, 0.8); }
  function land(surf, x, z, k = 1) { if (P.q <= 0) return; put(gr(surf).roll, x, 0.01, z, 0, 0, 0, 1.3 * k); ringOf(surf, x, z, Math.round(6 * P.q), 2.2, k); }
  function net(x, y, z) { if (P.q <= 0) return; put(FUZZ, x, y, z, 0, 0.1, 0, 1.1); out(FELT, 8, x, y, z, 1.0, 0.7); }
  // a racket is broken: splinters of its frame, loose strings, what it knocks out of the ground
  const SPL = {}, STRING = leaf({ k: F.FIBRE, c: ['#d5dade'], l: [1.6, 2.6], s: [0.15, 0.0028], sr: 0.5, x: 0.7, g: -8, d: 1.8, b: 0.03, sp: 1.4, f: 0.02 }), GRIT = chunk({ c: ['#1a1c1f', '#2c3035', '#43484e'], l: [0.8, 1.8], s: [0.004, 0.012], g: -9.8, d: 0.4, b: 0.35, sp: 6 });
  function wreck(x, y, z, col, all, surf = 'hard') {
    if (P.q <= 0) return; const s = SPL[col] || (SPL[col] = chunk({ c: [col, '#17191c', '#26292d', col], l: [1.8, 3.2], s: [0.022, 0.095], x: 0.16, y: 0.10, g: -9.8, d: 0.25, b: 0.34, sp: 3.4 })), m = all ? 1 : 0.4;
    out(s, 26 * m, x, y, z, 2.8, 4.2, 1, 0.12); out(GRIT, 50 * m, x, y, z, 3.4, 3.8, 1, 0.1); out(STRING, 9 * m, x, y + 0.05, z, 1.8, 2.8, 1, 0.1); ringOf(surf, x, z, all ? 5 : 3, 2.0, 0.9); put(puff('burst', { c: ['#8d939b'], l: [0.4, 0.7], s: [0.16, 0.6], x: 0.35, d: 4, f: 0.5 }), x, 0.12, z, 0, 0.5, 0);
  }

  /* ---- the big moments ---- the machines beside the court throw cold sparks: thin, white gold, thousands of them */
  const COLD = { me: ['#fff4dc', '#ffe0a6', '#ff9c42'], op: ['#ffffff', '#ffdcc8', '#e07a58'], frost: ['#ffffff', '#cfe8ff', '#6fa8ff'], fire: ['#fff0c8', '#ffb45a', '#ff4a14'], sakura: ['#fff4f5', '#ffd0d8', '#f07a90'], volt: ['#ffffff', '#c4d6ff', '#6a8cff'], toxic: ['#fbffe6', '#d6f09a', '#7fae3a'], rainbow: ['#ffffff', '#ffe9c4', '#ff9ab0'], star: ['#fff6e0', '#ffe3a4', '#c9a0ff'] }, CS = {};
  const cold = id => CS[id] || (CS[id] = (([a, b, c]) => ({ a, b, c, jet: thread({ c: [a, b], e: [c], hot: 7, eh: 3, l: [0.55, 1.05], s: [0.013, 0.006], x: 0.075, g: -9.8, d: 0.95, w: [0.05, 1], b: 0.36, h: 0.35, f: 0.35 }), pop: dot({ c: [a], e: [c], hot: 6, eh: 2, l: [0.10, 0.3], s: [0.024, 0.008], g: -4, d: 2 }), core: dot({ c: [b], hot: 2.2, l: [0.05, 0.06], s: [0.30, 0.26], sr: 0.2 }), smoke: puff('wisp', { c: ['#aab2bf'], l: [1.0, 1.9], s: [0.35, 1.5], x: 0.10, g: 0.5, d: 1.6, f: 0.6, sp: 0.06 }) }))(COLD[id] || COLD.me));
  function fountain(x, z, T, id, k = 1, wait = 0, m = 1) {
    const s = cold(id); let a = 0, b = 0;
    P.job(T, (dt, t) => { const u = Math.min(1, t * 6) * Math.min(1, (T - t) * 3); a += dt * 330 * m * u * P.q; while (a >= 1) { a--; const g = rnd() * dt, w = gs() * 0.55, q = gs() * 0.55, v = (5.6 + 3.4 * rnd() ** 0.7) * k; put(s.jet, x + gs() * 0.015, 0.28, z + gs() * 0.015, w * k, v, q * k, 1, g); } b += dt * 46 * u * P.q; while (b >= 1) { b--; put(s.pop, x + gs() * 0.35 * k, 0.6 + rnd() * 2.9 * k, z + gs() * 0.35 * k, gs() * 0.8, gs() * 0.6, gs() * 0.8); } if (u > 0.1) { lay(s.b, x, z, 2.3 * k, 0.34 * u, 0.05); put(s.core, x, 0.30, z, 0, 0, 0, 0.8 * u); if (rnd() < dt * 5 * P.q) put(s.smoke, x + gs() * 0.1, 1.0 + rnd(), z + gs() * 0.1, 0, 0.8, 0, k); } }, wait);
  }
  function rocket(x, y, z, id, wait = 0, k = 1, bang = null) {      // up from behind the stand: a flower that hangs, or a willow that runs down; by day it is smoke
    const s = cold(id), T = 0.75, y0 = y * 0.35, willow = rnd() < 0.42, q = willow ? thread({ c: ['#fff0cc', '#ffd994'], e: ['#ff9a3a'], hot: 6, eh: 2, l: [2.0, 3.0], s: [0.042, 0.020], x: 0.55, g: -2.9, d: 1.35, h: 0.45, f: 0.55 }) : thread({ c: [s.a, s.b], e: [s.c], hot: 7, eh: 3, l: [1.3, 2.1], s: [0.044, 0.020], x: 0.30, g: -2.3, d: 1.75, h: 0.4, f: 0.3 }), tail = thread({ c: ['#ffe2b0'], e: ['#ff8a34'], hot: 5, l: [0.25, 0.6], s: [0.040, 0.012], x: 0.10, g: -3, d: 1 }), tw = dot({ c: [s.a], hot: 9, l: [0.4, 1.1], s: [0.12, 0.05], g: -1.2, d: 0.6, f: 0.95 }); let done = false;
    P.job(T + 0.1, (dt, t) => { const u = Math.min(1, t / T), h = y0 + (y - y0) * (1 - (1 - u) * (1 - u)); if (u < 1) { if (dark) for (let i = n(dt * 90); i > 0; i--) put(tail, x + gs() * 0.05, h, z, gs() * 0.5, -2 - rnd() * 2, gs() * 0.5); return; } if (done) return; done = true; if (bang) bang();
      if (!dark) { const A = ['#f2f4f8', '#c9d3e2', '#7f9cc8', '#2f4f86', '#e6d2ae'], c = pick(A), p = puff('burst', { c: [c, c, pick(A)], l: [1.7, 2.9], s: [1.0, 4.6], x: 0.85, g: -0.3, d: 2.4, f: 0.5, sp: 0.02 }); for (let i = n(20); i > 0; i--) { const a = rnd() * TAU, e = rnd() * 2 - 1, w = Math.sqrt(1 - e * e), v = 10 * k * (0.45 + 0.55 * rnd()); put(p, x, y, z, Math.cos(a) * w * v, e * v, Math.sin(a) * w * v * 0.5, k); } return; }
      put(dot({ c: [s.b], hot: 1.3, l: [0.22, 0.25], s: [9, 5], sr: 0 }), x, y, z, 0, 0, 0, k); for (let i = n(willow ? 120 : 150); i > 0; i--) { const a = rnd() * TAU, e = rnd() * 2 - 1, w = Math.sqrt(1 - e * e), v = (willow ? 11 : 14.5) * k * (0.86 + 0.18 * rnd()); put(q, x, y, z, Math.cos(a) * w * v, e * v, Math.sin(a) * w * v * 0.7, k); }
      for (let i = n(34); i > 0; i--) { const a = rnd() * TAU, r = (2.6 + rnd() * 4.2) * k; put(tw, x + Math.cos(a) * r, y + Math.sin(a) * r - 1.0, z, 0, -0.3, 0, k, -0.6 - rnd() * 0.8); } const sm = puff('wisp', { c: ['#5d6779'], l: [2.2, 3.6], s: [2.5, 9], x: 0.14, d: 1, f: 0.6 }); for (let i = n(4); i > 0; i--) put(sm, x + gs() * 1.5 * k, y + gs() * 1.5 * k, z, 0, -0.2, 0, k, -0.15); }, wait);
  }
  // paper: small slips that turn while they fall, and stay on the court
  const PAPERS = leaf({ k: F.PAPER, c: ['#f7f8fa', '#eef1f6', '#dfe6f0', '#e9d8b4', '#a9c0e2', '#24406f'], l: [6, 9.5], s: [0.056, 0.024], sr: 0.25, x: 0.22, g: -3.0, d: 2.3, sp: 1.5, f: 0.17, b: 0.01, h: 0.9 }), BLOW = puff('burst', { c: ['#d5dbe4'], l: [0.5, 0.9], s: [0.3, 1.3], x: 0.5, d: 3, f: 0.5 });
  function cannon(x, z, dx, dz, m, wait = 0) { P.job(0.12, (dt, t) => { for (let i = n(m * 1.8 * dt / 0.12); i > 0; i--) { const v = 9 + rnd() * 13, s = gs() * 2.6; put(PAPERS, x, 0.6, z, dx * v * 0.8 - dz * s, 9 + rnd() * 12, dz * v * 0.8 + dx * s); } if (t < 0.03) { cone(BLOW, 4, x, 0.7, z, { x: dx * 0.6, y: 0.8, z: dz * 0.6 }, 6, 0.3); lay('#ffe9c4', x, z, 2.5, 0.5, 0.1); } }, wait); }
  function rain(x, z, w, m, wait = 0) { for (let i = n(m * 1.6); i > 0; i--) put(PAPERS, x + (rnd() - 0.5) * w, 3 + rnd() * 5, z + (rnd() - 0.5) * w, 0, -0.8, 0, 1, -wait - rnd() * 1.8); }
  let acS = 0; const SHINE = dot({ k: D.GLINT, c: ['#fff6e2', '#ffeec6'], hot: 7, l: [0.4, 0.9], s: [0.22, 0.14], sr: 0.5, f: 1 });
  function shine(x, y, z, r, dt, m = 9) { acS += dt * m * P.q; while (acS >= 1) { acS--; const a = rnd() * TAU; put(SHINE, x + Math.cos(a) * r * rnd(), y + (rnd() - 0.5) * r * 1.8, z + Math.sin(a) * r * rnd(), 0, 0.05, 0); } }

  /* ---- what is in the air of each venue ---- c: a point in front of the camera; w: wind. Fine dust in the light of the lamps, seeds and midges over the grass */
  const mote = (c, hot, s, l = [4, 7]) => dot({ c, hot, l, s: [s, s * 0.8], sr: 0.6, d: 0.05, w: [0.25, 0.10], h: 0.4 }), SEED = leaf({ k: F.BLADE, c: ['#cfc99c', '#b9b888'], l: [6, 9], s: [0.034, 0.012], g: -0.35, d: 0.9, sp: 0.5, f: 0.3, x: 0.3, h: 0.7 });
  const AIR = { hard: { day: [[5, mote(['#ffffff'], 0.7, 0.018)]], night: [[14, mote(['#dfe9ff', '#ffffff'], 1.3, 0.014)]] }, clay: { day: [[9, mote(['#ffe6c8'], 0.8, 0.018)]], night: [[15, mote(['#ffdcb8', '#ffe9d4'], 1.3, 0.014)]] }, grass: { day: [[2.2, SEED], [5, mote(['#fffbe0'], 0.8, 0.018)]], night: [[13, mote(['#fff0d4', '#ffffff'], 1.3, 0.014)], [2, dot({ c: ['#fff3dc'], hot: 1.6, l: [3, 5], s: [0.022, 0.022], d: 0.2, w: [0.55, 0.9], h: 0.8 })]] } }, acV = [0, 0];
  function air(surf, night, c, w, dt) {
    P.U.uPl.value = !night ? 1 : surf === 'clay' ? 1.65 : 1.25; if (P.q <= 0 || !(dt > 0)) return; P.wind(w.x * 0.5, w.z * 0.5); const V = (AIR[surf] || AIR.hard)[night ? 'night' : 'day'];
    V.forEach(([r, q], i) => { acV[i] += r * dt * P.q; while (acV[i] >= 1) { acV[i]--; let x = c.x + (rnd() - 0.5) * 17; const y = 0.4 + rnd() * 5.5, z = c.z + (rnd() - 0.5) * 15; if (y < 3.6 && q.p === 'dot' && Math.abs(x) < 7 && Math.abs(z) < 14.5) x = (x < 0 ? -1 : 1) * (7 + rnd() * 5);      // (glowing dots stay off the court: nothing there may look like the ball)
      put(q, x, y, z, w.x * 0.15 + gs() * 0.08, (rnd() - 0.4) * 0.15, w.z * 0.4 + gs() * 0.12); } });
  }

  const X = { P, hit, clash, hurt, splash, burn, drag, charge, aura, glitter, fly, bounce, mist, chalk, skid, land, net, wreck, fountain, rocket, cannon, rain, shine, air, wave, shock, E, TRAIL, get big() { return big; }, set big(v) { big = v; }, get night() { return dark; }, set night(v) { dark = v; } }; return X;
}
