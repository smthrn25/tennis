// The playful layer over the picture: small comic signs over the players' heads, stars, round puffs, letters that hop.
// All of it is drawn on the 2D canvas on top of the scene, so it costs next to nothing, and nothing here knows the
// rules of the game: the game says "this player is startled" or "write this", and that is all.
const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, es = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
// from 0 to 1, swinging past it a few times first
export const boing = (t, w = 19, z = 7) => t <= 0 ? 0 : 1 - Math.exp(-z * t) * Math.cos(w * t);
// a damped spring that is pulled toward `to`; kicks go into s.v
export function spring(s, to, dt, w = 26, z = 0.32) {
  for (let left = Math.min(dt, 0.1); left > 1e-5;) { const h = Math.min(left, 1 / 120); s.v += (w * w * (to - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; left -= h; } return s.x;
}

export function starPath(c, x, y, r, rot, n = 5, inner = 0.5) {
  c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath();
}
// filled shape with a thick dark rim, like a sticker
function sticker(c, fill, r, rim = '#1a2350') { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = rim; c.lineWidth = r * 0.42; c.stroke(); c.fillStyle = fill; c.fill(); }

/* ---- the signs. Each is drawn around 0,0 with radius r; t = seconds since it came ---- */
const SIGN = {
  note(c, r, t, q) {      // a hopping note
    const y = -Math.abs(Math.sin(t * 7)) * r * 0.35; c.translate(0, y); c.rotate(Math.sin(t * 7) * 0.16);
    c.beginPath(); c.ellipse(-r * 0.28, r * 0.6, r * 0.42, r * 0.31, -0.35, 0, TAU); c.moveTo(r * 0.02, r * 0.55); c.lineTo(r * 0.02, -r * 0.85); c.quadraticCurveTo(r * 0.3, -r * 0.45, r * 0.72, -r * 0.35); c.quadraticCurveTo(r * 0.62, -r * 0.05, r * 0.5, r * 0.1); c.quadraticCurveTo(r * 0.5, -r * 0.12, r * 0.24, -r * 0.2); c.lineTo(r * 0.24, r * 0.55); c.closePath(); sticker(c, q.col || '#ffd23a', r);
  },
  heart(c, r, t) {
    const k = 1 + 0.12 * Math.max(0, Math.sin(t * 11)); c.scale(k, k);
    c.beginPath(); c.moveTo(0, r * 0.82); c.bezierCurveTo(-r * 1.25, -r * 0.05, -r * 0.72, -r * 1.02, 0, -r * 0.42); c.bezierCurveTo(r * 0.72, -r * 1.02, r * 1.25, -r * 0.05, 0, r * 0.82); c.closePath(); sticker(c, '#ff5f86', r);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.34, r * 0.17, r * 0.11, -0.7, 0, TAU); c.fill();
  },
  star(c, r, t) { c.rotate(Math.sin(t * 5) * 0.25); starPath(c, 0, 0, r * 0.98, 0, 5, 0.52); sticker(c, '#ffd23a', r); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-r * 0.22, -r * 0.2, r * 0.13, 0, TAU); c.fill(); },
  bang(c, r, t) {      // startled
    c.rotate(Math.sin(t * 34) * 0.12 * Math.max(0, 1 - t * 2.2) + 0.12); c.beginPath(); c.moveTo(-r * 0.3, -r); c.lineTo(r * 0.3, -r); c.lineTo(r * 0.15, r * 0.25); c.lineTo(-r * 0.15, r * 0.25); c.closePath(); c.moveTo(r * 0.22, r * 0.72); c.arc(0, r * 0.72, r * 0.22, 0, TAU); sticker(c, '#ff5a4a', r * 0.9);
  },
  sweat(c, r, t) {      // one big drop that slides down, and a small one
    for (const [x, y0, k, d] of [[0, -0.35, 1, 0], [0.75, 0.1, 0.55, 0.12]]) { const u = Math.max(0, t - d), y = r * (y0 + 0.35 * es(u / 0.9)); c.save(); c.translate(x * r, y); c.scale(k, k);
      c.beginPath(); c.moveTo(0, -r * 0.85); c.quadraticCurveTo(r * 0.68, r * 0.08, r * 0.46, r * 0.42); c.arc(0, r * 0.36, r * 0.47, 0.13, Math.PI - 0.13); c.quadraticCurveTo(-r * 0.68, r * 0.08, 0, -r * 0.85); c.closePath(); sticker(c, '#7fd0ff', r); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-r * 0.17, r * 0.4, r * 0.1, r * 0.17, 0.3, 0, TAU); c.fill(); c.restore(); }
  },
  gloom(c, r, t) {      // a scribble over the head
    c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 3.2 + t * 2.4, q = r * (0.25 + 0.6 * (i / 60)) * (1 + 0.16 * Math.sin(i * 1.9 + Math.floor(t * 9) * 2.1)); c.lineTo(Math.cos(a) * q * 1.12, Math.sin(a) * q * 0.72); }
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * 0.42; c.stroke(); c.strokeStyle = '#4a4470'; c.lineWidth = r * 0.17; c.stroke();
  },
  anger(c, r, t) {
    const k = 1 + 0.14 * Math.sin(t * 16); c.scale(k, k); c.rotate(0.2); c.lineCap = c.lineJoin = 'round';
    for (const [col, w] of [['#fff', 0.52], ['#ff3b3b', 0.25]]) { c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), P = (x, y) => [(x * ca - y * sa) * r, (x * sa + y * ca) * r]; c.moveTo(...P(0.22, 0.85)); c.quadraticCurveTo(...P(0.24, 0.24), ...P(0.85, 0.22)); } c.stroke(); }
  },
  dots(c, r, t) {
    c.beginPath(); c.ellipse(0, 0, r * 1.25, r * 0.72, 0, 0, TAU); sticker(c, '#fff', r * 0.6); c.fillStyle = '#38406a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc((i - 1) * r * 0.55, -Math.max(0, Math.sin(t * 6 - i * 0.8)) * r * 0.22, r * 0.17, 0, TAU); c.fill(); }
  },
  zzz(c, r, t) {
    c.textAlign = 'center'; c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const u = (t * 0.55 + i / 3) % 1, k = Math.sin(Math.PI * Math.min(1, u * 1.15)); if (k <= 0) continue; c.globalAlpha = Math.min(1, k * 1.6); c.font = `italic 900 ${Math.round(r * (0.7 + u * 0.75))}px system-ui,sans-serif`; const x = r * (0.1 + u * 1.1 + 0.15 * Math.sin(u * 9)), y = r * (0.6 - u * 1.7); c.strokeStyle = '#1a2350'; c.lineWidth = r * 0.3; c.strokeText('Z', x, y); c.fillStyle = '#bfe0ff'; c.fillText('Z', x, y); } c.globalAlpha = 1;
  }
};
const LIFE = { note: 1.5, heart: 1.5, star: 1.4, bang: 0.85, sweat: 1.5, gloom: 1.9, anger: 1.5, dots: 1.8, zzz: 1e9 }, NOTES = ['#ffd23a', '#7fe08a', '#ff8ab0', '#7fd0ff'];

