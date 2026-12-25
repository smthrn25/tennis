// What the audience does and what it sounds like (people; the cats keep their own in js/audio.js).
// Tennis has manners: while the ball is in play nobody makes a noise except for a gasp now and then. When the point is over, the half of
// the stands that is for the winner is up first and the other half holds its head; those who only came for the tennis clap for both.
// Nobody starts or stops at the same moment: applause spreads and dies away along an S-curve (Mann et al., J. R. Soc. Interface, 2013).
// All the sounds are recordings of real audiences, cut up by tools/crowd_audio.py.
import { fansU, pack } from './fans.js?v=112';

const cl = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random, rr = (a, b) => a + (b - a) * rnd(), STRIDE = 24;
// [file, where it starts, how long it is]
const CUT = { c0: ['a', 0.3, 5.37], c1: ['a', 5.89, 7.562], c2: ['a', 13.672, 5.3], b0: ['a', 19.192, 6.44], b1: ['a', 25.852, 4.64], b2: ['a', 30.712, 5.03], b3: ['a', 35.962, 9.3], o0: ['a', 45.482, 1.413], o1: ['a', 47.115, 1.306], o2: ['a', 48.64, 1.48], o3: ['a', 50.34, 1.462], o4: ['a', 52.023, 2.889], o5: ['a', 55.131, 2.28], h0: ['a', 57.631, 2.27], h1: ['a', 60.121, 3.849], h2: ['a', 64.191, 3.694], h3: ['a', 68.105, 3.44], y0: ['a', 71.765, 3.166],
  k0: ['a', 75.151, 0.5], k1: ['a', 75.871, 0.5], k2: ['a', 76.591, 0.5], k3: ['a', 77.311, 0.5], k4: ['a', 78.031, 0.5], k5: ['a', 78.751, 0.5], k6: ['a', 79.471, 0.5], k7: ['a', 80.191, 0.5],
  w0: ['b', 0.3, 3.583], e0: ['b', 4.103, 8.205], e1: ['b', 12.528, 10.62], e2: ['b', 23.368, 8.121], r0: ['b', 31.709, 12.6], q0: ['b', 44.529, 3.65], q1: ['b', 48.399, 4.3], u0: ['b', 52.919, 3.05], g0: ['b', 56.189, 6.58] };
// polite applause; real applause; the long one; a short gasp; "oh!"; "ohhh..."; "yes!"; "woah!"; joy; a stadium; whistles; voices going up; talk after a scare; one clap of all hands
const SET = { soft: ['c0', 'c1', 'c2'], hands: ['b0', 'b1', 'b2'], long: ['b3', 'b0'], gasp: ['o0', 'o1', 'o2', 'o3'], ooh: ['o4', 'o5'], aww: ['h0', 'h1', 'h2', 'h3'], yes: ['y0'], woah: ['w0'], joy: ['e0', 'e1', 'e2'], roar: ['r0'], whis: ['q0', 'q1'], rise: ['u0'], talk: ['g0'], one: ['k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7'] };
const LEV = { c0: 1.75, c1: 1.6, c2: 2, h2: 1.4, q0: 1.4, q1: 1.4, u0: 1.25, g0: 1.25 }, GAIN = 1.05;      // (every piece equally loud, then as loud as the rest of the game)

