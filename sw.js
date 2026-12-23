// Offline cache for 網球對決. Bump VERSION whenever index.html changes so phones pick up the new build.
const VERSION = 'tennis-duel-v104';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './cat/manifest.webmanifest', './cat/apple-touch-icon.png', './cat/icon-192.png', './cat/icon-512.png',
  // three.module.js imports ./three.core.js, so both must be cached for offline play
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  // game modules (the version is part of the address), characters, venue people and the three.js add-ons that load them
  './js/hero.js?v=104', './js/venues.js?v=104', './js/post.js?v=104', './js/stage.js?v=104', './js/gloss.js?v=104', './js/serve.js?v=104', './js/arms.js?v=104', './js/reach.js?v=104', './js/kid.js?v=104', './js/strokes.js?v=104', './js/cheer.js?v=104', './js/tones.js?v=104', './js/bold.js?v=104', './js/paint.js?v=104', './js/cutin.js?v=104', './js/cap.js?v=104', './js/foley.js?v=104', './js/toon.js?v=104', './js/spark.js?v=104', './js/fx.js?v=104', './js/gait.js?v=104', './js/rivals.js?v=104', './js/gauntlet.js?v=104', './js/career.js?v=104', './js/drills.js?v=104', './js/gear.js?v=104', './js/audio.js?v=104', './js/show.js?v=104', './js/react.js?v=104', './js/fans.js?v=104', './js/crowd.js?v=104',
  './audio/crowd_a.mp3', './audio/crowd_b.mp3', './audio/crowd_bed.mp3', './audio/m_funk.mp3', './audio/m_show.mp3',      // (the other kinds of music and all that belongs to the cats is kept once it has been played)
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
