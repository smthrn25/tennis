// Offline cache for 網球對決. Bump VERSION whenever index.html changes so phones pick up the new build.
const VERSION = 'tennis-duel-v109';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './cat/manifest.webmanifest', './cat/apple-touch-icon.png', './cat/icon-192.png', './cat/icon-512.png',
  // three.module.js imports ./three.core.js, so both must be cached for offline play
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  // game modules (the version is part of the address), characters, venue people and the three.js add-ons that load them
  './js/hero.js?v=109', './js/venues.js?v=109', './js/post.js?v=109', './js/stage.js?v=109', './js/gloss.js?v=109', './js/serve.js?v=109', './js/arms.js?v=109', './js/reach.js?v=109', './js/kid.js?v=109', './js/strokes.js?v=109', './js/cheer.js?v=109', './js/tones.js?v=109', './js/arena.js?v=109', './js/words.js?v=109', './js/signs.js?v=109', './js/elem.js?v=109', './js/matter.js?v=109', './js/paint.js?v=109', './js/cutin.js?v=109', './js/cap.js?v=109', './js/foley.js?v=109', './js/toon.js?v=109', './js/spark.js?v=109', './js/fx.js?v=109', './js/gait.js?v=109', './js/rivals.js?v=109', './js/gauntlet.js?v=109', './js/career.js?v=109', './js/drills.js?v=109', './js/gear.js?v=109', './js/audio.js?v=109', './js/show.js?v=109', './js/react.js?v=109', './js/fans.js?v=109', './js/crowd.js?v=109', './js/umpire.js?v=109',
  './audio/ump_en.bin', './audio/crowd_a.mp3', './audio/crowd_b.mp3', './audio/crowd_bed.mp3', './audio/m_funk.mp3', './audio/m_show.mp3',      // (the other kinds of music and all that belongs to the cats is kept once it has been played)
  './fonts/duel.woff2?v=109', './fonts/duel-tc.woff2?v=109', './fonts/jost-300.woff2?v=109', './fonts/jost-500.woff2?v=109', './fonts/sans-200.woff2?v=109', './fonts/sans-500.woff2?v=109', './img/gear.webp?v=109', './img/rivals.webp?v=109',
  './img/cover.webp?v=109', './img/cover-tall.webp?v=109', './img/em.webp?v=109', './img/elem.webp', './img/sweep.webp', './img/plaster.webp',
  './models/g-archer.glb', './models/g-bull.glb', './models/g-crab.glb', './models/g-fishes.glb', './models/g-goat.glb', './models/g-goddess.glb', './models/g-libra.glb', './models/g-lion.glb', './models/g-ram.glb', './models/g-scorpion.glb', './models/g-twins.glb', './models/g-water.glb',
  './models/arena-hard.glb?v=109', './img/arena-hard-day.webp?v=109', './img/arena-hard-night.webp?v=109', './img/ground-hard-day.webp?v=109', './img/ground-hard-night.webp?v=109', './models/arena-clay.glb?v=109', './img/arena-clay-day.webp?v=109', './img/arena-clay-night.webp?v=109', './img/ground-clay-day.webp?v=109', './img/ground-clay-night.webp?v=109', './models/arena-grass.glb?v=109', './img/arena-grass-day.webp?v=109', './img/arena-grass-night.webp?v=109', './img/ground-grass-day.webp?v=109', './img/ground-grass-night.webp?v=109',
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
