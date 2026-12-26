// The opening film (human edition): 14 seconds, shown once, the very first time the game is opened; a touch ends it. Later it can be seen again from the settings.
// The picture (img/film.mp4) is silent: the sound (audio/film.mp3) goes through the volume of the game like everything else, so that leaving the app stays quiet.
// Both are fetched before anything is shown. If the network is too slow for that there is no film this time.
const V = new URL(import.meta.url).search, nap = ms => new Promise(r => setTimeout(r, ms));
let job = null;
export const filmLoad = () => job || (job = Promise.all([fetch('img/film.mp4' + V, { priority: 'low' }).then(r => { if (!r.ok) throw 0; return r.blob(); }), fetch('audio/film.mp3' + V, { priority: 'low' }).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]).catch(() => (job = null)));
export const filmReady = (ms = 5000) => Promise.race([filmLoad(), nap(ms).then(() => null)]);
/* f: what filmLoad() gave; o: sound(buffer) plays the sound and gives back how to stop it, over() is called when the picture behind may appear (the film still covers it) */
export function filmPlay(f, o) {
  return new Promise(ok => {
    const d = document.createElement('div'), q = document.createElement('video'), s = document.createElement('span'), u = URL.createObjectURL(new Blob([f[0]], { type: 'video/mp4' })); let stop = null, end = false, on = false, tm = 0;
    d.id = 'film'; q.muted = true; q.defaultMuted = true; q.playsInline = true; q.setAttribute('playsinline', ''); q.setAttribute('muted', ''); q.disableRemotePlayback = true; q.src = u; s.textContent = '跳過'; d.append(q, s); document.body.append(d);
    const fin = async cut => { if (end) return; end = true; clearTimeout(tm); document.removeEventListener('visibilitychange', hid); if (stop) stop(cut ? 0.25 : 0.6); q.pause(); s.remove(); try { await Promise.race([o.over && o.over(), nap(2500)]); } catch (e) { console.error(e); } d.classList.add('out'); await nap(620); d.remove(); q.removeAttribute('src'); q.load(); URL.revokeObjectURL(u); ok(); };
    const hid = () => { if (document.hidden) fin(true); };
    q.onplaying = () => { if (on || end) return; on = true; d.classList.add('on'); if (f[1]) Promise.resolve(o.sound(f[1].slice(0), () => q.currentTime)).then(x => { if (end) { if (x) x(0.05); } else stop = x; }).catch(() => {}); tm = setTimeout(() => fin(), (q.duration || 15) * 1000 + 1500); };
    q.onended = () => fin(); q.onerror = () => fin(true); d.addEventListener('click', () => fin(true)); document.addEventListener('visibilitychange', hid); tm = setTimeout(() => fin(true), 4000);      // (nothing moves: on with the game)
    const p = q.play(); if (p && p.catch) p.catch(() => fin(true));
  });
}
