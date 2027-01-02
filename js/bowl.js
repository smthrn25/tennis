// What fills a stadium that runs all the way round (v116): the seats, the people on the upper tiers, the town behind it and the stars over it.
// Everything takes its light from the picture the stadium was baked into, so nothing here needs a lamp of its own.
import * as THREE from 'three';
import { U, GL, MIRROR } from './stage.js?v=136';

const C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z), OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const WAVES = 'if (uWvK.y > 0.0) { vec2 wp = vec2(-vP.x, vP.z); c += (0.04 + a) * uWvC * uWvK.y * (1.0 - 0.75 * uShot) * (0.40 * wave(wp) + 1.0 * waveRim(wp)); }';

/* ---------------- seats ---------------- */
function shell(far, mid) {      // a moulded seat: back and pan in one sweep, a little hollow; mid: as seen from across the court, far: only what can be told from a distance
  const nx = far ? 1 : mid ? 3 : 5, P = far ? [[0.30, 0.44], [0.0, 0.42], [-0.05, 0.82]] : mid ? [[0.36, 0.425], [0.31, 0.445], [0.06, 0.422], [-0.03, 0.48], [-0.075, 0.70], [-0.11, 0.835]] : [[0.36, 0.425], [0.33, 0.445], [0.18, 0.425], [0.05, 0.425], [-0.02, 0.46], [-0.05, 0.56], [-0.075, 0.70], [-0.10, 0.83], [-0.115, 0.835]], pos = [], col = [], ix = [], hw = 0.235;
  P.forEach(([z, y], j) => { for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, back = j / (P.length - 1), edge = far ? 0 : 0.035 * u * u; pos.push(u * hw * (back > 0.9 && !far && Math.abs(u) > 0.9 ? 0.93 : 1), y + (back < 0.5 ? edge : 0), z + (back >= 0.5 ? edge : 0)); const k = back < 0.45 ? 0.80 + 0.2 * back : 0.55 + 0.45 * (y - 0.42) / 0.42; col.push(k, k, k); } });
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const SVS = 'varying vec3 vP, vN, vC; varying float vD; void main() { vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = q.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vC = color * instanceColor; vec4 m = viewMatrix * q; vD = -m.z; gl_Position = projectionMatrix * m; }';
const SFS = `varying vec3 vP, vN, vC; varying float vD; uniform vec3 fogC; uniform vec2 fogR;
${GL}
void main() { vec3 a = vC, n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), e = normalize(cameraPosition - vP); vec3 l = normalize(vec3(-vP.x * 0.5, 9.0, -vP.z * 0.5)); float d = max(dot(n, l), 0.0), s = pow(max(dot(n, normalize(l + e)), 0.0), 40.0);
  vec3 c = a * (0.42 + 0.72 * d) + s * dot(a, vec3(0.5)) * 0.55; c *= mix(1.0, clamp(uHouse, 0.0, 1.0), 0.6); c = dark(c, vP); c += a * spots(vP) * (1.0 - 0.7 * uShot); ${WAVES}
  c = mix(c, fogC, smoothstep(fogR.x, fogR.y, vD)); gl_FragColor = vec4(c, 1.0);${OUT}`;
