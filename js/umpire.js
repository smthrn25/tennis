// The chair umpire and the line judge: recorded lines (tools/umpire.py) over the loudspeakers of the stadium. The page plays them itself and
// does not ask for the voice of the system: on an iPhone that one takes the speaker away from every other sound while it talks (WebKit gave it
// an audio session of its own only after Safari 26), so the crowd and the ball broke off at every score.
// One file per language, a list of names and places first, then every line as a little mp3; a line is unpacked when it is called.
export class Umpire {
  constructor(settings, duck) { this.s = settings; this.duck = duck; this.got = {}; this.buf = new Map(); this.n = 0; this.end = 0; this.cur = null; this.ac = null; }
  start(ac, out, hall) { if (this.ac) return; this.ac = ac; const b = this.bus = ac.createGain(); b.gain.value = 1.25; b.connect(out); if (hall) { const s = ac.createGain(); s.gain.value = 0.32; b.connect(s); s.connect(hall); } if (this.want) this.load(); }
  load(l = this.s.voice) {
    this.want = true; if (!this.ac || (l !== 'en' && l !== 'zh')) return Promise.resolve(null);
    return this.got[l] || (this.got[l] = fetch(`./audio/ump_${l}.bin`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => {
      const n = new DataView(b).getUint32(0, true), p = { l, b, o: 4 + n, H: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) }; this.clip(p, 'out'); this.clip(p, 'fault'); return p; }).catch(() => { delete this.got[l]; return null; }));
  }
  clip(p, k) {
    const at = q => Object.prototype.hasOwnProperty.call(p.H, q) ? p.H[q] : null, h = at(k) || at(k.replace(/(srv|rcv)$/, '')); if (!h) return null; const id = p.l + k; let b = this.buf.get(id); if (b) return b;
    b = new Promise((ok, no) => this.ac.decodeAudioData(p.b.slice(p.o + h[0], p.o + h[0] + h[1]), ok, no)).catch(() => { this.buf.delete(id); return null; });
    this.buf.set(id, b); if (this.buf.size > 24) this.buf.delete([...this.buf.keys()].find(q => !/(out|fault)$/.test(q))); return b;
  }
  // k: the name of the line. What is almost over is finished first ("Out!" .. "Thirty fifteen"), anything longer is broken off
  say(k) {
    if (!this.ac || this.s.voice === 'off') return; const my = ++this.n, asked = this.ac.currentTime;
    this.load().then(p => p && this.clip(p, k)).then(b => {
      if (!b || my !== this.n || document.hidden || this.ac.currentTime - asked > 2.5) return; const t = this.ac.currentTime, left = this.end - t; let at = t + 0.02;
      if (left > 0) { if (left < 0.9) at = this.end + 0.12; else this.stop(0.06); }
      const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.connect(g); g.connect(this.bus); s.onended = () => g.disconnect(); s.start(at); this.cur = { s, g }; this.end = at + Math.max(0.2, b.duration - 0.28); if (this.duck) this.duck(0.5, at - t + b.duration - 0.25, 0.1, 0.45);      // (the stands get softer, not cut off)
    });
  }
  stop(d) { const c = this.cur, t = this.ac.currentTime; this.cur = null; this.end = 0; if (c) { c.g.gain.setTargetAtTime(0, t, d / 3); try { c.s.stop(t + d * 2); } catch (e) {} } }
  hush() { this.n++; if (this.ac) this.stop(0.08); }
}
