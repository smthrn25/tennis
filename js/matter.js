// The particles of the four elements (people only; the cats keep their own in js/fx.js). What flies is the thing itself:
// sparks, flames and embers; stone and dust; streaks of air; drops and spray. h, the momentum of whoever hits, decides how
// much of it there is: at first a hit is only a hit - a little felt, a breath of dust - and in the end everything burns.
const rnd = () => Math.random(), TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, UP = { x: 0, y: 1, z: 0 };

export function createMatter(P, dust) {
  const { K, sty, put, flat, cone, ball, out, n } = P;
  // spark: thrown out fast; ember: small, stays a while; body: the mass of it; veil: what hangs in the air afterwards; pull: drawn into the racket; rise: round the feet of whoever has a super shot ready
  const E = [
    { lit: '#ffb860', ring: '#ff8a30',
      spark: sty({ k: K.STREAK, c: ['#fff0b8', '#ffa838'], e: ['#ff3606'], hot: 5, l: [0.28, 0.75], s: [0.075, 0.014], g: -7, d: 2.2, st: 0.034, b: 1, m: 0.25 }),
      ember: sty({ k: K.GLOW, c: ['#ffd27a', '#ff8c24'], e: ['#ff2604'], hot: 5, l: [0.6, 1.6], s: [0.052, 0.010], sr: 0.6, g: 1.5, d: 1.5, sp: 1 }),
      body: sty({ k: K.SMOKE, c: ['#ffc050', '#ff7a14'], e: ['#c01e00'], hot: 1.7, m: 0.6, l: [0.20, 0.50], s: [0.28, 0.92], sr: 0.5, g: 3.4, d: 3.2, sp: 4 }),
      veil: sty({ k: K.SMOKE, c: ['#4a3a32'], hot: 0.22, l: [0.7, 1.4], s: [0.5, 1.8], sr: 0.4, g: 1.5, d: 2.4, m: 0.5, h: 0, sp: 1.1 }),
      pull: sty({ k: K.STREAK, c: ['#ffc060', '#ff8a28'], e: ['#fff0c0'], hot: 4, l: [0.2, 0.36], s: [0.045, 0.02], st: 0.03, m: 0.25 }),
      rise: sty({ k: K.GLOW, c: ['#ffc864', '#ff8420'], e: ['#ff2604'], hot: 5, l: [0.8, 1.7], s: [0.05, 0.010], sr: 0.6, g: 0.9, d: 0.8, sp: 1 }) },
    { lit: '#ffe2a8', ring: '#e8bc6a',
      spark: sty({ k: K.SHARD, c: ['#8a6a46', '#5a432b', '#b79666', '#3e2e1e'], l: [0.6, 1.25], s: [0.105, 0.09], sr: 0.75, g: -9.8, d: 0.45, st: -1, sp: 12, m: 1, h: 0.86, b: 1 }),
      ember: sty({ k: K.GLOW, c: ['#ffe6b0', '#e6a63c'], e: ['#8a4a08'], hot: 3.6, l: [0.5, 1.2], s: [0.045, 0.010], sr: 0.6, g: -3.2, d: 1.2, b: 1 }),
      body: sty({ k: K.SMOKE, c: ['#c29c6a', '#9c7850'], hot: 0.55, l: [0.5, 1.2], s: [0.30, 1.35], sr: 0.5, g: 0.2, d: 3.6, m: 0.75, h: 0.08, sp: 1 }),
      veil: sty({ k: K.SMOKE, c: ['#b8966a'], hot: 0.28, l: [0.9, 1.9], s: [0.6, 2.3], sr: 0.4, g: 0.1, d: 2.2, m: 0.5, h: 0, sp: 0.5 }),
      pull: sty({ k: K.STREAK, c: ['#ffdf9a', '#e0a840'], e: ['#fff4d8'], hot: 3.2, l: [0.2, 0.36], s: [0.045, 0.02], st: 0.026, m: 0.25 }),
      rise: sty({ k: K.SHARD, c: ['#9a7a52', '#6a5034', '#c8a572'], l: [1.0, 2.0], s: [0.062, 0.05], sr: 0.7, g: 0.35, d: 1.1, st: -1, sp: 4, m: 1, h: 0.8 }) },
    { lit: '#d6ffee', ring: '#a8f4d8',
      spark: sty({ k: K.STREAK, c: ['#f6fffb', '#b4f4da'], e: ['#4ac8a0'], hot: 2.6, l: [0.24, 0.60], s: [0.034, 0.010], g: 0, d: 3.4, st: 0.10, m: 0.25 }),
      ember: sty({ k: K.GLOW, c: ['#ecfff8'], hot: 1.8, l: [0.5, 1.1], s: [0.028, 0.010], g: 0.2, d: 1.4 }),
      body: sty({ k: K.SMOKE, c: ['#d8fff0'], hot: 0.34, l: [0.25, 0.60], s: [0.35, 1.55], sr: 0.4, g: 0.3, d: 3, m: 0.25, h: 0, sp: 7 }),
      veil: sty({ k: K.SMOKE, c: ['#c8f8e4'], hot: 0.16, l: [0.6, 1.2], s: [0.7, 2.2], sr: 0.4, g: 0.1, d: 2, m: 0.25, h: 0, sp: 4 }),
      pull: sty({ k: K.STREAK, c: ['#d8fff0', '#8fe8c8'], e: ['#ffffff'], hot: 2.8, l: [0.2, 0.36], s: [0.04, 0.02], st: 0.05, m: 0.25 }),
      rise: sty({ k: K.STREAK, c: ['#e8fff6', '#9cf0d0'], hot: 1.8, l: [0.5, 1.0], s: [0.026, 0.010], g: 0.6, d: 0.7, st: 0.12, m: 0.25 }) },
    { lit: '#cdefff', ring: '#8cd0ff',
      spark: sty({ k: K.GLOW, c: ['#f2fcff', '#a4daff'], hot: 1.8, l: [0.45, 1.0], s: [0.062, 0.034], sr: 0.7, g: -9.8, d: 0.5, m: 0.5, h: 0.7 }),
      ember: sty({ k: K.STREAK, c: ['#ffffff', '#bfe6ff'], hot: 2.2, l: [0.25, 0.60], s: [0.038, 0.014], g: -9.8, d: 0.9, st: 0.042, m: 0.5 }),
      body: sty({ k: K.SMOKE, c: ['#d6f0ff'], hot: 0.6, l: [0.35, 0.80], s: [0.24, 1.25], sr: 0.5, g: -0.6, d: 4, m: 0.5, h: 0.05, sp: 1.2 }),
      veil: sty({ k: K.SMOKE, c: ['#b4dcf4'], hot: 0.22, l: [0.7, 1.5], s: [0.5, 2.0], sr: 0.4, g: 0.05, d: 2.4, m: 0.25, h: 0, sp: 0.6 }),
      pull: sty({ k: K.STREAK, c: ['#c4ecff', '#5ab4ff'], e: ['#ffffff'], hot: 3, l: [0.2, 0.36], s: [0.045, 0.02], st: 0.028, m: 0.25 }),
      rise: sty({ k: K.GLOW, c: ['#e8f8ff', '#8ccfff'], hot: 1.8, l: [0.9, 1.7], s: [0.05, 0.03], sr: 0.6, g: 0.35, d: 0.8, m: 0.5, h: 0.5 }) }
  ];
  const FELT = sty({ k: K.GLOW, c: ['#e8ff5a', '#c8e83a'], l: [0.4, 0.9], s: [0.035, 0.025], g: -2.2, d: 5, m: 1, h: 0.4 }), PUFF = sty({ k: K.SMOKE, c: ['#f4f7ff'], hot: 0.4, l: [0.16, 0.34], s: [0.14, 0.6], sr: 0.4, d: 5, m: 0.25, h: 0, sp: 1.5 });
  const FL = {}, flash = (c, m, hot) => FL[c + m] || (FL[c + m] = sty({ k: K.GLOW, c: [c], hot, l: [0.09, 0.11], s: [m, m * 0.5], sr: 0.1 })), TW = {}, glint = (c, m) => TW[c + m] || (TW[c + m] = sty({ k: K.TWINKLE, c: [c], hot: 6, l: [0.12, 0.14], s: [m, m * 0.35], sr: 0.1 }));
  const ring = (x, y, z, d, T, a, b, c, hot, drift = 0) => flat(K.RING, x, y, z, d.x, d.y, d.z, T, a, b, c, hot, drift);

  // the ball is hit. el, h: which element and how much of it; w: 'poor' | 'good' | 'perfect' | 'smash'
  function hit({ x, y, z, d, k, mine, el, heat }, w, v) {
    const me = mine ? 1 : 0.7, e = E[el] || E[0], strong = w === 'perfect' || w === 'smash', h = w === 'poor' ? 0 : cl((heat - 0.14) / 0.86); put(PUFF, x, y, z, d.x * 1.5, d.y * 1.5, d.z * 1.5, k * me); out(FELT, (w === 'poor' ? 2 : 4) * me, x, y, z, 1.1, 0.8, k); if (w === 'poor') return;
    put(flash(e.lit, 0.55, 1.1), x, y, z, 0, 0, 0, k * me * (0.7 + 0.5 * h + (strong ? 0.35 : 0))); if (strong) put(glint('#ffffff', 0.9), x, y, z, 0, 0, 0, k * me * (0.8 + 0.5 * h));
    cone(e.spark, (strong ? 7 : 2) * me + 24 * h * me, x, y, z, d, (strong ? 11 : 8) * v, 0.5, k * (0.8 + 0.3 * h)); if (h > 0.12) { cone(e.body, 11 * h * me, x, y, z, d, 6.5 * v, 0.55, k * (0.6 + 0.5 * h)); cone(e.ember, 12 * h * me, x, y, z, d, 6 * v, 0.9, k); }
    if (P.big !== false && (strong || h > 0.6)) ring(x, y, z, d, 0.24, 0.2 * k, (1.1 + 0.8 * h) * k, e.ring, 0.7 + 0.8 * h, 2.5);
  }
  // a super shot leaves the racket. The ground answers too: flames run out over it, stones jump, air turns round the player, water is thrown up in a crown
  function burst({ x, y, z, d, k, mine, el, surf }) {
    const me = mine ? 1 : 0.8, e = E[el] || E[0]; put(flash(e.lit, 1.9, 1.5), x, y, z, 0, 0, 0, k * me); put(glint('#ffffff', 2.0), x, y, z, 0, 0, 0, k * me);
    ring(x, y, z, d, 0.30, 0.2 * k, 2.5 * k, e.ring, 2.4, 3.5); ring(x + d.x * 0.6, y + d.y * 0.6, z + d.z * 0.6, d, 0.28, 0.15 * k, 1.5 * k, e.ring, 2.2, 9); ring(x, 0.03, z, UP, 0.55, 0.4 * k, 5.2 * k, e.ring, 1.5);
    cone(e.spark, 46 * me, x, y, z, d, 14, 0.42, k * 1.1); cone(e.body, 20 * me, x, y, z, d, 10, 0.5, k); ball(e.ember, 26 * me, x, y, z, 4.2, 0.8, k); cone(e.veil, 6 * me, x, y, z, d, 5, 0.6, k); dust(surf, 7 * me, x, 0.08, z, 5, 0.5, k); round(el, x, z, k, me);
  }
  function round(el, x, z, k, me) {
    const e = E[el] || E[0];
    if (el === 0) P.job(0.62, (dt, t) => { for (let i = n(dt * 130 * me * (1 - t / 0.62)); i > 0; i--) { const a = rnd() * TAU, r = (0.35 + 4.2 * t + 0.4 * rnd()) * k; put(e.body, x + Math.cos(a) * r, 0.08, z + Math.sin(a) * r, Math.cos(a) * 1.2, 0.8 + rnd() * 1.4, Math.sin(a) * 1.2, k * (0.8 + 0.5 * rnd())); if (rnd() < 0.6) put(e.ember, x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r, Math.cos(a) * 1.5, 1.5 + rnd() * 2.6, Math.sin(a) * 1.5, k); } });
    else if (el === 1) { for (let i = n(34 * me); i > 0; i--) { const a = rnd() * TAU, r = (0.4 + 1.9 * rnd()) * k, v = 1 - r / (3 * k); put(e.spark, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, Math.cos(a) * 1.4 * v + (rnd() - 0.5), (2.2 + rnd() * 3.6) * (0.5 + v), Math.sin(a) * 1.4 * v + (rnd() - 0.5), k * (0.8 + 1.1 * rnd() * rnd()), -r * 0.05); } out(e.body, 18 * me, x, 0.12, z, 4.4, 0.9, k * 1.1); }
    else if (el === 2) P.job(0.75, (dt, t) => { for (let i = n(dt * 150 * me * (1 - t / 0.75)); i > 0; i--) { const a = rnd() * TAU, r = (0.5 + 1.8 * rnd()) * k, v = 6.5 - t * 3; put(rnd() < 0.72 ? e.spark : e.body, x + Math.cos(a) * r, 0.05 + rnd() * 1.9, z + Math.sin(a) * r, -Math.sin(a) * v - Math.cos(a) * 1.2, 0.6 + rnd() * 1.2, Math.cos(a) * v - Math.sin(a) * 1.2, k * (0.9 + 0.5 * rnd())); } });
    else { for (let i = n(64 * me); i > 0; i--) { const a = rnd() * TAU, r = (0.45 + 0.25 * rnd()) * k, v = 2.4 + rnd() * 1.5; put(rnd() < 0.7 ? e.spark : e.ember, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, Math.cos(a) * v, 3.0 + rnd() * 2.6, Math.sin(a) * v, k * (0.8 + 0.6 * rnd())); } out(e.body, 16 * me, x, 0.14, z, 3.4, 1.5, k); }
  }
  /* before the hit: it runs into the racket while the button is held */
  const full = [0, 0], acP = [0, 0], HALO = E.map(e => sty({ k: K.GLOW, c: [e.ring], hot: 1.4, l: [0.05, 0.06], s: [0.34, 0.28], sr: 0.1, m: 0.25 }));
  function charge(i, R, c, sup, dt, k, el) {
    P.anchor(i, R.x, R.y, R.z); const e = E[el] || E[0]; if (c < 0) { full[i] = 0; return; }
    acP[i] += dt * (sup ? 120 : 8 + 46 * c * c) * P.q; while (acP[i] >= 1) { acP[i]--; const a = rnd() * TAU, u = rnd() * 2 - 1, w = Math.sqrt(1 - u * u), r = (0.5 + 0.35 * rnd()) * k * (sup ? 1.5 : 1); put(e.pull, Math.cos(a) * w * r, u * r, Math.sin(a) * w * r, 0, 0, 0, k * (0.7 + 0.5 * c), 0, -1 - i); }
    if (c > 0.3) put(HALO[el] || HALO[0], 0, 0, 0, 0, 0, 0, k * (0.3 + 0.7 * c) * (0.92 + 0.16 * rnd()), 0, -11 - i);
    if (c >= 1 && !full[i]) { full[i] = 1; put(glint('#ffffff', 0.8), 0, 0, 0, 0, 0, 0, k, 0, -11 - i); }
  }
  /* a super shot is ready: it rises round the feet (the star map on the ground is in js/stage.js) */
  const acA = [0, 0];
  function aura(i, x, z, vx, vz, f, dt, k, el) {
    const e = E[el] || E[0]; acA[i] += dt * (12 + 20 * f) * P.q; while (acA[i] >= 1) { acA[i]--; const a = rnd() * TAU, r = (0.45 + 0.95 * Math.sqrt(rnd())) * k; if (el === 2) put(e.rise, x + Math.cos(a) * r, 0.05 + rnd() * 0.6, z + Math.sin(a) * r, vx * 0.4 - Math.sin(a) * 2.6, 0.3 + rnd() * 0.5, vz * 0.4 + Math.cos(a) * 2.6, k); else put(e.rise, x + Math.cos(a) * r, 0.04, z + Math.sin(a) * r, vx * 0.3, 0.45 + rnd() * 0.9, vz * 0.3, k); }
  }
  /* the ball in the air (its tail is a ribbon in js/elem.js): what comes loose on the way */
  let acC = 0;
  function fly({ x, y, z, vx, vy, vz, sup, el, h }, D, dt) {
    const e = E[el] || E[0], q = sup ? 1 : cl((h - 0.2) / 0.8), u = (a, b) => (rnd() - 0.5) * a + b; if (q <= 0) return; acC += D * (sup ? 6.5 : 2.6 * q * q) * P.q;
    while (acC >= 1) { acC--; const g = rnd() * dt, X = x - vx * g, Y = y - vy * g, Z = z - vz * g; put(rnd() < 0.5 ? e.ember : e.spark, X, Y, Z, u(2.4, vx * 0.12), u(2.4, vy * 0.12), u(2.4, vz * 0.12), sup ? 0.9 : 0.7, g); if (sup && rnd() < 0.35) put(e.veil, X, Y, Z, u(0.6, 0), u(0.6, 0.1), u(0.6, 0), 0.7, g); }
  }
  /* the ball comes down */
  function bounce(surf, x, z, vx, vz, v, sup, el, h) {
    const e = E[el] || E[0]; if (!sup) { const q = cl((h - 0.4) / 0.6); if (q > 0) { cone(e.spark, 10 * q, x, 0.05, z, UP, 3.4 * v, 0.8, 0.8); out(e.body, 4 * q, x, 0.07, z, 1.8, 0.4, 0.6); } return; }
    ring(x, 0.03, z, UP, 0.5, 0.3, 4.6, e.ring, 1.8); put(flash(e.lit, 1.9, 1.5), x, 0.25, z); cone(e.spark, 38, x, 0.06, z, UP, 7.5, 0.55, 1.15); out(e.body, 20, x, 0.1, z, 4.6, 1.2, 1.1); ball(e.ember, 18, x, 0.2, z, 3.4, 2.2); out(e.veil, 5, x, 0.2, z, 1.6, 0.6, 1.2); dust(surf, 7, x, 0.08, z, 4.2, 0.9, 1.1); round(el, x, z, 0.85, 0.7);
  }
  // off the racket during a swing, after a run of perfect hits
  function glitter(a, b, vx, vy, vz, dt, k, lv, el) { const e = E[el] || E[0]; for (let i = n(dt * (46 + 20 * lv)); i > 0; i--) { const t = rnd(), g = rnd() * dt; put(e.ember, a.x + (b.x - a.x) * t - vx * g, a.y + (b.y - a.y) * t - vy * g, a.z + (b.z - a.z) * t - vz * g, vx * 0.12 + (rnd() - 0.5) * 0.6, vy * 0.12 + (rnd() - 0.5) * 0.6, vz * 0.12 + (rnd() - 0.5) * 0.6, k, g); } }
  return { hit, burst, round, charge, aura, fly, bounce, glitter };
}
