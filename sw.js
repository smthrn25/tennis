// Offline cache for Starnet. Bump VERSION whenever index.html changes so phones pick up the new build.
const VERSION = 'tennis-duel-v119';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './cat/manifest.webmanifest', './cat/apple-touch-icon.png', './cat/icon-192.png', './cat/icon-512.png',
  // three.module.js imports ./three.core.js, so both must be cached for offline play
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.core.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  // game modules (the version is part of the address), characters, venue people and the three.js add-ons that load them
  './js/hero.js?v=119', './js/venues.js?v=119', './js/post.js?v=119', './js/stage.js?v=119', './js/gloss.js?v=119', './js/serve.js?v=119', './js/arms.js?v=119', './js/reach.js?v=119', './js/kid.js?v=119', './js/strokes.js?v=119', './js/cheer.js?v=119', './js/tones.js?v=119', './js/arena.js?v=119', './js/bowl.js?v=119', './js/film.js?v=119', './js/words.js?v=119', './js/signs.js?v=119', './js/bond.js?v=119', './js/elem.js?v=119', './js/effects.js?v=119', './js/avatar.js?v=119', './js/descent.js?v=119', './js/pelt.js?v=119', './js/vfx.js?v=119', './js/paint.js?v=119', './js/cutin.js?v=119', './js/cap.js?v=119', './js/foley.js?v=119', './js/toon.js?v=119', './js/spark.js?v=119', './js/fx.js?v=119', './js/gait.js?v=119', './js/human.js?v=119', './js/rivals.js?v=119', './js/gauntlet.js?v=119', './js/career.js?v=119', './js/drills.js?v=119', './js/gear.js?v=119', './js/audio.js?v=119', './js/show.js?v=119', './js/react.js?v=119', './js/fans.js?v=119', './js/crowd.js?v=119', './js/umpire.js?v=119',
  './audio/ump_en.bin', './audio/crowd_a.mp3', './audio/crowd_b.mp3', './audio/crowd_bed.mp3', './audio/m_funk.mp3', './audio/m_show.mp3',      // (the other kinds of music and all that belongs to the cats is kept once it has been played)
  './fonts/duel.woff2?v=119', './fonts/jost-300.woff2?v=119', './fonts/jost-500.woff2?v=119', './fonts/sans-200.woff2?v=119', './fonts/sans-500.woff2?v=119', './img/gear.webp?v=119', './img/rivals.webp?v=119', './img/faces.webp?v=119',
  './img/cover.webp?v=119', './img/cover-tall.webp?v=119', './img/em.webp?v=119', './img/elem.webp', './img/puffs.webp?v=119', './img/sweep.webp', './img/plaster.webp',
  './models/g-archer.glb?h=2', './models/t-archer.bin?h=2', './models/g-bull.glb?h=2', './models/t-bull.bin?h=2', './models/g-crab.glb?h=2', './models/t-crab.bin?h=2', './models/g-fishes.glb?h=2', './models/t-fishes.bin?h=2', './models/g-goat.glb?h=2', './models/t-goat.bin?h=2', './models/g-goddess.glb?h=2', './models/t-goddess.bin?h=2', './models/g-libra.glb?h=2', './models/t-libra.bin?h=2', './models/g-lion.glb?h=2', './models/t-lion.bin?h=2', './models/g-ram.glb?h=2', './models/t-ram.bin?h=2', './models/g-scorpion.glb?h=2', './models/t-scorpion.bin?h=2', './models/g-twins.glb?h=2', './models/t-twins.bin?h=2', './models/g-water.glb?h=2', './models/t-water.bin?h=2',
  './models/arena-hard.glb?v=119', './img/arena-hard-day.webp?v=119', './img/arena-hard-night.webp?v=119', './img/ground-hard-day.webp?v=119', './img/ground-hard-night.webp?v=119', './models/arena-clay.glb?v=119', './img/arena-clay-day.webp?v=119', './img/arena-clay-night.webp?v=119', './img/ground-clay-day.webp?v=119', './img/ground-clay-night.webp?v=119', './models/arena-grass.glb?v=119', './img/arena-grass-day.webp?v=119', './img/arena-grass-night.webp?v=119', './img/ground-grass-day.webp?v=119', './img/ground-grass-night.webp?v=119',
  './img/crowd.webp?v=119', './img/town-hard-day.webp?v=119', './img/town-hard-night.webp?v=119', './img/town-clay-day.webp?v=119', './img/town-clay-night.webp?v=119', './img/town-grass-day.webp?v=119', './img/town-grass-night.webp?v=119',
  './models/b-lion.bin?h=1', './models/b-lion-moves.bin?h=1', './audio/b-lion.mp3',      // (the guardian that comes down on the court)
  './models/man.glb?h=2', './models/woman.glb?h=2', './models/staff.glb?h=1',      // ?h=: the address changes when the file does
  './models/hero_m.glb', './models/hero_f.glb', './models/people.glb', './models/crowd.bin', './models/cat.glb',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/meshopt_decoder.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/utils/BufferGeometryUtils.js',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/utils/SkeletonUtils.js'];
// the faces: one file per person. They come in one by one while somebody is in the menus (index.html, facesSoon); what is there already is taken along
const FACES = 'f01 f03 f04 f07 f08 f11 f12 f13 f14 f15 f17 f21 f22 f31 f34 m01 m02 m04 m05 m06 m07 m08 m09 m10 m11 m12 m16 m20 m21 m22 m23 m24 m32 m35 m36 m37'.split(' ').flatMap(k => [`./models/heads/${k}.glb?h=2`].concat(/m35|m11|m12/.test(k) ? [] : `./models/hair/${k}.bin?h=2`));      // (three of them have shaven heads: no strands)
// an address that never changes its content does not have to be fetched again with every new version
const keep = u => /\?h=/.test(u) || u.startsWith('https://cdn.jsdelivr.net/');
async function fill(c) {
  await Promise.allSettled(CORE.map(async u => { const o = keep(u) ? await caches.match(u) : null; return o ? c.put(u, o) : c.add(u); }));
  await Promise.allSettled(FACES.map(async u => { const o = await caches.match(u); if (o) await c.put(u, o); }));
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(fill).then(() => self.skipWaiting()));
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
