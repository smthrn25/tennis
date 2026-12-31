// Designed sounds: the menus, the show around a match, the super shot - and the room in which everything is heard.
// No files: noise and oscillators. The speaker of a phone gives next to nothing below 200 Hz, so whatever is meant to be
// deep also gets its overtones (a soft clipper); the ear completes them to the deep note.
const R = Math.random, CURVE = (() => { const c = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; c[i] = Math.tanh(6 * x + 0.9 * x * x); } return c; })();
const BELL = [1, 2.01, 3.02, 5.43], STEEL = [1, 1.504, 2.247, 3.779, 5.43];

export class Foley {
  constructor() { this.ac = null; this.nx = null; this.dr = null; this.old = []; this.k = 0; }
  // A sound that is over is taken out of the graph by hand. Left to the browser the finished ones pile up, some twenty a second, and WebKit
  // walks through all of them for every 2.7 ms of sound (its bug 222098: after two thousand or so it starts to crackle). t: when the nodes n
  // are done; to: the place (out()) they play into, which is needed until the last one is.
  over(t, to, ...n) { if (to && to._all && to._all.t < t) to._all.t = t; this.old.push({ t, n }); if (++this.k % 10 === 0) this.tidy(); }
  tidy() { const t = this.ac.currentTime - 0.15; this.old = this.old.filter(q => { if (q.t > t) return true; for (const x of q.n) x.disconnect(); return false; }); }
  start(ac, nb, dest = ac.destination) {
    this.ac = ac; this.nb = nb; const bus = this.bus = ac.createGain(), cp = ac.createDynamicsCompressor(), out = ac.createGain();
    // a big moment is loud, but it never clips
    cp.threshold.value = -8; cp.knee.value = 6; cp.ratio.value = 4; cp.attack.value = 0.002; cp.release.value = 0.13; out.gain.value = 0.8; bus.connect(cp); cp.connect(out); out.connect(dest);
    // the echo of a stadium: first the stands, one after the other, then a tail that gets darker
    const sr = ac.sampleRate, n = Math.floor(sr * 1.05), ir = ac.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += (0.75 * Math.exp(-3.2 * t) + 0.03) * (R() * 2 - 1 - y); d[i] = t < 0.028 ? 0 : y * Math.exp(-4.6 * t) * Math.min(1, (t - 0.028) / 0.05, (1.05 - t) / 0.2); }
      for (const [t, g] of [[0.043, 0.5], [0.067, 0.38], [0.094, 0.34], [0.131, 0.25], [0.178, 0.2]]) { const i = Math.floor(sr * (t + c * 0.006)); for (let j = 0; j < 60; j++) d[i + j] += g * (R() * 2 - 1) * (1 - j / 60); }
    }
    const cv = ac.createConvolver(), wet = ac.createGain(), hall = this.hall = ac.createGain(); cv.buffer = ir; wet.gain.value = 0.5; hall.connect(cv); cv.connect(wet); wet.connect(bus);
  }
  // where the next sound comes from: pan -1 .. 1, far 0 .. 1, how much of the room is heard 0 .. 1
  at(pan, far = 0, echo = 0.2) { this.nx = [pan, far, echo]; return this; }
  out(echo = 0.1) {
    const [pan, far, e] = this.nx || [0, 0, echo], ac = this.ac, g = ac.createGain(), all = g._all = { t: ac.currentTime + 0.5, n: [g] }; this.old.push(all); this.nx = null; let o = g;
    if (far > 0.02) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 17000 * Math.pow(0.24, far); g.gain.value = 1 - 0.4 * far; o.connect(f); all.n.push(o = f); }
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; o.connect(p); all.n.push(o = p); }
    o.connect(this.bus); if (e > 0) { const s = ac.createGain(); s.gain.value = e * (1 + 0.8 * far); o.connect(s); s.connect(this.hall); all.n.push(s); } return g;
  }
  sweep(a, b, T, echo = 0.2) { const ac = this.ac, to = this.out(echo); if (!ac.createStereoPanner) return to; const p = ac.createStereoPanner(), t = ac.currentTime; p.pan.setValueAtTime(a, t); p.pan.linearRampToValueAtTime(b, t + T); p.connect(to); p._all = to._all; p._all.n.push(p); return p; }
  env(g, t, a, dur, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  // noise through a filter that moves from f0 to f1
  ns(to, f0, f1, q, dur, v, { type = 'bandpass', t = 0, a = 0.002 } = {}) {
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), T = ac.currentTime + t; s.buffer = this.nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, T + dur);
    this.env(g, T, a, dur, v); s.connect(f); f.connect(g); g.connect(to); s.start(T, R() * 1.5); s.stop(T + dur + 0.03); this.over(T + dur + 0.03, to, s, f, g);
  }
  os(to, type, f0, f1, dur, v, { t = 0, a = 0.002, gl = dur } = {}) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, T); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, T + gl);
    this.env(g, T, a, dur, v); o.connect(g); g.connect(to); o.start(T); o.stop(T + dur + 0.03); this.over(T + dur + 0.03, to, o, g);
  }
  metal(to, f, dur, v, { t = 0, p = STEEL } = {}) { p.forEach((k, i) => this.os(to, 'sine', f * k * (1 + (R() - 0.5) * 0.006), f * k, dur / (1 + i * 0.5), v / (1 + i * 0.45), { t, a: 0.0015 })); }
  // the deep one: falls from f0 to f1 at once, then dies away. v: the note itself, ov: how much of its overtones
  sub(to, f0, f1, dur, v, { t = 0, gl = 0.07, ov = 0.6 } = {}) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), k = ac.createGain(), s = ac.createWaveShaper(), h = ac.createBiquadFilter(), w = ac.createGain(), T = ac.currentTime + t; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + gl); o.frequency.exponentialRampToValueAtTime(f1 * 0.62, T + dur);
    this.env(g, T, 0.002, dur, 1); o.connect(g); k.gain.value = v * 0.8; g.connect(k); k.connect(to); s.curve = CURVE; h.type = 'highpass'; h.frequency.value = 230; w.gain.value = v * ov; g.connect(s); s.connect(h); h.connect(w); w.connect(to); o.start(T); o.stop(T + dur + 0.03); this.over(T + dur + 0.03, to, o, g, k, s, h, w);
  }
  /* ---- menus: the ball and the strings. Never a noise longer than a tick: the small loudspeaker of a phone turns that into a buzz ---- */
  // a ball that is set down: the touch of the felt, then its note, which falls a little, and the wood under it
  pock(o, f, v, t = 0) { this.ns(o, 1700, 1200, 1.2, 0.012, v * 0.7, { t, a: 0.001 }); this.os(o, 'sine', f * 1.22, f, 0.11, v, { t, gl: 0.03, a: 0.003 }); this.os(o, 'triangle', f * 2.02, f * 1.98, 0.055, v * 0.34, { t, a: 0.002 }); }
  // a piece of a recording: from second a on, d seconds long, how loud, how fast (deeper below 1)
  piece(buf, a, d, v = 1, rate = 1, echo = 0.3) { const ac = this.ac, to = this.out(echo), T = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.setValueAtTime(v, T); g.gain.setValueAtTime(v, T + d / rate - 0.08); g.gain.linearRampToValueAtTime(0, T + d / rate); s.connect(g); g.connect(to); s.start(T, a, d); this.over(T + d / rate + 0.05, to, s, g); }
  tap(p = 1) { this.pock(this.out(0.05), 620 * p, 0.075); }
  tab(i = 0) { const p = Math.pow(2, [0, 2, 4, 7, 9, 12, 14][i % 7] / 12), o = this.out(0.18); this.pock(o, 494 * p, 0.09); this.metal(o, 740 * p, 0.16, 0.03, { p: BELL }); }
  ok() { const o = this.out(0.3); this.pock(o, 330, 0.17); this.pock(o, 494, 0.2, 0.065); this.metal(o, 988, 0.34, 0.03, { t: 0.065, p: BELL }); }
  back() { const o = this.out(0.15); this.pock(o, 440, 0.15); this.pock(o, 294, 0.16, 0.07); }
  no() { const o = this.out(0.05); for (const t of [0, 0.105]) this.pock(o, 175, 0.34, t); }
  // the ball that rolls the next picture in: it lands, and lets go again
  shut() { const o = this.out(0.35); this.sub(o, 200, 92, 0.16, 0.2, { t: 0.29, gl: 0.05 }); this.pock(o, 220, 0.22, 0.29); }
  open() { this.pock(this.sweep(-0.2, 0.7, 0.3, 0.25), 330, 0.07); }
  coin() { const o = this.out(0.4); [1568, 2093, 2637, 3136].forEach((f, i) => this.metal(o, f, 0.4, 0.05, { t: i * 0.068, p: [1, 2.76, 5.4] })); this.ns(o, 7000, 10000, 0.6, 0.35, 0.05, { t: 0.05, a: 0.05 }); }
  count(u = 0) { const o = this.out(0.03); this.os(o, 'triangle', 1500 + 900 * u, 1450 + 900 * u, 0.022, 0.05); }
  /* ---- the show ---- */
  // a plate that slams into the picture
  card(k = 1) { const o = this.out(0.7), t = 0.1; this.ns(o, 420, 5200, 1, t + 0.02, 0.28 * k, { a: t }); this.sub(o, 175, 56, 0.55, 0.4 * k, { t }); this.ns(o, 2300, 340, 0.7, 0.2, 0.7 * k, { t }); this.metal(o, 233, 0.9, 0.06 * k, { t }); this.metal(o, 587, 0.6, 0.04 * k, { t: t + 0.01 }); }
  plate() { const o = this.out(0.3); this.sub(o, 150, 82, 0.13, 0.12, { gl: 0.05 }); this.pock(o, 262, 0.2); this.metal(o, 622, 0.24, 0.03); }
  // a can of paint: the ball in it rattles, then one hiss for every stroke. n: how many letters, T: how long it takes
  spray(n = 2, T = 0.36) {
    const o = this.out(0.3), m = n * 4, d = T / m; for (const t of [0, 0.055]) { this.metal(o, 2300 + R() * 400, 0.05, 0.05, { t, p: [1, 1.51, 2.3] }); this.ns(o, 3800, 3000, 3, 0.02, 0.22, { t }); }
    for (let i = 0; i < m; i++) this.ns(o, 4800 + R() * 900, 7000, 0.7, d * 1.6, 0.26, { t: 0.09 + i * d, a: d * 0.4 }); this.ns(o, 1100, 1700, 0.8, T, 0.09, { t: 0.09, a: 0.04 });
  }
  // Virgo: the sound of what has happened, played from its end to its beginning: it swells, runs downhill in little steps and stops dead at the racket
  rewind(T = 0.5, k = 1) { const o = this.out(0.5), n = 7; this.ns(o, 7600, 2600, 0.7, T, 0.20 * k, { a: T * 0.92 }); this.ns(o, 900, 260, 1.2, T, 0.34 * k, { a: T * 0.9 }); for (let i = 0; i < n; i++) { const u = i / n, t = T * (1 - (1 - u) ** 1.3); this.metal(o, 1760 * Math.pow(2, -u * 1.6), 0.16, (0.028 + 0.05 * u) * k, { t, a: 0.05, p: [1, 2.76, 5.4] }); } for (const d of [1, 1.007]) this.os(o, 'sine', 330 * d, 82 * d, T, 0.13 * k, { a: T * 0.85 }); this.sub(o, 160, 60, 0.4, 0.34 * k, { t: T * 0.98 }); }
  // Aquarius: a lot of water comes down and runs out over the ground
  flood(k = 1) { const o = this.out(0.6); this.ns(o, 380, 210, 0.6, 1.5, 0.75 * k, { a: 0.12 }); this.ns(o, 1500, 700, 0.6, 1.9, 0.34 * k, { a: 0.25 }); this.ns(o, 4600, 2600, 0.6, 2.2, 0.10 * k, { a: 0.45 }); this.sub(o, 120, 46, 0.7, 0.4 * k, { gl: 0.2 }); for (let i = 0; i < 9; i++) { const f = 500 + R() * 700; this.os(o, 'sine', f, f * 1.7, 0.07, 0.05 * k, { t: 0.5 + R() * 1.2 }); } }
  plop(k = 1) { const o = this.out(0.25), f = 260 + R() * 80; this.os(o, 'sine', f, f * 2.3, 0.075, 0.30 * k, { t: 0.02 }); this.ns(o, 1700, 900, 0.8, 0.16, 0.42 * k); this.ns(o, 5200, 3600, 0.6, 0.30, 0.14 * k, { t: 0.015, a: 0.03 }); }
  hiss(T = 0.7) { this.ns(this.out(0.4), 5200, 3000, 0.5, T, 0.06, { type: 'highpass', a: 0.06 }); }
  // the super shot: the breath before it (T seconds), then the blow
  rise(T = 0.45) { const o = this.out(0.35); this.ns(o, 320, 5600, 1.3, T, 0.42, { a: T * 0.94 }); for (const d of [1, 1.013]) this.os(o, 'sawtooth', 98 * d, 392 * d, T, 0.075, { a: T * 0.9 }); this.metal(o, 1480, 0.6, 0.07, { t: T * 0.98 }); this.ns(o, 7200, 9800, 0.7, 0.3, 0.1, { t: T * 0.96, a: 0.02 }); }
  boom(k = 1) { const o = this.out(0.8); this.ns(o, 1600, 1600, 0.7, 0.024, 1.1 * k, { type: 'highpass', a: 0.001 }); this.sub(o, 230, 66, 0.8, 0.6 * k, { gl: 0.08, ov: 0.7 }); this.ns(o, 1500, 230, 0.7, 0.34, 1.0 * k); this.metal(o, 392, 0.6, 0.06 * k); this.ns(o, 4200, 7000, 0.6, 0.8, 0.07 * k, { t: 0.02, a: 0.02 }); }
  // clean contact: a trace of glass on top of the pop
  // what comes with the blow: the voice of its element (0 fire, 1 earth, 2 wind, 3 water)
  force(el, k = 1) {
    const D = 0.05;
    if (el === 0) {      // gas that catches light, then the fire behind the ball
      const o = this.out(0.6); this.ns(o, 240, 1500, 0.6, 0.30, 0.85 * k, { t: D, a: 0.09, type: 'lowpass' }); this.ns(o, 1300, 260, 0.5, 1.25, 0.62 * k, { t: D + 0.10, a: 0.13, type: 'lowpass' }); this.ns(o, 3400, 1500, 0.5, 0.9, 0.10 * k, { t: D + 0.12, a: 0.12 });
      for (let i = 0; i < 13; i++) { const t = D + 0.22 + 1.0 * Math.pow(R(), 1.3); this.ns(o, 2400 + R() * 2600, 1700, 2.2, 0.012 + R() * 0.018, (0.26 - 0.14 * (t - D)) * k * (0.5 + R()), { t, a: 0.001 }); }
    } else if (el === 1) {      // the ground breaks: cracks running away, stones, and the rumble underneath
      const o = this.out(0.5); this.sub(o, 118, 47, 1.25, 0.30 * k, { t: D, gl: 0.12, ov: 1.0 }); this.ns(o, 210, 120, 0.8, 1.2, 0.55 * k, { t: D, a: 0.05 });
      [0, 0.055, 0.13, 0.19, 0.31].forEach((t, i) => { this.ns(o, 1500 - i * 170, 520 - i * 50, 1.1, 0.075, (0.62 - i * 0.09) * k, { t: D + t + R() * 0.012, a: 0.001 }); this.os(o, 'triangle', 330 - i * 30, 150 - i * 10, 0.06, (0.22 - i * 0.03) * k, { t: D + t, gl: 0.03 }); });
      for (let i = 0; i < 12; i++) { const t = D + 0.28 + 0.75 * R(); this.ns(o, 900 + R() * 1500, 700, 2.5, 0.018 + R() * 0.02, 0.17 * k * (1.3 - t) * (0.4 + R()), { t, a: 0.001 }); }
    } else if (el === 2) {      // a gust that goes past, with a whistle in it
      const o = this.sweep(-0.75, 0.75, 1.05, 0.55); this.ns(o, 420, 2300, 1.1, 0.42, 0.75 * k, { t: D, a: 0.30 }); this.ns(o, 2300, 380, 0.9, 0.80, 0.70 * k, { t: D + 0.34, a: 0.05 }); this.ns(o, 900, 2050, 14, 0.5, 0.85 * k, { t: D + 0.05, a: 0.33 }); this.ns(o, 2050, 760, 12, 0.6, 0.65 * k, { t: D + 0.44, a: 0.04 });
      this.ns(o, 5200, 8200, 0.6, 0.8, 0.07 * k, { t: D + 0.08, a: 0.3 });
    } else if (el === 3) {      // a wave that breaks, and the drops after it
      const o = this.out(0.65); this.ns(o, 300, 900, 0.6, 0.34, 0.75 * k, { t: D, a: 0.16, type: 'lowpass' }); this.ns(o, 2600, 900, 0.5, 0.75, 0.42 * k, { t: D + 0.17, a: 0.02 }); this.ns(o, 5600, 3000, 0.5, 1.0, 0.13 * k, { t: D + 0.18, a: 0.03, type: 'highpass' });
      for (let i = 0; i < 11; i++) { const t = D + 0.26 + 0.85 * Math.pow(R(), 1.2), f = 420 + R() * 900; this.os(o, 'sine', f, f * (1.5 + R() * 0.6), 0.05 + R() * 0.05, 0.13 * k * (1.3 - t), { t, a: 0.004 }); }
    }
  }
  glass(n = 0) { const p = Math.pow(2, Math.min(n, 9) / 12), o = this.out(0.3); this.metal(o, 1976 * p, 0.3, 0.035, { p: BELL }); this.ns(o, 8200, 9800, 0.7, 0.12, 0.05, { a: 0.004 }); }
  win(big) { const o = this.out(0.9); this.boom(0.8); this.metal(o, 196, 1.6, 0.09); this.metal(o, 294, 1.4, 0.07, { t: 0.02 }); [0, 0.09, 0.18, 0.3].forEach((t, i) => this.metal(o, [587, 740, 880, 1175][i], big ? 1.1 : 0.6, 0.06, { t: 0.12 + t, p: BELL })); }
  lose() { const o = this.out(0.7); this.sub(o, 130, 52, 0.7, 0.32); this.ns(o, 900, 200, 0.7, 0.4, 0.35); [0, 0.14].forEach((t, i) => this.metal(o, [294, 233][i], 0.9, 0.06, { t: 0.05 + t, p: BELL })); }
  heart() { const o = this.out(0.35); this.sub(o, 92, 58, 0.24, 0.24, { gl: 0.05, ov: 0.9 }); this.sub(o, 84, 52, 0.2, 0.17, { t: 0.2, gl: 0.05, ov: 0.9 }); }
  // a low bed under a key point (0 .. 1)
  drone(v) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime;
    if (v > 0 && !this.dr) { const g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(), os = [110, 110.7, 164.8, 55].map((q, i) => { const o = ac.createOscillator(); o.type = i === 3 ? 'square' : 'sawtooth'; o.frequency.value = q; o.connect(f); o.start(); return o; }); f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 2; l.frequency.value = 0.42; lg.gain.value = 130; l.connect(lg); lg.connect(f.frequency); l.start(); g.gain.value = 0; f.connect(g); g.connect(this.bus); this.dr = { g, os: os.concat(l) }; }
    if (!this.dr) return; if (v > 0) this.dr.g.gain.setTargetAtTime(0.034 * v, t, 0.7); else { const d = this.dr; this.dr = null; d.g.gain.setTargetAtTime(0, t, 0.25); d.os.forEach(o => o.stop(t + 1.6)); this.over(t + 1.6, null, d.g, ...d.os); }
  }
}
