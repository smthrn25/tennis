// The courts of the human edition: stands, walls and arcades of coloured plaster in hard light (tools/blender/arena.py). All light on them has been worked out before
// and lies in one picture for each time of day, sun and shadows included; the people on the benches take their light from the bench they sit on.
import * as THREE from 'three';
import { U, MIRROR, GL, LMK } from './stage.js?v=109';

const C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z), XS = 15, ZB = 18.885, INK = '#1c1230', CREAM = '#fff4e0';
const DAYSKY = { top: '#2470d2', mid: '#68b0ec', hor: '#e2eff4', gnd: '#c9a48c', sun: [-0.66, 0.56, -0.50], sunCol: '#fff0d8', disc: 2, glow: 0.12, cover: 0.34, lit: '#ffffff', shade: '#c9d8ec', stars: 0 }, NIGHTSKY = { top: '#0f0c38', mid: '#36206e', hor: '#d0567a', gnd: '#1a1030', sun: [0.37, 0.34, 0.86], sunCol: '#ffe6cf', disc: 0.9990, glow: 0.16, cover: 0.30, lit: '#7a4a94', shade: '#231850', stars: 0.9 };
const DAY = (o = {}) => Object.assign({ sky: Object.assign({}, DAYSKY, { sun: DAYSKY.sun.slice() }), fog: ['#dcecf4', 140, 560], hemi: ['#dfe9ff', '#c9a08a', 1.25], sun: ['#fff0dc', 4.0, [-14.5, 12.3, -11]], fill: ['#bcd2ff', 0.35], rim: ['#fff2dc', 0.4], exp: 0.84, hero: ['#fff2e0', 0.6], env: ['#74b0ea', '#f2e6da', '#b88a78', 3], grade: { sat: 1.04, con: 1.07, lift: [0.004, 0.002, 0.008], gain: [1, 1, 1.01] }, bloom: [1.6, 0.14], lampK: 0, vig: 0.16 }, o);
const NIGHT = (o = {}) => Object.assign({ sky: Object.assign({}, NIGHTSKY, { sun: NIGHTSKY.sun.slice() }), fog: ['#4a2a6a', 90, 420], hemi: ['#b9b2ea', '#3a2450', 0.62], sun: ['#f6f2ff', 2.9, [3, 30, -5]], fill: ['#ffb27a', 0.6], rim: ['#ff9a66', 0.95], exp: 0.98, hero: ['#ffd0a8', 1.15], env: ['#1a1248', '#7a3a6a', '#2c1c4c', 8], grade: { sat: 1.06, con: 1.10, lift: [0.004, 0.001, 0.014], gain: [1.01, 1, 1.01] }, bloom: [1.05, 0.42], lampK: 1, vig: 0.24 }, o);
// inner, outer: the ground in and round the lines; wall: the walls round the court; people: the colours the audience runs through from one side to the other
export const ARENA = {
  hard: { inner: '#2b62d9', outer: '#2a3f9e', line: '#fff8ec', wall: '#d4467a', deep: '#c23a5e', step: '#f0a488', accent: '#e4432b', soft: '#f3b9a2', kid: '#f2b632', people: ['#fbe3cf', '#e8607a', '#2f55c8'], board: ['#7a2350', '#d4467a', '#fff4e0', '#fff4e0'], seats: ['#e4432b', '#f3b9a2', '#d4467a'], day: DAY(), night: NIGHT() },
  clay: { inner: '#c4532a', outer: '#b04a26', line: '#fff4e2', wall: '#2447b8', deep: '#b5532c', step: '#ecd3aa', accent: '#2447b8', soft: '#f2dfbd', kid: '#f3e3c4', people: ['#f8ecd6', '#e0a060', '#2f55c8'], board: ['#16307f', '#2447b8', '#fff4e0', '#fff4e0'], seats: ['#2447b8', '#f2dfbd', '#c86a3a'], day: DAY(), night: NIGHT() },
  grass: { inner: '#3a8a4b', outer: '#296540', line: '#fffaf0', wall: '#5b2352', deep: '#7a2f6a', step: '#efe3cc', accent: '#a2487e', soft: '#f4ead6', kid: '#d98ab0', people: ['#f6eedd', '#cf7aa6', '#357a4e'], board: ['#34122f', '#5b2352', '#fff4e0', '#fff4e0'], seats: ['#7a2f6a', '#f4ead6', '#a2487e'], day: DAY(), night: NIGHT() }
};

