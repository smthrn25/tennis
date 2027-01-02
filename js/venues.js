// The three venues, each by day and by night: sky, light, stands, crowd, scenery. Everything static is merged into a
// few vertex-coloured meshes (painted light-to-dark gradients instead of textures), so a venue costs ~40 draw calls.
import * as THREE from 'three';
import { buildArena, crowdColour } from './arena.js?v=138';
import { inStand, onFloor, led, createStage, MIRROR } from './stage.js?v=138';
import { simpler } from './lod.js?v=138';
import { createFans, fansReady } from './fans.js?v=138';
import { TONES, BALL } from './tones.js?v=138';

const C = c => new THREE.Color(c), TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
const n1 = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 2.3) * 1.3) * Math.cos(z * 1.9 + Math.sin(x * 1.1)) * 0.6 + Math.sin(x * 3.9 + z * 4.3 + y * 3.1) * 0.3;

/* ---------------- looks ---------------- */
export const VENUES = {
  hard: {
    name: '海港之夜', en: 'HARBOR ARENA', inner: '#1f66cc', outer: '#2b3a86', line: '#ffffff', board: ['#070b22', '#0f1640', '#35e0ff', '#ff4fd8'], seats: ['#22307f', '#3346a6', '#1b6f9c'], wall: '#12183a', step: '#272c50', accent: '#35e0ff',
    night: { sky: { top: '#060a24', mid: '#16205a', hor: '#5b3f9a', gnd: '#0a0d24', sun: [-0.5, 0.35, 0.78], sunCol: '#dfe6ff', disc: 0.9992, glow: 0.12, cover: 0.40, lit: '#5a5fae', shade: '#1a1f52', stars: 1 },
      fog: ['#141a48', 60, 260], hemi: ['#a9b8e8', '#252a4c', 0.50], sun: ['#fff6ea', 3.1, [3, 30, -5]], fill: ['#8fbcff', 0.75], rim: ['#ffb7e0', 0.7], exp: 0.98, hero: ['#9fdcff', 1.25], env: ['#0b1030', '#39396e', '#1c2a4c', 9],
      grade: { sat: 1.10, con: 1.15, lift: [0.0, 0.003, 0.012], gain: [1.02, 1.0, 1.01] }, bloom: [0.95, 0.60], lampK: 1 },
    day: { sky: { top: '#1c6fd6', mid: '#58aef0', hor: '#d5eefc', gnd: '#8fb6cf', sun: [-0.55, 0.55, -0.6], sunCol: '#fff3d6', disc: 0.9995, glow: 0.35, cover: 0.52, lit: '#ffffff', shade: '#a9c6e6', stars: 0 },
      fog: ['#bfe2f7', 90, 420], hemi: ['#eaf4ff', '#a9b4d0', 1.7], sun: ['#fff1d4', 3.6, [-13, 17, -15]], fill: ['#a9ccff', 0.4], rim: ['#ffffff', 0.35], exp: 0.80, hero: ['#d9efff', 0.7], env: ['#5fa6ea', '#dff0fb', '#6b78b8', 3],
      grade: { sat: 1.14, con: 1.10, lift: [0.0, 0.0, 0.004], gain: [1.03, 1.0, 0.98] }, bloom: [1.25, 0.32], lampK: 0 } },
  clay: {
    name: '山城紅土', en: 'TERRACOTTA HILL', inner: '#b9603a', outer: '#a55233', line: '#fff7ea', board: ['#5b2415', '#7a3219', '#ffd58a', '#fff3dc'], seats: ['#e9d9b8', '#d98f4e', '#c9b48c'], wall: '#8a3f22', step: '#d6b98f', accent: '#ffc46b',
    day: { sky: { top: '#3f78c4', mid: '#8fb9dd', hor: '#ffd9a0', gnd: '#b98a5c', sun: [0.62, 0.20, 0.75], sunCol: '#ffd9a0', disc: 0.9990, glow: 0.9, cover: 0.46, lit: '#fff0d8', shade: '#d59a86', stars: 0 },
      fog: ['#f3cfa0', 80, 360], hemi: ['#e6ebff', '#94685a', 1.35], sun: ['#ffe6c2', 3.7, [15, 13, -13]], fill: ['#9fb6ff', 0.6], rim: ['#ffc48f', 0.6], exp: 0.84, hero: ['#ffd9a8', 0.95], env: ['#7fa8dc', '#ffe0b0', '#a0603c', 4],
      grade: { sat: 1.06, con: 1.09, lift: [0.004, 0.002, 0.004], gain: [1.02, 1.0, 0.98] }, bloom: [1.2, 0.4], lampK: 0 },
    night: { sky: { top: '#0b1236', mid: '#3a2a66', hor: '#e07a4a', gnd: '#2a1420', sun: [0.62, 0.02, 0.75], sunCol: '#ff9a5a', disc: 2, glow: 0.7, cover: 0.36, lit: '#c2685e', shade: '#3a2a5a', stars: 0.7 },
      fog: ['#5a3352', 60, 300], hemi: ['#e8c8c0', '#3e2430', 0.48], sun: ['#fff1e0', 2.9, [-3, 30, -5]], fill: ['#b7a4ff', 0.7], rim: ['#ff9a5a', 0.9], exp: 0.96, hero: ['#ffb98a', 1.1], env: ['#1c1a44', '#a0583f', '#4a2620', 8],
      grade: { sat: 1.00, con: 1.15, lift: [0.002, 0.001, 0.010], gain: [1.02, 0.99, 1.0] }, bloom: [0.95, 0.5], lampK: 1 } },
  grass: {
    name: '花園草地', en: 'GARDEN CLUB', inner: '#63ad45', outer: '#3f8a3a', line: '#ffffff', board: ['#0f3d2a', '#14513a', '#f2ead0', '#b9d98a'], seats: ['#1f5c40', '#2a7350', '#f0ecdc'], wall: '#174a33', step: '#8f9c88', accent: '#e9d58a',
    day: { sky: { top: '#2f7fd6', mid: '#7cc0ee', hor: '#e4f4f4', gnd: '#7fa86a', sun: [-0.55, 0.5, 0.55], sunCol: '#fff6dc', disc: 0.9995, glow: 0.45, cover: 0.60, lit: '#ffffff', shade: '#b3cbe4', stars: 0 },
      fog: ['#cfe8ee', 90, 400], hemi: ['#e8f5ff', '#5b8a45', 1.5], sun: ['#fff3d8', 3.4, [-14, 16, -14]], fill: ['#b9d6ff', 0.4], rim: ['#fff6d8', 0.45], exp: 0.86, hero: ['#fff3d0', 0.8], env: ['#77b2ea', '#eaf6f4', '#4f8a3f', 3],
      grade: { sat: 1.10, con: 1.09, lift: [0.0, 0.002, 0.004], gain: [1.02, 1.0, 0.98] }, bloom: [1.25, 0.32], lampK: 0 },
    night: { sky: { top: '#0a1a3a', mid: '#254a78', hor: '#e8a37c', gnd: '#142a22', sun: [-0.55, 0.05, 0.75], sunCol: '#ffc08a', disc: 2, glow: 0.6, cover: 0.42, lit: '#b9849a', shade: '#33467a', stars: 0.6 },
      fog: ['#4c5f7a', 60, 300], hemi: ['#c3d4f0', '#1e3426', 0.50], sun: ['#fff8e6', 2.75, [3, 30, -5]], fill: ['#9fc4ff', 0.7], rim: ['#ffc89a', 0.8], exp: 0.95, hero: ['#ffe0b8', 1.0], env: ['#16305a', '#a08a80', '#2a4a30', 8],
      grade: { sat: 1.02, con: 1.14, lift: [0.0, 0.003, 0.010], gain: [1.02, 1.0, 0.99] }, bloom: [0.95, 0.5], lampK: 1 } }
};

