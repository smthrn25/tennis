// The words and gauges over the picture (human edition): thin white letters and hairlines, no boxes. What has to be read over a bright court gets a breath of night behind it and
// nothing else. (The cat edition keeps the round, bouncing ones: js/toon.js.) Drawn on the 2D canvas on top of the scene; nothing here knows the rules of the game.
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, es = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const outE = t => 1 - Math.pow(1 - cl(t), 4);
export const FACE = 'Game,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif', GOOD = '#8fe6b6', BAD = '#ffab8c', DIM = 'rgba(255,255,255,.72)';

// a soft patch of night around x, y (drawn once, then only stretched)
let dark = null;
export function shade(c, x, y, w, h, k = 0.6) {
  if (!dark) { dark = document.createElement('canvas'); dark.width = dark.height = 96; const g = dark.getContext('2d'), q = g.createRadialGradient(48, 48, 0, 48, 48, 48); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, `rgba(3,8,20,${(1 - es(i / 10)).toFixed(3)})`); g.fillStyle = q; g.fillRect(0, 0, 96, 96); }
  const a = c.globalAlpha; c.globalAlpha = a * k; c.drawImage(dark, x - w / 2, y - h / 2, w, h); c.globalAlpha = a;
}
export function panel(c, x, y, w, h, k = 0.84) { c.fillStyle = `rgba(5,11,24,${k})`; c.fillRect(x, y, w, h); }
export function rule(c, x, y, w, k = 0.5) { c.fillStyle = `rgba(255,255,255,${k})`; c.fillRect(x, y, w, 1); }
// a word as letters with room between them (ls px): [[letter, x from the left]], w: how wide it is
export function spell(c, s, ls = 0) { const L = [...s].map((t, i, a) => [t, c.measureText(a.slice(0, i).join('')).width + i * ls]); L.w = c.measureText(s).width + Math.max(0, L.length - 1) * ls; return L; }

// the call after a point: the letters come in from far apart, a hairline opens, the reason stands under it. m = { a: line, b: small line, t: seconds left of 2 }
export function call(c, m, W, H) {
  const t = Math.max(0, 2 - m.t), end = es((0.36 - m.t) / 0.36), wide = W > H, cy = wide ? H * 0.205 : Math.max(H * 0.25, 118), room = wide ? W - 2 * Math.min(300, W * 0.35) : W * 0.84;      // (clear of the score in the corner)
  if (m._k !== m.a + W) { m._k = m.a + W; m._f = Math.round(Math.min(46, Math.max(W, H) * 0.054)); for (;;) { c.font = `200 ${m._f}px ${FACE}`; m._L = spell(c, m.a, m._f * 0.14); if (m._L.w < room || m._f < 18) break; m._f -= 2; } }
  const fs = m._f, L = m._L, open = 1 + 0.42 * (1 - outE(t / 0.7)); c.save(); c.textBaseline = 'middle'; shade(c, W / 2, cy + (m.b ? fs * 0.45 : 0), L.w * 1.5 + 150, fs * (m.b ? 4.4 : 3.1), 0.62 * es(t / 0.25) * (1 - end));
  c.font = `200 ${fs}px ${FACE}`; c.textAlign = 'left'; c.fillStyle = '#fff'; L.forEach(([q, u], i) => { c.globalAlpha = es((t - i * 0.028) / 0.3) * (1 - end); c.fillText(q, W / 2 + (u - L.w / 2) * open, cy); });
  if (m.b) { const f2 = Math.round(Math.min(14.5, W * 0.0185 + 2)), k = es((t - 0.16) / 0.35) * (1 - end), y = cy + fs * 0.80; c.globalAlpha = k; rule(c, W / 2 - 22 * k, y, 44 * k, 0.8); c.font = `500 ${f2}px ${FACE}`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.9)'; c.fillText(m.b, W / 2, y + f2 * 1.35, W * 0.66); }
  c.restore();
}

