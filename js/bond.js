// The start of a match with a friend (human edition): the lights go out, the stars of both signs come up in the sky and a line joins them; how the two stand to each other,
// and what the matches between them have been so far. Only a picture: whoever serves ends it at once.
import { SIGNS, elOf, figure, bond } from './signs.js?v=115';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x); return x * x * (3 - 2 * x); };

export function createBond({ dark, calm = () => false }) {
  const el = document.createElement('div'); el.id = 'duo'; el.innerHTML = '<canvas></canvas><p class="a"><b></b><i></i></p><p class="b"><b></b><i></i></p><p class="m"><b></b><i></i><small></small></p>'; document.body.append(el);
  const cv = el.firstChild, g = cv.getContext('2d'), put = (q, t) => { el.querySelector(q).textContent = t; }; let on = null, k = 0;
  const T = 4.0;
  // a, b: the signs (left: you), na, nb: the names, rec: the matches so far
  function play(o) {
    const w = innerWidth, h = innerHeight, q = Math.min(2, devicePixelRatio || 1), R = bond(o.a, o.b); cv.width = w * q; cv.height = h * q; on = Object.assign({ t: 0, w, h, q, s: seat(o.a, w * 0.27, h * 0.33, w * 0.17, h * 0.20), e: seat(o.b, w * 0.73, h * 0.33, w * 0.17, h * 0.20) }, o);
    put('.a b', SIGNS[o.a].n); put('.a i', o.na); put('.b b', SIGNS[o.b].n); put('.b i', o.nb); put('.m b', R.n); put('.m i', R.t); put('.m small', o.rec || ''); el.style.setProperty('--ca', elOf(o.a).ui); el.style.setProperty('--cb', elOf(o.b).ui); el.className = 'on'; void el.offsetWidth; el.classList.add('go');
  }
  // where the stars of a sign stand, and the one the line starts from: the brightest on the inner side
  function seat(i, x, y, rx, ry) { const { p, l } = figure(i), P = []; let mx = 0, my = 0; for (let j = 0; j < p.length; j += 3) { mx = Math.max(mx, Math.abs(p[j])); my = Math.max(my, Math.abs(p[j + 1])); } const z = Math.min(rx / mx, ry / my); for (let j = 0; j < p.length; j += 3) P.push([x + p[j] * z, y - p[j + 1] * z, p[j + 2]]); const inner = x < innerWidth / 2 ? 1 : -1; let b = 0, v = -9; P.forEach((s, j) => { const c = s[2] + inner * (s[0] - x) / rx; if (c > v) { v = c; b = j; } }); return { P, l, b, c: elOf(i).ui }; }
  function fig(f, u, a) {
    const m = f.l.length / 2, n = f.P.length; g.strokeStyle = '#ffffff'; g.lineWidth = 1.3; g.lineCap = 'round';
    for (let j = 0; j < m; j++) { const t = cl(u * (m + 1.5) - j); if (t <= 0) continue; const A = f.P[f.l[j * 2]], B = f.P[f.l[j * 2 + 1]]; g.globalAlpha = a * 0.62; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t); g.stroke(); }
    for (let j = 0; j < n; j++) { const t = cl(u * (n + 2) * 1.2 - j); if (t > 0) star(f.P[j][0], f.P[j][1], (1.5 + 2.2 * f.P[j][2]) * t, f.c, a); }
  }
  function star(x, y, r, c, a) { const G = g.createRadialGradient(x, y, 0, x, y, r * 6); G.addColorStop(0, c); G.addColorStop(0.3, c + '55'); G.addColorStop(1, c + '00'); g.globalAlpha = a * 0.55; g.fillStyle = G; g.beginPath(); g.arc(x, y, r * 6, 0, 7); g.fill(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function draw() {
    const o = on, t = calm() ? 3 : o.t, a = k; g.setTransform(o.q, 0, 0, o.q, 0, 0); g.clearRect(0, 0, o.w, o.h); g.globalCompositeOperation = 'lighter'; fig(o.s, sm((t - 0.25) / 1.1), a); fig(o.e, sm((t - 0.55) / 1.1), a);
    // the line between them grows from both ends and meets in the middle
    const u = sm((t - 1.45) / 0.75), A = o.s.P[o.s.b], B = o.e.P[o.e.b]; if (u <= 0) return; const top = Math.min(A[1], B[1]) - o.h * 0.10, at = v => { const w = 1 - v; return [w * w * A[0] + 2 * w * v * (A[0] + B[0]) / 2 + v * v * B[0], w * w * A[1] + 2 * w * v * top + v * v * B[1]]; };
    for (const [d, c] of [[0, o.s.c], [1, o.e.c]]) { g.globalAlpha = a * 0.9; g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 24; i++) { const v = i / 24 * 0.5 * u, q = at(d ? 1 - v : v); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } g.stroke(); if (u < 1) { const q = at(d ? 1 - 0.5 * u : 0.5 * u); star(q[0], q[1], 2.6, c, a); } }
    const f = cl(1 - (t - 2.2) / 0.7), q = at(0.5); if (u >= 1) star(q[0], q[1], 2.4 + 5 * f * f, '#ffffff', a * (0.7 + 0.3 * f));
  }
  const stop = () => { if (on && on.t < T) { on.t = T; el.classList.remove('go'); } };
  return { play, stop, get k() { return k; }, get on() { return !!on && on.t < T; }, tick(dt) { if (!on) return; on.t += dt; if (on.t >= T) el.classList.remove('go'); k = cl(k + dt * (on.t < T ? 2.6 : -4)); dark(0.88 * k); if (k <= 0 && on.t >= T) { on = null; el.className = ''; dark(0); return; } draw(); } };
}