// list: [x, y, z, facing, [light]]; colour: of the plastic
export function seats(list, colour, fog, far) {
  const g = shell(far, true), m = new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: Object.assign({}, U, fog), vertexShader: SVS, fragmentShader: SFS }), M = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(), c = C(colour), q = new THREE.Color();
  list.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3], 0); o.updateMatrix(); M.setMatrixAt(i, o.matrix); const l = s[4]; M.setColorAt(i, q.setRGB(c.r * l[0], c.g * l[1], c.b * l[2])); }); M.frustumCulled = false; if (far) return M;
  // whoever is close to the camera gets the seat with all its curves; asked again when the camera has moved (near(camera))
  const n = list.length, F = new THREE.InstancedMesh(shell(), m, n), A = M.instanceMatrix.array.slice(), B = M.instanceColor.array.slice(), p = V(0, 0, 0), at = V(1e9, 0, 0), is = new Uint8Array(n); let P = 0; F.setColorAt(0, q); F.frustumCulled = false; F.visible = false; F.count = 0; F.userData.keep = true; M.add(F); M.userData.fine = F.geometry; M.userData.near = cam => {
    p.setFromMatrixPosition(cam.matrixWorld); M.worldToLocal(p); const k = cam.projectionMatrix.elements[5]; if (p.distanceTo(at) < 0.6 && Math.abs(k / P - 1) < 0.04) return; at.copy(p); P = k; const r = (4.5 * k) ** 2; let ch = false;
    for (let i = 0; i < n; i++) { const x = A[i * 16 + 12] - p.x, y = A[i * 16 + 13] - p.y, z = A[i * 16 + 14] - p.z, v = x * x + y * y + z * z < r ? 1 : 0; if (v !== is[i]) { is[i] = v; ch = true; } } if (!ch) return;
    let a = 0, b = 0; for (let i = 0; i < n; i++) { const T = is[i] ? F : M, j = is[i] ? a++ : b++; T.instanceMatrix.array.set(A.subarray(i * 16, i * 16 + 16), j * 16); T.instanceColor.array.set(B.subarray(i * 3, i * 3 + 3), j * 3); }
    F.count = a; F.visible = a > 0; M.count = b; for (const T of [F, M]) T.instanceMatrix.needsUpdate = T.instanceColor.needsUpdate = true; };
  return M;
}

/* ---------------- the people far away: pictures of people (img/crowd.webp, made by tools/crowd/far.js), turned to whoever looks ---------------- */
const N = 32, PVS = `attribute vec4 iP; attribute vec4 iL; uniform float uT, uUp; varying vec2 vU; varying vec3 vP, vL; varying float vD;
void main() { float r = fract(iL.w * 7.31), up = step(r + 0.02, uUp), k = floor(iL.w * ${N}.0), fl = fract(iL.w * 13.7) > 0.5 ? 1.0 : -1.0; vec4 b = modelMatrix * vec4(iP.xyz, 1.0); vec3 f = cameraPosition - b.xyz; f.y = 0.0; f = normalize(f); vec3 s = vec3(f.z, 0.0, -f.x); float sz = 0.94 + 0.12 * fract(iL.w * 31.7);
  vec2 p = position.xy * sz; p.x += p.y * 0.045 * sin(uT * (0.5 + r) + r * 40.0) * (1.0 + 2.0 * up); p.y += up * 0.13 * abs(sin(uT * (5.0 + 2.0 * r) + r * 30.0));
  vec3 q = b.xyz + s * p.x + vec3(0.0, p.y, 0.0) + f * 0.16; vP = q; vL = iL.xyz * (0.72 + 0.5 * fract(iL.w * 91.3)); vU = vec2((mod(k, 16.0) + 0.5 + position.x * 0.98 * fl) / 16.0, (floor(k / 16.0) * 2.0 + up + position.y * 0.5) / 4.0); vec4 m = viewMatrix * vec4(q, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }`;
const PFS = `uniform sampler2D tx; uniform vec3 fogC; uniform vec2 fogR; varying vec2 vU; varying vec3 vP, vL; varying float vD;
${GL}
void main() { vec4 t = texture2D(tx, vU); float al = clamp((t.a - 0.45) / max(fwidth(t.a), 0.0001) + 0.5, 0.0, 1.0); if (al < 0.05) discard; vec3 a = t.rgb * vL, c = a; c *= mix(1.0, clamp(uHouse, 0.0, 1.0), 0.6); c = dark(c, vP); c += t.rgb * 0.5 * spots(vP) * (1.0 - 0.7 * uShot); ${WAVES}
  c = mix(c, fogC, smoothstep(fogR.x, fogR.y, vD)); gl_FragColor = vec4(c, al);${OUT}`;
