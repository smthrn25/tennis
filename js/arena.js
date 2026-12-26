// The stadiums of the human edition: stands, roofs, suites, lamps and what stands behind them (tools/blender/stadium.py). All light on them has been worked out before
// and lies in one picture for each time of day, shadows included; the people on the benches take their light from the bench they sit on.
import * as THREE from 'three';
import { U, MIRROR, GL, LMK } from './stage.js?v=115';
import { bowlNeed, seats, farCrowd, townStrip, starField } from './bowl.js?v=115';

const C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z), XS = 15, ZB = 18.885, WHITE = '#f3f6fa';
const DAYSKY = { top: '#2a6cb8', mid: '#5b9ad4', hor: '#c4ddec', gnd: '#8d958f', sun: [-0.38, 0.84, -0.39], sunCol: '#fff3df', disc: 2, glow: 0.10, cover: 0.34, lit: '#ffffff', shade: '#aebccb', stars: 0, cl: 0.10 }, NIGHTSKY = { top: '#02060f', mid: '#071326', hor: '#152c46', gnd: '#05080e', sun: [0.37, 0.34, 0.86], sunCol: '#dfe9ff', disc: 2, glow: 0.05, cover: 0.10, lit: '#22344e', shade: '#0b1626', stars: 1.0, cl: 0 };
const DAY = (o = {}) => Object.assign({ sky: Object.assign({}, DAYSKY, { sun: DAYSKY.sun.slice() }), fog: ['#c4ddec', 140, 560], hemi: ['#e6eefa', '#9a9f98', 1.35], sun: ['#fff3df', 3.4, [-9.8, 21.6, -10]], fill: ['#dfe9f6', 0.5], rim: ['#fff6e6', 0.5], exp: 1.18, hero: ['#fff6ea', 0.5], env: ['#9cc2e2', '#eef2f4', '#7d857f', 9], grade: { sat: 0.92, con: 1.06, lift: [0, 0, 0], gain: [1.01, 1, 0.99] }, bloom: [1.6, 0.12], lampK: 0, vig: 0.14 }, o);
const NIGHT = (o = {}) => Object.assign({ sky: Object.assign({}, NIGHTSKY, { sun: NIGHTSKY.sun.slice() }), fog: ['#152c46', 110, 520], hemi: ['#c8d4ea', '#2a3a50', 0.85], sun: ['#ffffff', 2.9, [3, 30, -5]], fill: ['#cfe0ff', 0.55], rim: ['#eaf2ff', 1.25], exp: 1.0, hero: ['#f2f6ff', 1.0], env: ['#0c1a30', '#33465e', '#151d28', 9], grade: { sat: 0.94, con: 1.12, lift: [0.004, 0.007, 0.014], gain: [1, 1, 1.02] }, bloom: [1.02, 0.40], lampK: 1, vig: 0.34 }, o);
// inner, outer: the ground in and round the lines; wall: the walls round the court; board: the LED boards; seats, step: only for what is built in js/venues.js
export const ARENA = {
  hard: { inner: '#28557f', outer: '#18293d', line: '#ffffff', wall: '#0c1a2c', deep: '#141b26', step: '#59606a', accent: '#e8edf4', soft: '#8b929b', kid: '#e6e9ee', board: ['#070c14', '#10233a', '#eef3fa', '#eef3fa'], seats: ['#183154', '#8b929b', '#2b4a78'], day: DAY(), night: NIGHT({ sky: Object.assign({}, NIGHTSKY, { sun: NIGHTSKY.sun.slice(), stars: 0, top: '#030814', mid: '#081428', hor: '#1a304c', cover: 0.16, lit: '#2a3d58', shade: '#0e1a2c' }), hemi: ['#c8d4ea', '#2a3a50', 0.42], sun: ['#fffaf2', 2.5, [-15, 17, -17]], fill: ['#f2f5ff', 1.15, [16, 14, -15]], rim: ['#eef4ff', 1.9, [-15, 13, 19]], hero: ['#f2f6ff', 0.7] }) },
  clay: { inner: '#99492a', outer: '#7c3b23', line: '#fbf6ee', wall: '#12263e', deep: '#231f1d', step: '#6d645a', accent: '#ece6da', soft: '#a89c8a', kid: '#ece6da', board: ['#0a121d', '#132a45', '#f6f1e8', '#f6f1e8'], seats: ['#27455c', '#a89c8a', '#3a5a72'], day: DAY(), night: NIGHT({ fog: ['#1b2b40', 110, 520] }) },
  grass: { inner: '#44733a', outer: '#2f5a2b', line: '#ffffff', wall: '#0f2c25', deep: '#141f1b', step: '#5c645f', accent: '#eef2ea', soft: '#9aa29a', kid: '#eef2ea', board: ['#08140f', '#12322a', '#f1f5ee', '#f1f5ee'], seats: ['#1c4434', '#9aa29a', '#2c5a46'], day: DAY(), night: NIGHT({ fog: ['#16303c', 110, 520] }) }
};

