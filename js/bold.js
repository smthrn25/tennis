// The words and gauges over the picture (human edition). The same court as the pages: its ground, white lines, yellow paint, a felt ball, everything upright.
// (The cat edition keeps the soft, bouncing one: js/toon.js.) Drawn on the 2D canvas on top of the scene; nothing here knows the rules of the game.
// T is always the tone of the court being played on (TONES in js/tones.js): o outside the lines, i inside, d darker, nv the ink on yellow and white.
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, es = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const outE = t => 1 - Math.pow(1 - cl(t), 4);
export const FACE = 'Duel,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif', BIG = 'Paint,' + FACE;
export const Y = '#e3f73c', HOT = '#ff4b33';

// the grain of the ground (img/court, clay, grass: neutral grey, laid over whatever colour is there) and the felt ball. k: which ground; both are there a moment after the first call
let gk = '', gi = null, gp = null, felt = null;
export function ground(k) { if (k === gk || typeof Image === 'undefined') return; gk = k; gi = gp = null; const i = new Image(); i.onload = () => { if (gk === k) gi = i; }; i.src = `img/${k === 'hard' ? 'court' : k}.webp`; if (!felt) { const b = new Image(); b.onload = () => { felt = b; }; b.src = 'img/ball.webp'; felt = 0; } }
export function grain(c, x, y, w, h) {
  if (!gi || w * h < 1500) return; if (!gp) { gp = c.createPattern(gi, 'repeat'); if (gp && gp.setTransform && typeof DOMMatrix !== 'undefined') gp.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0])); if (!gp) return; }
  const o = c.globalCompositeOperation; c.globalCompositeOperation = 'hard-light'; c.fillStyle = gp; c.fillRect(x, y, w, h); c.globalCompositeOperation = o;
}
// the ball: a = how far it has rolled (rad)
export function ball(c, x, y, r, a = 0, edge) {
  if (felt && r > 5) { c.save(); c.translate(x, y); if (edge) { c.fillStyle = edge; c.beginPath(); c.arc(0, 0, r * 1.22, 0, TAU); c.fill(); } c.rotate(a); c.drawImage(felt, -r, -r, r * 2, r * 2); c.restore(); return; }
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.arc(0, 0, r, 0, TAU); if (edge) { c.strokeStyle = edge; c.lineWidth = r * 0.5; c.stroke(); } c.fillStyle = Y; c.fill(); c.clip();
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, r * 0.2); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 1.36, 0, r, 0, TAU); c.stroke(); } c.restore();
}
// a cell of the court: colour inside a white line (n px), its outer edge is x, y, w, h
export function cell(c, x, y, w, h, fill, n = 3, line = '#fff') { if (w <= 0 || h <= 0) return; c.fillStyle = line; c.fillRect(x, y, w, h); if (w > n * 2 && h > n * 2) { c.fillStyle = fill; c.fillRect(x + n, y + n, w - n * 2, h - n * 2); grain(c, x + n, y + n, w - n * 2, h - n * 2); } }