/* ---------------- sky: painted once into a panorama ---------------- */
const SKY_FS = `
uniform vec3 top, mid, hor, gnd, sun, sunCol, lit, shd; uniform float disc, glow, cover, stars, real, clo; varying vec2 vU;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
// billowy: rounded cauliflower tops
float cl(vec2 p) { float b = fbm(p); float r = 1.0 - abs(2.0 * fbm(p * 2.1 + 5.0) - 1.0); return b * 0.78 + r * 0.24; }
vec3 cloudy(vec3 c, float a, float e, float y, vec3 d, vec3 s, float sd) {
    // heaps of cloud standing on the horizon, plus thin high streaks
    vec2 p = vec2(a * 2.6, e * 7.5); float base = smoothstep(0.0, 0.05, e) * (1.0 - smoothstep(0.16, 0.62, e));
    float k = cl(p + 3.0), th = 1.0 - cover * (0.62 + 0.38 * base) ; float m = smoothstep(th, th + 0.09, k + base * 0.18 - 0.10 + clo);
    vec2 sdv = normalize(vec2(s.x * d.z - s.z * d.x, s.y - d.y) + 1e-4) * 0.16; float k2 = cl(p + 3.0 + sdv); float l = clamp(0.62 + (k - k2) * 3.4 + (e - 0.12) * 0.5, 0.0, 1.0);
    vec3 cc = mix(shd, lit, smoothstep(0.15, 0.85, l)) + sunCol * pow(sd, 10.0) * 0.35 * glow; c = mix(c, cc, m * 0.94 * smoothstep(0.0, 0.03, y));
    float w = smoothstep(0.55, 0.85, fbm(vec2(a * 1.5 + e * 2.0, e * 11.0) + 30.0)) * smoothstep(0.25, 0.5, y) * 0.35; c = mix(c, lit, w);
    return c;
}
void main() {
  float a = (vU.x - 0.5) * 6.2831853, e = (vU.y - 0.5) * 3.1415927; vec3 d = vec3(sin(a) * cos(e), sin(e), cos(a) * cos(e));
  float y = d.y; vec3 c = mix(hor, mid, smoothstep(0.10 * real, 0.28 + 0.02 * real, y)); c = mix(c, top, smoothstep(0.16 + 0.08 * real, 0.85 - 0.23 * real, y)); if (y < 0.0) c = mix(hor, gnd, smoothstep(0.0, -0.12, y));
  vec3 s = normalize(sun); float sd = max(dot(d, s), 0.0);
  c += sunCol * (pow(sd, 6.0) * 0.28 + pow(sd, 40.0) * 0.5) * glow;
  if (stars > 0.0 && y > 0.05) { vec2 g = vec2(a * 60.0, e * 60.0), id = floor(g); float r = h2(id); vec2 q = fract(g) - 0.5 - (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5) * 0.7; float st = smoothstep(0.10 * r, 0.0, length(q)) * step(0.80, r); c += st * stars * (0.6 + 1.6 * h2(id + 1.7)) * smoothstep(0.05, 0.4, y) * mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.85, 0.7), h2(id + 9.0)); }
  if (disc < 1.5) c = mix(c, sunCol * 5.0, smoothstep(disc - 0.0006, disc + 0.0004, dot(d, s)));
  if (y > 0.0) c = mix(cloudy(c, a, e, y, d, s, sd), cloudy(c, a - sign(a) * 6.2831853, e, y, d, s, sd), 0.5 * smoothstep(2.5, 3.1415927, abs(a)));      // (behind one's back the two ends of the picture meet: they run into each other there)
  gl_FragColor = vec4(c, 1.0);
}`;
export function bakeSky(renderer, k) {
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
  const u = {}; for (const n of ['top', 'mid', 'hor', 'gnd', 'sunCol', 'lit']) u[n] = { value: C(k[n]) }; u.shd = { value: C(k.shade) }; u.sun = { value: V(...k.sun) }; for (const n of ['disc', 'glow', 'cover', 'stars']) u[n] = { value: k[n] }; u.clo = { value: k.cl || 0 }; u.real = { value: k.cl == null ? 0 : 1 };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SKY_FS, depthTest: false, depthWrite: false })); q.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(q); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(old); q.geometry.dispose(); q.material.dispose(); return rt;
}