/* ---------------- files ---------------- */
// put into the table of the venues: the arenas have their own colours and light. The sun stands behind the left shoulder of whoever looks: turned round for the other end
let sunSide = -1;
export function arenaColours(T) { for (const k in ARENA) ARENA[k] = Object.assign(T[k], ARENA[k]); }
export function arenaSide(T, side) { if (side === sunSide) return; sunSide = side; const seen = new Set(); for (const k in ARENA) for (const d of [T[k].day, T[k].night]) for (const a of [d.sun[2], d.sky.sun, d.fill[2], d.rim[2]]) if (a && !seen.has(a)) { seen.add(a); a[0] = -a[0]; a[2] = -a[2]; } }
const F = {}, AV = new URL(import.meta.url).search, FILES = s => [`./models/arena-${s}.glb`, `./img/arena-${s}-day.webp`, `./img/arena-${s}-night.webp`, `./img/ground-${s}-day.webp`, `./img/ground-${s}-night.webp`].map(u => u + AV);      // (AV: ?v=…, so that a phone never mixes the walls of one version with the light of another)
let glbOf = null, plaster = null;
export const arenaFiles = FILES;
export function arenaLoader(f) { glbOf = f; }
const BOWL = s => s === 'hard', CX = XS + 0.35, CZ = ZB + 0.35;      // which arenas run all the way round (tools/blender/stadium.py)
const pic = (u, srgb) => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
// everything for one court at one time of day; what has been fetched once stays
export function arenaNeed(surf, night) {
  const f = F[surf] || (F[surf] = {}), n = night ? 'night' : 'day', U_ = FILES(surf); if (!glbOf) return Promise.resolve(false);
  if (!plaster) plaster = pic('./img/plaster.webp').then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  if (!f.glb) f.glb = glbOf(U_[0]).then(g => { const M = {}; g.scene.updateMatrixWorld(true); let info = null; g.scene.traverse(q => { if (q.isMesh) M[q.name] = q; if (q.userData && q.userData.info) info = q.userData.info; }); f.M = M; f.I = JSON.parse(info); });
  if (!f[n]) f[n] = Promise.all([pic(U_[night ? 2 : 1], true), pic(U_[night ? 4 : 3], true), plaster]).then(([l, g, p]) => { l.flipY = false; f['l' + n] = l; f['g' + n] = g; f.p = p; });
  return Promise.all([f.glb, f[n], BOWL(surf) ? bowlNeed(AV) : 0]).then(() => { f['ok' + n] = true; return true; }).catch(() => { delete f.glb; delete f[n]; plaster = null; return false; });
}
// only the pictures of the court in use stay on the graphics chip (22 MB each); the others go there again when they are needed
export function arenaFree(surf, night) { for (const s in F) for (const n of ['day', 'night']) if (s !== surf || n !== (night ? 'night' : 'day')) for (const k of ['l', 'g']) if (F[s][k + n]) F[s][k + n].dispose(); }
export const arenaReady = (surf, night) => !!(F[surf] && F[surf]['ok' + (night ? 'night' : 'day')]);

/* ---------------- how it is drawn ---------------- */
const VS = `#include <common>
varying vec3 vP, vN, vC; varying vec2 vL; varying float vD;
void main() { vec4 q = vec4(position, 1.0); vec3 n = normal;
#ifdef USE_INSTANCING
  q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#endif
  q = modelMatrix * q; vP = q.xyz; vN = normalize(mat3(modelMatrix) * n); vC = color.rgb; 
#ifdef LIT
  vL = uv;
#endif
  vec4 m = viewMatrix * q; vD = -m.z; gl_Position = projectionMatrix * m; }`;