export function createToon() {
  const signs = [];
  // over the head of player i. d: starts this much later
  function sign(i, k, d = 0) { const had = signs.find(q => q.i === i && q.k === k); if (had && (k === 'zzz' || had.t < 0.5)) return; for (let n = signs.length - 1; n >= 0; n--) if (signs[n].i === i) signs.splice(n, 1); signs.push({ i, k, t: -d, col: NOTES[Math.floor(Math.random() * 4)], sd: Math.random() < 0.5 ? -1 : 1 }); }
  function drop(i, k) { for (let n = signs.length - 1; n >= 0; n--) if ((i == null || signs[n].i === i) && (!k || signs[n].k === k)) signs[n].end = signs[n].end ?? signs[n].t; }
  return {
    sign, drop, clear() { signs.length = 0; }, has: (i, k) => signs.some(q => q.i === i && (!k || q.k === k)),
    // at(i) → where the top of that player's head is on the screen { x, y, s } (s: pixels per metre there), or null
    draw(c, dt, at, W, H) {
      for (let n = signs.length - 1; n >= 0; n--) {
        const q = signs[n]; q.t += dt; if (q.t < 0) continue; const T = q.end != null ? q.end + 0.18 : LIFE[q.k]; if (q.t >= T) { signs.splice(n, 1); continue; }
        const p = at(q.i); if (!p) continue; const r = cl(p.s * 0.17, 9, 30), out = 1 - es((q.t - T + 0.18) / 0.18), k = boing(q.t) * out * (1 + 0.25 * Math.sin(Math.PI * (1 - out)));
        if (k <= 0.01) continue; const side = q.k === 'gloom' || q.k === 'dots' ? 0 : q.k === 'sweat' ? 0.85 * q.sd : 0.55 * q.sd;
        c.save(); c.translate(cl(p.x + side * r * 1.6, r * 1.5, W - r * 1.5), Math.max(r * 1.8, p.y - r * (q.k === 'sweat' ? 0.7 : 1.45))); c.scale(k * (2 - k * 0.5 - 0.5), k); SIGN[q.k](c, r, q.t, q); c.restore();
      }
    }
  };
}

