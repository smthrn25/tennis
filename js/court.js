// What is heard on the court itself: the ball on the strings, the bounce, the net, shoes, a racket through the air, the players' voices (human
// edition). Real recordings, cut by tools/court_audio.py into one file of plain samples, so that a blow begins on the very sample it is asked for.
// Every sound is a few recordings that never come twice in a row, a little higher or lower each time; how hard, how clean and how far
// decides how bright, how heavy and how much of the stadium comes back.
const cl = (v, a, b) => v < a ? a : v > b ? b : v, R = Math.random, rr = (a, b) => a + (b - a) * R();
const KIND = { serve: 'sv', smash: 'sv', flat: 'sv', drive: 'fh', lob: 'fh', slice: 'sl', drop: 'sl', volley: 'sl', dive: 'sl', tweener: 'sl' };
const TOUCH = { slice: 0.8, drop: 0.55, volley: 0.92, dive: 0.72, tweener: 0.75, lob: 0.8 };

export class Court {
  constructor(settings, FO) { this.s = settings; this.FO = FO; this.last = {}; this.H = null; this.ac = null; this.lvl = 1; }
  start(ac) { this.ac = ac; this.load(); }
  load() {
    return this.got || (this.got = fetch('./audio/court.bin?h=1').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => {
      const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), I = new Int16Array(b, 4 + n), B = this.buf = {};
      for (const k in H) B[k] = H[k].map(([o, l]) => { const q = this.ac.createBuffer(1, l, 32000), d = q.getChannelData(0); for (let i = 0; i < l; i++) d[i] = I[o + i] / 32768; return q; }); this.H = H;
    }).catch(() => { this.got = null; this.no = (this.no || 0) + 1; if (this.no < 4) setTimeout(() => this.load(), 6000); }));
  }
  get ready() { return !!this.H; }
  // one recording of the kind k, v loud, into `to` (a place of the room, Foley.out)
  one(to, k, v, { r = 1, spread = 0.03, low = 0, high = 0, at = 0 } = {}) {
    const L = this.buf[k], ac = this.ac, n = L.length; let i = Math.floor(R() * n); if (n > 1 && i === this.last[k]) i = (i + 1 + Math.floor(R() * (n - 1))) % n; this.last[k] = i;
    const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at, rt = r * rr(1 - spread, 1 + spread), N = [s, g]; s.buffer = L[i]; s.playbackRate.value = rt; g.gain.value = v * this.lvl * rr(0.92, 1.06); let o = s;
    if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.Q.value = 0.5; o.connect(f); o = f; N.push(f); } if (high) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = high; o.connect(f); o = f; N.push(f); }
    o.connect(g); g.connect(to); s.start(t); this.FO.over(t + L[i].duration / rt + 0.05, to, ...N); return i;
  }
  // the ball on the strings. cls: how clean; c: how much it was charged; kmh: how fast it goes away
  hit(type, cls, c = 0, kmh = 90) {
    const F = this.FO, p = cl((kmh - 60) / (KIND[type] === 'sv' ? 85 : 62) + Math.min(1, c) * 0.12, 0, 1.1), fine = cls === 'perfect', bad = cls === 'poor' || type === 'frame', at = F.nx, touch = TOUCH[type] || 1;
    const echo = (0.10 + 0.34 * p + (fine ? 0.1 : 0)) * (bad ? 0.5 : 1); if (at) at[2] = echo; const to = F.out(echo);
    if (type === 'frame') { this.one(to, 'fr', 0.8); this.one(to, 'sl', 0.5, { r: 0.8, low: 1300 }); return; }
    this.one(to, KIND[type] || 'fh', (0.46 + 0.5 * p) * touch * (bad ? 0.74 : c > 1.05 ? 0.85 : 1),      // (a super shot brings a weight of its own)
      { r: 1.05 - 0.09 * p - (bad ? 0.12 : fine ? -0.03 : 0), low: bad ? 950 + 500 * p : fine ? 0 : 4200 + 6000 * p });
    const w = (c > 1.05 ? 0.4 : cl(p - 0.22, 0, 1) * 0.95 + (fine ? 0.1 : 0)) * (bad ? 0.4 : 1) * (touch < 1 ? 0.45 : 1); if (w > 0.05) this.one(to, 'hv', w * this.heavy, { r: 1.08 - 0.12 * p });
    if (fine) this.one(to, 'sn', (0.62 + 0.5 * p) * touch * this.snap); if (bad) this.one(to, 'fr', 0.16 + 0.1 * p, { r: 0.8, low: 1900 });
  }
  heavy = 1; snap = 1;
  // sf: 'hard', 'clay', 'grass'; v 0 .. 1 how hard it comes down
  bounce(sf, v) { const k = sf === 'clay' ? 'bc' : sf === 'grass' ? 'bg' : 'bh'; this.one(this.FO.out(0.12), k, 0.09 + 0.66 * v, { r: 1.05 - 0.1 * v, low: 1800 + 9000 * v * v + 1500 * v, spread: 0.05 }); }
  wall(v) { const o = this.FO.out(0.3); this.one(o, 'bg', 0.25 + 0.4 * v, { r: 0.62, low: 1500 }); this.one(o, 'hv', 0.25 * v, { r: 0.8 }); }
  net(clip) { const o = this.FO.out(0.15); if (clip) this.one(o, 'tp', 0.75); else this.one(o, 'nt', 0.8); }
  // a foot comes down: mv m/s; w: whose (1 the player's own)
  step(sf, mv, w = 1) { const v = cl((mv - 0.8) / 5, 0, 1); this.one(this.FO.out(0.06), sf === 'clay' ? 'pc' : sf === 'grass' ? 'pg' : 'ph', (0.1 + 0.36 * v) * w, { r: 0.94 + 0.12 * v, low: 2200 + 6000 * v, spread: 0.09 }); }
  land(sf, w = 1) { const o = this.FO.out(0.12); this.one(o, sf === 'clay' ? 'pc' : sf === 'grass' ? 'pg' : 'ph', 1.0 * w, { r: 0.8 }); this.one(o, 'hv', 0.2 * w, { r: 0.7, low: 500 }); }
  // a hard stop. k 0 .. 1 how fast it was before: rubber only cries out when somebody really comes to a halt from a run, the rest is a scuff
  stop(sf, w = 1, k = 1) { const o = this.FO.out(0.14); if (sf === 'hard') { if (R() < 0.75 * k * k) this.one(o, 'sq', (0.3 + 0.3 * k) * w, { spread: 0.1 }); this.one(o, 'dh', (0.14 + 0.3 * k) * w, { spread: 0.08 }); } else this.slide(sf, w * (0.25 + 0.6 * k), o); }
  slide(sf, w = 1, o = this.FO.out(0.14)) { if (sf === 'hard') this.one(o, 'dh', 0.7 * w, { spread: 0.08 }); else this.one(o, 'dc', (sf === 'clay' ? 0.95 : 0.6) * w, { r: sf === 'clay' ? 1 : 0.85, low: sf === 'clay' ? 0 : 2600, spread: 0.08 }); }
  fall(sf, w = 1) { const o = this.FO.out(0.15); this.one(o, 'fl', 0.68 * w, { low: sf === 'hard' ? 0 : 1800 }); this.one(o, 'dc', 0.7 * w, { at: 0.08, r: 0.85, low: sf === 'clay' ? 0 : 3200 }); }
  whoosh(v) { this.one(this.FO.out(0.05), 'wh', 0.95 * Math.min(1.2, v), { r: 0.85 + 0.25 * v, spread: 0.07 }); }
  // who: { f: a woman, r: how high this one's voice is }; big: with all there is
  voice(who, big, v = 1) { if (!this.ready || this.s.grunt === '0') return; this.one(this.FO.out(0.24), (who.f ? 'f' : 'm') + (big ? 2 : 1), 0.62 * v, { r: who.r || 1, spread: 0.025 }); }
  breath(n = 3, v = 1) { if (!this.ready || this.s.grunt === '0') return; const o = this.FO.out(0.04); for (let i = 0; i < n; i++) this.one(o, 'br', 0.8 * v * (1 - 0.18 * i), { at: i * 0.52 + rr(0, 0.05), r: 0.86, spread: 0.06 }); }
}