// the call after a point: a ball runs across and leaves a white line, the line opens and the words stand in it; it shuts the same way.
// m = { a: line, b: small line, t: seconds left of 2 }, mine: is it good for the one who is looking
export function slab(c, m, W, H, T, mine) {
  const t = Math.max(0, 2 - m.t), end = cl((0.3 - m.t) / 0.3), cy = Math.max(H * 0.25, Math.min(120, H * 0.33));      // (clear of the score in the corner)
  if (m._k !== m.a + W) { m._k = m.a + W; m._f = Math.round(Math.min(46, W * 0.054)); for (;;) { c.font = `900 ${m._f}px ${BIG}`; m._w = c.measureText(m.a).width; if (m._w < W * 0.56 || m._f < 18) break; m._f -= 2; } }
  const fs = m._f, bw = Math.round(m._w + fs * 1.5), bh = Math.round(fs * 1.5), x0 = Math.round(W / 2 - bw / 2), run = outE(t / 0.24), open = outE((t - 0.11) / 0.2) * (1 - es(end / 0.55)), out = es((end - 0.45) / 0.55), n = 4, a = x0 + bw * out, b = x0 + bw * run, h = Math.max(n, bh * open);
  if (b - a < 1) return; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (m.b && open > 0.02) {      // the second line hangs under the first
    const f2 = Math.round(Math.min(16, W * 0.021)), k = outE((t - 0.24) / 0.2) * (1 - es(end / 0.4)), h2 = Math.round(f2 * 2.1); c.font = `900 ${f2}px ${FACE}`; const w2 = Math.min(bw, c.measureText(m.b).width + f2 * 2.2);
    if (k > 0.02) { c.save(); c.beginPath(); c.rect(x0, cy + h / 2 - n, bw, h2 + n); c.clip(); c.translate(W / 2, cy + h / 2 - n + h2 / 2 - (1 - k) * h2); c.fillStyle = '#fff'; c.fillRect(-w2 / 2, -h2 / 2, w2, h2); c.fillStyle = T.o; c.fillText(m.b, 0, f2 * 0.06, w2 - f2); c.restore(); }
  }
  cell(c, a, cy - h / 2, b - a, h, mine ? Y : T.i, n);
  if (h > n * 2) { c.beginPath(); c.rect(a + n, cy - h / 2 + n, b - a - n * 2, h - n * 2); c.save(); c.clip(); c.font = `900 ${fs}px ${BIG}`; c.fillStyle = mine ? T.nv : '#fff'; const u = outE((t - 0.13) / 0.22); c.translate(W / 2, cy + fs * 0.05); c.scale(1 + 0.25 * (1 - u), 1 + 0.25 * (1 - u)); c.fillText(m.a, 0, 0); c.restore(); }
  if (run < 0.995) ball(c, b, cy, fs * 0.34, t * 34, T.nv); else if (out > 0.01) ball(c, a, cy, fs * 0.34, t * 34, T.nv);
  c.restore();
}

// where a ball is struck: a white disc that opens into a ring, with short strokes round it, gone in a sixth of a second
export function flare(c, x, y, r, u, col) {
  const k = 1 - u, o = outE(u * 1.25), g = c.createRadialGradient(x, y, 0, x, y, r * 2.1); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * k * 0.85; g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, k * 2.2); c.translate(x, y); const R = r * (0.5 + 1.25 * o), w = r * 0.95 * (1 - o) + 1; c.strokeStyle = '#fff'; c.lineWidth = w; c.beginPath(); c.arc(0, 0, Math.max(0.5, R - w / 2), 0, TAU); c.stroke();
  c.fillStyle = col; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8 + 0.39); const a = r * (1.25 + 1.7 * o), l = r * 1.1 * k; c.fillRect(a, -r * 0.075, l, r * 0.15); c.restore(); } c.restore();
}

// a word stamped onto the picture (fs px high, q.t seconds old): too big for a blink, then it stands
export function punch(c, q, x, y, fs, a, T) {
  const u = outE(q.t / 0.13), k = 1 + 0.7 * (1 - u); c.save(); c.translate(x, y - fs * 0.35); c.scale(k, k); c.globalAlpha = a * cl(q.t / 0.04); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  c.font = `900 ${fs}px ${BIG}`; c.lineWidth = fs * 0.30; c.strokeStyle = T.nv; c.strokeText(q.a, 0, fs * 0.35); c.fillStyle = q.col; c.fillText(q.a, 0, fs * 0.35); c.restore();
}

// behind words or a gauge: a cell, with a stripe of colour on its left edge if there is one to tell apart
export function plate(c, x, y, w, h, T, tone) { cell(c, x, y, w, h, T.i, 2); if (tone) { c.fillStyle = tone; c.fillRect(x + 2, y + 2, Math.max(4, h * 0.14), h - 4); } }