const FS = `#include <common>
varying vec3 vP, vN, vC; varying vec2 vL; varying float vD; uniform sampler2D lm, pl; uniform vec3 fogC, glow; uniform vec2 fogR;
${GL}
void main() { vec3 a = vC, c;
#ifdef LIT
  vec3 an = abs(vN); vec2 q = an.z >= an.x && an.z >= an.y ? vP.xy : an.x >= an.y ? vP.zy : vP.xz; vec3 m = texture2D(pl, q / 2.3).rgb, m2 = texture2D(pl, q / 9.0 + 0.3).rgb; float far = smoothstep(60.0, 12.0, vD);      // (concrete and paint are never quite even)
  a *= 1.0 + (m.b - 0.5) * 0.16 * far + (m2.b - 0.5) * 0.18; c = a * texture2D(lm, vL).rgb * ${LMK.toFixed(2)};
#endif
#ifdef GLOW
  c = a * glow;
#endif
  c *= mix(1.0, clamp(uHouse, 0.0, 1.0), 0.6 * smoothstep(1.2, 4.0, vP.y)); c = dark(c, vP); c += a * spots(vP) * (1.0 - 0.7 * uShot);
  if (uWvK.y > 0.0) { vec2 wp = vec2(-vP.x, vP.z); c += (0.04 + a) * uWvC * uWvK.y * (1.0 - 0.75 * uShot) * (0.40 * wave(wp) + 1.0 * waveRim(wp)); }
  c = mix(c, fogC, smoothstep(fogR.x, fogR.y, vD)); gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// writing on the walls: painted letters; when something has happened the paint runs along the wall and says it
const BVS = 'varying vec2 vB, vU; uniform float uLen, uRep; void main() { vU = vec2(1.0 - uv.x, uv.y); vB = vec2(vU.x * uLen, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const BFS = `varying vec2 vB, vU; uniform float uLen, uRep, uRow, uK; uniform vec4 uEv; uniform vec3 uEA, ink; uniform sampler2D uEvT, tx, wl; uniform float uEvN, uDark;
void main() { vec3 L = texture2D(wl, vec2(vU.x, uRow)).rgb * ${LMK.toFixed(2)} * (1.0 - 0.9 * uDark); float a = texture2D(tx, vec2(uRep > 0.0 ? vU.x * uRep : vU.x, vU.y)).r * 0.94;
   vec3 c = ink * L;
  if (uEv.x > 0.0) { float t = uEv.z, m = abs(vB.x - uLen * 0.5), w = smoothstep(0.0, 2.5, t * 42.0 - m) * uEv.x, u = vB.x / 16.0 - t * 0.016 * uEv.y, wd = smoothstep(0.35, 0.65, texture2D(uEvT, vec2(u, vB.y)).r); vec3 e = mix(uEA, vec3(1.0), wd) * (L * 0.45 + 0.55) * uK; c = mix(c, e, w); a = max(a * (1.0 - w), w * mix(0.86, 1.0, wd)); }      // (when something has happened the walls light up from the middle and say it)
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const HALO = { t: null };
function halo() { if (HALO.t) return HALO.t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 12; i++) { const r = i / 12; q.addColorStop(r, `rgba(255,255,255,${(0.75 * Math.exp(-r * 11) + 0.25 * Math.pow(1 - r, 3.2)).toFixed(4)})`); } g.fillStyle = q; g.fillRect(0, 0, 64, 64); return HALO.t = new THREE.CanvasTexture(c); }