/* ---------------- files ---------------- */
// put into the table of the venues: the arenas have their own colours and light. The sun stands behind the left shoulder of whoever looks: turned round for the other end
let sunSide = -1;
export function arenaColours(T) { for (const k in ARENA) ARENA[k] = Object.assign(T[k], ARENA[k]); }
export function arenaSide(T, side) { if (side === sunSide) return; sunSide = side; const seen = new Set(); for (const k in ARENA) for (const d of [T[k].day, T[k].night]) for (const a of [d.sun[2], d.sky.sun]) if (!seen.has(a)) { seen.add(a); a[0] = -a[0]; a[2] = -a[2]; } }
const F = {}, FILES = s => [`./models/arena-${s}.glb`, `./img/arena-${s}-day.webp`, `./img/arena-${s}-night.webp`, `./img/ground-${s}-day.webp`, `./img/ground-${s}-night.webp`]; let glbOf = null, plaster = null;
export const arenaFiles = FILES;
export function arenaLoader(f) { glbOf = f; }
const pic = (u, srgb) => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
// everything for one court at one time of day; what has been fetched once stays
export function arenaNeed(surf, night) {
  const f = F[surf] || (F[surf] = {}), n = night ? 'night' : 'day', U_ = FILES(surf); if (!glbOf) return Promise.resolve(false);
  if (!plaster) plaster = pic('./img/plaster.webp').then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  if (!f.glb) f.glb = glbOf(U_[0]).then(g => { const M = {}; g.scene.updateMatrixWorld(true); let info = null; g.scene.traverse(q => { if (q.isMesh) M[q.name] = q; if (q.userData && q.userData.info) info = q.userData.info; }); f.M = M; f.I = JSON.parse(info); });
  if (!f[n]) f[n] = Promise.all([pic(U_[night ? 2 : 1], true), pic(U_[night ? 4 : 3], true), plaster]).then(([l, g, p]) => { l.flipY = false; f['l' + n] = l; f['g' + n] = g; f.p = p; });
  return Promise.all([f.glb, f[n]]).then(() => { f['ok' + n] = true; return true; }).catch(() => { delete f.glb; delete f[n]; plaster = null; return false; });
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
varying vec3 vP, vN, vC; varying vec2 vL; varying float vD; uniform sampler2D lm, pl; uniform vec3 fogC, sunC, skyC, S, glow; uniform vec2 fogR;
${GL}
void main() { vec3 a = vC, c;
#ifdef LIT
  vec3 an = abs(vN); vec2 q = an.z >= an.x && an.z >= an.y ? vP.xy : an.x >= an.y ? vP.zy : vP.xz; vec3 m = texture2D(pl, q / 3.1).rgb, m2 = texture2D(pl, q / 11.0 + 0.3).rgb; float far = smoothstep(60.0, 12.0, vD);      // (plaster: from near its grain, from afar only that no wall is quite even)
  a *= 1.0 + (m.b - 0.5) * 0.24 * far + (m2.b - 0.5) * 0.22; c = a * texture2D(lm, vL).rgb * ${LMK.toFixed(2)} * (1.0 + (m.r - 0.5) * 0.16 * far);
#endif
#ifdef TREE
  float d = dot(normalize(vN), S); c = a * (sunC * (0.35 + 0.65 * abs(d)) + skyC);
#endif
#ifdef GLOW
  c = mix(a * skyC, glow, step(0.01, glow.r));
#endif
  c *= mix(1.0, clamp(uHouse, 0.0, 1.0), 0.6 * smoothstep(1.2, 4.0, vP.y)); c += a * spots(vP) * (1.0 - 0.7 * uShot);
  if (uWvK.y > 0.0) { vec2 wp = vec2(-vP.x, vP.z); c += (0.04 + a) * uWvC * uWvK.y * (1.0 - 0.75 * uShot) * (0.40 * wave(wp) + 1.0 * waveRim(wp)); }
  c = mix(c, fogC, smoothstep(fogR.x, fogR.y, vD)); gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// writing on the walls: painted letters; when something has happened the paint runs along the wall and says it
const BVS = 'varying vec2 vB, vU; uniform float uLen, uRep; void main() { vU = vec2(1.0 - uv.x, uv.y); vB = vec2(vU.x * uLen, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const BFS = `varying vec2 vB, vU; uniform float uLen, uRep, uRow, uK; uniform vec4 uEv; uniform vec3 uEA, uWvD, ink; uniform sampler2D uEvT, tx, wl, pl; uniform float uEvN;
void main() { vec3 L = texture2D(wl, vec2(vU.x, uRow)).rgb * ${LMK.toFixed(2)}; vec3 pn = texture2D(pl, vB * 0.35).rgb; float a = texture2D(tx, vec2(uRep > 0.0 ? vU.x * uRep : vU.x, vU.y)).r * (0.95 - 0.5 * smoothstep(0.66, 0.86, pn.b));      // (paint on plaster: thin where the wall is rough
   vec3 c = ink * L;
  if (uEv.x > 0.0) { float t = uEv.z, m = abs(vB.x - uLen * 0.5) + (pn.b - 0.5) * 1.6, w = smoothstep(0.0, 0.25, t * 42.0 - m) * uEv.x, u = vB.x / 16.0 - t * 0.016 * uEv.y, n = u * uEvN, od = step(0.5, fract(n * 0.5)), wd = smoothstep(0.35, 0.65, texture2D(uEvT, vec2(u, vB.y)).r); vec3 A = uEA, D = ink, e = mix(mix(A, D, od), mix(D, A, od), wd) * (L * 0.55 + 0.45) * uK; c = mix(c, e, w); a = max(a * (1.0 - w), w); }
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const HALO = { t: null };
function halo() { if (HALO.t) return HALO.t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,255,255,.42)'); q.addColorStop(0.5, 'rgba(255,255,255,.09)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return HALO.t = new THREE.CanvasTexture(c); }

const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
// side: where the one who looks has the near end (-1: at negative z). The sun always comes over their left shoulder
export function buildArena({ surf, night, side = -1, ends }) {
  const f = F[surf], v = ARENA[surf], k = night ? v.night : v.day, n = night ? 'night' : 'day', G = new THREE.Group(), own = [], q0 = V(...k.sun[2]).normalize(), W = V(-q0.x, q0.y, q0.z);
  const shared = { lm: { value: f['l' + n] }, pl: { value: f.p }, fogC: { value: C(k.fog[0]) }, fogR: { value: new THREE.Vector2(k.fog[1], k.fog[2]) }, sunC: { value: night ? C('#5a4a9a').multiplyScalar(0.10) : C('#fff0dc').multiplyScalar(1.05) }, skyC: { value: night ? C('#4a3a8a').multiplyScalar(0.12) : C('#a9bfe0').multiplyScalar(0.42) }, S: { value: W }, glow: { value: night ? C('#ffb060').multiplyScalar(1.9) : C('#000000') }, };
  const mat = d => { const m = new THREE.ShaderMaterial({ defines: { [d]: 1 }, vertexColors: true, side: d === 'TREE' ? THREE.DoubleSide : THREE.FrontSide, uniforms: Object.assign({}, U, shared), vertexShader: VS, fragmentShader: FS }); own.push(m); return m; }, lit = mat('LIT'), tree = mat('TREE'), glowM = mat('GLOW');
  // seen -> the scene: x stays, z turns round (and everything by half a turn when one looks from the other end)
  const frame = () => { const g = new THREE.Group(); g.scale.z = -1; if (side > 0) { g.scale.z = 1; g.scale.x = -1; } return g; }, put = (name, m, par) => { const q = f.M[name]; if (!q) return null; const e = new THREE.Mesh(q.geometry, m), g = frame(); q.matrixWorld.decompose(e.position, e.quaternion, e.scale); g.add(e); par.add(g); e.userData.keep = true; if (surf === 'hard') e.layers.enable(MIRROR); return e; };
  const near = side < 0 ? 0 : 1; put('end1', lit, ends[near]); put('end0', lit, ends[1 - near]); put('main', lit, G); put('glow', glowM, G);
  const many = (name, L, at) => { const q = f.M[name]; if (!q || !L.length) return; const m = new THREE.InstancedMesh(q.geometry, tree, L.length), o = new THREE.Object3D(), g = frame(), b = new THREE.Matrix4(); L.forEach((p, i) => { at(o, p, i); o.updateMatrix(); m.setMatrixAt(i, b.multiplyMatrices(o.matrix, q.matrixWorld)); }); m.frustumCulled = false; m.userData.keep = true; g.add(m); G.add(g); own.push(m); };
  many('palm', f.I.palms, (o, p, i) => { o.position.set(p[0], p[1] - 8 * p[3], p[2]); o.rotation.y = i * 1.7; o.scale.setScalar(p[3]); }); many('cypress', f.I.cyp, (o, p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.y = i; o.scale.setScalar(p[3]); });
  if (night) {      // the lamps in the arches
    const L = f.I.bulbs, P = [], g = new THREE.BufferGeometry(); for (const b of L) P.push(side < 0 ? b[0] : -b[0], b[1], side < 0 ? -b[2] : b[2]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.PointsMaterial({ map: halo(), color: C('#ffc890').multiplyScalar(2.4), size: 1.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; G.add(p); own.push(g, m);
  }
  // the light on the walls, along each of them: far, near, left, right (one row each)
  const wl = new THREE.DataTexture(b64(f.I['wall_' + n]), 64, 4, THREE.RGBAFormat); wl.colorSpace = THREE.SRGBColorSpace; wl.minFilter = wl.magFilter = THREE.LinearFilter; wl.needsUpdate = true; own.push(wl);
  const words = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; own.push(t); return t; };
  const FT = 'Duel,"Arial Black","Helvetica Neue","PingFang TC","Noto Sans TC",sans-serif', put2 = (g, t, x, y, h, w) => { g.font = `900 ${h}px ${FT}`; const b = g.measureText(t); g.fillText(t, x, y + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2, w); };
  const T1 = words(4096, 256, (g, w, h) => { put2(g, '網 球', w * 0.21, h / 2, 236); put2(g, '對 決', w * 0.79, h / 2, 236); }), [w1, w2] = v.en.split(' '), T2 = words(2048, 128, (g, w, h) => { put2(g, w1, w * 0.21, h / 2, 128, w * 0.34); put2(g, w2, w * 0.79, h / 2, 128, w * 0.34); }), T3 = words(4096, 128, (g, w, h) => { [v.en, '網球對決', 'GAME SET MATCH'].forEach((t, i) => put2(g, t, w * (i + 0.5) / 3, h / 2, 122, w * 0.3)); });
  const board = (parent, len, h, x, y, z, ry, row, tx, rep = 0) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, uniforms: { uLen: { value: len / h }, uRep: { value: rep }, uRow: { value: (row + 0.5) / 4 }, uK: { value: night ? 1.5 : 1.05 }, uEv: U.uEv, uEA: U.uEA, uWvD: U.uWvD, uEvT: U.uEvT, uEvN: U.uEvN, ink: { value: C(CREAM) }, tx: { value: tx }, wl: { value: wl }, pl: { value: f.p } }, vertexShader: BVS, fragmentShader: BFS }), e = new THREE.Mesh(new THREE.PlaneGeometry(len, h), m); e.position.set(x, y, z); e.rotation.y = ry; e.renderOrder = 1; e.layers.enable(MIRROR); parent.add(e); own.push(m, e.geometry); return e; };
  for (const s2 of [-1, 1]) { const far = s2 !== side, ei = s2 > 0 ? 1 : 0; board(ends[ei], 2 * XS, 1.875, 0, 1.30, s2 * (ZB - 0.02), s2 > 0 ? Math.PI : 0, far ? 0 : 1, far ? T1 : T2); board(G, 2 * ZB - 1, 0.94, s2 * (XS - 0.02), 0.68, 0, -s2 * Math.PI / 2, (s2 < 0) === (side < 0) ? 2 : 3, T3, 1.23); }
  // the ground takes the shadows of the arcade; seats: which light falls on somebody
  U.uGs.value = f['g' + n]; U.uGsK.value.set(side < 0 ? 1 : -1, 1, 1, night ? 0.62 : 0.72); U.uGsV.value.set(night ? -1 : 0.24, night ? 0 : 0.44);
  const sl = b64(f.I['seat_' + n]), nA = f.I.count;
  return { group: G, sun: W,
    // block: which stand (js/venues.js), i: the i-th seat in it
    seat(s2, isSide, i) { const b = isSide ? ((s2 < 0) === (side < 0) ? 2 : 3) : s2 === side ? 1 : 0, o = (nA.slice(0, b).reduce((a, q) => a + q, 0) + i) * 3, d = q => Math.pow(sl[o + q] / 255, 2.2) * LMK; const r = d(0), g = d(1), bl = d(2); return [r, g, bl, night ? 0 : Math.max(0, Math.min(1, (r - 0.62) / 0.5))]; },
    dispose() { U.uGsK.value.y = 0; own.forEach(o => o.dispose && o.dispose()); } };
}
// the colour of somebody's shirt: the whole stand runs from one colour into the next, like a painted wall
export function crowdColour(surf, t, rnd = Math.random) {
  const P = ARENA[surf].people, g = (rnd() + rnd() + rnd() - 1.5) * 0.34, u = Math.max(0, Math.min(0.9999, t + g)) * 2, i = Math.floor(u), c = C(P[i]).lerp(C(P[i + 1]), u - i), q = rnd(); if (q < 0.09) c.set(CREAM); else if (q < 0.15) c.set(INK).lerp(C(ARENA[surf].deep), 0.35); return c.multiplyScalar(0.90 + 0.16 * rnd());
}
