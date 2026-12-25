import { Stands } from './crowd.js?v=111';
// Recorded sound: crowd recordings and music loops (all CC0, credits in README). (The crowd of the human edition is in js/crowd.js.) Everything here is optional:
// until a file has loaded (or if it cannot), the caller falls back to the synthesised sounds.
const FILES = { cheer: 'cheer', roar: 'roar', clap: 'clap', claps: 'clap_s', gasp: 'gasp', murmur: 'murmur' };
// Music: the menus have three kinds to choose from (settings), the show before and after a match has one. [file, end of the loop]: the
// loops start 0.1 s into the file and are bar-exact. Only the kind that is wanted is loaded. The cats keep their own two.
const MUSIC = { funk: ['m_funk', 66.3069], street: ['m_street', 59.964], lofi: ['m_lofi', 97.3029], show: ['m_show', 19.3] }, CATS = { menu: ['menu', 30.1], show: ['show', 30.82] };
export class Sound {
  constructor(settings, cat) { this.s = settings; this.M = cat ? CATS : MUSIC; this.cat = cat; this.buf = {}; this.got = {}; this.last = {}; this.live = new Set(); this.want = null; this.cur = null; this.ac = null; this.stands = cat ? null : new Stands(() => settings.sfx === '1'); }
  start(ac, hall, out = ac.destination) {
    if (this.ac) return; this.ac = ac;
    this.mus = ac.createGain(); this.mus.gain.value = 1; this.mus.connect(out);
    // the crowd also goes through the echo of the stadium (js/foley.js), so a recording made in a room sits in the open
    this.crowd = ac.createGain(); this.crowd.connect(out); if (hall) { const s = ac.createGain(); s.gain.value = 0.7; this.crowd.connect(s); s.connect(hall); }
    // music for the screen we are on first, then the crowd, then the rest
    if (this.stands) this.stands.start(ac, this.crowd);
    this.load(this.kind(this.want || 'menu')).then(() => this.stands ? this.stands.load() : Promise.all(['cheer', 'clap', 'claps', 'gasp', 'murmur', 'roar'].map(k => this.load(k)))).then(() => this.load(this.kind('show')));
  }
  load(k) {
    if (!k) return Promise.resolve(); const m = this.M[k];
    return this.got[k] || (this.got[k] = fetch(`./audio/${m ? m[0] : FILES[k]}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => this.ac.decodeAudioData(b, ok, no))).then(b => { this.buf[k] = b; if (k === 'murmur') this.bed(); if (m) this.play(); }).catch(() => { delete this.got[k]; this.no = this.ac.currentTime; }));
  }
  // which piece that is: the menus play the kind that was chosen
  kind(k) { return this.s.music === '0' || !k ? null : k !== 'menu' || this.cat ? k : this.M[this.s.music] ? this.s.music : 'funk'; }
  // everything behind it steps back for a moment, so that a big blow has the room to itself
  duck(to = 0.25, hold = 0.25, down = 0.012, up = 0.28) { if (!this.ac) return; const t = this.ac.currentTime; for (const n of [this.crowd, this.mus]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(to, t, down); n.gain.setTargetAtTime(1, t + hold, up); } }
  bed() { const g = this.amb = this.ac.createGain(), s = this.ac.createBufferSource(); g.gain.value = 0; s.buffer = this.buf.murmur; s.loop = true; s.loopStart = 0.05; s.loopEnd = Math.max(1, s.buffer.duration - 0.08); s.connect(g); g.connect(this.crowd); s.start(0, Math.random() * 10); }
  ambient(v) { if (this.stands) return true; if (!this.amb) return false; this.amb.gain.setTargetAtTime(this.s.sfx === '1' ? v : 0, this.ac.currentTime, 0.45); return true; }
  // one crowd reaction; false when the recording is not there yet
  one(k, vol, rate = 1, at = 0, delay = 0) {
    const b = this.buf[k]; if (!b) return false; const t = this.ac.currentTime; if (t - (this.last[k] ?? -9) < 0.3) return true; this.last[k] = t;
    const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = vol; s.connect(g); g.connect(this.crowd); s.start(t + delay, at); const q = { s, g }; this.live.add(q); s.onended = () => { this.live.delete(q); g.disconnect(); }; return true;
  }
  // leaving the court: the stands are left behind, they do not clap on in the menu
  hush() { if (!this.ac) return; if (this.stands) this.stands.hush(); const t = this.ac.currentTime; for (const { s, g } of this.live) { g.gain.setTargetAtTime(0, t, 0.09); try { s.stop(t + 0.7); } catch (e) {} } this.live.clear(); }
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
    const t = this.ac.currentTime, on = this.kind(this.want), f = this.fade || 0.8, V = 0.5 * (this.vol ?? 1);
    if (this.cur && this.cur.k === on) { this.cur.g.gain.setTargetAtTime(V, t, f / 3); return; }
    if (this.cur) { const c = this.cur; c.g.gain.setTargetAtTime(0, t, f / 3); try { c.s.stop(t + f * 2); } catch (e) {} this.cur = null; }
    if (!on) return; if (!this.buf[on]) { if (t - (this.no ?? -9) > 5) this.load(on); return; }
    for (const k in this.M) if (k !== 'show' && k !== on && on !== 'show' && this.buf[k]) { delete this.buf[k]; delete this.got[k]; }      // (one kind at a time in memory)
    const s = this.ac.createBufferSource(), g = this.ac.createGain(), sh = on === 'show'; s.buffer = this.buf[on]; s.loop = true; s.loopStart = 0.1; s.loopEnd = this.M[on][1]; g.gain.setValueAtTime(sh ? V : 0.0001, t); if (!sh) g.gain.setTargetAtTime(V, t, 0.5);
    s.connect(g); g.connect(this.mus); s.onended = () => g.disconnect(); s.start(t, 0.1); this.cur = { k: on, s, g };
  }
}
