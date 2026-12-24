// The words and gauges over the picture (human edition). The same plaster as the pages: whatever can be read stands out from the picture like a block in the sun,
// lit from the upper left, its hard shadow to the lower right. (The cat edition keeps the soft, bouncing one: js/toon.js.)
// Drawn on the 2D canvas on top of the scene; nothing here knows the rules of the game. T is always the tone of the court being played on (TONES in js/tones.js).
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, es = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const outE = t => 1 - Math.pow(1 - cl(t), 4);
export const FACE = 'Duel,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif', BIG = FACE;
export const Y = '#e9fb3e', HOT = '#e4432b', CREAM = '#fff4e0', PAPER = '#fbf0dc', INK = '#1c1230', ME = '#2447b8', OP = '#d2502e', SHADE = 'rgba(22,10,46,.36)';

// the grain of the plaster (img/plast: neutral grey, laid over whatever colour is there) and the felt ball: both are there a moment after the first call
let gi = null, gp = null, felt = null;
export function ground() { if (gi !== null || typeof Image === 'undefined') return; gi = 0; const i = new Image(); i.onload = () => { gi = i; }; i.src = 'img/plast.webp'; const b = new Image(); b.onload = () => { felt = b; }; b.src = 'img/ball.webp?v=109'; }
export function grain(c, x, y, w, h) {
  if (!gi || w * h < 700) return; if (!gp) { gp = c.createPattern(gi, 'repeat'); if (gp && gp.setTransform && typeof DOMMatrix !== 'undefined') gp.setTransform(new DOMMatrix([0.6, 0, 0, 0.6, 0, 0])); if (!gp) return; }
  const o = c.globalCompositeOperation; c.globalCompositeOperation = 'hard-light'; c.fillStyle = gp; c.fillRect(x, y, w, h); c.globalCompositeOperation = o;
}
// the ball: a = how far it has rolled (rad)
export function ball(c, x, y, r, a = 0, edge) {
  if (felt && r > 5) { c.save(); c.translate(x, y); if (edge) { c.fillStyle = edge; c.beginPath(); c.arc(0, 0, r * 1.22, 0, TAU); c.fill(); } c.rotate(a); c.drawImage(felt, -r, -r, r * 2, r * 2); c.restore(); return; }
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.arc(0, 0, r, 0, TAU); if (edge) { c.strokeStyle = edge; c.lineWidth = r * 0.5; c.stroke(); } c.fillStyle = Y; c.fill(); c.clip();
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, r * 0.2); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 1.36, 0, r, 0, TAU); c.stroke(); } c.restore();
}
// a block of plaster: d px high, so far falls its shadow
export function block(c, x, y, w, h, fill = PAPER, d = 4) {
  if (w <= 0 || h <= 0) return; c.fillStyle = SHADE; c.beginPath(); c.moveTo(x + w, y + 1); c.lineTo(x + w + d, y + 1 + d); c.lineTo(x + w + d, y + h + d); c.lineTo(x + 1 + d, y + h + d); c.lineTo(x + 1, y + h); c.lineTo(x + w, y + h); c.closePath(); c.fill();
  c.fillStyle = fill; c.fillRect(x, y, w, h); grain(c, x, y, w, h); c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(x, y, w, 1.2); c.fillRect(x, y, 1.2, h); c.fillStyle = 'rgba(40,14,50,.20)'; c.fillRect(x, y + h - 1.2, w, 1.2); c.fillRect(x + w - 1.2, y, 1.2, h);
}
// a groove let into it: the shadow of its edge lies in it
export function groove(c, x, y, w, h, fill = '#d9c6ad') { c.fillStyle = fill; c.fillRect(x, y, w, h); }
export function lip(c, x, y, w, h, d = 3) { c.fillStyle = 'rgba(40,14,50,.30)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + d); c.lineTo(x + d, y + d); c.lineTo(x + d, y + h); c.lineTo(x, y + h); c.closePath(); c.fill(); }
export function cell(c, x, y, w, h, fill = PAPER) { block(c, x, y, w, h, fill, 5); }
// letters of plaster. at(i): how far letter i has risen (0 lies in the wall .. 1), lit(u): is it in the sun at u (0 .. 1 along the word)
const colour = (a, b, k) => { const f = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)), p = f(a), q = f(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
export function letters(c, L, x, y, fs, { face = CREAM, side = ME, d = fs * 0.2, at = () => 1, edge = 1, back = 0 } = {}) {      // L: [[letter, x]], from the left end; edge: how far the light has come, back: how far the shade has come after it
  const W = L.w, n = L.length, st = Math.max(1, Math.round(d / 1.6)), K = L.map((q, i) => at(i)); c.textAlign = 'left'; c.textBaseline = 'middle'; const x0 = x - W / 2, A = c.globalAlpha;
  L.forEach(([t, u], i) => { const k = K[i]; if (k <= 0) return; c.globalAlpha = A * Math.min(1, k * 1.6); c.fillStyle = 'rgba(22,10,46,.26)'; c.fillText(t, x0 + u + d * 1.9 * k, y + d * 1.9 * k); });
  const dark = colour(side, INK, 0.45); L.forEach(([t, u], i) => { const k = K[i]; if (k <= 0) return; c.globalAlpha = A * Math.min(1, k * 2.4); for (let j = st; j > 0; j--) { const o = d * j / st * k; c.fillStyle = j > st * 0.5 ? dark : side; c.fillText(t, x0 + u + o, y + o); } });
  const sh = colour(face, side, 0.46), g = edge >= 1 && back <= 0 ? face : (() => { const q = c.createLinearGradient(x0, 0, x0 + W, 0), a = cl(edge), b = cl(back), e = 0.004; if (b > 0) { q.addColorStop(0, sh); q.addColorStop(Math.max(0, b - e), sh); } q.addColorStop(b, a > b ? face : sh); q.addColorStop(Math.max(b, a - e), a > b ? face : sh); if (a < 1) { q.addColorStop(a, sh); q.addColorStop(1, sh); } return q; })();
  L.forEach(([t, u], i) => { const k = K[i]; if (k <= 0) return; c.globalAlpha = A * Math.min(1, k * 2.4); const o = -d * 0.12 * (1 - k); c.fillStyle = g; c.fillText(t, x0 + u - o, y - o); }); c.globalAlpha = A;
}
export function spell(c, s) { const L = [...s].map((t, i, a) => [t, c.measureText(a.slice(0, i).join('')).width]); L.w = c.measureText(s).width; return L; }

// the call after a point: the letters come out of the picture one after the other while the light runs over them; they go back into it the same way.
// m = { a: line, b: small line, t: seconds left of 2 }, mine: is it good for the one who is looking
export function slab(c, m, W, H, T, mine) {
  const t = Math.max(0, 2 - m.t), end = cl((0.34 - m.t) / 0.34), wide = W > H, cy = wide ? H * 0.235 : Math.max(H * 0.25, 118), room = wide ? W - 2 * Math.min(318, W * 0.373) : W * 0.8;      // (clear of the score in the corner)
  if (m._k !== m.a + W) { m._k = m.a + W; m._f = Math.round(Math.min(64, W * 0.072)); for (;;) { c.font = `900 ${m._f}px ${BIG}`; m._w = c.measureText(m.a).width; if (m._w < room || m._f < 20) break; m._f -= 2; } m._L = spell(c, m.a); }
  const fs = m._f, n = m._L.length, side = mine ? ME : OP, d = Math.max(4, fs * 0.17), rise = (t0, i) => { const u = cl((t0 - i * 0.030) / 0.26), k = 1 - Math.pow(1 - u, 3); return k + Math.sin(u * Math.PI) * 0.16; };
  c.save(); c.font = `900 ${fs}px ${BIG}`; letters(c, m._L, W / 2, cy + fs * 0.05, fs, { side, d, at: i => rise(t, i) * (1 - es((end - i / n * 0.35) / 0.65)), edge: outE((t - 0.10) / 0.5), back: end > 0 ? end * 1.6 : 0 });
  if (m.b) {      // the second line: a small block under the first
    const f2 = Math.round(Math.min(16, W * 0.0205)), k = outE((t - 0.22) / 0.24) * (1 - es(end / 0.6)); c.font = `900 ${f2}px ${FACE}`; const w2 = Math.min(W * 0.62, c.measureText(m.b).width + f2 * 1.9), h2 = Math.round(f2 * 1.75), y2 = cy + fs * 0.60 + d + 4;
    if (k > 0.02) { const o = 4 * k; c.globalAlpha = Math.min(1, k * 1.5); block(c, W / 2 - w2 / 2 - o * 0.5, y2 - o * 0.5, w2, h2, PAPER, o); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m.b, W / 2 - o * 0.5, y2 - o * 0.5 + h2 / 2 + f2 * 0.06, w2 - f2); }
  }
  c.restore();
}