/* ---------------- merged, vertex-coloured geometry ---------------- */
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  // col: base colour; o.b: colour (or brightness) at the bottom; o.f(x, y, z, n): extra brightness
  add(geo, col, o = {}) {
    const m = new THREE.Matrix4().compose(V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), typeof o.s === 'number' ? V(o.s, o.s, o.s) : V(...(o.s || [1, 1, 1])));
    if (o.m) m.premultiply(o.m); const nm = new THREE.Matrix3().getNormalMatrix(m), P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3, v = V(0, 0, 0), n = V(0, 0, 0), A = C(col), B = typeof o.b === 'number' ? A.clone().multiplyScalar(o.b) : C(o.b || col), q = new THREE.Color();
    geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, h = Math.max(1e-5, geo.boundingBox.max.y - y0), flip = m.determinant() < 0;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = (v.y - y0) / h; n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); q.copy(B).lerp(A, t); v.applyMatrix4(m); if (o.f) q.multiplyScalar(o.f(v.x, v.y, v.z, n)); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(q.r, q.g, q.b); }
    const I = geo.index; const cnt = I ? I.count : P.count; for (let i = 0; i < cnt; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; flip ? this.i.push(base + a, base + c, base + b) : this.i.push(base + a, base + b, base + c); }
    return this;
  }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return new THREE.Mesh(g, mat); }
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 8, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const G = {}; const geo = (k, f) => G[k] || (G[k] = f());
const blobGeo = () => geo('blob', () => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(0, 0, 0).fromBufferAttribute(p, i), k = 1 + 0.13 * n1(v.x * 2.3, v.y * 2.3, v.z * 2.3); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = V(0, 0, 0).fromBufferAttribute(p, i).normalize(), q = V(0, 0, 0).fromBufferAttribute(n, i).lerp(v, 0.7).normalize(); n.setXYZ(i, q.x, q.y, q.z); } return g; });
function tree(B, x, z, h, col = '#4f9a3c', dark = '#1f4a2c', y = 0) {
  B.add(cyl(0.16, 0.3, h * 0.55, 6), '#7a5a3c', { p: [x, y + h * 0.27, z], b: 0.6 });
  for (const [dx, dy, dz, s] of [[0, 0.72, 0, 0.30], [0.2, 0.58, 0.08, 0.22], [-0.2, 0.60, -0.06, 0.23], [0.03, 0.56, -0.2, 0.2], [-0.04, 0.88, 0.05, 0.19]]) B.add(blobGeo(), C(col).multiplyScalar(rr(0.9, 1.12)), { p: [x + dx * h, y + dy * h, z + dz * h], s: [s * h, s * h * 0.86, s * h], r: [0, rr(0, 6), 0], b: dark });
}
function cypress(B, x, z, h, y = 0) { const g = geo('cyp', () => { const q = new THREE.LatheGeometry([[0, 0], [0.13, 0.03], [0.17, 0.2], [0.15, 0.45], [0.09, 0.75], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 9); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getY(i) * 40 + i * 2.4); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); return q; }); B.add(g, '#4c7a45', { p: [x, y, z], s: [h * 0.8, h, h * 0.8], r: [0, rr(0, 6), 0], b: '#1c3a2c' }); }
function palm(B, x, z, h) {
  const lean = rr(-0.12, 0.12); for (let i = 0; i < 5; i++) B.add(cyl(0.13 - i * 0.012, 0.15 - i * 0.012, h / 5 + 0.05, 7), '#9a7a58', { p: [x + lean * i * i * 0.35, h / 5 * (i + 0.5), z], b: 0.75 });
  const tx = x + lean * 16 * 0.35, leaf = geo('leaf', () => { const g = new THREE.PlaneGeometry(0.62, 3.0, 2, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 1.5) / 3, w = Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) * 0.9 + 0.1, sx = p.getX(i) * w; p.setXYZ(i, sx, 0.55 * Math.sin(t * 1.9) - 1.5 * t * t - Math.abs(sx) * 0.55, t * 2.9); } g.computeVertexNormals(); return g; });
  for (let i = 0; i < 11; i++) B.add(leaf, i % 2 ? '#3f9a5a' : '#57b45e', { p: [tx, h, z], r: [i % 3 * 0.14 - 0.1, i / 11 * TAU + rnd() * 0.3, 0], s: h / 9, b: '#1e5a44' });
}
function house(B, x, y, z, s, rot, wall, roofC, W) {
  const w = rr(3.2, 5) * s, d = rr(3, 4.4) * s, h = rr(2.6, 5) * s, m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);
  B.add(box(w, h + 2, d), wall, { p: [0, h / 2 - 1, 0], m, b: 0.72 }); const rf = geo('roof', () => { const g = new THREE.CylinderGeometry(0, 0.72, 1, 4, 1); g.rotateY(Math.PI / 4); return g.toNonIndexed(); }); rf.computeVertexNormals(); B.add(rf, roofC, { p: [0, h + 0.45 * s, 0], s: [w * 1.12, 1.0 * s, d * 1.12], m, b: 0.75 });
  for (let i = 0; i < 2; i++) for (const sd of [-1, 1]) (W || B).add(box(0.5 * s, 0.8 * s, 0.1), W ? '#ffcf7a' : '#5a4a48', { p: [(i - 0.5) * w * 0.5, h * 0.62, sd * d / 2], m });
}
function ring(R0, R1, f, colf, nA = 72, nR = 9) {     // rolling ground around the venue
  const g = new THREE.BufferGeometry(), p = [], c = [], ix = []; const q = new THREE.Color();
  for (let j = 0; j <= nR; j++) for (let i = 0; i <= nA; i++) { const a = i / nA * TAU, r = R0 + (R1 - R0) * (j / nR) ** 1.2, x = Math.sin(a) * r, z = Math.cos(a) * r, y = f(a, r); p.push(x, y, z); q.copy(colf(a, r, y)); c.push(q.r, q.g, q.b); }
  for (let j = 0; j < nR; j++) for (let i = 0; i < nA; i++) { const a = j * (nA + 1) + i, b = a + 1, d = a + nA + 1, e = d + 1; ix.push(a, d, b, b, d, e); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* ---------------- people ---------------- */
export const crowdU = { uT: { value: 0 }, uEx: { value: 0 }, uBall: { value: new THREE.Vector3() }, uLive: { value: 0 } };
const PEOPLE = {};
export function setPeople(gltf) {
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, K = o.geometry.attributes.color, M = o.geometry.morphAttributes.position, v = V(0, 0, 0), d = V(0, 0, 0), p = [], n = [], u = [], c = [], e = o.matrixWorld.elements, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); p.push(v.x, v.y, v.z); d.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(d.x, d.y, d.z);
      if (M) { d.fromBufferAttribute(M[0], i); if (!o.geometry.morphTargetsRelative) d.sub(V(0, 0, 0).fromBufferAttribute(P, i)); u.push(v.x + d.x * e[0], v.y + d.y * e[5], v.z + d.z * e[10]); } else u.push(v.x, v.y, v.z); c.push(Math.round((K.getX(i) - 0.03) * 8), K.getY(i)); }
    let top = -9; for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]); let hx = 0, hz = 0, hn = 0; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > top - 0.22) { hx += p[i]; hz += p[i + 2]; hn++; }
    const g = new THREE.BufferGeometry(), F = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); F('position', p, 3); F('normal', n, 3); F('aUp', u, 3); F('aPart', c, 2); g.setIndex(Array.from(o.geometry.index.array)); g.userData = { neck: top - 0.27, hx: hx / hn, hz: hz / hn }; PEOPLE[o.name] = g;
  });
}
function peopleMat(geoD) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, crowdU, { uHd: { value: new THREE.Vector3(geoD.hx, geoD.neck, geoD.hz) } });
    sh.vertexShader = `attribute vec3 aUp; attribute vec2 aPart; attribute vec3 iShirt, iSkin, iHair, iPants; attribute vec4 iP; uniform float uT, uEx, uLive; uniform vec3 uBall, uHd; varying vec3 vPC;\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal;
        float hw = smoothstep(uHd.y - 0.02, uHd.y + 0.10, position.y); vec3 iw = instanceMatrix[3].xyz; float yw = atan(uBall.x - iw.x, uBall.z - iw.z) - iP.z; yw = mod(yw + 3.14159, 6.28318) - 3.14159; yw = clamp(yw, -0.95, 0.95) * hw * uLive + hw * (1.0 - uLive) * 0.5 * sin(uT * 0.5 + iP.x * 3.0);
        float cy = cos(yw), sy = sin(yw); objectNormal.xz = vec2(cy * objectNormal.x + sy * objectNormal.z, -sy * objectNormal.x + cy * objectNormal.z);`)
      .replace('#include <begin_vertex>', `float ex = smoothstep(iP.y, iP.y + 0.25, uEx), bt = abs(sin(uT * (5.5 + iP.y * 2.0) + iP.x)); vec3 transformed = mix(position, aUp, ex * (0.62 + 0.38 * bt));
        transformed.xz -= uHd.xz * hw; transformed.xz = mix(transformed.xz, vec2(cy * transformed.x + sy * transformed.z, -sy * transformed.x + cy * transformed.z), hw); transformed.xz += uHd.xz * hw;
        float sq = ex * (1.0 - smoothstep(0.0, 0.42, bt)); transformed.y *= 1.0 - 0.13 * sq + 0.05 * ex * bt; transformed.xz *= 1.0 + 0.08 * sq; transformed.y += ex * bt * 0.17; transformed.x += 0.02 * sin(uT * 0.9 + iP.x * 5.0) * max(0.0, position.y);
        float pc = aPart.x; vPC = (pc < 0.5 ? iShirt : pc < 1.5 ? iSkin : pc < 2.5 ? iHair : pc < 3.5 ? iPants : pc < 4.5 ? vec3(0.86) : pc < 5.5 ? vec3(0.02) : vec3(0.95)) * (0.35 + 0.65 * aPart.y) * iP.w;`);
    sh.fragmentShader = 'varying vec3 vPC;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vPC;');
  };
  m.customProgramCacheKey = () => 'people'; return m;
}
const SKINS = ['#f1c9a5', '#e0a880', '#c58a62', '#8a5a3c', '#f0bf9a'], HAIRS = ['#1a1410', '#2b1d14', '#4a3020', '#7a4a26', '#c9a35b', '#8f8f94', '#a33b20'];
// the same figure with a white cap on (it turns with the head)
function capped(type) {
  const src = PEOPLE[type], key = type + '+cap'; if (!src || PEOPLE[key]) return PEOPLE[key] ? key : type;
  const P = src.attributes.position, A = src.attributes.aPart, u = src.userData; let top = -9, x0 = 9, x1 = -9, z0 = 9, z1 = -9;
  for (let i = 0; i < P.count; i++) top = Math.max(top, P.getY(i));
  for (let i = 0; i < P.count; i++) if (P.getY(i) > top - 0.13) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2 + 0.012, rz = (z1 - z0) / 2 + 0.012, crown = new THREE.SphereGeometry(1, 12, 5, 0, TAU, 0, Math.PI * 0.5).scale(rx, 0.125, rz).translate(cx, top - 0.108, cz), brim = new THREE.CylinderGeometry(1, 1, 0.012, 12, 1, false, -Math.PI / 2, Math.PI).scale(rx * 0.86, 1, 0.105).rotateX(0.16).translate(cx, top - 0.112, cz + rz * 0.86);
  const g = new THREE.BufferGeometry(), D = { position: [], normal: [], aUp: [], aPart: [] }, ix = Array.from(src.index.array);
  for (const k in D) for (const v of src.attributes[k].array) D[k].push(v);
  for (const q of [crown, brim]) { const n0 = D.position.length / 3, a = q.attributes.position, b = q.attributes.normal; for (let i = 0; i < a.count; i++) { D.position.push(a.getX(i), a.getY(i), a.getZ(i)); D.aUp.push(a.getX(i), a.getY(i), a.getZ(i)); D.normal.push(b.getX(i), b.getY(i), b.getZ(i)); D.aPart.push(6, 1); } for (const i of q.index.array) ix.push(n0 + i); q.dispose(); }
  for (const k in D) g.setAttribute(k, new THREE.Float32BufferAttribute(D[k], k === 'aPart' ? 2 : 3)); g.setIndex(ix); g.userData = u; PEOPLE[key] = g; return key;
}
// the people beside the court as they really look (models/staff.glb, made by tools/people/staff.py): one picture for all of them. who: which of them stand where the simple figures stood
const STAFF = {}; let staffM = null, staffMat = null;
const WHO = { ump: ['ump'], coach: ['coach', 'coach2'], kid: ['kid', 'kid'], kid2: ['kid2', 'kid3'], judge: ['judge', 'judge2', 'judge3'], photo: ['photo', 'photo2', 'photo'] };
export function setStaff(gltf) {
  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, u = g.attributes.uv, v = V(0, 0, 0), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), p = [], n = [], t = [], tr = o.material.map; tr.updateMatrix && tr.updateMatrix();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); const w = new THREE.Vector2(u.getX(i), u.getY(i)).applyMatrix3(tr.matrix); t.push(w.x, w.y); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); q.setIndex(Array.from(g.index.array)); q.userData.shared = true; STAFF[o.name] = simpler(q);
    if (!staffM) { const m = tr.clone(); m.offset.set(0, 0); m.repeat.set(1, 1); m.rotation = 0; m.anisotropy = 4; m.userData.shared = true; m.needsUpdate = true; staffM = m; } });
}
function staff(type, list) {      // -> a group of instanced figures, and set(i, matrix) to move one of them
  const G = new THREE.Group(), o = new THREE.Object3D(), at = []; const by = {}; list.forEach((s, i) => { const w = WHO[type], n = w[(s[4] && s[4].who != null ? s[4].who : i) % w.length]; (by[n] || (by[n] = [])).push(i); });
  staffMat = staffMat || inStand(new THREE.MeshLambertMaterial({ map: staffM, emissiveMap: staffM, emissive: '#ffffff', emissiveIntensity: 0.16 }));      // (one for all of them: with one each, all the lights were sent to the chip again for every one)
  for (const n in by) { const m = new THREE.InstancedMesh(STAFF[n], staffMat, by[n].length); m.castShadow = false; m.frustumCulled = false; by[n].forEach((i, j) => { const s = list[i]; o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3], 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(j, o.matrix); at[i] = [m, j]; }); G.add(m); }
  G.getMatrixAt = (i, M) => at[i][0].getMatrixAt(at[i][1], M); G.setMatrixAt = (i, M) => { at[i][0].setMatrixAt(at[i][1], M); at[i][0].instanceMatrix.needsUpdate = true; }; G.instanceMatrix = {}; return G;
}
// list: [x, y, z, rotY, {shirt, pants, k}]
function people(type, list, cheer = true) {
  const src = PEOPLE[type]; if (!src || !list.length) return null; const g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aUp', 'aPart']) g.setAttribute(k, src.attributes[k]); g.setIndex(src.index);
  const m = new THREE.InstancedMesh(g, inStand(peopleMat(src.userData)), list.length), o = new THREE.Object3D(), A = { iShirt: [], iSkin: [], iHair: [], iPants: [] }, ip = [];
  list.forEach((s, i) => { const e = s[4] || {}; o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3], 0); o.scale.setScalar(e.s || rr(0.94, 1.05)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); for (const [k, c] of [['iShirt', e.shirt || '#ffffff'], ['iSkin', e.skin || pick(SKINS)], ['iHair', e.hair || pick(HAIRS)], ['iPants', e.pants || pick(['#2b3350', '#4a4a52', '#7a6a58', '#25252b'])]]) { const q = C(c); A[k].push(q.r, q.g, q.b); } ip.push(rnd() * 6.28, cheer ? 0.15 + rnd() * 0.75 : 9, s[3], e.k || 1); });
  for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(A[k]), 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(ip), 4)); m.frustumCulled = false; if (list.length > 40) m.userData.full = list.length; return m;
}

/* ---------------- textures with writing ---------------- */
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const FONT = 'Duel,"Arial Black", "Helvetica Neue", "PingFang TC", sans-serif';
function boardTex(v, cat, surf) {
  if (!cat) return canvas(4096, 128, (g, w, h) => {      // (people: flat blocks between white lines, like everything else)
    const T = TONES[surf] || TONES.hard, L = [['STARNET', BALL, T.nv], [v.en, T.i, '#fff'], ['GAME · SET · MATCH', '#fff', T.o], ['RALLY ON', T.d, '#fff']]; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `900 72px ${FONT}`; const ws = L.map(l => g.measureText(l[0]).width + 170), sum = ws.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(w / sum)), k = w / (n * sum); let x = 0;
    for (let i = 0; i < n * L.length; i++) { const [t, bg, ink] = L[i % L.length], bw = ws[i % L.length] * k; g.fillStyle = bg; g.fillRect(x, 0, bw + 1, h); g.fillStyle = '#fff'; g.fillRect(x - 5, 0, 10, h); g.fillStyle = ink; g.fillText(t, x + bw / 2, h / 2 + 5, bw - 40); x += bw; } });
  const [a, b, c, d] = v.board, words = cat ? ['CAT TENNIS', 'MEOW OPEN', 'NYA', v.en, 'PURRFECT'] : ['STARNET', v.en, 'ACE', 'GAME · SET · MATCH', 'RALLY ON'];
  return canvas(4096, 128, (g, w, h) => { let x = 0; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, b); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.font = `900 italic 66px ${FONT}`; let i = 0;
    while (x < w - 200) { const t = words[i % words.length], tw = g.measureText(t).width + 150; if (x + tw > w) break; g.fillStyle = i % 2 ? c : d; g.globalAlpha = 0.95; g.beginPath(); g.moveTo(x + 22, h); g.lineTo(x + 52, 0); g.lineTo(x + 68, 0); g.lineTo(x + 38, h); g.fill(); g.fillText(t, x + 92, h / 2 + 5); x += tw; i++; } g.globalAlpha = 1; g.fillStyle = c; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5); });
}
function haloTex() { return canvas(128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.12, 'rgba(255,255,255,.55)'); q.addColorStop(0.4, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }); }