// where a ball is struck: a flash of light and one thin ring, gone in a sixth of a second (the matter of the element does the rest: js/matter.js)
export function flare(c, x, y, r, u, col) {
  const k = 1 - u, g = c.createRadialGradient(x, y, 0, x, y, r * 2.1); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * k * 0.9; g.addColorStop(0, '#fff'); g.addColorStop(0.18, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.1, 0, TAU); c.fill();
  c.globalAlpha = k * 0.8; c.strokeStyle = '#fff'; c.lineWidth = 0.6 + 1.6 * k; c.beginPath(); c.arc(x, y, r * (0.5 + 1.5 * outE(u * 1.1)), 0, TAU); c.stroke(); c.restore();
}

// a short word next to the button or over a head (fs px high, q.t seconds old); warm when something went wrong or is hot
const warm = h => /^#/.test(h || '') && parseInt(h.slice(1, 3), 16) > 200 && parseInt(h.slice(3, 5), 16) < 190 && parseInt(h.slice(5, 7), 16) < 140;
export function pop(c, q, x, y, fs, sub, a) {
  const u = outE(q.t / 0.2); c.save(); c.globalAlpha = a * u; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `500 ${fs}px ${FACE}`; if (!q._w || q._f !== fs) { q._f = fs; q._w = c.measureText(q.a).width; if (q.b) { c.font = `500 ${sub}px ${FACE}`; q._w = Math.max(q._w, c.measureText(q.b).width); c.font = `500 ${fs}px ${FACE}`; } }
  y += (1 - u) * 7; shade(c, x, y - fs * 0.3 + (q.b ? sub * 0.6 : 0), q._w * 1.45 + 46, fs * 2.7 + (q.b ? sub * 1.8 : 0), 0.66); c.fillStyle = warm(q.col) ? '#ffcbb0' : '#fff'; c.fillText(q.a, x, y); if (q.b) { c.font = `500 ${sub}px ${FACE}`; c.fillStyle = 'rgba(255,255,255,.84)'; c.fillText(q.b, x, y + sub + 6); } c.restore();
}

// something to read in the middle of the picture: lines of text on a soft band
export function note(c, L, x, y, px, k = 0.74) {      // y: the middle of the first line
  c.save(); c.font = `500 ${px}px ${FACE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = Math.max(...L.map(t => c.measureText(t).width)), h = L.length * px * 1.55 + px * 1.1, x0 = x - w / 2 - 70, g = c.createLinearGradient(x0, 0, x0 + w + 140, 0); g.addColorStop(0, 'rgba(4,9,20,0)'); g.addColorStop(0.2, `rgba(4,9,20,${k})`); g.addColorStop(0.8, `rgba(4,9,20,${k})`); g.addColorStop(1, 'rgba(4,9,20,0)');
  c.fillStyle = g; c.fillRect(x0, y - px * 1.3, w + 140, h); L.forEach((t, i) => { c.fillStyle = i ? 'rgba(255,255,255,.76)' : '#fff'; c.fillText(t, x, y + i * px * 1.55); }); c.restore();
}

// a gauge: a line of light, the parts of it that matter (marks: [from, to, colour, how thick]), and a white dot that runs along it (v 0..1, null: none; col: the verdict)
export function gauge(c, x, y, len, up, marks, v, col, fill = 0) {
  c.save(); const at = p => up ? [x, y + len * (1 - p)] : [x + len * p, y], line = (a, b, w, s) => { const p = at(a), q = at(b); c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); };
  c.lineCap = 'round'; c.strokeStyle = 'rgba(4,9,20,.50)'; c.lineWidth = 17; c.beginPath(); c.moveTo(...at(0)); c.lineTo(...at(1)); c.stroke(); line(0, 1, 2, 'rgba(255,255,255,.42)'); for (const [a, b, s, w] of marks) line(a, b, w, s); if (fill > 0) line(0, Math.min(1, fill), 2, '#fff');
  if (v != null) { const p = at(cl(v)); c.fillStyle = 'rgba(4,9,20,.55)'; c.beginPath(); c.arc(...p, 11, 0, TAU); c.fill(); if (col) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(...p, 11.5, 0, TAU); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(...p, 7, 0, TAU); c.fill(); } c.restore();
}