// where a ball is struck: a white disc that opens into a ring, with short strokes round it, gone in a sixth of a second
export function flare(c, x, y, r, u, col) {
  const k = 1 - u, o = outE(u * 1.25), g = c.createRadialGradient(x, y, 0, x, y, r * 2.1); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * k * 0.85; g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill();
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, k * 2.2); c.translate(x, y); const R = r * (0.5 + 1.25 * o), w = r * 0.95 * (1 - o) + 1; c.strokeStyle = '#fff'; c.lineWidth = w; c.beginPath(); c.arc(0, 0, Math.max(0.5, R - w / 2), 0, TAU); c.stroke();
  c.fillStyle = col; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8 + 0.39); const a = r * (1.25 + 1.7 * o), l = r * 1.1 * k; c.fillRect(a, -r * 0.075, l, r * 0.15); c.restore(); } c.restore();
}

// a word stamped onto the picture (fs px high, q.t seconds old): too big for a blink, then it stands. Plaster letters; red behind them: something hot or something wrong, blue: well done
const behind = h => h === '#ffb02e' ? '#a45f00' : parseInt(h.slice(1, 3), 16) > 200 && parseInt(h.slice(3, 5), 16) < 190 && parseInt(h.slice(5, 7), 16) < 140 ? '#b5301c' : '#1b389c';
export function punch(c, q, x, y, fs, a, T) {
  const u = outE(q.t / 0.13), k = 1 + 0.6 * (1 - u); c.save(); c.translate(x, y - fs * 0.35); c.scale(k, k); c.globalAlpha = a * cl(q.t / 0.04); c.font = `900 ${fs}px ${BIG}`; if (!q._L || q._f !== fs) { q._L = spell(c, q.a); q._f = fs; }
  letters(c, q._L, 0, 0, fs, { face: '#fff8ea', side: behind(q.col || '#ffffff'), d: Math.max(2.5, fs * 0.16) }); c.restore();
}

// behind words: a block; what belongs to somebody has their colour, everything else is plain plaster (then the ink on it is INK)
export function plate(c, x, y, w, h, T, tone) { block(c, x, y, w, h, tone === '#ff5b45' ? OP : tone === '#d8ef3a' ? ME : PAPER, 4); }