/* ---- particles, called by the game's own particle list ---- */
// a round puff: swells up quickly, then shrinks away instead of fading
export function puff(c, x, y, r, u, col) { const k = Math.sin(Math.PI * Math.pow(cl(u, 0, 1), 0.45)); if (k <= 0) return; c.globalAlpha = 0.82; c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.8, r * k), 0, TAU); c.fill(); }
export function star(c, x, y, r, u, rot, col) { const k = Math.sin(Math.PI * Math.pow(cl(u, 0, 1), 0.4)); if (k <= 0) return; c.globalAlpha = 1; starPath(c, x, y, Math.max(1.5, r * k), rot, 5, 0.5); c.lineJoin = 'round'; c.strokeStyle = 'rgba(26,35,80,.75)'; c.lineWidth = Math.max(1, r * 0.35); c.stroke(); c.fillStyle = col; c.fill(); }
// where a ball is struck: a cartoon burst that jumps open and shuts again
export function burst(c, x, y, r, u, rot, col) {
  const k = u < 0.35 ? boing(u / 0.35 * 0.22, 15, 6) : 1 - es((u - 0.35) / 0.65); if (k <= 0.02) return; c.globalAlpha = 1; c.lineJoin = 'round';
  starPath(c, x, y, r * 1.25 * k, rot, 9, 0.62); c.fillStyle = col; c.fill(); starPath(c, x, y, r * 0.85 * k, rot + 0.17, 9, 0.62); c.fillStyle = '#fff'; c.fill();
}