/* ---------------- the venue ---------------- */
// arena: { side } - the stands, walls and the town of js/arena.js instead of the ones built here (its files have to be there)
export function buildVenue({ surf, night, HL, DW, scoreTex, cat, density = 1, arena = null }) {
  seed = { hard: 11, clay: 23, grass: 37 }[surf] || 5;
  const v = VENUES[surf], k = night ? v.night : v.day, group = new THREE.Group(), ends = [new THREE.Group(), new THREE.Group()], screens = [], chairs = [], ZB = HL + 7, XS = 15, anim = [], sections = [[], [], [], []];
  group.add(ends[0], ends[1]); const A = arena ? buildArena({ surf, night, side: arena.side, ends }) : null; if (A) group.add(A.group);
  const lit = inStand(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), glowM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), farM = new THREE.MeshLambertMaterial({ vertexColors: true });
  const bag = () => ({ L: new Bag(), E: new Bag() }), main = bag(), eb = [bag(), bag()], far = new Bag(), farE = new Bag();
  const gl = (c, i) => C(c).multiplyScalar(i), acc = v.accent;

  // ground beyond the court texture
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2 * XS + 0.2, 2 * ZB + 0.4), onFloor(new THREE.MeshStandardMaterial({ color: v.outer, roughness: 0.95 }))); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; ground.receiveShadow = true; group.add(ground);

  // ---- stands
  const fan = !cat && fansReady(), FS = [], up = fan ? 0.08 : 0;      // (js/fans.js: people who sit properly, on seats of the proper height)
  const ROWS = 9, sh = 0.62, sd = 0.95, seatG = (() => { const b = new Bag(); b.add(box(0.46, 0.06, 0.40), '#ffffff', { p: [0, 0.30 + up, 0], b: 0.8 }); b.add(box(0.46, 0.42, 0.05), '#ffffff', { p: [0, 0.54 + up, -0.21], r: [-0.12, 0, 0], b: 0.62 }); b.add(box(0.05, 0.3 + up, 0.05), '#555560', { p: [0, 0.14 + up / 2, 0] }); return b.mesh(null).geometry; })();
  const neutral = ['#f4f1ea', '#e4e0d8', '#c9ccd4', '#8d93a3', '#59607a', '#2f3650'], cloth = { hard: [...neutral, '#eef2ff', '#2b4fb0', '#3aa0d8', '#c24fa8', '#27306e', '#6a5fd0'], clay: [...neutral.slice(0, 4), '#f6ead0', '#e6cfa0', '#b8563a', '#d98f4e', '#4a5a86', '#7a8a4e', '#8a4a34'], grass: [...neutral.slice(0, 5), '#ffffff', '#f6f3e6', '#7fa3cf', '#2f4f86', '#d99ab4', '#5f8f62', '#e8d48a'] }[surf];
  function stand(B, sec, len, side, s2, seatC) {
    // local frame: x along the stand, z away from the court
    const M = side ? new THREE.Matrix4().makeRotationY(s2 * Math.PI / 2).setPosition(s2 * (XS + 0.35), 0, 0) : new THREE.Matrix4().makeRotationY(s2 > 0 ? 0 : Math.PI).setPosition(0, 0, s2 * (ZB + 0.35));
    const rotY = side ? s2 * Math.PI / 2 + Math.PI : s2 > 0 ? Math.PI : 0, p = V(0, 0, 0), seats = [], o = new THREE.Object3D(), pitch = 0.64, n = Math.floor(len / pitch), aisle = i => { const t = (i % 13); return t === 6; };
    for (let r = 0; r < ROWS; r++) { const top = 1.25 + r * sh, z = 0.5 + r * sd; if (!A) B.L.add(box(len, top, sd), C(v.step).multiplyScalar(r % 2 ? 1 : 0.92), { p: [0, top / 2, z], m: M, b: 0.55 });
      for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * pitch; if (aisle(i)) { if (r && !A) B.L.add(box(pitch * 0.9, 0.31, 0.45), C(v.step).multiplyScalar(1.25), { p: [x, top - sh + 0.155 + 0.0, z - sd / 2 - 0.2], m: M }); continue; } p.set(x, top, z + 0.1).applyMatrix4(M); seats.push([p.x, p.y, p.z, rotY, Math.floor((i + 7) / 13), seats.length, (i + 0.5) / n]); } }
    if (A) { for (const s of seats) s[7] = A.seat(s2, side, s[5]); if (!side) { for (let i = seats.length - 1; i >= 0; i--) if (Math.abs(seats[i][0]) > A.cx - 0.2) seats.splice(i, 1); for (const c of A.corners(s2)) seats.push([c[0], c[1], c[2], c[3], 9, seats.length, rnd(), [...c[4], 0]]); } }      // (a bowl: the ends stop at the corner, the rows go on round it)
    const sm = A ? null : new THREE.InstancedMesh(seatG, inStand(new THREE.MeshLambertMaterial({ vertexColors: true })), seats.length), q = new THREE.Color(); if (sm) seats.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3], 0); o.updateMatrix(); sm.setMatrixAt(i, o.matrix); sm.setColorAt(i, q.set(seatC[s[4] % seatC.length])); });
    // people
    const T = { crowd_m1: [], crowd_m2: [], crowd_f1: [], crowd_f2: [] }, keys = Object.keys(T), used = [];
    for (const s of seats) if (rnd() < 0.86 * density) { T[keys[Math.floor(rnd() * 4)]].push([s[0], s[1] + 0.42, s[2], s[3] + rr(-0.12, 0.12), { shirt: pick(cloth), k: night ? rr(0.62, 0.85) : rr(0.82, 1.0) }]); used.push([s[0], s[1] + 0.42, s[2], s[3]]); if (fan) { const q = [s[0], s[1], s[2], s[3], S.length + (side ? 1 : 0)]; if (A) { q[6] = crowdColour(surf, s[6], rnd); q[7] = s[7] || A.seat(s2, side, s[5]); } FS.push(q); } }
    if (A) { const m = A.seats(seats.map(s => [s[0], s[1], s[2], s[3], s[7]])); m.userData.keep = true; chairs.push(m); (side ? group : ends[s2 > 0 ? 1 : 0]).add(m); }
    const grp = A ? [] : [sm]; for (const t of keys) { for (let i = T[t].length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [T[t][i], T[t][j]] = [T[t][j], T[t][i]]; } if (fan) { for (let i = T[t].length * 6; i > 0; i--) rnd(); continue; } const m = people(t, T[t]); if (m) grp.push(m); }      // (the same draws as ever, so that the scenery stays where it is)
    const H = 1.25 + ROWS * sh; if (A) return { M, H, grp, used };
    // front wall with an LED ribbon, a rail, and the back wall
    B.L.add(box(len + 0.6, 1.3, 0.32), v.wall, { p: [0, 0.65, -0.18], m: M, b: 0.55 }); B.L.add(box(len + 0.6, 0.08, 0.42), C(v.wall).lerp(C('#ffffff'), 0.35), { p: [0, 1.33, -0.18], m: M });
    B.L.add(box(len + 0.6, H + 1.1, 0.4), C(v.wall).lerp(C(v.step), 0.35), { p: [0, (H + 1.1) / 2, 0.5 + ROWS * sd - 0.2], m: M, b: 0.5 });
    for (let i = 0; i <= n; i += 13) { }
    return { M, H, grp, used };
  }
  const bt = boardTex(v, cat, surf), S = [];
  const board = (parent, len, x, y, z, ry, h, kk) => { const t = bt.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-len / (h * 32), 1); t.offset.x = rnd(); t.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h), night || surf === 'hard' || !cat ? new THREE.MeshBasicMaterial({ map: t, color: C('#ffffff').multiplyScalar(kk) }) : new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 })); if (surf === 'hard' || night || !cat) led(m.material, len, h, false, cat); m.layers.enable(MIRROR); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); if (surf === 'hard') anim.push((T, dt) => { t.offset.x += dt * 0.008; }); return m; };
  for (const s2 of [-1, 1]) {
    const ei = s2 > 0 ? 1 : 0, a = stand(eb[ei], 0, 2 * XS + 7, false, s2, v.seats), b = stand(main, 0, 2 * ZB - 0.5, true, s2, v.seats);
    a.grp.forEach(m => ends[ei].add(m)); b.grp.forEach(m => group.add(m)); S.push({ seats: a.used, parent: ends[ei] }, { seats: b.used, parent: group }); sections[ei] = a; sections[2 + ei] = b; if (A) continue;
    board(ends[ei], 2 * XS, 0, 0.66, s2 * (ZB - 0.005), s2 > 0 ? Math.PI : 0, 0.92, night ? 1.25 : 0.95); board(group, 2 * ZB - 1, s2 * (XS - 0.005), 0.66, 0, -s2 * Math.PI / 2, 0.92, night ? 1.1 : 0.9);
    // glow of the LED ribbon on the ground
    if (night) { const gm = new THREE.MeshBasicMaterial({ color: gl(surf === 'hard' ? '#3a6cff' : v.board[2], 0.22), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, alphaMap: canvas(4, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(0.3, '#555'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, h); }) });
      const e = new THREE.Mesh(new THREE.PlaneGeometry(2 * XS, 2.6), gm); e.rotation.x = -Math.PI / 2; e.rotation.z = s2 > 0 ? 0 : Math.PI; e.position.set(0, 0.004, s2 * (ZB - 1.3)); if (s2 < 0) e.rotation.set(-Math.PI / 2, 0, 0); e.rotation.z = s2 > 0 ? Math.PI : 0; ends[ei].add(e); }
  }

  // ---- roofs, screens, masts
  const H = 1.25 + ROWS * sh, back = 0.5 + ROWS * sd;
  for (const s2 of [-1, 1]) {
    const ei = s2 > 0 ? 1 : 0, B = eb[ei], M = new THREE.Matrix4().makeRotationY(s2 > 0 ? 0 : Math.PI).setPosition(0, 0, s2 * (ZB + 0.35)), SM = new THREE.Matrix4().makeRotationY(s2 * Math.PI / 2).setPosition(s2 * (XS + 0.35), 0, 0);
    // big screen over the far stand
    const sy = H + (A ? 3.25 : 2.35), sw = 8.2, shh = 3.2; if (!A) B.L.add(box(sw + 0.5, shh + 0.5, 0.5), C(v.wall).multiplyScalar(0.7), { p: [0, sy, back - 0.35], m: M }); for (const x of [-3, 3]) if (!A) B.L.add(box(0.3, 2.2, 0.3), '#555a66', { p: [x, H + 0.6, back - 0.3], m: M });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, shh), new THREE.MeshBasicMaterial({ map: scoreTex, color: C('#ffffff').multiplyScalar(night ? 1.25 : 1.0) })); scr.position.set(0, sy, s2 * (ZB + back - (A ? 0.30 : 0.29))); scr.rotation.y = s2 > 0 ? Math.PI : 0; scr.layers.enable(MIRROR); ends[ei].add(scr); screens.push(scr.material); if (A) continue;
    if (surf === 'hard') {
      B.E.add(box(sw + 0.7, 0.07, 0.07), gl('#35e0ff', night ? 3 : 1), { p: [0, sy + shh / 2 + 0.3, back - 0.62], m: M }); B.E.add(box(sw + 0.7, 0.07, 0.07), gl('#ff4fd8', night ? 3 : 1), { p: [0, sy - shh / 2 - 0.3, back - 0.62], m: M });
      // wing canopies on the side stands
      const wing = geo('wing', () => { const g = new THREE.PlaneGeometry(4.1, 9, 4, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = (p.getY(i) + 4.5) / 9; p.setXYZ(i, x * (1 - 0.25 * t), 1.9 * Math.sin(t * 1.7) + 0.35 * Math.cos(x / 2.05 * 1.57), 3.6 - t * 9.2); } g.computeVertexNormals(); return g; });
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 4.25; main.L.add(wing, C('#f4f6ff').multiplyScalar(night ? 1.6 : 1.9), { p: [x, H + 1.6, back - 3.4], m: SM, f: (X, Y, Z, n) => 0.7 + 0.3 * Math.abs(n.y) }); main.L.add(cyl(0.1, 0.16, 4.2, 6), '#cfd6f2', { p: [x, H + 0.9, back - 0.4], r: [-0.25, 0, 0], m: SM }); main.E.add(box(3.0, 0.05, 0.07), gl(i % 2 ? '#35e0ff' : '#8a7bff', night ? 2.6 : 0.9), { p: [x, H + 3.42, back - 9.0], m: SM }); }
      B.E.add(box(2 * XS + 7, 0.09, 0.05), gl('#ff4fd8', night ? 2.4 : 0.8), { p: [0, H + 1.12, back - 0.45], m: M });
    } else if (surf === 'clay') {
      // arcade of stone arches along the back, tiled roof, awnings
      const arch = geo('arch', () => { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 3.4); s.lineTo(-1.5, 3.4); s.closePath(); const h = new THREE.Path(); h.moveTo(-1.0, 0.02); h.lineTo(-1.0, 1.7); h.absarc(0, 1.7, 1.0, Math.PI, 0, true); h.lineTo(1.0, 0.02); h.closePath(); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 8 }); });
      const row = (BB, MM, n) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 3; BB.L.add(arch, '#f2d9ae', { p: [x, H + 1.0, back - 0.1], m: MM, b: 0.8 }); if (night) BB.E.add(new THREE.SphereGeometry(0.16, 8, 6), gl('#ffb45a', 3.2), { p: [x, H + 3.4, back + 0.1], m: MM }); } const L = n * 3 + 0.8; BB.L.add(box(L, 0.18, 2.6), '#c25a34', { p: [0, H + 4.62, back + 0.1], r: [0.24, 0, 0], m: MM, b: 0.8 }); for (let x = -L / 2; x < L / 2; x += 0.42) BB.L.add(cyl(0.11, 0.11, 2.6, 5), '#d96f42', { p: [x, H + 4.72, back + 0.1], r: [Math.PI / 2 + 0.24, 0, 0], m: MM }); BB.L.add(box(L, 4.4, 0.2), '#b98a5e', { p: [0, H + 2.3, back + 1.5], m: MM, b: 0.55 }); };
      row(main, SM, 12); for (const x of [-1, 1]) { const m2 = M.clone().multiply(new THREE.Matrix4().makeTranslation(x * 11.4, 0, 0)); row(B, m2, 4); }
    } else {
      // painted timber roof with a white fringe on the sides; hedge and flags at the ends
      main.L.add(box(2 * ZB + 1, 0.22, 7), '#2a6a4a', { p: [0, H + 3.3, back - 2.6], r: [0.13, 0, 0], m: SM, b: 0.8 }); main.L.add(box(2 * ZB + 1, 0.34, 0.12), '#f6f3e6', { p: [0, H + 3.62, back - 6.08], m: SM }); const N = 26; for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * (2 * ZB + 1) / N; main.L.add(new THREE.CircleGeometry(0.72, 8, Math.PI, Math.PI), i % 2 ? '#f6f3e6' : '#2f7a55', { p: [x, H + 3.45, back - 6.12], r: [0, Math.PI, 0], m: SM }); }
      for (let i = 0; i < 8; i++) main.L.add(cyl(0.08, 0.08, 4, 6), '#f6f3e6', { p: [(i - 3.5) * 5, H + 1.4, back - 5.2 + 3], m: SM });
      for (let i = 0; i < 22; i++) B.L.add(blobGeo(), i % 3 ? '#4c9440' : '#66ab4a', { p: [(i - 10.5) * 1.72, H + 1.25, back + 0.2], s: [1.25, 0.85, 0.8], r: [0, i, 0], m: M, b: '#1d4a2c' });
    }
    // flags along the ends
    const cols = surf === 'hard' ? ['#35e0ff', '#ff4fd8', '#ffffff', '#6a7bff'] : surf === 'clay' ? ['#ffd58a', '#c23f2a', '#fff3dc', '#e88a3a'] : ['#f2ead0', '#1f5c40', '#7a3f8f', '#f2ead0'];
    [-14.5, -11.5, -8.5, -5.8, 5.8, 8.5, 11.5, 14.5].forEach((x, i) => { const fy = H + (surf === 'clay' ? 6.4 : 3.6); B.L.add(cyl(0.045, 0.06, fy - H + 0.4, 6), '#e8e8ee', { p: [x, (fy + H) / 2, back + 0.3], m: M }); const g = new THREE.PlaneGeometry(1.7, 0.95, 8, 1); g.translate(0.85, 0, 0); const f = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: cols[i % 4], side: THREE.DoubleSide, emissive: cols[i % 4], emissiveIntensity: 0.12 })); f.position.set(s2 > 0 ? x : -x, fy, s2 * (ZB + 0.35 + back + 0.3)); ends[ei].add(f); const P = g.attributes.position, z0 = Float32Array.from(P.array), ph = i * 1.3; anim.push((T) => { if (!ends[ei].visible) return; for (let j = 0; j < P.count; j++) { const u = z0[j * 3]; P.setZ(j, Math.sin(u * 3.1 - T * 6 + ph) * 0.13 * u); P.setY(j, z0[j * 3 + 1] - 0.10 * u + 0.04 * Math.sin(u * 2 - T * 5 + ph) * u); } P.needsUpdate = true; }); });
    // light masts at the corners
    for (const sx of [-1, 1]) { const x = sx * (XS + 5.6), z = s2 * (ZB + 5.6), top = 19; B.L.add(cyl(0.16, 0.34, top, 8), surf === 'grass' ? '#3a6a52' : '#8f97b8', { p: [x, top / 2, z], b: 0.6 }); const lm = new THREE.Matrix4().lookAt(V(x, top, z), V(0, 0, 0), V(0, 1, 0)).setPosition(x, top + 0.6, z); B.L.add(box(4.0, 2.2, 0.25), '#343a56', { m: lm }); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) (night ? B.E : B.L).add(new THREE.CircleGeometry(0.4, 12), night ? gl('#fff4dc', 9) : '#e9edf5', { p: [(i - 1.5) * 0.95, (j - 0.5) * 1.0, -0.14], r: [0, Math.PI, 0], m: lm });
      if (night) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO || (HALO = haloTex()), color: gl('#cfe0ff', 0.75), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); h.scale.set(17, 17, 1); h.position.set(x, top + 0.6, z); h.layers.enable(MIRROR); ends[ei].add(h); } }
  }

  // ---- at the side of the court
  const deco = bag(), off = A ? { shirt: '#e8edf4', pants: '#1d2430' } : { shirt: surf === 'hard' ? '#f4f6ff' : surf === 'clay' ? '#f6ead0' : '#1f3a63', pants: surf === 'grass' ? '#f3efe2' : '#28305c' }, kidC = A ? { shirt: v.kid, pants: '#1d2430', s: 0.86 } : { shirt: surf === 'hard' ? '#ff5fd0' : surf === 'clay' ? '#e8a23a' : '#2f7a55', pants: surf === 'grass' ? '#f3efe2' : '#28305c', s: 0.86 };
  const ux = -(DW + 1.95), fr = A ? '#9aa3af' : surf === 'hard' ? '#dfe6ff' : surf === 'clay' ? '#8a4a2a' : '#1f5c40', plate = A ? '#2a313b' : '#f1f1ec', slat = A ? (surf === 'hard' ? '#aeb4bd' : '#8a6f52') : surf === 'hard' ? '#dfe6ff' : '#c98a52', para = (x, z, r, y, c1, c2) => { if (A && night) return; const N = 12; deco.L.add(cyl(0.03, 0.03, y, 6), '#f1f1ec', { p: [x, y / 2, z] }); for (let i = 0; i < N; i++) { const g = new THREE.ConeGeometry(r, r * 0.38, 2, 1, true, i / N * TAU, TAU / N); deco.L.add(g, i % 2 ? c1 : c2, { p: [x, y, z], b: 0.85 }); } };
  for (const [dx, dz] of [[-0.42, -0.38], [0.42, -0.38], [-0.42, 0.38], [0.42, 0.38]]) deco.L.add(cyl(0.035, 0.045, 1.75, 6), fr, { p: [ux + dx * 1.15, 0.87, dz * 1.1], r: [dz * 0.14, 0, -dx * 0.14], b: 0.7 });
  for (let i = 0; i < 4; i++) deco.L.add(box(0.05, 0.04, 0.72), fr, { p: [ux - 0.46 + i * 0.005, 0.35 + i * 0.4, 0] }); deco.L.add(box(0.95, 0.08, 0.9), plate, { p: [ux, 1.72, 0], b: 0.7 }); deco.L.add(box(0.5, A && staffM ? 0.5 : 0.36, 0.62), v.wall, { p: [ux - 0.12, A && staffM ? 2.01 : 1.94, 0], b: 0.7 }); deco.L.add(box(0.08, 0.8, 0.62), v.wall, { p: [ux - 0.4, 2.4, 0], b: 0.7 });
  if (!A || !staffM) deco.L.add(box(0.25, 0.05, 0.6), '#f1f1ec', { p: [ux + 0.42, 2.42, 0], r: [0, 0, -0.35] }); deco.L.add(box(0.06, 0.75, 0.74), v.board[1], { p: [ux + 0.46, 1.36, 0] });
  // parasols: umpire and the players' benches
  para(ux - 0.55, 0, 1.0, 3.75, A ? v.wall : v.accent, '#ffffff');
  for (const s2 of [-1, 1]) { const x = -(DW + 2.5), z = s2 * 3.0; for (let i = 0; i < 3; i++) deco.L.add(box(0.13, 0.05, 1.9), slat, { p: [x - 0.18 + i * 0.16, 0.46, z] }); deco.L.add(box(0.05, 0.32, 1.9), slat, { p: [x - 0.3, 0.78, z], r: [0, 0, 0.15] }); for (const d of [-0.8, 0.8]) deco.L.add(box(0.42, 0.45, 0.06), '#555a66', { p: [x - 0.05, 0.22, z + d] }); para(x - 0.45, z, 1.25, 2.55, v.seats[0], '#ffffff');
    deco.L.add(box(0.34, 0.05, 0.6), '#ffffff', { p: [x - 0.1, 0.5, z + 0.55] }); deco.L.add(new THREE.CapsuleGeometry(0.17, 0.62, 3, 8), A ? (s2 < 0 ? '#3a3f48' : '#1f2f4d') : s2 < 0 ? '#e0453a' : '#2f6fd8', { p: A && staffM ? [x + 0.42, 0.18, z + s2 * 0.62] : [x + 0.35, 0.18, z - s2 * 0.4], r: [Math.PI / 2, 0, 0.3], b: 0.6 }); deco.L.add(box(0.5, 0.5, 0.42), '#e9edf5', { p: [x, 0.25, z + s2 * 1.5], b: 0.8 }); deco.L.add(box(0.52, 0.09, 0.44), A ? v.wall : v.accent, { p: [x, 0.53, z + s2 * 1.5] });
    for (let i = 0; i < 3; i++) deco.L.add(cyl(0.035, 0.035, 0.2, 7), i % 2 ? '#8fd0ff' : '#ffffff', { p: [x + 0.1, 0.12, z - s2 * 1.1 - i * 0.1] }); }
  // flowers against the walls
  if (surf !== 'hard' && !A) for (const s2 of [-1, 1]) for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) { const B = eb[s2 > 0 ? 1 : 0], x = sx * (6.3 + i * 0.95), z = s2 * (ZB - 0.42); if (i % 3 === 0) B.L.add(box(2.7, 0.3, 0.46), surf === 'clay' ? '#a8502c' : '#f3efe2', { p: [x + sx * 0.95, 0.15, z], b: 0.7 }); for (let j = 0; j < 5; j++) B.L.add(blobGeo(), j < 2 ? '#3f8a3a' : pick(surf === 'clay' ? ['#ff5a7a', '#ffd24a', '#ff8a3a'] : ['#b05ae0', '#ffffff', '#ff7ab8', '#ffe06a']), { p: [x + rr(-0.42, 0.42), 0.36 + rr(0, 0.1) + (j < 2 ? 0 : 0.08), z + rr(-0.12, 0.12)], s: j < 2 ? 0.24 : rr(0.07, 0.12), b: 0.6 }); }
  const ppl = (t, l, par, ch) => { if (A && WHO[t] && staffM) { const m = staff(t, l); (par || group).add(m); return m; } const m = people(t, l, ch); if (m) { m.castShadow = false; (par || group).add(m); } return m; };
  ppl('ump', [[ux - (A && staffM ? 0.12 : 0.02), A && staffM ? 2.36 : 2.24, 0, Math.PI / 2, Object.assign({}, off, { s: 1, hair: '#5a5a60', k: 1 })]], group, false);
  { const cy = A && staffM ? 0.6 : 0.62; ppl('coach', [[-(DW + 2.55), cy, 2.55, Math.PI / 2, { shirt: A ? '#2b303a' : v.accent, s: 1 }], [-(DW + 2.55), cy, -2.55, Math.PI / 2, { shirt: '#ffffff', s: 1 }]], group, true); }
  // the two at the net run for a racket that has been thrown (js/kid.js): while one is away its place is empty
  const KH = [[1, DW + 1.15, 0.65, -Math.PI / 2, Object.assign({}, kidC, { skin: '#f1c9a5', hair: '#2b1d14' })], [-1, -(DW + 1.15), -0.95, Math.PI / 2, Object.assign({}, kidC, { skin: '#c58a62', hair: '#1a1410' })]], kidM = ppl(A && staffM ? 'kid' : capped('kid'), KH.map(([, x, z, h, c]) => [x, 0, z, h, c]), group, false), kids = {};
  KH.forEach(([s2, x, z, h, look], i) => {
    const m0 = new THREE.Matrix4(), no = new THREE.Matrix4().makeScale(0, 0, 0), bx = x + s2 * 0.62, bz = z + s2 * 0.42; let on = true; if (kidM) kidM.getMatrixAt(i, m0);
    kids[s2] = { x, z, h, look, bag: { x: bx, z: bz }, show(v) { if (v === on || !kidM) return; on = v; kidM.setMatrixAt(i, v ? m0 : no); kidM.instanceMatrix.needsUpdate = true; } };
    // a bag with spare rackets beside it
    deco.L.add(new THREE.CapsuleGeometry(0.16, 0.5, 3, 8), A ? '#2a313b' : v.accent, { p: [bx, 0.15, bz], r: [Math.PI / 2, 0, 0.12], b: 0.6 }); deco.L.add(box(0.05, 0.03, 0.5), '#ffffff', { p: [bx, 0.31, bz], r: [0, 0.12, 0] });
  });
  for (const s2 of [-1, 1]) { const par = ends[s2 > 0 ? 1 : 0], ry = s2 > 0 ? Math.PI : 0, z = s2 * (ZB - 0.95); ppl('kid2', [[DW + 2.6, 0, z, ry, kidC], [-(DW + 2.6), 0, z, ry, kidC]], par, false); ppl('judge', [[-SWL(DW), 0, z, ry, off], [SWL(DW), 0, z, ry, off], [0.9, 0, z, ry, off]], par, false); ppl('photo', [[DW + 5.4, 0, z, ry - 0.5 * s2, { shirt: '#3a3f55', s: 1 }], [DW + 6.6, 0, z, ry - 0.5 * s2, { shirt: '#6a5a48', s: 1 }], [-(DW + 6.0), 0, z, ry + 0.5 * s2, { shirt: '#3a3f55', s: 1 }]], par, false);
    if (!A || !staffM) for (const [x, d] of [[DW + 5.4, -0.5], [DW + 6.6, -0.5], [-(DW + 6.0), 0.5]]) { const B = eb[s2 > 0 ? 1 : 0], m = new THREE.Matrix4().makeRotationY(ry + d * s2).setPosition(x, 0, z); B.L.add(box(0.2, 0.16, 0.14), '#1a1c24', { p: [0, 1.24, 0.34], m }); B.L.add(cyl(0.06, 0.075, 0.34, 9), '#d9dce6', { p: [0, 1.24, 0.56], r: [Math.PI / 2, 0, 0], m }); } }

  // ---- the world outside
  const fogC = C(k.fog[0]);
  if (A) { /* (what stands behind it belongs to the stadium) */ }
  else if (surf === 'hard') {
    const sea = ring(34, 380, () => -3, (a, r) => C(night ? '#141b4d' : '#3f8fc9').lerp(fogC, Math.min(0.9, r / 380)), 48, 4); group.add(new THREE.Mesh(sea, new THREE.MeshLambertMaterial({ vertexColors: true })));
    const prom = ring(20, 46, (a, r) => r > 45 ? -3 : -0.05, () => C(night ? '#2a2f5a' : '#c9cfdd'), 48, 3); group.add(new THREE.Mesh(prom, lit));
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rr(-0.05, 0.05), r = rr(34, 42); palm(far, Math.sin(a) * r * 1.0, Math.cos(a) * r * 1.08, rr(9.5, 13)); }
    // the city across the water
    const winT = canvas(64, 128, (g, w, h) => { g.fillStyle = night ? '#20265c' : '#a9c4de'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { const on = rnd(); g.fillStyle = night ? (on < 0.26 ? pick(['#ffdf9a', '#e8a860', '#8fb4e0', '#c9a878']) : on < 0.5 ? '#2a3068' : '#1a2050') : (on < 0.5 ? '#9fbdd8' : '#b4cfe6'); g.fillRect(x, y, 4, 5); } }); winT.wrapS = winT.wrapT = THREE.RepeatWrapping;
    const P = [], N = [], U = [], Q = [], I = []; const bld = (x, z, w, d, h, tint) => { const g = box(w, h, d), b = P.length / 3; for (let i = 0; i < 24; i++) { P.push(g.attributes.position.getX(i) + x, g.attributes.position.getY(i) + h / 2 - 3, g.attributes.position.getZ(i) + z); const f = Math.floor(i / 4), wd = f < 2 ? d : w; U.push(f === 2 || f === 3 ? 0.01 : g.attributes.uv.getX(i) * Math.round(wd / 7), f === 2 || f === 3 ? 0.01 : g.attributes.uv.getY(i) * Math.round(h / 16)); const y = g.attributes.position.getY(i) / h + 0.5, c = C(tint).multiplyScalar((night ? 0.55 : 0.8) + (night ? 0.75 : 0.25) * y).lerp(fogC, night ? 0.22 * (1 - y) + 0.12 : 0.45); Q.push(c.r, c.g, c.b); } for (const q of g.index.array) I.push(b + q); };
    for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r = rr(120, 230), h = (12 + 46 * rnd() ** 2.2) * (1 + 0.9 * Math.exp(-(((Math.abs(a - Math.PI) > 2.4 ? Math.min(a, TAU - a) : Math.abs(a - Math.PI)) / 0.5) ** 2))); bld(Math.sin(a) * r, Math.cos(a) * r, rr(8, 16), rr(8, 16), h, pick(night ? ['#ffffff', '#d9dcff', '#ffe6f6', '#cfe6ff'] : ['#ffffff', '#f2ead8', '#d9e6f2'])); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); cg.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3)); cg.setIndex(I); group.add(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: winT, vertexColors: true, fog: false, color: C('#ffffff').multiplyScalar(night ? 1.35 : 1.05) })));
    // landmark towers and a slowly turning wheel at both ends
    for (const s2 of [-1, 1]) { const zx = s2 * 150, x = -s2 * 34; far.add(cyl(1.2, 6, 78, 8), night ? '#5a64c0' : '#dfe8f4', { p: [x, 36, zx], b: 0.5 }); far.add(cyl(6, 3.2, 5, 14), night ? '#7a84e0' : '#f2f6fb', { p: [x, 62, zx] }); farE.add(cyl(6.1, 6.1, 0.7, 14), gl('#35e0ff', night ? 4 : 1), { p: [x, 64.8, zx] }); farE.add(new THREE.SphereGeometry(0.9, 8, 6), gl('#ff5a7a', night ? 8 : 1), { p: [x, 76, zx] }); for (let i = 0; i < 7; i++) farE.add(cyl(1.6 + (6 - i) * 0.62, 1.7 + (6 - i) * 0.62, 0.35, 8), gl('#8a7bff', night ? 2.4 : 0.8), { p: [x, 8 + i * 7.6, zx] });
      const w = new Bag(), R = 21; w.add(new THREE.TorusGeometry(R, 0.28, 5, 48), gl('#ff6fdc', night ? 2.6 : 0.9)); w.add(new THREE.TorusGeometry(R - 1.6, 0.18, 4, 48), gl('#6fe4ff', night ? 2.2 : 0.8)); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; w.add(box(0.14, R, 0.14), gl('#8f8aff', night ? 0.9 : 0.6), { p: [Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0], r: [0, 0, a - Math.PI / 2] }); w.add(new THREE.SphereGeometry(0.95, 8, 6), gl(i % 2 ? '#ffe08a' : '#ff8ae0', night ? 3 : 1), { p: [Math.cos(a) * (R + 0.6), Math.sin(a) * (R + 0.6), 0] }); }
      const wm = w.mesh(glowM); wm.position.set(s2 * 40, 23, s2 * 118); group.add(wm); anim.push(T => { wm.rotation.z = T * 0.05; }); for (const d of [-1, 1]) far.add(box(0.9, 26, 0.9), '#8f97d8', { p: [s2 * 40 + d * 6, 10, s2 * 118], r: [0, 0, d * 0.5] }); }
  } else if (surf === 'clay') {
    const hill = (a, r) => { const t = Math.max(0, Math.min(1, (r - 38) / 90)); return -0.6 + t * t * (26 + 13 * Math.sin(a * 3 + 0.6) + 8 * Math.sin(a * 5 + 2) + 5 * n1(Math.sin(a) * 4, 0, Math.cos(a) * 4)) + 1.2 * n1(Math.sin(a) * r * 0.07, 1, Math.cos(a) * r * 0.07) * t; };
    group.add(new THREE.Mesh(ring(22, 150, hill, (a, r, y) => C('#c79a5c').lerp(C(night ? '#6a6a3c' : '#8fa04c'), 0.5 + 0.5 * Math.sin(a * 17 + r * 0.22)).lerp(fogC, Math.min(0.55, (r - 40) / 230)).multiplyScalar(night ? 0.5 : 1), 110, 16), farM));
    group.add(new THREE.Mesh(ring(170, 330, (a, r) => -8 + (r - 170) / 160 * (46 + 22 * Math.sin(a * 4 + 1) + 16 * Math.sin(a * 9 + 2.2) + 9 * Math.sin(a * 21)), (a, r, y) => C(night ? '#4a3a6a' : '#a98aa8').lerp(fogC, 0.45), 130, 3), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })));
    const W = night ? farE : null, WE = night ? { add: (g, c, o) => { if (rnd() < 0.75) farE.add(g, gl('#ffb85a', 2.6), o); } } : null;
    for (let i = 0; i < 210; i++) { const a = rr(-0.62, 0.62) + (i % 2 ? Math.PI : 0) + (i % 7 === 0 ? rr(-1.4, 1.4) : 0), r = rr(62, 122); house(far, Math.sin(a) * r, hill(a, r), Math.cos(a) * r, rr(0.9, 1.35), a + rr(-0.4, 0.4), C(pick(['#fbe8c6', '#f3d3a2', '#f7dcc0', '#e8b98a', '#fff3dc'])).multiplyScalar(night ? 0.6 : 1), C(pick(['#c75a35', '#d8713f', '#b04a2c'])).multiplyScalar(night ? 0.6 : 1), WE); }
    for (const s2 of [-1, 1]) { const a = s2 > 0 ? 0.16 : Math.PI + 0.16, r = 96, x = Math.sin(a) * r, z = Math.cos(a) * r, y = hill(a, r), q = night ? 0.65 : 1; far.add(box(7, 26, 7), C('#fbe3b8').multiplyScalar(q), { p: [x, y + 12, z], b: 0.75 }); far.add(box(8.2, 1, 8.2), C('#e8c48a').multiplyScalar(q), { p: [x, y + 25, z] }); far.add(cyl(2.4, 2.9, 4, 10), C('#fbe3b8').multiplyScalar(q), { p: [x, y + 27.4, z] }); far.add(new THREE.SphereGeometry(3.0, 14, 7, 0, TAU, 0, Math.PI / 2), C('#cf6a3c').multiplyScalar(q), { p: [x, y + 29.4, z] }); far.add(box(16, 11, 12), C('#f7dcb0').multiplyScalar(q), { p: [x + 11, y + 4, z], b: 0.75 }); if (night) farE.add(box(1.6, 3, 7.3), gl('#ffb85a', 3), { p: [x, y + 20, z] }); }
    for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r = rr(33, 100); cypress(far, Math.sin(a) * r, Math.cos(a) * r, rr(7, 12) * (r < 45 ? 1.25 : 1), hill(a, r)); }
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = rr(36, 90); tree(far, Math.sin(a) * r, Math.cos(a) * r, rr(4, 7), night ? '#5a6a38' : '#9aa84c', night ? '#24301f' : '#55632c', hill(a, r)); }
  } else {
    const hill = (a, r) => { const t = Math.max(0, Math.min(1, (r - 48) / 120)); return -0.4 + t * t * (16 + 7 * Math.sin(a * 2 + 1) + 5 * Math.sin(a * 5)); };
    group.add(new THREE.Mesh(ring(22, 190, hill, (a, r, y) => C(night ? '#2f5a3a' : '#7dbb52').lerp(C(night ? '#24483a' : '#5a9f45'), 0.5 + 0.5 * Math.sin(r * 0.33 + a * 6)).lerp(fogC, Math.min(0.6, Math.max(0, r - 60) / 220)), 96, 12), farM));
    group.add(new THREE.Mesh(ring(190, 330, (a, r) => 8 + (r - 190) / 140 * (24 + 9 * Math.sin(a * 3 + 2) + 6 * Math.sin(a * 8)), () => C(night ? '#3f5a78' : '#8fb9b0').lerp(fogC, 0.4), 110, 2), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false })));
    const g1 = night ? ['#3f7a48', '#4c8a4a', '#5a8a42'] : ['#5fa83f', '#74b84a', '#8cc257', '#4c9a44'], dk = night ? '#16302a' : '#22593a';
    for (let i = 0; i < 62; i++) { const a = i / 62 * TAU + rr(-0.04, 0.04), r = rr(35, 52), ae = Math.abs(Math.sin(a)); if (ae < 0.42 && r < 60 && Math.abs(Math.sin(a) * r) < 15) continue; tree(far, Math.sin(a) * r, Math.cos(a) * r, rr(12, 17.5), pick(g1), dk, 0); }
    for (let i = 0; i < 90; i++) { const a = rnd() * TAU, r = rr(75, 150); tree(far, Math.sin(a) * r, Math.cos(a) * r, rr(9, 16), pick(g1), dk, hill(a, r)); }
    // the clubhouse, one behind each end
    for (const s2 of [-1, 1]) { const M = new THREE.Matrix4().makeRotationY(s2 > 0 ? Math.PI : 0).setPosition(0, 0, s2 * 46), wl = C(night ? '#c9bfa8' : '#fbf6e8'), rf = night ? '#24483a' : '#2f6a4c', A = (g, c, o) => far.add(g, c, Object.assign({ m: M }, o));
      A(box(38, 12, 9), wl, { p: [0, 6, 0], b: 0.8 }); A(box(12, 14.5, 11), wl, { p: [0, 7.2, 0.6], b: 0.8 }); const pr = geo('prism', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; }); A(pr, rf, { p: [0, 12, 0], s: [10.6, 4.2, 39.4], r: [0, Math.PI / 2, 0], b: 0.75 }); A(pr, rf, { p: [0, 14.5, 0.6], s: [13.4, 4.4, 12.4], b: 0.75 }); A(pr, wl, { p: [0, 14.5, 0.9], s: [11.6, 3.7, 12.4] });
      A(box(4.2, 7.5, 4.2), wl, { p: [0, 21, 0], b: 0.85 }); A(new THREE.ConeGeometry(3.5, 5.2, 4), rf, { p: [0, 27.3, 0], r: [0, Math.PI / 4, 0] }); A(cyl(0.05, 0.05, 3, 5), '#e9d58a', { p: [0, 31, 0] });
      (night ? farE : far).add(new THREE.CircleGeometry(1.5, 24), night ? gl('#ffe9b0', 2.2) : '#ffffff', { p: [0, 21.8, 2.16], m: M }); far.add(box(0.14, 1.1, 0.05), '#22302a', { p: [0, 22.2, 2.2], m: M }); far.add(box(0.8, 0.14, 0.05), '#22302a', { p: [0.32, 21.8, 2.2], m: M });
      for (let i = 0; i < 14; i++) for (const y of [8.7, 4.6]) { const x = (i - 6.5) * 2.65; (night ? farE : far).add(box(1.1, 2.1, 0.12), night ? gl('#ffd08a', rr(0.8, 2.2)) : '#5b7f96', { p: [x, y, Math.abs(x) < 6 ? 6.12 : 4.52], m: M, b: night ? undefined : 1.35 }); }
      A(box(38.4, 0.5, 9.5), '#ffffff', { p: [0, 11.9, 0] }); for (let i = 0; i < 9; i++) A(blobGeo(), '#4c9440', { p: [-18 + i * 1.1, 2 + 4 * rnd() + (i < 5 ? 3 : 0), 4.4], s: [1.3, 1.6, 0.5], b: '#22593a' }); }
  }
  // drifting balloons by day
  if (!night && surf !== 'hard' && !A) for (let i = 0; i < 4; i++) { const b = new Bag(), N = 12, c1 = pick(['#ff6a4a', '#ffd24a', '#4aa8ff', '#b05ae0']); for (let j = 0; j < N; j++) { const g = new THREE.LatheGeometry([[0.5, -4.6], [2.2, -2.6], [3.6, 0], [3.5, 1.6], [2.3, 3.3], [0, 4]].map(([x, y]) => new THREE.Vector2(x, y)), 1, j / N * TAU, TAU / N); b.add(g, j % 2 ? c1 : '#fff6e4', { b: 0.8 }); } b.add(box(1, 0.8, 1), '#9a6a3c', { p: [0, -6.4, 0] }); const m = b.mesh(farM); const a = i * 1.57 + 0.35, r = 130 + i * 12; group.add(m); anim.push(T => { const q = a + T * 0.0025; m.position.set(Math.sin(q) * r, 38 + i * 6 + Math.sin(T * 0.2 + i) * 1.5, Math.cos(q) * r); }); }
  // birds
  { const N = 14, g = new THREE.BufferGeometry(), arr = new Float32Array(N * 18); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); if (!night) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: surf === 'hard' ? '#ffffff' : '#3a4a58', side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; group.add(m); const B = Array.from({ length: N }, () => [rnd() * 6, rr(26, 46), rr(22, 34), rr(0.06, 0.12), rnd() * 6]); anim.push(T => { B.forEach((b, i) => { const a = b[0] + T * b[3], x = Math.sin(a) * b[1], z = Math.cos(a) * b[1] * 1.3, y = b[2] + Math.sin(T * 0.4 + b[4]) * 2, w = Math.sin(T * 7 + b[4]) * 0.32, ca = Math.cos(a), sa = Math.sin(a), o = i * 18; const pt = (n, f, s, h) => { arr[o + n * 3] = x + ca * f + sa * s; arr[o + n * 3 + 1] = y + h; arr[o + n * 3 + 2] = z - sa * f * 1.0 + ca * s; }; pt(0, 0.28, 0, 0); pt(1, -0.2, 0, 0); pt(2, -0.05, 0.85, w); pt(3, 0.28, 0, 0); pt(4, -0.05, -0.85, w); pt(5, -0.2, 0, 0); }); g.attributes.position.needsUpdate = true; }); } }

  for (const i of [0, 1]) { if (eb[i].L.p.length) ends[i].add(eb[i].L.mesh(lit)); if (eb[i].E.p.length) { const e = eb[i].E.mesh(glowM); e.layers.enable(MIRROR); ends[i].add(e); } }
  if (main.L.p.length) group.add(main.L.mesh(lit)); if (main.E.p.length) { const e = main.E.mesh(glowM); e.layers.enable(MIRROR); group.add(e); } const dm = deco.L.mesh(lit); dm.castShadow = true; dm.receiveShadow = true; group.add(dm);
  if (far.p.length) group.add(far.mesh(farM)); if (farE.p.length) group.add(farE.mesh(glowM));
  const fans = fan ? createFans({ seats: FS, cloth, night }) : null; if (fans) { group.add(fans.group); fans.hide = k => S[k].parent.visible === false; }
  const stage = createStage({ surf, night, group, crowd: S, XS, ZB, H, back, cat, arena: !!A });
  let T = 0;
  return { group, ends, k, v, kids, stage, fans, crowd: { sections: S, jump: 0 }, update(dt, ball, live) { T += dt; crowdU.uT.value += dt; if (ball) crowdU.uBall.value.lerp(ball, Math.min(1, dt * 5)); crowdU.uLive.value += ((live ? 1 : 0) - crowdU.uLive.value) * Math.min(1, dt * 2); for (const f of anim) f(T, dt); stage.update(dt, live); },
    arena: A, screens, near(cam) { for (const m of chairs) m.userData.near(cam); }, dispose() { if (A) A.dispose(); if (fans) { group.remove(fans.group); fans.dispose(); } stage.dispose(); const tx = new Set(); group.traverse(o => { if (o.userData.keep) return; if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose(); if (o.material) { const m = o.material; if (m.map && m.map !== scoreTex && m.map !== HALO) tx.add(m.map); if (m.alphaMap) tx.add(m.alphaMap); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); tx.forEach(t => t.dispose()); bt.dispose(); } };
}
let HALO = null;
const SWL = dw => dw - 1.37;

/* ---------------- court painting ---------------- */
export function detailTex(surf) {      // fine grain, tiled over the painted court (grey = no change)
  const t = canvas(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const W = (x, y, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) f(x + dx, y + dy); };
    if (surf === 'grass') { for (let i = 0; i < 9000; i++) { const x = Math.random() * w, y = Math.random() * h, l = 7 + Math.random() * 13, a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9, b = Math.random(); g.strokeStyle = b < 0.5 ? `rgba(30,40,20,${0.10 + Math.random() * 0.16})` : `rgba(235,245,190,${0.07 + Math.random() * 0.16})`; g.lineWidth = 1 + Math.random() * 1.1; if (x < 24 || y < 24 || x > w - 24 || y > h - 24) W(x, y, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }); else { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } } }
    else { const n = surf === 'clay' ? 15000 : 21000; for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, r = surf === 'clay' ? 0.5 + Math.random() ** 3 * 2.2 : 0.5 + Math.random() * 1.0, b = Math.random() < 0.5; g.fillStyle = b ? `rgba(0,0,0,${0.05 + Math.random() * 0.14})` : `rgba(255,255,255,${0.05 + Math.random() * 0.14})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } if (surf === 'clay') for (let i = 0; i < 60; i++) { const y = Math.random() * h; g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.035)`; g.fillRect(0, y, w, 1 + Math.random() * 3); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