let people = null;
const pic = (u, srgb = true) => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
const town = {}, HI = { hard: 26, clay: 26, grass: 32 };      // (how high the picture reaches, in degrees)
export const bowlNeed = (surf, night, q) => { const k = surf + (night ? '-night' : '-day'); return Promise.all([people || (people = pic('./img/crowd.webp' + q).then(t => (people = t))), town[k] || (town[k] = pic(`./img/town-${k}.webp` + q).then(t => { t.wrapS = THREE.ClampToEdgeWrapping; return town[k] = t; }, e => { delete town[k]; throw e; }))]); };
export function bowlFree(surf, night) { for (const k in town) if (k !== surf + (night ? '-night' : '-day') && town[k].dispose) town[k].dispose(); }
export const farUp = { value: 0.03 };      // how many of them are on their feet (0 .. 1)
export function farCrowd(list, fog) {      // list: [x, y of the floor, z, [light]]
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 2); p.translate(0, 1, 0); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 4); let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  list.forEach((q, i) => { A.set([q[0], q[1], q[2], 0], i * 4); B.set([q[3][0], q[3][1], q[3][2], rnd()], i * 4); }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iL', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = list.length;
  const u = Object.assign({}, U, fog, { tx: { value: people }, uUp: farUp }), m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: PVS, fragmentShader: PFS, side: THREE.DoubleSide, alphaToCoverage: true }), M = new THREE.Mesh(g, m); M.frustumCulled = false; M.userData.u = u; return M;
}

/* ---------------- what stands behind it: a strip of 130 degrees, once behind each end. The town at the harbour: tools/blender/skyline.py; old pines and the trees round the club: tools/view.py ---------------- */
export function townStrip(surf, night) {
  const G = new THREE.Group(), R = 420, SPAN = 130 * Math.PI / 180, LO = -2 * Math.PI / 180, UP = HI[surf] * Math.PI / 180, tex = { value: town[surf + (night ? '-night' : '-day')] }, nx = 40, ny = 6, P = [], T = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, a = (u - 0.5) * SPAN, e = LO + (UP - LO) * v; P.push(R * Math.sin(a) * Math.cos(e), 3 + R * Math.sin(e), -R * Math.cos(a) * Math.cos(e)); T.push(u, v); if (i < nx && j < ny) { const q = j * (nx + 1) + i; ix.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(ix);
  // before it the water of the harbour with the lights long and broken on it, or the grass of the park (only seen from high up)
  const wp = [], wt = [], wi = []; for (let j = 0; j <= 8; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / 8, a = (u - 0.5) * SPAN, r = R - (R - 60) * v * v; wp.push(r * Math.sin(a), 3 + R * Math.sin(LO) - 2.5 * v, -r * Math.cos(a)); wt.push(u, v); if (i < nx && j < 8) { const q = j * (nx + 1) + i; wi.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wt, 2)); wg.setIndex(wi);
  const wm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tx: tex, uDark: U.uDark, uT: U.uT }, defines: { [surf === 'hard' ? 'WATER' : 'PARK']: 1, [night ? 'NIGHT' : 'DAYLIGHT']: 1 }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tx; uniform float uDark, uT; varying vec2 vU; varying vec3 vP; float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0)), f.x), f.y); }
void main() { float d = 420.0 - length(vP.xz), n = sin(vP.x * 0.9 + sin(vP.z * 0.35) * 2.0 + uT * 0.6) * sin(d * (2.2 - vU.y) + uT * 0.9 + sin(vP.x * 0.21) * 3.0), s = smoothstep(0.0, 0.05, vU.x) * smoothstep(1.0, 0.95, vU.x); vec3 c = vec3(0.0);
#ifdef WATER
  for (int i = 0; i < 6; i++) { float k = float(i) / 5.0; vec4 t = textureLod(tx, vec2(vU.x + n * 0.0016 * (1.0 + 3.0 * vU.y), 0.07 + (0.10 + 0.75 * k) * (0.25 + vU.y)), 3.2);
#ifdef NIGHT
    c += t.rgb; } c = c * 0.16 * (0.55 + 0.75 * smoothstep(-0.2, 0.9, n)) * exp(-vU.y * 2.6) + vec3(0.0035, 0.0085, 0.019);
#else
    c += mix(vec3(0.30, 0.46, 0.62), t.rgb * 0.8, t.a * 0.7); } c = c * 0.166 * (0.80 + 0.30 * smoothstep(-0.2, 0.9, n)) * mix(vec3(1.0), vec3(0.50, 0.68, 0.80), smoothstep(0.0, 0.7, vU.y));
