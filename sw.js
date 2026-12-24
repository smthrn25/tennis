// Offline cache for 網球對決. Bump VERSION whenever index.html changes so phones pick up the new build.
const VERSION = 'tennis-duel-v108';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './cat/manifest.webmanifest', './cat/apple-touch-icon.png', './cat/icon-192.png', './cat/icon-512.png',
  // three.module.js imports ./three.core.js, so both must be cached for offline play
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  // game modules (the version is part of the address), characters, venue people and the three.js add-ons that load them
  './js/hero.js?v=108', './js/venues.js?v=108', './js/post.js?v=108', './js/stage.js?v=108', './js/gloss.js?v=108', './js/serve.js?v=108', './js/arms.js?v=108', './js/reach.js?v=108', './js/kid.js?v=108', './js/strokes.js?v=108', './js/cheer.js?v=108', './js/tones.js?v=108', './js/bold.js?v=108', './js/paint.js?v=108', './js/cutin.js?v=108', './js/cap.js?v=108', './js/foley.js?v=108', './js/toon.js?v=108', './js/spark.js?v=108', './js/fx.js?v=108', './js/gait.js?v=108', './js/rivals.js?v=108', './js/gauntlet.js?v=108', './js/career.js?v=108', './js/drills.js?v=108', './js/gear.js?v=108', './js/audio.js?v=108', './js/show.js?v=108', './js/react.js?v=108', './js/fans.js?v=108', './js/crowd.js?v=108', './js/umpire.js?v=108',
  './audio/ump_en.bin', './audio/crowd_a.mp3', './audio/crowd_b.mp3', './audio/crowd_bed.mp3', './audio/m_funk.mp3', './audio/m_show.mp3',      // (the other kinds of music and all that belongs to the cats is kept once it has been played)
  './fonts/duel.woff2', './fonts/duel-tc.woff2', './fonts/paint.woff2', './img/gear.webp', './img/rivals.webp',
  './img/cover.webp', './img/cover-tall.webp', './img/court.webp', './img/clay.webp', './img/grass.webp', './img/shade.webp', './img/wear.png', './img/spray.webp', './img/ball.webp', './img/title.webp',
  './models/hero_m.glb', './models/hero_f.glb', './models/people.glb', './models/crowd.bin', './models/cat.glb',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/meshopt_decoder.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/utils/BufferGeometryUtils.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/utils/SkeletonUtils.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(CORE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin, cdn = url.host === 'cdn.jsdelivr.net';
  if (!same && !cdn) return; // online play servers are never cached
  if (req.mode === 'navigate' || (same && url.pathname.endsWith('.html'))) {
    // page: try the network first so updates arrive, fall back to the cached copy offline
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(ca => ca.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(ca => ca.put(req, c)); } return r; })));
});