export class Stands {
  constructor(on) { this.on = on; this.buf = {}; this.got = {}; this.live = new Set(); this.last = {}; this.v = -1; this.ac = null; }
  // (thousands of people at once do not get any louder than this: a limiter; what it adds by itself is taken off again)
  start(ac, out) { this.ac = ac; const c = this.out = ac.createDynamicsCompressor(), g = ac.createGain(); c.threshold.value = -9; c.knee.value = 9; c.ratio.value = 4; c.attack.value = 0.004; c.release.value = 0.2; g.gain.value = 0.8; c.connect(g); g.connect(out); }
  get(f) { return this.got[f] || (this.got[f] = fetch(`./audio/crowd_${f}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => this.ac.decodeAudioData(b, ok, no))).then(b => { this.buf[f] = b; if (f === 'bed') this.murmur(); }).catch(() => { setTimeout(() => delete this.got[f], 8000); })); }
  load() { return this.get('a').then(() => this.get('bed')).then(() => this.get('b')); }
  // a stadium that is waiting: the same talk from the left and from the right, at different places
  murmur() { const g = this.bed = this.ac.createGain(); g.gain.value = 0; g.connect(this.out); for (const p of [-0.7, 0.7]) { const s = this.ac.createBufferSource(), q = this.ac.createStereoPanner(); s.buffer = this.buf.bed; s.loop = true; s.loopStart = 0.1; s.loopEnd = 16.1; q.pan.value = p; s.connect(q); q.connect(g); s.start(0, p > 0 ? 8.4 : 1.2); } }
  level(v, tau = 0.5) { if (!this.bed) return; if (!this.on()) v = 0; if (Math.abs(v - this.v) < 0.006 && (v > 0 || this.v === 0)) return; this.v = v; this.bed.gain.setTargetAtTime(v, this.ac.currentTime, tau); }
  // one piece from somewhere in the stands (pan: -1 left, 1 right), v loud, in `at` seconds; never the same one twice in a row
  say(k, v = 1, pan = 0, at = 0, o = {}) {
    if (!this.ac || !this.on() || !(v > 0.02)) return 0; const L = SET[k], c = L[(L.indexOf(this.last[k]) + 1 + Math.floor(rnd() * (L.length - 1 || 1))) % L.length], [f, from, len] = CUT[c], b = this.buf[f]; if (!b) { this.get(f); return 0; }
    this.last[k] = c; const ac = this.ac, r = (o.rate || 1) * rr(0.97, 1.03), t = ac.currentTime + at + 0.005, s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), d = Math.min(len / r, (o.dur || 99) + 0.8), V = v * (LEV[c] || 1) * GAIN;
    s.buffer = b; s.playbackRate.value = r; p.pan.value = cl(pan + rr(-0.08, 0.08), -1, 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(V, t + (o.fade || 0.012)); if (o.dur && o.dur < len / r - 0.3) g.gain.setTargetAtTime(0, t + o.dur * 0.72, 0.18 + o.dur * 0.09);
    s.connect(g); g.connect(p); p.connect(this.out); s.start(t, from, d * r); const q = { s, g, t }; this.live.add(q); s.onended = () => { this.live.delete(q); try { p.disconnect(); } catch (e) {} }; return d;
  }
  // everything that is still going on dies away
  quiet(tau = 0.3) { if (!this.ac) return; const t = this.ac.currentTime; for (const { s, g, t: t0 } of this.live) { try { g.gain.cancelScheduledValues(t); if (t0 > t) g.gain.setValueAtTime(0, t); else g.gain.setTargetAtTime(0, t, tau); s.stop(t + tau * 6); } catch (e) {} } this.live.clear(); }
  hush() { this.quiet(0.07); this.level(0, 0.09); }
}

const UP = new Set(['clap3', 'clap4', 'cheer', 'pump']), ONCE = new Set(['up', 'down', 'gasp', 'head', 'palm', 'yes', 'what', 'sip', 'ola']);
export function createCrowd(snd) {
  const U = fansU; let F = null, P = null, K = null, N = [], n = 0, now = 0, ph = null, phT = 0, local = 0, tens = 0, driftT = 0, lastOoh = -9, lastBig = -99, rise = 0, uni = null, focus = null, focusT = -9, party = 0, shirts = null;
  const S = { side: null, gr: null, nb: null, busy: null, base: null };
  const name = i => N[P.M[i * STRIDE + 12]], bell = () => rnd() + rnd() + rnd() - 1.5, len = k => K[k].len;

  // new people have come in: who is for whom, who came with whom, who sits next to whom
  function attach(f) {
    F = f || null; if (!F) { n = 0; return; } P = F.P; K = F.K; n = P.n; N = []; for (const k in K) N[K[k].id] = k; now = U.uNow.value;
    S.side = P.side; S.gr = new Float32Array(n); S.nb = new Int32Array(n).fill(-1); S.busy = new Float32Array(n); S.fan = new Float32Array(n); S.sh = new Float32Array(n); S.sh2 = new Float32Array(n);
    for (let i = 0; i < n;) { const k = 1 + Math.floor(rnd() * 3.6), r = rnd(), g = rr(-0.5, 0.5); for (let j = 0; j < k && i < n; j++, i++) { const x = P.seats[i][0], own = x > 0 ? 1 : -1; S.side[i] = r < 0.62 && Math.abs(x) > 0.9 ? own : r < 0.95 ? 0 : -own; S.gr[i] = g; P.e[i] = cl(P.e[i] * 0.75 + 0.125 + g * 0.35, 0, 0.999); } }
    for (let i = 0; i < n; i++) { const a = P.seats[i], c = Math.cos(a[3]), s = Math.sin(a[3]); S.fan[i] = rnd(); S.sh[i] = P.M[i * STRIDE + 4]; S.sh2[i] = P.M[i * STRIDE + 8]; for (const j of [i - 1, i + 1]) { const b = P.seats[j]; if (b && Math.abs(b[1] - a[1]) < 0.1 && Math.abs((b[0] - a[0]) * c - (b[2] - a[2]) * s - 0.64) < 0.1) S.nb[i] = j; } }
    if (shirts) teams(shirts); ph = undefined;
  }
  // the colours of the two players in the stands
  function teams(c) { shirts = c; if (!F) return; for (let i = 0; i < n; i++) { const o = i * STRIDE, a = S.side[i], on = c && a && S.fan[i] < (F.lit ? 0 : 0.45), q = on ? c[a > 0 ? 0 : 1] : null; P.M[o + 4] = on ? F.wear(i, q) : S.sh[i]; P.M[o + 8] = on && S.fan[i] < 0.2 ? F.wear(i, '#f4f4f0') : S.sh2[i]; } F.dirty(); }
  const isUp = i => { const k = name(i), o = i * STRIDE; if (UP.has(k)) return true; const q = (now - P.M[o + 13]) * P.M[o + 14] / len(k); return k === 'up' ? q > 0.45 : k === 'down' ? q < 0.5 : false; };
  const watching = i => P.e[i] < tens ? (P.e[i] < tens * 0.4 ? 'tense' : 'lean') : N[P.base[i]];
  const put = (i, k, t, fade, sp = 1) => F.go(i, k, t, fade, sp, ONCE.has(k) ? 0 : rnd() * len(k));
  // one after the other: [movement, seconds, speed]; getting up and sitting down come by themselves, and at the end one goes on watching
  function act(i, at, list) {
    let up = isUp(i), t = now + at, first = name(i) === 'cross' ? 0.5 : 0; F.clear(i);
    for (const [k, sec, sp = 1] of list) {
      if (UP.has(k) && !up) { const s = rr(1.05, 1.35); put(i, 'up', t, first || 0.22, s); t += len('up') / s - 0.22; up = true; }
      else if (!UP.has(k) && up) { put(i, 'down', t, 0.32); t += len('down') - 0.25; up = false; }
      put(i, k, t, first || (ONCE.has(k) ? 0.17 : 0.3), sp); first = 0; t += sec;
    }
    if (up) { const s = rr(0.92, 1.12); put(i, 'down', t, 0.35, s); t += len('down') / s - 0.2; }
    put(i, watching(i), t, list.length ? 0.45 : first || 0.6, rr(0.8, 1.15)); S.busy[i] = t + 0.3;
  }
  // back to the seats before the next serve
  function settle(sec = 1.2) { if (F) for (let i = 0; i < n; i++) if (S.busy[i] > now + 0.4) act(i, rnd() * sec * (0.4 + 0.6 * P.e[i]), []); }

  const hand = () => rr(0.86, 1.16), late = i => P.lag[i] * 0.7 + 0.22 * (S.gr[i] + 0.5) + 0.04, stop = v => Math.max(1, 1.9 + 2.3 * v + bell() * 0.9);
  // a point. w: who won it; x: how good it was (0.1 a simple mistake ... 1.7 the last of a great match); big: 1 a game, 2 a set, 3 the match
  function point({ w, x = 0, reason = '', big = 0, key = false }) {
    if (big === 3) return final(w); const good = reason === 'winner' || reason === 'ace', v = cl(x + (key ? 0.3 : 0), 0, 1.5), s = w === 0 ? 1 : -1, R = w === local ? 1 : -1, dbl = reason === 'double'; lastBig = now; rise = 0;
    if (reason === 'penalty') { snd.say('gasp', 0.7, 0, 0.05); snd.say('aww', 0.5, -R * 0.5, 0.35); snd.say('whis', 0.4, R * 0.5, 0.9); snd.say('talk', 0.4, -R * 0.4, 1.2); }
    else if (good || v >= 0.5) {
      const q = 0.5 + 0.42 * v, dur = 2.3 + 2.5 * v; snd.say('aww', 0.22 + 0.2 * v, -R * 0.65, 0.06);
      if (v > 0.95) { snd.say('joy', q * 0.95, R * 0.35, 0.1); if (v > 1.1) { snd.say('woah', q * 0.6, -R * 0.4, 0.05); snd.say('whis', 0.42, R * 0.6, rr(0.9, 1.6)); } } else if (v > 0.68) snd.say(rnd() < 0.5 ? 'woah' : 'yes', q * 0.85, R * 0.45, 0.08); else snd.say('yes', q * 0.55, R * 0.55, 0.12);
      snd.say(v > 1 ? 'long' : 'hands', q, R * 0.6, 0.2, { dur }); snd.say(v > 0.75 ? 'hands' : 'soft', q * 0.7, -R * 0.6, 0.45, { dur: dur * 0.85 });
    } else {
      snd.say('aww', dbl ? 0.46 : 0.24 + 0.4 * v, -R * 0.45, 0.05); if (dbl) snd.say('soft', 0.26, R * 0.6, 0.8, { dur: 1.6 });
      else { snd.say('soft', 0.5 + 0.5 * v, R * 0.55, 0.42, { dur: 2 + 2 * v }); if (v > 0.18) snd.say('hands', 0.24 + 0.55 * v, R * 0.35, 0.5, { dur: 1.9 + 2.2 * v }); }
    }
    if (F) for (let i = 0; i < n; i++) {
      const a = S.side[i] * s, e = P.e[i], d = late(i), T = stop(v), r = rnd();
      if (reason === 'penalty') { if (r < 0.3) act(i, d, [[r < 0.2 ? 'what' : 'gasp', 1.9]]); continue; }
      if (a > 0) {
        const jump = good ? 0.1 + 0.55 * v : 0.5 * (v - 0.3);
        if (e < jump) act(i, d, [[r < 0.42 ? 'cheer' : r < 0.6 ? 'pump' : r < 0.75 ? 'clap4' : 'clap3', rr(0.9, 1.5 + v)], ['clap3', Math.max(0.7, T - 1.4), hand()]]);
        else if (good && e < jump + 0.28) act(i, d, [['yes', 1.55], [v > 0.5 ? 'clap2' : 'clap1', Math.max(0.8, T - 1.2), hand()]]);
        else if (r < (dbl ? 0.3 : good ? 0.96 : 0.74)) act(i, d + 0.12, [[v > 0.45 || r < 0.25 ? 'clap2' : 'clap1', T, hand()]]);
      } else if (a === 0) {
        if (good || v > 0.45) { if (e < 0.6 * (v - 0.4)) act(i, d + 0.25, [['clap3', T * 0.9, hand()]]); else if (r < 0.88) act(i, d + 0.18, [[v > 0.6 ? 'clap2' : 'clap1', T * 0.9, hand()]]); }
        else if (!dbl && r < 0.42) act(i, d + 0.35, [['clap1', T * 0.8, hand()]]); else if (r > 0.9) act(i, d, [['what', 1.8]]);
      } else {
        const hurt = (good ? 0.24 : 0.36) + 0.3 * v, nice = good || v > 0.5;
        if (r < hurt) act(i, d * 0.8, [[r < hurt * 0.3 ? 'head' : r < hurt * 0.68 ? 'palm' : 'what', r < hurt * 0.3 ? 2.6 : r < hurt * 0.68 ? 2.3 : 1.8], ...(nice && rnd() < 0.5 ? [['clap1', T * 0.6, hand()]] : [])]); else if (nice && r < hurt + 0.42) act(i, d + 0.5, [['clap1', T * 0.7, hand()]]);
      }
    }
  }
  // the match is over: nobody stays in his seat
  function final(w) {
    const s = w === 0 ? 1 : -1, R = w === local ? 1 : -1; if (now - lastBig < 3 && party) return; lastBig = now; party = now + 12;
    snd.say('roar', 0.95, 0, 0.08); snd.say('joy', 0.9, R * 0.5, 0.15); snd.say('aww', 0.4, -R * 0.65, 0.05); snd.say('long', 0.85, -R * 0.55, 0.5); snd.say('long', 0.8, R * 0.6, 1.3); snd.say('whis', 0.5, R * 0.6, 1.4); snd.say('joy', 0.75, -R * 0.35, 3.2); snd.say('whis', 0.4, -R * 0.4, 4.6); snd.say('hands', 0.8, R * 0.5, 6.2); snd.say('hands', 0.7, -R * 0.5, 6.8);
    if (F) for (let i = 0; i < n; i++) { const a = S.side[i] * s, d = late(i), r = rnd(), joy = () => ['cheer', 'clap4', 'pump', 'clap3'][Math.floor(rnd() * 4)];
      if (a > 0) act(i, d * 0.7, [[r < 0.6 ? 'cheer' : 'pump', rr(1.6, 3)], [joy(), rr(1.5, 3)], ['clap3', rr(2, 4), hand()], [joy(), rr(1.2, 2.5)], ['clap3', rr(2, 5), hand()]]);
      else if (a === 0) act(i, d + 0.3, [[r < 0.25 ? 'cheer' : 'clap3', rr(2, 3.5), hand()], [r > 0.8 ? 'clap4' : 'clap3', rr(4, 9), hand()]]);
      else act(i, d * 0.7, [[r < 0.35 ? 'head' : r < 0.65 ? 'palm' : 'what', r < 0.35 ? 2.6 : r < 0.65 ? 2.3 : 1.8], ...(r > 0.2 ? [['clap3', rr(3, 8), hand()]] : [['clap1', 3, hand()]])]); }
  }
  // while the ball is in play: a gasp, a hand in front of the mouth (v: 0.3 a little ... 1 unbelievable)
  function ooh(v = 0.6, late0 = 0) {
    if (now - lastOoh < (v > 0.85 ? 0.5 : 1.3)) return; lastOoh = now; snd.say(v > 0.75 ? 'ooh' : 'gasp', 0.32 + 0.4 * v, rr(-0.5, 0.5), late0 + 0.02); if (v > 0.55) snd.say('gasp', 0.2 + 0.35 * v, rr(-0.6, 0.6), late0 + rr(0.03, 0.12));
    if (F) for (let i = 0; i < n; i++) { if (S.busy[i] > now) continue; const r = rnd(); if (r < 0.05 + 0.15 * v) act(i, late0 + P.lag[i] * 0.4, [['gasp', rr(1.6, 2.1)]]); else if (r < 0.12 + 0.28 * v) act(i, late0 + P.lag[i] * 0.6, [['lean', rr(1.2, 3)]]); }
  }
  // the lights go out for a super shot: they jump up, hold their breath, hold their phones up
  function awe() {
    if (now - lastOoh < 0.6) return; lastOoh = now; snd.say('ooh', 0.72, rr(-0.3, 0.3), 0.04); snd.say('gasp', 0.55, rr(-0.6, 0.6), 0.10); snd.say('yes', 0.40, rr(-0.6, 0.6), 0.22);
    if (F) for (let i = 0; i < n; i++) { const r = rnd(), d = P.lag[i] * 0.45; if (r < 0.34) act(i, d, [['cheer', rr(0.9, 1.7)]]); else if (r < 0.52) act(i, d, [['gasp', rr(1.4, 2.0)]]); else if (r < 0.70) act(i, d, [['pump', rr(0.8, 1.4)]]); else if (r < 0.84) act(i, d, [['lean', rr(1.2, 2.2)]]); }
  }
  // the hawk-eye: all of them clap together, faster and faster, until the picture shows it (sec), and then one half is happy
  function hawk({ by, good, sec = 1.6 }) {
    const H = [0.42, 0.80, 1.12, 1.38, sec]; uni = { t: now, H }; snd.quiet(0.12); for (let j = 0; j < H.length - 1; j++) for (const p of [-0.6, 0.6]) snd.say('one', 0.55 + 0.13 * j, p, H[j] - 0.02);
    if (F) for (let i = 0; i < n; i++) if (rnd() < 0.86) act(i, P.lag[i] * 0.22, [['slow', sec + rr(0.05, 0.3)]]);
    const w = good ? by : 1 - by, s = w === 0 ? 1 : -1, R = w === local ? 1 : -1; lastBig = now + sec;
    snd.say(good ? 'joy' : 'yes', good ? 0.75 : 0.5, R * 0.45, sec + 0.05, { dur: 3 }); snd.say('aww', 0.55, -R * 0.5, sec + 0.03); snd.say('hands', 0.6, R * 0.55, sec + 0.3, { dur: 2.2 }); snd.say('soft', 0.45, -R * 0.5, sec + 0.5, { dur: 2 });
    if (F) uni.then = () => { for (let i = 0; i < n; i++) { const a = S.side[i] * s, r = rnd(), d = P.lag[i] * 0.6; if (a > 0) act(i, d, r < 0.35 && good ? [['cheer', 1.3], ['clap3', 1, hand()]] : r < 0.6 ? [['yes', 1.5], ['clap2', 1, hand()]] : [['clap2', rr(1.4, 2.4), hand()]]); else if (a === 0) { if (r < 0.7) act(i, d + 0.2, [['clap1', rr(1.2, 2.2), hand()]]); } else if (r < 0.6) act(i, d, [[r < 0.2 ? 'head' : r < 0.42 ? 'palm' : 'what', 2]]); } };
  }
  // somebody shows off (his half likes it, the other one does not), or takes it out on the racket
  function taunt(i0, loud) { const s = i0 === 0 ? 1 : -1, R = i0 === local ? 1 : -1; snd.say(loud ? 'joy' : 'yes', loud ? 0.75 : 0.55, R * 0.55, 0.15, { dur: loud ? 3.4 : 0 }); snd.say('aww', 0.32, -R * 0.6, 0.3); snd.say('whis', loud ? 0.42 : 0.3, loud ? R * 0.5 : -R * 0.5, 0.55); if (loud) { snd.say('hands', 0.7, R * 0.6, 0.3, { dur: 3 }); snd.say('hands', 0.55, -R * 0.3, 0.6, { dur: 2.6 }); }
    if (F) for (let i = 0; i < n; i++) { const a = S.side[i] * s, r = rnd(), d = 0.15 + late(i); if (a > 0) { if (r < (loud ? 0.5 : 0.18)) act(i, d, [[r < 0.1 ? 'pump' : 'cheer', rr(1, 2)], ['clap3', rr(0.8, 1.8), hand()]]); else if (r < 0.7) act(i, d, r < 0.45 ? [['yes', 1.5]] : [['clap2', rr(1.5, 2.6), hand()]]); } else if (a < 0) { if (r < 0.3) act(i, d, [['what', 1.9]]); } else if (r < (loud ? 0.6 : 0.25)) act(i, d + 0.2, [['clap2', rr(1.2, 2.4), hand()]]); } }
  function racket(at = 0) { snd.say('ooh', 0.7, 0, at + 0.03); snd.say('gasp', 0.6, rr(-0.5, 0.5), at + 0.06); snd.say('whis', 0.36, rr(-0.6, 0.6), at + 0.8); snd.say('talk', 0.45, rr(-0.4, 0.4), at + 0.9); if (F) for (let i = 0; i < n; i++) { const r = rnd(); if (r < 0.62) act(i, at + P.lag[i] * 0.5, [[r < 0.36 ? 'gasp' : r < 0.52 ? 'what' : 'head', r < 0.36 ? 2.1 : r < 0.52 ? 1.9 : 2.6]]); } }
  // just applause, as much as v (practice, a prize)
  function clap(v = 0.5) { if (now - lastBig < 2) return; lastBig = now - 1; const dur = 1.8 + 1.8 * v; snd.say(v > 0.6 ? 'hands' : 'soft', 0.45 + 0.4 * v, 0.5, 0.05, { dur }); snd.say('soft', 0.35 + 0.35 * v, -0.5, 0.25, { dur }); if (v > 0.9) snd.say('yes', 0.6, 0, 0.05); if (F) for (let i = 0; i < n; i++) if (rnd() < 0.45 + 0.4 * v) act(i, late(i), [[v > 0.8 && P.e[i] < 0.3 ? 'clap3' : v > 0.6 ? 'clap2' : 'clap1', stop(v * 0.6) * 0.9, hand()]]); }
  // the players walk on: applause for both, and then each half for its own
  function open() { lastBig = now; snd.say('long', 0.7, -0.5, 0.2); snd.say('hands', 0.7, 0.55, 0.35); snd.say('joy', 0.5, 0.1, 0.3); snd.say('whis', 0.4, -0.4, 1.7); if (F) for (let i = 0; i < n; i++) { const e = P.e[i]; act(i, late(i) + 0.2, e < 0.3 ? [['clap3', rr(4, 7), hand()]] : [['clap2', rr(3, 7), hand()]]); } }
  function called(i0, pos) { if (pos) { focus = pos; focusT = now; } const s = i0 === 0 ? 1 : -1, R = i0 === local ? 1 : -1; snd.say('joy', 0.7, R * 0.5, 0.1, { dur: 3 }); snd.say('hands', 0.6, R * 0.6, 0.2, { dur: 2.6 }); snd.say('soft', 0.5, -R * 0.6, 0.4, { dur: 2.4 }); snd.say('whis', 0.36, R * 0.6, 0.9); if (F) for (let i = 0; i < n; i++) { const a = S.side[i] * s, r = rnd(); if (a > 0) act(i, late(i), r < 0.45 ? [[r < 0.3 ? 'cheer' : 'pump', rr(1.2, 2.2)], ['clap3', rr(1, 2), hand()]] : r < 0.65 ? [['yes', 1.5], ['clap2', 1.4, hand()]] : [['clap2', rr(2, 3.4), hand()]]); else if (r < 0.7) act(i, late(i) + 0.2, [['clap1', rr(1.6, 3), hand()]]); } }
  // the prize: everybody again, and with a cup the wave goes round the stadium
  function prize(w, champ) { const R = w === local ? 1 : -1; if (now - lastBig > 3) final(w); party = now + 13; snd.say('joy', 0.8, R * 0.4, 0.4); snd.say('long', 0.8, -R * 0.5, 0.6); snd.say('long', 0.75, R * 0.55, 2); if (champ) { snd.say('roar', 0.8, 0, 2.6); snd.say('joy', 0.7, -R * 0.4, 5); } if (F && champ) for (let i = 0; i < n; i++) { const a = P.seats[i], k = (Math.atan2(a[0], a[2]) / 6.28318 + 1) % 1, t = 5.5 + k * 5.2; F.clear(i); act(i, late(i), [['clap3', Math.max(0.8, t - 3.2 - late(i)), hand()]]); for (const m of [0, 1]) put(i, 'ola', now + t + m * 5.2, 0.2); put(i, watching(i), now + t + 5.2 + 1.8, 0.4); S.busy[i] = now + t + 7.4; } }
  // for a picture between two points: somebody of the happy half, in one of the lower rows, with others around (free(place): nothing stands in the way)
  function pick(w, free) { if (!F) return null; const s = w === 0 ? 1 : -1; for (let k = 0; k < 90; k++) { const i = Math.floor(rnd() * n), a = P.seats[i]; if (S.side[i] !== s || a[0] * s < 1 || F.hide(a[4]) || a[1] < 1.8 || a[1] > 4.5 || !P.seats[i + 2] || Math.abs(P.seats[i + 2][1] - a[1]) > 0.1 || (S.busy[i] < now + 1 && k < 60) || !free(a)) continue; return a; } return null; }
  function off() { snd.hush(); party = 0; uni = null; tens = 0; ph = undefined; settle(0.4); }

  // every frame. st: phase of the match (null: none), ball, live, rally, key (a decisive point), local, who (where the winner / the server is), rest
  function tick(dt, st) {
    now = U.uNow.value += dt; local = st.local || 0; const p = st.phase;
    if (p !== ph) { if (p === 'serveReady' && !party && ph != null) { settle(1.1); snd.quiet(0.7); } ph = p; phT = now; if (p === 'inPlay') rise = 0; } if (party && now > party) party = 0;
    const live = p === 'inPlay' && st.live, t = now - phT; tens += ((p === 'inPlay' ? cl((st.rally - 4) * 0.055, 0, 0.5) + (st.key ? 0.28 : 0.04) : p === 'serveReady' ? (st.key ? 0.34 : 0.07) : 0.03) - tens) * Math.min(1, dt * 1.5);
    // a rally that goes on and on: the voices go up
    if (live && st.rally >= 9 && st.rally - rise >= 4) { rise = st.rally; snd.say('rise', cl(0.16 + 0.028 * st.rally, 0, 0.62), rr(-0.4, 0.4), 0.05, { fade: 0.4 }); }
    snd.level(p == null ? 0 : p === 'inPlay' ? (st.key ? 0.045 : 0.085 + cl((st.rally - 4) * 0.02, 0, 0.23)) : p === 'serveReady' ? (st.key ? 0.06 : 0.14) : p === 'hawk' ? 0.32 : p === 'fault' ? 0.2 : 0.42, p === 'serveReady' ? 0.9 : p === 'inPlay' ? 0.7 : 0.8);      // (a stadium gets quiet, it is never cut off)
    // all hands together
    if (uni) { const a = now - uni.t, H = uni.H; let j = 0; while (j < H.length - 1 && a >= H[j]) j++; const t0 = j ? H[j - 1] : H[0] - 0.4, t1 = H[j]; U.uUni.value = cl((a - t0) / (t1 - t0), 0, 0.999); if (a >= H[H.length - 1]) { const f = uni.then; uni = null; if (f) f(); } }
    if (!F) return;
    // where they look: at the ball, at whoever won it, at the server
    if (st.who) { focus = st.who; focusT = now; } const see = live && st.ball ? st.ball : p === 'serveReady' && st.server ? st.server : focus && now - focusT < 4 ? focus : null; if (see) { const y = see.y || 1.2; U.uSee.value.x += (see.x - U.uSee.value.x) * Math.min(1, dt * 8); U.uSee.value.z += (see.z - U.uSee.value.z) * Math.min(1, dt * 8); U.uSee.value.y += (y - U.uSee.value.y) * Math.min(1, dt * 8); U.uSee2.value.lerp(U.uSee.value, Math.min(1, dt * 3)); }
    U.uGaze.value += ((live ? 1 : p === 'serveReady' ? 0.92 : p === 'pointOver' || p === 'hawk' ? 0.75 : p == null ? 0.25 : 0.6) - U.uGaze.value) * Math.min(1, dt * 1.8);
    // in between nobody sits like a doll: some lean forward when it gets close, some talk, drink, cross their legs
    driftT -= dt; if (driftT > 0) return; driftT = 0.12; const idle = p !== 'inPlay' && p !== 'serveReady' && p !== 'hawk' && (p == null || t > 2);
    for (let k = Math.ceil(n * 0.012); k > 0; k--) { const i = Math.floor(rnd() * n); if (S.busy[i] > now) continue; const r = rnd();
      if (party) { act(i, 0, [[r < 0.3 ? 'cheer' : r < 0.45 ? 'pump' : r < 0.6 ? 'clap4' : 'clap3', rr(2, 5), hand()]]); continue; }
      if (idle && r < 0.17) { const j = S.nb[i]; if (j >= 0 && S.busy[j] < now) { const d = rr(2.5, 6.5); act(i, 0, [['talk', d, rr(0.85, 1.15)]]); act(j, 0.25, [['talk2', d, rr(0.85, 1.15)]]); } continue; }
      if (r < (idle ? 0.22 : p === 'serveReady' ? 0.03 : 0.004)) { act(i, 0, [['sip', 3]]); continue; }
      if (idle && r < 0.4) P.base[i] = K[['sit', 'sit', 'sit2', 'lean', 'cross', 'cross', 'fold'][Math.floor(rnd() * 7)]].id; const want = watching(i); if (name(i) !== want) put(i, want, now, rr(0.6, 1), rr(0.8, 1.15)); }
  }
  return { attach, teams, point, final, ooh, awe, hawk, taunt, racket, clap, open, called, prize, pick, off, settle, tick, get F() { return F; }, get tens() { return tens; }, S, act };
}
