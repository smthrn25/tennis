// Recorded sound: crowd recordings and two music loops (all CC0, credits in README). Everything here is optional:
// until a file has loaded (or if it cannot), the caller falls back to the synthesised sounds.
const FILES = { cheer: 'cheer', roar: 'roar', clap: 'clap', claps: 'clap_s', gasp: 'gasp', murmur: 'murmur', menu: 'menu', show: 'show' };
// music loops start 0.1 s into the file and are bar-exact (128 and 125 beats a minute)
const LOOP = { menu: [0.1, 30.1], show: [0.1, 30.82] };
export class Sound {
  constructor(settings) { this.s = settings; this.buf = {}; this.last = {}; this.want = null; this.cur = null; this.ac = null; }
  start(ac) {
    if (this.ac) return; this.ac = ac;
    this.mus = ac.createGain(); this.mus.gain.value = 1; this.mus.connect(ac.destination);
    // the crowd goes through a small stand-shaped echo, so a room recording sits in a stadium
    this.crowd = ac.createGain(); this.crowd.connect(ac.destination);
    try {
      const n = Math.floor(ac.sampleRate * 1.3), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (i < ac.sampleRate * 0.03 ? 0 : 1); }
      const cv = ac.createConvolver(), wet = ac.createGain(); cv.buffer = ir; wet.gain.value = 0.3; this.crowd.connect(cv); cv.connect(wet); wet.connect(ac.destination);
    } catch (e) {}
    const get = k => fetch(`./audio/${FILES[k]}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { this.buf[k] = b; if (k === 'murmur') this.bed(); if (LOOP[k]) this.play(); }).catch(() => {});
    // music for the screen we are on first, then the crowd, then the rest
    get(this.want || 'menu').then(() => Promise.all(['cheer', 'clap', 'claps', 'gasp', 'murmur', 'roar'].map(get))).then(() => Promise.all(['menu', 'show'].filter(k => !this.buf[k]).map(get)));
  }
  bed() { const g = this.amb = this.ac.createGain(), s = this.ac.createBufferSource(); g.gain.value = 0; s.buffer = this.buf.murmur; s.loop = true; s.loopStart = 0.05; s.loopEnd = Math.max(1, s.buffer.duration - 0.08); s.connect(g); g.connect(this.crowd); s.start(0, Math.random() * 10); }
  ambient(v) { if (!this.amb) return false; this.amb.gain.setTargetAtTime(this.s.sfx === '1' ? v : 0, this.ac.currentTime, 0.45); return true; }
  // one crowd reaction; false when the recording is not there yet
  one(k, vol, rate = 1, at = 0, delay = 0) {
    const b = this.buf[k]; if (!b) return false; const t = this.ac.currentTime; if (t - (this.last[k] ?? -9) < 0.3) return true; this.last[k] = t;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = vol; s.connect(g); g.connect(this.crowd); s.start(t + delay, at); return true;
  }
  react(v) {
    if (!this.buf.clap || !this.buf.claps || !this.buf.cheer) return false;
    if (v >= 1.05) { this.one(this.buf.roar && Math.random() < 0.5 ? 'roar' : 'cheer', Math.min(0.8, 0.5 * v)); this.one('clap', 0.4, 1, 0, 0.25); }
    else if (v >= 0.6) { this.one('clap', 0.5 * v); if (v > 0.75) this.one('cheer', 0.3 * v, 1.04); }
    else this.one('claps', 0.35 + 0.7 * v);
    return true;
  }
  gasp(v) { return this.one('gasp', 0.45 * v, 1.02, 0.02 + Math.random() * 0.2); }
  // music: 'menu', 'show' or nothing; fades between them
  music(k, vol = 1, fade = 0.8) { if (this.want === k && this.vol === vol) return; this.want = k; this.vol = vol; this.fade = fade; if (this.ac) this.play(); }
  play() {
    const t = this.ac.currentTime, on = this.s.music !== '0' ? this.want : null, f = this.fade || 0.8, V = 0.5 * (this.vol ?? 1);
    if (this.cur && this.cur.k === on) { this.cur.g.gain.setTargetAtTime(V, t, f / 3); return; }
    if (this.cur) { const c = this.cur; c.g.gain.setTargetAtTime(0, t, f / 3); try { c.s.stop(t + f * 2); } catch (e) {} this.cur = null; }
    if (!on || !this.buf[on]) return;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = this.buf[on]; s.loop = true; [s.loopStart, s.loopEnd] = LOOP[on]; g.gain.setValueAtTime(on === 'show' ? V : 0.0001, t); if (on !== 'show') g.gain.setTargetAtTime(V, t, 0.5);
    s.connect(g); g.connect(this.mus); s.start(t, LOOP[on][0]); this.cur = { k: on, s, g };
  }
}