/* ---- the banner: a soft pill that springs open, letters that drop in one by one and hop once more ---- */
function pill(c, x, y, w, h) { const r = h / 2; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function banner(c, m, W, H) {
  const t = Math.max(0, 2 - m.t), end = es((0.22 - m.t) / 0.22), fs = Math.round(Math.min(34, W * 0.044)), cy = H * 0.27, FONT = `italic 900 ${fs}px system-ui,sans-serif`;
  if (m._k !== m.a + fs) { c.font = FONT; m._k = m.a + fs; m._l = [...m.a].map(s => [s, c.measureText(s).width]); m._w = m._l.reduce((a, q) => a + q[1], 0); }
  const n = m._l.length, st = Math.min(0.035, 0.32 / n), open = boing(t, 21, 9) * (1 - end), bw = m._w + fs * 1.9, bh = fs * 1.55;
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.translate(W / 2, cy);
  c.save(); c.scale(Math.max(0, open), Math.max(0, open * (1 + 0.35 * (1 - Math.min(1, open))))); c.fillStyle = 'rgba(8,14,44,.35)'; pill(c, -bw / 2, -bh / 2 + 4, bw, bh); c.fill(); c.fillStyle = '#24389c'; pill(c, -bw / 2, -bh / 2, bw, bh); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.restore();
  let x = -m._w / 2; c.font = FONT;
  m._l.forEach(([s, w], i) => {
    const u = t - 0.07 - i * st, hop = Math.max(0, Math.sin(Math.PI * cl((t - 0.85 - i * 0.03) / 0.26, 0, 1))), fall = u < 0.16 ? 1 - (u / 0.16) ** 2 : 0, sq = u > 0.16 ? Math.exp(-11 * (u - 0.16)) * Math.cos(26 * (u - 0.16)) : -0.35 * es(u / 0.1);
    if (u > 0) { c.save(); c.translate(x + w / 2, -fall * fs * 1.5 - hop * fs * 0.3 + sq * fs * 0.12); c.scale((1 + 0.3 * sq) * (1 - end), (1 - 0.32 * sq + 0.12 * hop) * (1 - end)); c.globalAlpha = Math.min(1, u / 0.05); c.fillStyle = '#fff'; c.fillText(s, 0, fs * 0.04); c.restore(); } x += w;
  });
  if (m.b) {
    const f2 = Math.round(Math.min(17, W * 0.024)), k = boing(t - 0.2, 20, 9) * (1 - end); c.font = `800 ${f2}px system-ui,sans-serif`; const w2 = c.measureText(m.b).width + f2 * 2;
    if (k > 0.01) { c.translate(0, bh * 0.5 + f2 * 0.72); c.scale(k, k * (1 + 0.3 * (1 - Math.min(1, k)))); c.fillStyle = '#d8ef3a'; pill(c, -w2 / 2, -f2 * 0.85, w2, f2 * 1.7); c.fill(); c.fillStyle = '#16240a'; c.fillText(m.b, 0, f2 * 0.04); }
  }
  c.restore();
}

/* ---------- the figures ---------- */
// squash and stretch for a whole figure: a soft spring pushed by how the body moves up and down, so every landing presses it
// together and every take-off pulls it long, whatever it is doing. y: height of the hips (m); kick: a push from outside
// (+ long, - wide); keep: 0..1, how much of it may be seen (nothing while the racket meets the ball). > 0 is tall and thin
export function jelly(P, y, dt, kick = 0, keep = 1, gain = 1) {
  const J = P.jelly || (P.jelly = { x: 0, v: 0, y, vy: 0, k: 1 });
  if (!(dt > 0)) return J.q || 0; const h = Math.min(dt, 0.05);
  if (Math.abs(y - J.y) > 0.6) { J.y = y; J.vy = 0; }                 // (moved there, not jumped)
  const v = Math.max(-5, Math.min(5, (y - J.y) / h)), vy = J.vy + (v - J.vy) * Math.min(1, h * 38), d = vy - J.vy, mid = (vy + J.vy) / 2; J.y = y; J.vy = vy;
  if (d > 0) J.v += (mid < 0 ? -1.7 : 0.8) * d * gain; J.v += kick * gain;
  const to = Math.min(0.06, 0.028 * Math.max(0, Math.abs(vy) - 0.35)) * gain, n = Math.max(1, Math.ceil(h / 0.009)), e = h / n;
  for (let i = 0; i < n; i++) { J.v += ((to - J.x) * 620 - J.v * 13) * e; J.x += J.v * e; }
  J.x = Math.max(-0.19, Math.min(0.15, J.x)); J.k += (keep - J.k) * Math.min(1, h * 22); return J.q = J.x * J.k;
}