const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
// side: where the one who looks has the near end (-1: at negative z). The sun always comes over their left shoulder
export function buildArena({ surf, night, side = -1, ends }) {
  const f = F[surf], v = ARENA[surf], k = night ? v.night : v.day, n = night ? 'night' : 'day', G = new THREE.Group(), own = [], q0 = V(...k.sun[2]).normalize(), W = V(-q0.x, q0.y, q0.z);
  const shared = { lm: { value: f['l' + n] }, pl: { value: f.p }, fogC: { value: C(k.fog[0]) }, fogR: { value: new THREE.Vector2(k.fog[1], k.fog[2]) }, glow: { value: C('#ffffff').multiplyScalar(night ? 2.6 : 0.9) } };
  const mat = d => { const m = new THREE.ShaderMaterial({ defines: { [d]: 1 }, vertexColors: true, uniforms: Object.assign({}, U, shared), vertexShader: VS, fragmentShader: FS }); own.push(m); return m; }, lit = mat('LIT'), glowM = mat('GLOW');
  // seen -> the scene: x stays, z turns round (and everything by half a turn when one looks from the other end)
  const frame = () => { const g = new THREE.Group(); g.scale.z = -1; if (side > 0) { g.scale.z = 1; g.scale.x = -1; } return g; }, put = (name, m, par) => { const q = f.M[name]; if (!q) return null; const e = new THREE.Mesh(q.geometry, m), g = frame(); q.matrixWorld.decompose(e.position, e.quaternion, e.scale); g.add(e); par.add(g); e.userData.keep = true; if (surf === 'hard') e.layers.enable(MIRROR); return e; };
  const near = side < 0 ? 0 : 1; put('end1', lit, ends[near]); put('end0', lit, ends[1 - near]); put('main', lit, G); put('glow', glowM, G);
  let glare = null; if (night) {      // the glare of the lamps on their masts
    const P = [], g = new THREE.BufferGeometry(); for (const b of f.I.masts) P.push(side < 0 ? b[0] : -b[0], b[1], side < 0 ? -b[2] : b[2]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); glare = new THREE.PointsMaterial({ map: halo(), color: C('#dbe7ff').multiplyScalar(1.5), size: 17, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const p = new THREE.Points(g, glare); p.frustumCulled = false; p.renderOrder = 5; G.add(p); own.push(g, glare);
  }
  // the light on the walls, along each of them: far, near, left, right (one row each)
  const wl = new THREE.DataTexture(b64(f.I['wall_' + n]), 64, 4, THREE.RGBAFormat); wl.colorSpace = THREE.SRGBColorSpace; wl.minFilter = wl.magFilter = THREE.LinearFilter; wl.needsUpdate = true; own.push(wl);
  const words = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; own.push(t); return t; };
  const F1 = 'Jost,Sans,"Helvetica Neue","PingFang TC","Noto Sans TC",sans-serif', put2 = (g, t, x, y, h, sp = 0.3, w = 9e9) => { g.font = `500 ${h}px ${F1}`; try { g.letterSpacing = (h * sp).toFixed(1) + 'px'; } catch (e) { } const b = g.measureText(t), W = Math.min(1, w / b.width); g.save(); g.translate(x + h * sp * 0.5 * W, y + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); g.scale(W, 1); g.fillText(t, 0, 0); g.restore(); };
  const T1 = words(4096, 256, (g, w, h) => { put2(g, '網球對決', w * 0.21, h / 2, 118, 0.42); put2(g, v.en, w * 0.79, h / 2, 92, 0.22, w * 0.3); }), T2 = words(2048, 128, (g, w, h) => { put2(g, '網球對決', w * 0.21, h / 2, 59, 0.42); put2(g, v.en, w * 0.79, h / 2, 46, 0.22, w * 0.3); }), T3 = words(4096, 128, (g, w, h) => { [v.en, '網球對決', 'GAME SET MATCH'].forEach((t, i) => put2(g, t, w * (i + 0.5) / 3, h / 2, i === 1 ? 74 : 62, i === 1 ? 0.42 : 0.24, w * 0.27)); });
  const board = (parent, len, h, x, y, z, ry, row, tx, rep = 0, dim = 1) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, uniforms: { uLen: { value: len / h }, uRep: { value: rep }, uRow: { value: (row + 0.5) / 4 }, uK: { value: night ? 1.5 : 1.05 }, uEv: U.uEv, uEA: U.uEA, uEvT: U.uEvT, uEvN: U.uEvN, uDark: U.uDark, ink: { value: C(WHITE).multiplyScalar(dim) }, tx: { value: tx }, wl: { value: wl } }, vertexShader: BVS, fragmentShader: BFS }), e = new THREE.Mesh(new THREE.PlaneGeometry(len, h), m); e.position.set(x, y, z); e.rotation.y = ry; e.renderOrder = 1; e.layers.enable(MIRROR); parent.add(e); own.push(m, e.geometry); return e; };
  for (const s2 of [-1, 1]) { const far = s2 !== side, ei = s2 > 0 ? 1 : 0; board(ends[ei], 2 * XS, 1.875, 0, 1.30, s2 * (ZB - 0.02), s2 > 0 ? Math.PI : 0, far ? 0 : 1, far ? T1 : T2); board(G, 2 * ZB - 1, 0.94, s2 * (XS - 0.02), 0.68, 0, -s2 * Math.PI / 2, (s2 < 0) === (side < 0) ? 2 : 3, T3, 1.23); }
  // the ground takes the light of the stadium; seats: which light falls on somebody
  U.uGs.value = f['g' + n]; U.uGsK.value.set(side < 0 ? 1 : -1, 1, 1, night ? 0.62 : 0.72); U.uGsV.value.set(night ? -1 : 0.24, night ? 0 : 0.44);
  const sl = b64(f.I['seat_' + n]), nA = f.I.count, nS = nA.reduce((a, q) => a + q, 0), lightAt = i => [0, 1, 2].map(q => Math.pow(sl[i * 3 + q] / 255, 2.2) * LMK), fx = side < 0 ? 1 : -1, bowl = BOWL(surf); let far = null;
  // the rows round the corners, counted as in tools/blender/stadium.py. Every place there is: [x, y, z, facing, light]
  const corners = s2 => { const o = [], b = s2 === side ? 1 : 0; let i = nS + b * f.I.cc; for (const sx of [-1, 1]) for (let r = 0; r < 9; r++) { const v = 0.5 + r * 0.95, m = Math.floor(Math.PI / 2 * v / 0.64); for (let j = 0; j < m; j++) { const a = (j + 0.5) / m * Math.PI / 2, x = sx * fx * Math.sin(a), z = s2 * Math.cos(a); o.push([sx * fx * CX + x * (v + 0.1), 1.25 + r * 0.62, s2 * CZ + z * (v + 0.1), Math.atan2(-x, -z), lightAt(i++)]); } } return o; };
  if (bowl) {
    const fog = { fogC: shared.fogC, fogR: shared.fogR }, up = f.I.up, q = new Int16Array(b64(up[0]).buffer), L = [], seatL = []; let i0 = nS + 2 * f.I.cc, s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < up[1]; i++) { const x = q[i * 3] / 100 * fx, y = q[i * 3 + 1] / 100, z = q[i * 3 + 2] / 100 * -fx, l = lightAt(i0 + i); seatL.push([x, y - 0.1, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, l]); if (rnd() < 0.90) L.push([x, y, z, l]); }
    far = farCrowd(L, fog); G.add(far); own.push(far.geometry, far.material); const us = seats(seatL, v.seats[0], fog, true); G.add(us); own.push(us.geometry, us.material);
    if (night) { const t = townStrip(), st = starField(); G.add(t, st); own.push(...t.userData.own, ...st.userData.own); }
    for (const s2 of [-1, 1]) board(G, 2 * ZB - 1, 0.84, s2 * (XS + 0.35 + 9.05 - 1.80), 1.25 + 9 * 0.62 + 0.9 + 3.38, 0, -s2 * Math.PI / 2, (s2 < 0) === (side < 0) ? 2 : 3, T3, 1.23, 0.42);
  }
  return { group: G, sun: W, glare, glow: shared.glow, glow0: shared.glow.value.clone(),
    // block: which stand (js/venues.js), i: the i-th seat in it
    seat(s2, isSide, i) { const b = isSide ? ((s2 < 0) === (side < 0) ? 2 : 3) : s2 === side ? 1 : 0, o = (nA.slice(0, b).reduce((a, q) => a + q, 0) + i) * 3, d = q => Math.pow(sl[o + q] / 255, 2.2) * LMK; const r = d(0), g = d(1), bl = d(2); return [r, g, bl, night ? 0 : Math.max(0, Math.min(1, (r - 0.62) / 0.5))]; },
    bowl, corners, cx: CX, seats: (list, col) => { const m = seats(list, col || v.seats[0], { fogC: shared.fogC, fogR: shared.fogR }); own.push(m.geometry, m.material); return m; }, far,
    dispose() { U.uGsK.value.y = 0; own.forEach(o => o.dispose && o.dispose()); } };
}
// the colour of somebody's shirt: what people wear
const CLOTH = ['#d8dade', '#c9ccd2', '#9aa1ab', '#2b303a', '#1d222b', '#31445f', '#5a6472', '#b9a98f', '#8c3a34', '#2f5f95', '#e6e2d8', '#6b5a4a', '#40505e', '#a7b4c4', '#1f2a3a', '#7d2f35'];
export function crowdColour(surf, t, rnd = Math.random) { return C(CLOTH[Math.floor(rnd() * CLOTH.length)]).multiplyScalar(0.75 + 0.3 * rnd()); }
