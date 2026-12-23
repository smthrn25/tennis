// The bold layer over the picture: slanted plates that shut like a blade, metal letters, a sweep of light, hot streaks.
// (The cat edition keeps the soft, bouncing one: js/toon.js.) Drawn on the 2D canvas on top of the scene; nothing here
// knows the rules of the game.
const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, es = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
export const outE = t => 1 - Math.pow(1 - cl(t, 0, 1), 4);
export const FACE = 'Duel,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
const SK = 0.2126;      // how far every upright edge leans: this much sideways per unit of height
export function slant(c, x, y, w, h, k = SK) { const d = h * k; c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + w + d, y); c.lineTo(x + w - d, y + h); c.lineTo(x - d, y + h); c.closePath(); }

// the call after a point: m = { a: line, b: small line, t: seconds left of 2 }, tone = the colour of whoever won it
export function slab(c, m, W, H, tone) {
  const t = Math.max(0, 2 - m.t), end = es((0.2 - m.t) / 0.2), cy = Math.max(H * 0.265, Math.min(126, H * 0.34));      // (clear of the score in the corner)
  if (m._k !== m.a + W) {
    m._k = m.a + W; m._f = Math.round(Math.min(48, W * 0.056)); for (;;) { c.font = `italic 900 ${m._f}px ${FACE}`; m._w = c.measureText(m.a).width; if (m._w < W * 0.62 || m._f < 18) break; m._f -= 2; }
  }
  const fs = m._f, o = outE(t / 0.2), gone = 1 - end, bh = fs * 1.42, bw = m._w + fs * 1.9, w = bw * o * (1 + end * 0.5), h = bh * gone; if (h < 0.5) return;
  c.save(); c.translate(W / 2, cy); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  // a dark band right across, so that the words can be read on any picture; it comes in from the left and leaves to the right
  { const L = -W / 2 + W * 1.2 * es(end), R = -W / 2 + W * 1.25 * outE(t / 0.26), g = c.createLinearGradient(-W / 2, 0, W / 2, 0); g.addColorStop(0, 'rgba(4,7,20,0)'); g.addColorStop(0.28, 'rgba(4,7,20,.62)'); g.addColorStop(0.72, 'rgba(4,7,20,.62)'); g.addColorStop(1, 'rgba(4,7,20,0)');
    if (R > L) { c.fillStyle = g; slant(c, L, -bh * 0.36, R - L, bh * 0.72); c.fill(); c.globalAlpha = 0.85 * gone; c.fillStyle = tone; const l = (R - L) * 0.5; c.fillRect(L + (R - L) * 0.12, -bh * 0.36 - 1.5, l, 1.5); c.fillRect(L + (R - L) * 0.4, bh * 0.36, l, 1.5); c.globalAlpha = 1; } }
  // the plate
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; c.shadowOffsetY = 5;
  { const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#1b2340'); g.addColorStop(0.49, '#0d1226'); g.addColorStop(0.5, '#070b1a'); g.addColorStop(1, '#111831'); c.fillStyle = g; slant(c, -w / 2, -h / 2, w, h); c.fill(); }
  c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0;
  c.fillStyle = tone; const q = outE((t - 0.05) / 0.24); for (const [d, tk] of [[0.16, 0.13], [0.42, 0.05]]) for (const s of [-1, 1]) slant(c, s * (w / 2 + fs * d * q) - (s < 0 ? fs * tk : 0), -h / 2, fs * tk, h), c.fill();
  slant(c, -w / 2, -h / 2, w, h); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-w, -h / 2, w * 2, 1.2);
  // the letters come in wide and close up; polished metal, with one sweep of light
  { const u = outE((t - 0.06) / 0.2), k = (1 + 0.32 * (1 - u)) * (1 + 0.012 * t); c.save(); c.scale(k, k * gone); c.globalAlpha = cl((t - 0.06) / 0.08, 0, 1); c.font = `italic 900 ${fs}px ${FACE}`; const y = fs * 0.04;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(m.a, fs * 0.04, y + fs * 0.06);
    const g = c.createLinearGradient(0, -fs * 0.46, 0, fs * 0.46); g.addColorStop(0, '#ffffff'); g.addColorStop(0.46, '#dfe6f5'); g.addColorStop(0.52, '#a9b6d2'); g.addColorStop(0.78, '#f4f7ff'); g.addColorStop(1, '#c7d1e8'); c.fillStyle = g; c.fillText(m.a, 0, y); c.restore(); c.globalAlpha = 1; }
  { const u = (t - 0.24) / 0.42; if (u > 0 && u < 1) { const x = -w * 0.7 + w * 1.4 * es(u), gw = fs * 0.9, g = c.createLinearGradient(x - gw, 0, x + gw, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; slant(c, x - gw, -h / 2, gw * 2, h); c.fill(); c.globalCompositeOperation = 'source-over'; } }
  { const f = 1 - t / 0.16; if (f > 0) { c.fillStyle = `rgba(255,255,255,${0.85 * f * f})`; c.fillRect(-w, -h, w * 2, h * 2); } }
  c.restore();
  if (m.b) {
    const f2 = Math.round(Math.min(17, W * 0.022)), k = outE((t - 0.16) / 0.2) * gone; if (k > 0.01) { c.font = `italic 800 ${f2}px ${FACE}`; const w2 = c.measureText(m.b).width + f2 * 1.7, y = bh * 0.5 + f2 * 0.62; c.save(); c.beginPath(); c.rect(-W / 2, bh * 0.5 - 1, W, f2 * 3); c.clip(); c.translate(0, y - (1 - k) * f2 * 2); c.fillStyle = tone; slant(c, -w2 / 2, -f2 * 0.82, w2, f2 * 1.64); c.fill(); c.fillStyle = '#0a1020'; c.fillText(m.b, 0, f2 * 0.05); c.restore(); }
  }
  c.restore();
}

// where a ball is struck: a white-hot core, one long thin streak and a thin ring, gone in a sixth of a second
export function flare(c, x, y, r, u, col) {
  const k = 1 - u, g = c.createRadialGradient(x, y, 0, x, y, r * 1.5); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k;
  g.addColorStop(0, '#fff'); g.addColorStop(0.3, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.5, 0, TAU); c.fill();
  const L = r * (2.6 + 4 * outE(u * 1.6)), hgt = r * 0.2 * k * k; c.translate(x, y); c.rotate(-0.16); const q = c.createLinearGradient(-L, 0, L, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.beginPath(); c.ellipse(0, 0, L, hgt, 0, 0, TAU); c.fill();
  c.strokeStyle = col; c.lineWidth = Math.max(0.6, r * 0.16 * k); c.beginPath(); c.arc(0, 0, r * (0.8 + 1.5 * outE(u)), 0, TAU); c.stroke(); c.restore();
}

// a word that is punched onto the picture (fs px high, q.t seconds old): too big for a blink, then sharp
export function punch(c, q, x, y, fs, a) {
  const u = outE(q.t / 0.14), k = 1 + 0.75 * (1 - u); c.save(); c.translate(x, y - fs * 0.35); c.scale(k, k); c.globalAlpha = a * cl(q.t / 0.05, 0, 1); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'miter'; c.miterLimit = 2;
  c.font = `italic 900 ${fs}px ${FACE}`; c.lineWidth = fs * 0.24; c.strokeStyle = 'rgba(5,8,22,.88)'; c.strokeText(q.a, 0, fs * 0.35); c.fillStyle = q.col; c.fillText(q.a, 0, fs * 0.35);
  if (q.w == null) q.w = c.measureText(q.a).width; const l = q.w * outE((q.t - 0.06) / 0.18); c.fillStyle = q.col; c.beginPath(); c.moveTo(-l / 2, fs * 0.52); c.lineTo(l / 2 + fs * 0.1, fs * 0.52); c.lineTo(l / 2, fs * 0.6); c.lineTo(-l / 2 - fs * 0.1, fs * 0.6); c.fill(); c.restore();
}

// a small plate behind words or a gauge: dark metal, lit from above, a stripe of colour on its left edge
export function plate(c, x, y, w, h, tone, a = 0.94) {
  const k = SK / 2, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(42,52,86,${a})`); g.addColorStop(0.48, `rgba(20,27,54,${a})`); g.addColorStop(0.52, `rgba(12,17,38,${a})`); g.addColorStop(1, `rgba(20,27,54,${a})`);
  c.fillStyle = g; slant(c, x, y, w, h, k); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x + h * k, y, w, 1);
  if (tone) { c.fillStyle = tone; slant(c, x - 1, y, Math.max(3, h * 0.12), h, k); c.fill(); }
}
// everything drawn after this leans by the angle of the type, around the height yc (between c.save() and c.restore())
export function lean(c, yc) { c.transform(1, 0, -SK, 1, SK * yc, 0); }