#endif
#else
  c = textureLod(tx, vec2(mix(vU.x, 0.35, smoothstep(0.0, 0.3, vU.y)), 0.02), 5.0).rgb * (0.62 + 0.5 * ns(vP.xz * 0.05) + 0.25 * ns(vP.xz * 0.4));
#endif
  gl_FragColor = vec4(c * (1.0 - 0.72 * uDark), s);${OUT}` });
  for (const k of [0, 1]) { const e = new THREE.Mesh(wg, wm); e.rotation.y = k * Math.PI; e.renderOrder = -4; e.frustumCulled = false; G.add(e); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { tx: tex, uDark: U.uDark, uT: U.uT, uK: { value: night ? { hard: 1.15, clay: 0.9, grass: 0.62 }[surf] : 1.0 }, uRed: { value: surf === 'hard' && night ? 0.85 : 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tx; uniform float uDark, uT, uK, uRed; varying vec2 vU; void main() { vec4 t = texture2D(tx, vU); float s = smoothstep(0.0, 0.03, vU.x) * smoothstep(1.0, 0.97, vU.x) * smoothstep(1.0, 0.86, vU.y); vec3 c = t.rgb; float red = smoothstep(0.30, 0.6, c.r - max(c.g, c.b)); c *= 1.0 - red * uRed * smoothstep(-0.2, 0.2, sin(uT * 2.4 + floor(vU.x * 60.0) * 1.7)); gl_FragColor = vec4(c * uK * s * (1.0 - 0.72 * uDark), t.a * s);${OUT}` });
  for (const k of [0, 1]) { const e = new THREE.Mesh(g, m); e.rotation.y = k * Math.PI; e.renderOrder = -4; e.frustumCulled = false; e.layers.enable(MIRROR); G.add(e); } G.userData.own = [g, m, wg, wm]; return G;
}
// stars as points: small, sharp, a few bright ones, breathing a little
export function starField(k = 1) {
  const n = 1300, P = [], A = []; let s = 4711; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, gs = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  for (let i = 0; i < n; i++) { let a, e; if (i < n * 0.45) { const t = rnd() * 2 - 1; a = 0.5 + t * 1.6; e = 0.75 + 0.55 * t * t * Math.sign(t) + gs() * 0.16; if (rnd() < 0.5) a += Math.PI; } else { a = rnd() * 6.283; e = Math.asin(0.10 + 0.9 * rnd()); } if (e < 0.10) e = 0.1 + rnd(); P.push(430 * Math.sin(a) * Math.cos(e), 430 * Math.sin(e), -430 * Math.cos(a) * Math.cos(e)); const m = Math.pow(rnd(), 7); A.push(m, rnd(), rnd(), 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); const hz = { value: 393 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uHt: hz, uK: { value: k } }, vertexShader: 'attribute vec4 aS; uniform float uT, uHt; varying vec3 vK; void main() { vec4 q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q; gl_PointSize = uHt * (0.0032 + 0.0052 * aS.x); float e = position.y / 430.0; vK = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.86, 0.70), step(0.8, aS.y)) * (0.16 + 1.5 * aS.x) * (0.82 + 0.18 * sin(uT * (0.7 + 2.0 * aS.z) + aS.y * 40.0)) * smoothstep(0.08, 0.42, e); }', fragmentShader: 'uniform float uK; varying vec3 vK; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vK * uK * pow(max(0.0, 1.0 - d), 1.5), 1.0);\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = -5; o.onBeforeRender = r => { const t = r.getRenderTarget(); hz.value = t ? t.height : r.domElement.height; }; o.userData.own = [g, m]; return o;
}
