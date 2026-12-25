// Stylised players: picks the parts of models/hero_*.glb that a look asks for and gives them painted-looking materials.
// (Models: tools/hero, from Quaternius' CC0 "Universal Base Characters".)
import * as THREE from 'three';
import { drawFigure, figure } from './signs.js?v=115';

export const HERO_OPTS = {
  hs: { short: '旁分', buzz: '平頭', swept: '刺蝟', messy: '凌亂', curly: '捲髮', pony: '馬尾', bun: '包頭', buns: '雙包頭', long: '長髮', beard: '平頭＋鬍子' },
  top: { tee: 'T 恤', polo: 'Polo', tank: '無袖' },
  pat: { plain: '素色', side: '側條', chest: '胸線', sash: '斜帶', chev: '箭頭', fade: '漸層', pin: '細條', bolt: '閃電', dots: '圓點', split: '雙色', camo: '迷彩', star: '星空' },
  wrist: { band: '護腕', sleeve: '護臂', none: '無' }
};
// shared by every character: the rim light follows the venue (set by the game)
export const heroLight = { rim: { value: new THREE.Color('#9fc4ff') }, rimK: { value: 0.5 }, dim: { value: 1 } };      // (dim: how much of the light is left on them, js/elem.js)

/* ---- close-up detail. Everything is worked out from where a point sits on the character at rest (aR, in metres), so it
   needs no extra textures per outfit: skin gets blood, pores and sweat; cloth gets a weave, folds that come and go with the
   pose, damp patches and a loose hem; hair gets strands with a highlight that runs across them. ---- */
let TN = null, TM = null;
function noiseTex() {      // r: soft noise, g: finer noise, b: long streaks (hair), a: spots (beads of sweat)
  if (TN) return TN; const N = 256, d = new Uint8Array(N * N * 4); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const grid = (w, h) => { const a = Float32Array.from({ length: w * h }, rnd); return (x, y) => { x = x / N * w; y = y / N * h; const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (i, k) => a[((yi + k) % h) * w + (xi + i) % w]; return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; }; };
  const o1 = grid(4, 4), o2 = grid(9, 9), o3 = grid(19, 19), f1 = grid(24, 24), f2 = grid(53, 53), s1 = grid(128, 3), s2 = grid(64, 4), s3 = grid(22, 3), pts = Array.from({ length: 150 }, () => [rnd() * N, rnd() * N, 1.5 + 4 * rnd() ** 2]);
  const sp = new Float32Array(N * N); for (const [x, y, r] of pts) for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const k = Math.max(0, 1 - Math.hypot(a, b) / r), q = ((Math.floor(y) + b + N) % N) * N + (Math.floor(x) + a + N) % N; sp[q] = Math.max(sp[q], Math.min(1, k * 1.6)); }
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { d[k] = 255 * (o1(x, y) * 0.5 + o2(x, y) * 0.32 + o3(x, y) * 0.18); d[k + 1] = 255 * (f1(x, y) * 0.6 + f2(x, y) * 0.4); d[k + 2] = 255 * (s1(x, y) * 0.5 + s2(x, y) * 0.3 + s3(x, y) * 0.2); d[k + 3] = 255 * sp[y * N + x]; }
  return TN = tiled(d, N);
}
function microTex() {      // slopes: rg pores and fine lines of the skin, ba the weave of the cloth
  if (TM) return TM; const N = 256, d = new Uint8Array(N * N * 4), h1 = new Float32Array(N * N), h2 = new Float32Array(N * N); let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { const x = rnd() * N, y = rnd() * N, r = 2 + rnd() * 3.2, k = 0.5 + rnd() * 0.7; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const q = ((Math.floor(y) + b + N) % N) * N + (Math.floor(x) + a + N) % N; h1[q] -= k * Math.max(0, 1 - Math.hypot(a, b) / r) ** 2; } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * 32, v = y / N * 32, c = (Math.floor(u) + Math.floor(v)) & 1; h2[y * N + x] = (c ? Math.sin((u % 1) * Math.PI) : Math.sin((v % 1) * Math.PI)) * 0.9 + rnd() * 0.12; }
  const G = (h, x, y, k) => [(h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k];
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { const a = G(h1, x, y, 0.8), b = G(h2, x, y, 0.8); [a[0], a[1], b[0], b[1]].forEach((v, i) => { d[k + i] = Math.max(0, Math.min(255, 128 + v * 127)); }); }
  return TM = tiled(d, N);
}
function tiled(d, N) { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

// what the shaders of one player share: landmarks of the body at rest and what the body is doing right now
export function heroFx() {
  const v = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), n = x => ({ value: x });
  return { uEye: v(0.033, 1.69, 0.1), uMth: v(0, 1.62, 0.1), uSh: v(0.17, 1.42, 0), uEl: v(0.4, 1.2, 0), uHd: v(0.6, 1.0, 0), uHp: v(0.09, 0.95, 0), uKn: v(0.1, 0.5, 0), uCr: v(0, 1.8, -0.02), uHem: v(0.9, 1.05, 0),
    uSweat: n(0), uTw: v(), uArm: v(), uHip: v(), uLag: v(), uSpin: n(0), uT: n(0), uMale: n(1), uGz: { value: new THREE.Vector2() } };      // (uGz: where the eyes are turned, in radians: to the left of the face, up)
}
// rest position of every vertex in metres (the files store them squeezed into 16 bits)
export function restAttr(o) {
  const g = o.geometry; if (g.attributes.aR || !o.isSkinnedMesh) return; const P = g.attributes.position, k = o.skeleton, m = new THREE.Matrix4().multiplyMatrices(k.bones[0].matrixWorld, k.boneInverses[0]).multiply(o.bindMatrix), a = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } g.setAttribute('aR', new THREE.BufferAttribute(a, 3));
}
export function heroMarks(fx, meshes, rest, fem) {
  const box = n => { const o = meshes.find(m => m.userData.part === n || m.material.name === n), b = new THREE.Box3(); if (!o || !o.geometry.attributes.aR) return null; b.setFromBufferAttribute(o.geometry.attributes.aR); return b; }, V = n => rest[n].p;
  const e = box('eyes'), h = box('skin'), sk = meshes.find(q => q.userData.part === 'skin'), t = meshes.find(q => /^top_(tee|tank)$/.test(q.userData.part)), tb = t && new THREE.Box3().setFromBufferAttribute(t.geometry.attributes.aR);
  if (e) fx.uEye.value.set((e.max.x + Math.max(0, e.max.x - (e.max.y - e.min.y))) / 2, (e.max.y + e.min.y) / 2, e.max.z);
  { const R = sk && sk.geometry.attributes.aR, C = sk && sk.geometry.attributes.color; let y = 0, z = -9, n = 0; if (R && C) for (let i = 0; i < R.count; i++) if (Math.abs(C.getZ(i) - 0.5) < 0.02 && Math.abs(R.getX(i)) < 0.012) { y += R.getY(i); n++; z = Math.max(z, R.getZ(i)); } if (n) fx.uMth.value.set(0, y / n, z); }      // (the skin's colour says where the lips meet)
  for (const [k, b] of [['uSh', 'upperarm_l'], ['uEl', 'lowerarm_l'], ['uHd', 'hand_l'], ['uHp', 'thigh_l'], ['uKn', 'calf_l']]) if (rest[b]) fx[k].value.set(Math.abs(V(b).x), V(b).y, V(b).z);
  if (h) fx.uCr.value.set(0, h.max.y, V('head').z - 0.012); if (tb) fx.uHem.value.set(tb.min.y, tb.min.y + 0.16, 0); fx.uMale.value = fem ? 0 : 1;
}
// once per frame: how the trunk is twisted and bent, where arms and thighs point, and how the loose cloth trails behind
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _eu = new THREE.Euler(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
export function heroTick(P, sweat, dt, kb = 1) {
  const fx = P.fx, r = P.real; if (!fx || !r || !r.wq.pelvis || !r.wq.spine_03) return; const W = r.wq, X = r.wp, R = r.R.rest, h = Math.min(0.033, Math.max(0.001, dt)), k = Math.min(1, h * 14), to = (u, x, y, z) => { u.value.x += (x - u.value.x) * k; u.value.y += (y - u.value.y) * k; u.value.z += (z - u.value.z) * k; };
  const pel = _q1.copy(W.pelvis).multiply(_q2.copy(R.pelvis.q).invert()).clone(), ch = _q1.copy(W.spine_03).multiply(_q2.copy(R.spine_03.q).invert()).clone(), ip = pel.clone().invert(), ic = ch.clone().invert();
  _eu.setFromQuaternion(ip.clone().multiply(ch), 'YXZ'); to(fx.uTw, _eu.y * 1.6, _eu.x * 2.2, _eu.z * 2.5);
  const dir = (a, b, q) => _v1.copy(X[b]).sub(X[a]).normalize().applyQuaternion(q);
  const aL = dir('upperarm_l', 'lowerarm_l', ic).y, aR = dir('upperarm_r', 'lowerarm_r', ic).y; to(fx.uArm, (aL + 1) / 2, (aR + 1) / 2, 0);
  const f = (a, b) => { const d = dir(a, b, ip); return Math.max(0, Math.min(1, Math.atan2(d.z, -d.y) / 1.3)); }; const hL = f('thigh_l', 'calf_l'), hR = f('thigh_r', 'calf_r'); to(fx.uHip, hL, hR, 0);
  const c = r.cont.position, pos = _v2.set(-c.x / kb, c.y / kb, c.z / kb).add(X.pelvis), T = P.lag || (P.lag = { p: pos.clone(), v: new THREE.Vector3(), o: new THREE.Vector3(), y: 0, s: 0, vs: 0 });
  const vel = pos.clone().sub(T.p).divideScalar(h); T.p.copy(pos); if (vel.length() > 12) vel.set(0, 0, 0); const fw = _v1.set(0, 0, 1).applyQuaternion(ch), ya = Math.atan2(fw.x, fw.z); let dy = ya - T.y; dy -= Math.round(dy / 6.2832) * 6.2832; T.y = ya; const om = Math.max(-14, Math.min(14, dy / h));
  for (const a of ['x', 'y', 'z']) { const tg = Math.max(-0.05, Math.min(0.05, -vel[a] * (a === 'y' ? 0.016 : 0.009))); T.v[a] += ((tg - T.o[a]) * 210 - T.v[a] * 13) * h; T.o[a] += T.v[a] * h; }
  const ts = Math.max(-0.35, Math.min(0.35, -om * 0.028)); T.vs += ((ts - T.s) * 190 - T.vs * 11) * h; T.s += T.vs * h; fx.uLag.value.copy(T.o); fx.uSpin.value = T.s; fx.uT.value += dt; fx.uSweat.value += (Math.max(0, Math.min(1, sweat || 0)) - fx.uSweat.value) * Math.min(1, h * 2);
}

const V_HEAD = `attribute vec3 aR; varying vec3 vR, vRn; uniform vec3 uSh, uEl, uHp, uKn, uHem, uLag; uniform float uSpin, uT, uSweat;\n`;
const F_HEAD = `varying vec3 vR, vRn; uniform sampler2D tN, tM; uniform vec3 uRimC, uEye, uMth, uSh, uEl, uHd, uHp, uKn, uCr, uHem, uTw, uArm, uHip; uniform float uRimK, uDim, uSweat, uT, uMale; float gLip = 0.0, gLp = 0.0, gInn = 0.0, gOpen = 1.0, gSweat = 0.0, gFade = 1.0, gStr = 0.5; vec3 gFold = vec3(0.5, 0.5, 1.0); vec3 gT = vec3(0.0, 1.0, 0.0);
vec2 ruv(float k) { return vec2(vR.x + vR.z * 0.83, vR.y + vR.z * 0.31) * k; }
float bl(vec2 d, float s) { return exp(-dot(d, d) / (s * s)); }\n`;
const F_FN = `float RDG(float x) { return pow(0.5 + 0.5 * sin(x), 2.2); }
float fan(float y, float x) { float t = y / (abs(x) + abs(y) + 1e-5) * 1.571; return x > 0.0 ? t : (y > 0.0 ? 3.1416 : -3.1416) - t; }      // an angle, without the glitches of atan on the axes
vec3 bumpH(vec3 N, float h) { vec3 P = -vViewPosition, dx = dFdx(P), dy = dFdy(P), a = cross(dy, N), b = cross(N, dx); float d = dot(dx, a); vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); g = abs(d) * N - g; return dot(g, g) > 1e-24 ? normalize(g) : N; }
vec3 microN(vec3 N, vec2 m, float k) { vec3 t = normalize(cross(N, vec3(0.13, 0.97, 0.2))), b = cross(N, t); return normalize(N + (t * m.x + b * m.y) * k); }\n`;
const RIM = k => `#include <emissivemap_fragment>
{ float fr = 1.0 - saturate(dot(normal, normalize(vViewPosition))); float up = 0.35 + 0.65 * saturate(normal.y * 0.8 + 0.45);
  totalEmissiveRadiance += uRimC * (uRimK * ${k} * (1.0 - gLip) * gOpen * gOpen * fr * fr * fr * up) * (0.35 + diffuseColor.rgb); }`;
// on skin: light from behind and above does not get under the chin, behind the jaw (the neck is in the way) or along the cords of the neck - there it drew bright lines like scars
const RIM_SKIN = `#include <emissivemap_fragment>
{ float fr = 1.0 - saturate(dot(normal, normalize(vViewPosition))), up = smoothstep(-0.45, 0.25, normal.y) * (0.66 + 0.34 * saturate(normal.y * 1.4));
  float jaw = smoothstep(uEye.y - 0.040, uEye.y - 0.062, vR.y) * smoothstep(uSh.y + 0.01, uSh.y + 0.05, vR.y) * step(abs(vR.x), 0.12), nape = smoothstep(uCr.z - 0.005, uCr.z - 0.045, vR.z) * smoothstep(0.0, -0.5, vRn.z); up *= 1.0 - 0.92 * jaw * (1.0 - nape) * max(smoothstep(0.45, -0.05, vRn.z), smoothstep(uMth.y - 0.030, uMth.y - 0.055, vR.y));
  totalEmissiveRadiance += uRimC * (uRimK * 0.8 * (1.0 - gLip) * gOpen * gOpen * fr * fr * fr * up) * (0.35 + diffuseColor.rgb); }`;
// on cloth the edge takes the cloth's own colour: white light on a red shirt made its sides look see-through
const RIM_CLOTH = `#include <emissivemap_fragment>
{ float fr = 1.0 - saturate(dot(normal, normalize(vViewPosition))); fr *= fr; float up = 0.30 + 0.70 * saturate(normal.y * 0.9 + 0.35);
  totalEmissiveRadiance += uRimC * (uRimK * fr * fr * up) * (0.14 + 1.3 * diffuseColor.rgb); }`;
// light wraps round the form: through skin mostly the red part gets round, cloth just softens
const WRAP = (w, k) => `
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float nl = dot(normal, directionalLights[i].direction); vec3 w = vec3(${w});
    reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI * directionalLights[i].color * (saturate((nl + w) / (1.0 + w)) / (1.0 + w * 0.6) - saturate(nl)) * step(-0.6, nl) * ${k}; }`;
const LIGHTS = c => `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0${c}\n#endif`;

const SKIN_COL = `
  gFade = 1.0 - smoothstep(0.0012, 0.006, fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z));
  // the mouth. lz is the way to where the lips meet: + outside (1 = 6 mm), - inside (-1 = 12 mm). Shut, they meet in a thin dark line; open (vOpn), one looks past the wet inside of the lips into the dark
  float lz = vColor.b * 2.0 - 1.0; { float deep = smoothstep(0.05, 0.60, -lz), line = 1.0 - smoothstep(0.03, 0.17, abs(lz)); gLip = max(deep, max(line, step(lz, -0.03)) * (1.0 - vOpn)); gInn = smoothstep(0.0, 0.25, -lz); gOpen = saturate(vColor.g); }
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.15, 0.045, 0.04), gLip) * mix(vec3(0.46, 0.27, 0.23), vec3(1.0), gOpen);      // (hollows are darker and warmer)
  { float ax = abs(vR.x), fr = smoothstep(0.1, 0.6, vRn.z), n = texture2D(tN, ruv(5.0)).r - 0.5, n2 = texture2D(tN, ruv(17.0)).g - 0.5; float hd = smoothstep(uMth.y - 0.09, uMth.y - 0.05, vR.y);
    float red = 0.40 * bl(vec2(ax - uEye.x * 1.42, vR.y - uEye.y + 0.036), 0.021) * fr + 0.42 * bl(vec2(vR.x, vR.y - uEye.y + 0.040), 0.013) * fr + 0.7 * smoothstep(uEye.x + 0.036, uEye.x + 0.046, ax) * hd * step(vR.y, uEye.y + 0.03) + 0.35 * bl(vec2(vR.x, vR.y - uMth.y + 0.030), 0.016) * fr;
    vec3 q = vec3(ax, vR.yz); red += 0.55 * smoothstep(0.055, 0.12, distance(q, uHd)) * step(uHd.x - 0.02, ax) * step(vR.y, uSh.y) + 0.45 * bl(vec2(distance(q, uEl + vec3(0.0, 0.0, -0.035)), 0.0), 0.045) + 0.45 * bl(vec2(distance(q, uKn + vec3(0.0, 0.0, 0.05)), 0.0), 0.055) + 0.3 * bl(vec2(distance(q, uSh + vec3(0.0, 0.03, 0.0)), 0.0), 0.08);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.10, 0.80, 0.76), saturate(red + n * 0.5 * (1.0 + hd * 0.2)) * 0.62); diffuseColor.rgb *= 1.0 + n * 0.12 + n2 * 0.055;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.93, 0.88, 0.92), 0.40 * uMale * bl(vec2((ax - uEye.x) * 0.7, vR.y - uEye.y + 0.015), 0.009) * fr);                       // under the eyes
    float lx = min(1.0, ax / 0.0255), ly = vR.y - uMth.y, rd = sqrt(1.0 - lx * lx), hi = 0.0070 * mix(1.0 - lx, rd, 0.55) + 0.0011 * bl(vec2(ax - 0.0055, 0.0), 0.0040) - 0.0008 * bl(vec2(ax, 0.0), 0.0022), lo = 0.0084 * mix(1.0 - lx * lx, rd, 0.4);      // the red of the lips, with its two peaks under the nose
    float lip = smoothstep(0.0014, -0.0014, ly > 0.0 ? ly - hi : -ly - lo) * smoothstep(-0.35, 0.15, vRn.z) * step(uMth.z - 0.03, vR.z) * step(lx, 0.999); lip = max(lip, step(lz, 0.0)); gLp = lip;
    diffuseColor.rgb *= mix(vec3(1.0), uMale > 0.5 ? vec3(1.0, 0.80, 0.78) : vec3(1.02, 0.66, 0.68), lip * 0.8) * (1.0 + (texture2D(tN, vec2(vR.x * 90.0, vR.y * 13.0)).g - 0.5) * 0.30 * lip * gFade);
    float bd = uMale * hd * smoothstep(uEye.y - 0.036, uEye.y - 0.058, vR.y - 0.35 * max(0.0, ax - 0.045)) * smoothstep(uMth.y - 0.075, uMth.y - 0.045, vR.y) * (1.0 - lip) * smoothstep(-0.02, 0.03, vR.z - uCr.z); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.88, 0.91), bd * (0.62 + n2));      // shaved beard
    gSweat = uSweat * smoothstep(0.30, 0.62, texture2D(tN, ruv(3.1) + 0.3).r + uSweat * 0.35); }`;
const SKIN_ROU = `#include <roughnessmap_fragment>
  { float fr = smoothstep(0.1, 0.6, vRn.z), oil = bl(vec2(vR.x, (vR.y - uEye.y - 0.035) * 0.8), 0.036) * fr + bl(vec2(vR.x * 1.6, (vR.y - uEye.y + 0.02) * 0.6), 0.02) * fr + 0.5 * bl(vec2(abs(vR.x) - uEye.x * 1.5, vR.y - uEye.y + 0.022), 0.014) * fr;
    roughnessFactor = mix(0.60, 0.44, saturate(oil)) + (texture2D(tN, ruv(23.0)).g - 0.5) * 0.10; roughnessFactor = mix(mix(mix(roughnessFactor, 0.42, gLp * 0.8), 0.27, gSweat * 0.85), 1.0, max(gLip, (1.0 - gOpen) * 0.8)); }`;
const SKIN_NRM = `#include <normal_fragment_maps>
  if (gFade > 0.01) { vec2 m = texture2D(tM, ruv(19.0)).rg * 2.0 - 1.0; normal = microN(normal, m, 0.20 * gFade); float bead = texture2D(tN, ruv(9.0)).a; if (gSweat > 0.02) normal = bumpH(normal, bead * 0.0011 * gFade * smoothstep(0.35, 0.8, gSweat)); }
  normal = normalize(mix(normal, normalize(vViewPosition), gInn));      // (no light from behind gets into the mouth)`;

// creases that come and go with the pose, in metres (the folds the cloth has at rest are baked, see tools/hero/drape.py):
// spirals when the trunk turns, creases when it bends, lines pulled from a raised arm or a lifted thigh
const FOLD = {
  top: `float fold() { float n = texture2D(tN, ruv(2.3)).r - 0.5, th = atan(vR.x, vR.z - 0.01), y = vR.y - uHem.x, ax = abs(vR.x), sg = vR.x < 0.0 ? -1.0 : 1.0, tor = 1.0 - smoothstep(uSh.x + 0.02, uSh.x + 0.06, ax), h = 0.0;
      float mid = exp(-pow((y - 0.17) / 0.12, 2.0)) * tor, tw = min(1.0, abs(uTw.x)); h += tw * mid * RDG(vR.x * 16.0 * sign(uTw.x + 1e-4) * sign(vR.z) + y * 46.0 + n * 7.0) * 1.2;
      h += min(1.0, max(0.0, uTw.y)) * exp(-pow((y - 0.14) / 0.09, 2.0)) * smoothstep(-0.02, 0.06, vR.z) * tor * RDG(y * 88.0 + n * 9.0 + ax * 6.0) * 0.9;
      h += min(1.0, max(0.0, -uTw.z * sg)) * mid * smoothstep(0.03, 0.13, ax) * RDG(y * 80.0 + n * 8.0) * 1.0;
      vec2 a = vec2(ax - uSh.x + 0.03, vR.y - uSh.y + 0.03); float up = vR.x > 0.0 ? uArm.x : uArm.y, r = length(a); h += smoothstep(0.25, 0.8, up) * smoothstep(0.02, 0.07, r) * smoothstep(0.26, 0.10, r) * RDG(fan(a.y, -a.x) * 8.0 + n * 7.0) * smoothstep(uSh.y + 0.05, uSh.y, vR.y);
      return h * 0.0034; }`,
  bot: `float fold() { float n = texture2D(tN, ruv(2.9)).r - 0.5, ax = abs(vR.x), fx = vR.x > 0.0 ? uHip.x : uHip.y, y = uHp.y - vR.y, h = 0.0;
      vec2 c = vec2(ax - 0.012, vR.y - uHp.y + 0.075); float r = length(c); h += fx * smoothstep(0.015, 0.05, r) * smoothstep(0.25, 0.09, r) * RDG(fan(c.y, c.x) * 9.0 + n * 6.0) * 0.9;
      h += fx * exp(-pow(y / 0.05, 2.0)) * smoothstep(0.0, 0.06, vR.z) * RDG(vR.y * 110.0 + n * 8.0) * 0.8; return h * 0.0036; }`,
  other: `float fold() { return 0.0; }`
};
const CLOTH_COL = reg => `
  { gFade = 1.0 - smoothstep(0.0010, 0.0045, fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z));
    ${reg === 'top' ? `float n = texture2D(tN, ruv(6.0)).r, d = min(length(vec2(vR.x * 1.1, (vR.y - uSh.y + 0.10) * 0.8)), length(vec2(abs(vR.x) - uSh.x + 0.01, (vR.y - uSh.y + 0.10) * 0.7))); gSweat = smoothstep(0.0, 0.10, (uSweat - 0.35) * 0.30 - d + (n - 0.5) * 0.12) ; diffuseColor.rgb *= mix(1.0, 0.70, gSweat);` : ''}
    diffuseColor.rgb *= 0.97 + 0.06 * texture2D(tN, ruv(40.0)).g;
    #ifdef USE_NORMALMAP
      gFold = texture2D(normalMap, vNormalMapUv).rgb; diffuseColor.rgb *= mix(vec3(1.0), pow(vec3(max(0.05, gFold.b)), vec3(0.75, 0.9, 1.0)), 0.75);
    #endif
  }`;
const CLOTH_NRM = reg => `
  #ifdef USE_NORMALMAP
  { vec2 q = (gFold.rg * 2.0 - 1.0) * normalScale; normal = normalize(tbn * vec3(q, sqrt(max(0.05, 1.0 - dot(q, q))))); }
  #endif
  { float px = fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z); ${reg === 'other' ? '' : `float kf = 1.0 - smoothstep(0.012, 0.030, px); if (kf > 0.0) { float h = fold(); normal = bumpH(normal, h * kf); diffuseColor.rgb *= 1.0 - 0.10 * kf * (1.0 - smoothstep(0.0, 0.0015, h)) * step(0.00001, h); }`}
    if (gFade > 0.01) normal = microN(normal, texture2D(tM, ruv(15.0)).ba * 2.0 - 1.0, 0.20 * gFade); }`;
// the hem trails behind the body and swings on when it stops; small ripples run through it at speed
const CLOTH_VTX = reg => `#include <skinning_vertex>
  { vec3 q = vec3(abs(aR.x), aR.yz); float w = ${reg === 'top' ? `smoothstep(uHem.y, uHem.x, aR.y) * (1.0 - smoothstep(uSh.x + 0.03, uSh.x + 0.08, q.x)) + 0.35 * smoothstep(0.25, 0.60, dot(q - uSh, uEl - uSh) / dot(uEl - uSh, uEl - uSh)) * step(uSh.x, q.x)` : reg === 'skirt' ? `1.6 * smoothstep(uHp.y + 0.02, uHp.y - 0.26, aR.y)` : `0.8 * smoothstep(0.30, 0.85, dot(q - uHp, uKn - uHp) / dot(uKn - uHp, uKn - uHp))`};
    vec3 N = normalize(objectNormal), o = uLag + vec3(objectNormal.z, 0.0, -objectNormal.x) * uSpin * 0.10; float out_ = dot(o, N), sp = length(uLag) + abs(uSpin) * 0.1; o += N * (max(0.0, -out_) * 0.8 + abs(uSpin) * 0.05);
    o += N * sp * 0.16 * sin(uT * 17.0 + aR.x * 34.0 + aR.z * 27.0 + aR.y * 22.0); transformed += o * w; }`;
const HAIR_COL = `
  { vec3 d = vR - uCr; float r = length(d), hl = max(length(d.xz), 1e-4); vec2 cs = d.zx / hl; float a = atan(cs.y, cs.x), ax_ = cs.x * dFdx(cs.y) - cs.y * dFdx(cs.x), ay_ = cs.x * dFdy(cs.y) - cs.y * dFdy(cs.x);
    vec2 uv = vec2(a / 6.2831853 * 5.0, r * 2.6), gx = vec2(ax_ / 6.2831853 * 5.0, dFdx(r) * 2.6), gy = vec2(ay_ / 6.2831853 * 5.0, dFdy(r) * 2.6); gStr = textureGrad(tN, uv, gx, gy).b; float lock = texture2D(tN, ruv(7.0)).r;
    vec3 P = -vViewPosition; gT = dFdx(P) * ay_ - dFdy(P) * ax_; gT = length(gT) > 1e-9 ? normalize(gT) : vec3(0.0, 1.0, 0.0);
    diffuseColor.rgb *= (0.58 + 0.72 * smoothstep(0.25, 0.75, gStr)) * (0.82 + 0.40 * lock);
    #ifdef SHELL
      float th = uShell.y, al = smoothstep(th - 0.05, th + 0.07, gStr + (lock - 0.5) * 0.25); diffuseColor.a = al; if (al < 0.06) discard; diffuseColor.rgb *= 1.12;
    #endif
  }`;
const HAIR_NRM = `#include <normal_fragment_maps>
  { vec3 b = cross(normal, gT); float l = length(b); if (l > 1e-4) normal = normalize(normal + b / l * (gStr - 0.5) * 1.15); }`;
const HAIR_LIT = `
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 L = directionalLights[i].direction, V = normalize(vViewPosition), H = normalize(L + V), N = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0); float wr = saturate((dot(N, L) + 0.35) / 1.35);
    vec3 T1 = normalize(gT + N * (0.10 + (gStr - 0.5) * 0.7)), T2 = normalize(gT - N * (0.16 - (gStr - 0.5) * 0.7)); float a = dot(T1, H), b = dot(T2, H), s1 = pow(max(0.0, 1.0 - a * a), 70.0), s2 = pow(max(0.0, 1.0 - b * b), 16.0);
    reflectedLight.directSpecular += directionalLights[i].color * wr * (s1 * 0.014 * vec3(1.0) + s2 * 0.20 * diffuseColor.rgb * (0.4 + gStr * 1.2)); }`;
// the eye picture holds brightness, "is iris" and the distance from the pupil; colour, depth and the one highlight come from here
const EYE_COL = `
  { float sd = sign(vR.x); vec3 e = texture2D(map, vMapUv - vec2(sd * 0.2148 * uGz.x + 0.1499 * uGz.y, sd * 0.1499 * uGz.x - 0.2148 * uGz.y)).rgb;      // (the picture lies round the ball by angle, turned by 35 degrees: turning the eye is moving the picture)
    float br = pow(e.r, 0.4545), ir = smoothstep(0.35, 0.65, e.g), r = pow(e.b, 0.4545); vec2 c = vec2(vR.x - sd * uEye.x, vR.y - uEye.y);
    vec3 white = vec3(0.80, 0.77, 0.74) * br, col = uIris * (0.30 + 1.25 * br * br) * (0.62 + 0.75 * smoothstep(0.004, -0.005, c.y - 0.0125 * uGz.y) * smoothstep(0.38, 0.6, r)) + vec3(0.004); col *= smoothstep(0.36, 0.44, r);
    white *= mix(vec3(1.0), vec3(0.86, 0.68, 0.64), smoothstep(0.008, 0.0145, abs(c.x))); diffuseColor.rgb = mix(white, col, ir) * mix(1.0, 0.30, smoothstep(0.0000, 0.0075, c.y)); }`;
const EYE_LIT = `
  { vec2 c = vec2(vR.x - sign(vR.x) * uEye.x, vR.y - uEye.y) - 0.0062 * uGz; float k = smoothstep(0.00165, 0.00095, length((c + vec2(0.0019, -0.0021)) * vec2(1.0, 0.85))); totalEmissiveRadiance = (vec3(0.62) + uRimC * 0.3) * k; }`;

const BROW_COL = `
  { float up = step(0.5, aB_.z), ax = abs(vR.x); vec2 d = normalize(mix(vec2(0.35, 0.94), vec2(0.97, 0.25), smoothstep(0.05, 0.55, aB_.y))); vec2 q = vec2(ax, vR.y - uEye.y); float n = texture2D(tN, vec2(dot(q, vec2(d.y, -d.x)) * 27.0, dot(q, d) * 14.0)).b;
    float cov = 1.28 - 0.95 * pow(abs(aB_.x), 2.4) - 0.45 * smoothstep(0.75, 1.0, aB_.y) - 0.30 * smoothstep(0.14, 0.0, aB_.y), al = mix(smoothstep(0.85, 0.45, aB_.x * 0.5 + 0.5 + 0.35 * smoothstep(0.75, 1.0, aB_.y)), smoothstep(-0.05, 0.42, cov - 0.75 * (1.0 - smoothstep(0.25, 0.75, n))), up);
    diffuseColor.a = al; if (al < 0.08) discard; diffuseColor.rgb = mix(vec3(0.030, 0.018, 0.014), diffuseColor.rgb * (0.75 + 0.6 * n) + vec3(0.016, 0.010, 0.007), up); }`;
// where on the brow each point lies: across (-1 .. 1) and along (0 at the nose .. 1); and is it a brow (1) or a row of lashes (0)
export function browAttr(o) {
  const g = o.geometry, R = g.attributes.aR; if (!R || g.attributes.aB) return; const n = R.count, a = new Float32Array(n * 3), X = i => Math.abs(R.getX(i)), Y = i => R.getY(i); let x0 = 9, x1 = 0, ym = 0; for (let i = 0; i < n; i++) ym += Y(i) / n; const isl = new Int32Array(n).fill(-1), ix = g.index, par = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const seen = new Map(); for (let i = 0; i < n; i++) { const k = [R.getX(i), Y(i), R.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (seen.has(k)) par[f(i)] = f(seen.get(k)); else seen.set(k, i); }
  for (let i = 0; i < ix.count; i += 3) { par[f(ix.getX(i))] = f(ix.getX(i + 1)); par[f(ix.getX(i + 1))] = f(ix.getX(i + 2)); } for (let i = 0; i < n; i++) isl[i] = f(i);
  const box = {}; for (let i = 0; i < n; i++) { const b = box[isl[i]] || (box[isl[i]] = [9, 0]); b[0] = Math.min(b[0], X(i)); b[1] = Math.max(b[1], X(i)); }
  const my = {}; for (let i = 0; i < n; i++) { const m = my[isl[i]] || (my[isl[i]] = [0, 0]); m[0] += Y(i); m[1]++; } const ys = Object.values(my).map(m => m[0] / m[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), cut = y1 - y0 > 0.006 ? (y0 + y1) / 2 : -9;
  for (let i = 0; i < n; i++) { let lo = 9, hi = -9; for (let j = 0; j < n; j++) if (isl[j] === isl[i] && Math.abs(X(j) - X(i)) < 0.003) { lo = Math.min(lo, Y(j)); hi = Math.max(hi, Y(j)); } const b = box[isl[i]]; a[i * 3] = hi - lo > 1e-4 ? (Y(i) - lo) / (hi - lo) * 2 - 1 : 0; a[i * 3 + 1] = (X(i) - b[0]) / Math.max(1e-4, b[1] - b[0]); a[i * 3 + 2] = my[isl[i]][0] / my[isl[i]][1] > cut ? 1 : 0; }
  g.setAttribute('aB', new THREE.BufferAttribute(a, 3));
}

// what js/human.js builds on
export const BITS = { noiseTex, microTex, V_HEAD, F_HEAD, F_FN, FOLD, WRAP, LIGHTS, CLOTH_VTX };
function painted(m, kind, fx, { hair = null, front = 0, reg = 'other', shell = null, fold = false } = {}) {
  const uH = hair ? { value: new THREE.Color(hair) } : null; fx = fx || heroFx();
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, fx, { tN: { value: noiseTex() }, tM: { value: microTex() }, uRimC: heroLight.rim, uRimK: heroLight.rimK, uDim: heroLight.dim }); if (uH) sh.uniforms.uHair = uH; if (shell) sh.uniforms.uShell = { value: new THREE.Vector2(...shell) };
    let f = sh.fragmentShader, v = sh.vertexShader; const F = (a, b) => { if (!f.includes(a)) console.warn('hero shader: no ' + a); f = f.replace(a, b); }, col = c => F('#include <color_fragment>', (uH ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uHair, vColor.r);' : kind === 'hair' || kind === 'brow' ? '' : '#include <color_fragment>') + c);
    if (kind === 'skin') { col(SKIN_COL); F('#include <roughnessmap_fragment>', SKIN_ROU); F('#include <normal_fragment_maps>', SKIN_NRM); F('#include <emissivemap_fragment>', RIM_SKIN); F('#include <lights_fragment_end>', LIGHTS(WRAP('0.55, 0.20, 0.12', '0.9'))); }
    else if (kind === 'hair') { col('#include <color_fragment>\n' + HAIR_COL); F('#include <normal_fragment_maps>', HAIR_NRM); F('#include <emissivemap_fragment>', RIM('0.25')); F('#include <lights_fragment_end>', LIGHTS(WRAP('0.35', '0.6') + HAIR_LIT)); }
    else if (kind === 'eyes') { sh.uniforms.uIris = { value: m.userData.iris }; F('#include <color_fragment>', EYE_COL); F('#include <emissivemap_fragment>', EYE_LIT); }
    else if (kind === 'cloth') { col(CLOTH_COL(reg) + '\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.34;');      // looking into a sleeve or under a hem: in its own shade
      F('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.50, gSweat);'); F('#include <normal_fragment_maps>', CLOTH_NRM(reg)); F('#include <emissivemap_fragment>', RIM_CLOTH); F('#include <lights_fragment_end>', LIGHTS(WRAP('0.28', '0.8'))); }
    else if (kind === 'brow') { col('#include <color_fragment>\n' + BROW_COL); }
    else { F('#include <emissivemap_fragment>', RIM('1.0')); }
    F('#include <opaque_fragment>', 'outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * uDim;\n#include <opaque_fragment>');
    sh.fragmentShader = (shell ? '#define SHELL\nuniform vec2 uShell;\n' : '') + (kind === 'brow' ? 'varying vec3 aB_;\n' : '') + (kind === 'skin' ? 'varying float vOpn;\n' : '') + (kind === 'eyes' ? 'uniform vec3 uIris; uniform vec2 uGz;\n' : '') + (uH ? 'uniform vec3 uHair;\n' : '') + f.replace('#include <common>', '#include <common>\n' + F_HEAD).replace('void main() {', F_FN + (kind === 'cloth' ? FOLD[reg === 'skirt' ? 'other' : reg] + '\n' : '') + 'void main() {');
    v = V_HEAD + (kind === 'brow' ? 'attribute vec3 aB; varying vec3 aB_;\n' : '') + (kind === 'skin' ? 'varying float vOpn;\n' : '') + (shell ? 'uniform vec2 uShell;\n' : '') + v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vRn = normal;' + (kind === 'brow' ? ' aB_ = aB;' : kind === 'skin' ? '\nvOpn = 0.0;\n#if defined(USE_MORPHTARGETS) && MORPHTARGETS_COUNT > 5\nvOpn = min(1.0, morphTargetInfluences[3] + morphTargetInfluences[4] * 2.0 + morphTargetInfluences[5] * 1.4);\n#endif' : ''));      // (vOpn: how far the mouth is open: effort, shout, grin; the order in the files is blink, smile, frown, effort, shout, grin)
    if (kind === 'cloth' && reg !== 'other') v = v.replace('#include <skinning_vertex>', CLOTH_VTX(reg)); if (shell) v = v.replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed += normalize(objectNormal) * uShell.x;');
    // cloth counts as a few cm nearer than it is, so a lifted thigh cannot show through it
    // cloth is drawn a little nearer than it is, so that no skin shows through; the waist of a skirt is not, it lies under the shirt
    if (front) v = v.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 q = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${reg === 'skirt' ? `0.008 + ${front.toFixed(3)} * (1.0 - smoothstep(uHem.x - 0.06, uHem.x + 0.01, aR.y))` : front.toFixed(3) + (fold ? ' * smoothstep(0.42, 0.66, 1.0 - uv.y)' : '')}, 0.0)); gl_Position.z = q.z / q.w * gl_Position.w; }`);
    sh.vertexShader = v;
  };
  m.customProgramCacheKey = () => ['h110', kind, reg, uH ? 'h' : '', front, shell ? 's' : '', fold ? 'f' : ''].join('-');
  return m;
}
// a few thin outer layers of loose strands: the outline of the hair is soft instead of cut from plastic
export function hairShells(o, pal, fx) {
  const out = []; if (pal.head === 'cap' || /buzz/.test(o.userData.part)) return out;
  [[0.0018, 0.44], [0.0036, 0.55], [0.0054, 0.66]].forEach((sh, i) => { const m = heroMat(o.material, o.userData.part, pal, fx, sh); m.name = o.material.name; const q = o.clone(); q.material = m; q.skeleton = o.skeleton; q.bindMatrix.copy(o.bindMatrix); q.castShadow = false; q.userData = { part: o.userData.part, shell: 1 }; q.renderOrder = 1 + i; q.frustumCulled = false; out.push(q); }); return out;
}
export const css = c => '#' + new THREE.Color(c).getHexString();
export const lumOf = c => { const k = new THREE.Color(c); const o = {}; k.getRGB(o, THREE.SRGBColorSpace); return 0.299 * o.r + 0.587 * o.g + 0.114 * o.b; };
export const mixc = (a, b, k) => css(new THREE.Color(a).lerp(new THREE.Color(b), k));
// the colour of the eyes goes with hair and skin, and differs from player to player
const IRIS = { dark: ['#5a3418', '#432410', '#6b4420', '#3a2a20'], mid: ['#6b4420', '#59602f', '#7a5626', '#54351c', '#6a5a30'], fair: ['#3f6485', '#4a6f60', '#64757f', '#59602f', '#345a80'] };
export function irisOf(pal) { if (pal.iris) return pal.iris; const l = lumOf(pal.skin), h = lumOf(pal.hair), L = IRIS[l < 0.62 ? 'dark' : h > 0.32 || l > 0.82 ? 'fair' : 'mid']; let k = 0; for (const c of String(pal.hair) + pal.skin + (pal.hs || '') + (pal.shirt || '')) k = (k * 31 + c.charCodeAt(0)) >>> 0; return L[k % L.length]; }
export function trimOf(pal) { return pal.trim || (lumOf(pal.shirt) > 0.8 ? (lumOf(pal.shorts) < 0.7 ? pal.shorts : pal.sole) : '#f7f5ef'); }

export function printIcon(pat) { const t = kitTex({ shirt: '#2f6fd8', shorts: '#ffffff', trim: '#ffd23a', sole: '#fff', pat }), c = document.createElement('canvas'); c.width = 96; c.height = 96; c.getContext('2d').drawImage(t.image, 130, 170, 252, 252, 0, 0, 96, 96); t.dispose(); return c.toDataURL('image/png'); }
// ---- printed kit: the left half of the picture is the front, the right half the back (see planar() in tools/hero)
export function kitTex(pal) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const A = css(pal.shirt), B = trimOf(pal), D = mixc(pal.shirt, '#000000', 0.35), Lt = mixc(pal.shirt, '#ffffff', 0.35), pat = pal.pat || 'side', half = W / 2;
  const mx = m => m / 0.92 * half, my = z => H * (1 - (z - 0.80) / 0.78);       // metres -> pixels
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = A; g.fillRect(0, 0, W, H);
  for (const bk of [0, 1]) {
    g.save(); g.beginPath(); g.rect(bk * half, 0, half, H); g.clip(); g.translate(bk * half + half / 2, 0);
    const top = my(1.5), hem = my(0.88), ch = my(1.30);
    if (pat === 'side') { for (const s of [-1, 1]) { g.fillStyle = B; g.beginPath(); g.moveTo(s * mx(0.135), hem + 20); g.quadraticCurveTo(s * mx(0.105), my(1.12), s * mx(0.20), my(1.36)); g.lineTo(s * mx(0.45), my(1.36)); g.lineTo(s * mx(0.45), hem + 20); g.fill(); g.fillStyle = D; g.beginPath(); g.moveTo(s * mx(0.150), hem + 20); g.quadraticCurveTo(s * mx(0.122), my(1.12), s * mx(0.215), my(1.36)); g.lineTo(s * mx(0.45), my(1.36)); g.lineTo(s * mx(0.45), hem + 20); g.fill(); } }
    else if (pat === 'chest') { g.fillStyle = B; g.fillRect(-half, ch - 8, W, 26); g.fillStyle = D; g.fillRect(-half, ch + 24, W, 9); }
    else if (pat === 'sash') { g.save(); g.translate(0, my(1.2)); g.rotate((bk ? 1 : -1) * 0.75); g.fillStyle = B; g.fillRect(-W, -30, 2 * W, 44); g.fillStyle = D; g.fillRect(-W, 22, 2 * W, 10); g.restore(); }
    else if (pat === 'chev') { for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? D : B; g.lineWidth = 17 - i * 3; g.beginPath(); const y = ch - 30 + i * 30; g.moveTo(-half, y - 130); g.lineTo(0, y + 34); g.lineTo(half, y - 130); g.stroke(); } }
    else if (pat === 'fade') { const q = g.createLinearGradient(0, my(1.42), 0, hem); q.addColorStop(0, A); q.addColorStop(0.35, A); q.addColorStop(1, B); g.fillStyle = q; g.fillRect(-half, 0, W, H); }
    else if (pat === 'pin') { g.fillStyle = B; for (let x = -half; x < half; x += 22) g.fillRect(x, 0, 3.5, H); }
    else if (pat === 'bolt') { g.fillStyle = B; g.beginPath(); [[-0.02, 1.52], [0.11, 1.52], [0.035, 1.27], [0.115, 1.27], [-0.075, 0.90], [-0.012, 1.17], [-0.09, 1.17]].forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((bk ? -1 : 1) * mx(x), my(z))); g.fill(); }
    else if (pat === 'dots') { g.fillStyle = B; for (let y = 0, r = 0; y < H; y += 26, r++) for (let x = -half + (r % 2) * 15; x < half; x += 30) { g.beginPath(); g.arc(x, y, 2 + 6 * Math.max(0, (y - my(1.4)) / (H - my(1.4))), 0, 7); g.fill(); } }
    else if (pat === 'split') { g.fillStyle = B; g.fillRect(bk ? -half : 0, 0, half, H); g.fillStyle = D; g.fillRect(-4, 0, 8, H); }
    else if (pat === 'camo') { for (const col of [D, Lt, B]) { g.fillStyle = col; for (let i = 0; i < 22; i++) { const x = (rnd() - 0.5) * half * 1.1, y = rnd() * H, s = 18 + rnd() * 34; g.beginPath(); for (let a = 0; a < 7; a++) { const an = a / 7 * 6.283, q = s * (0.55 + rnd() * 0.7); g[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * q * 1.6, y + Math.sin(an) * q * 0.7); } g.fill(); } } }
    else if (pat === 'star') { const q = g.createLinearGradient(0, my(1.5), 0, hem); q.addColorStop(0, D); q.addColorStop(1, A); g.fillStyle = q; g.fillRect(-half, 0, W, H); for (let i = 0; i < 120; i++) { g.globalAlpha = 0.35 + rnd() * 0.65; g.fillStyle = i % 5 ? '#ffffff' : B; const r = 1 + rnd() * rnd() * 5, x = (rnd() - 0.5) * half, y = rnd() * H; g.beginPath(); for (let a = 0; a < 8; a++) { const q2 = a % 2 ? r * 0.35 : r, an = a * Math.PI / 4; g.lineTo(x + Math.cos(an) * q2, y + Math.sin(an) * q2); } g.fill(); } g.globalAlpha = 1; }
    else if (pat === 'wave') { for (let i = 0; i < 5; i++) { g.fillStyle = [mixc(A, B, 0.25), D, mixc(A, B, 0.6), B, D][i]; g.beginPath(); const y0 = my(1.22) + i * 34; g.moveTo(-half, H); for (let x = -half; x <= half; x += 8) g.lineTo(x, y0 + Math.sin(x / 34 + i * 1.7) * 13 + Math.sin(x / 15 + i) * 4); g.lineTo(half, H); g.fill(); } }
    else if (pat === 'check') { g.fillStyle = B; const q = 26; for (let j = 0; j < 9; j++) for (let i = -8; i < 8; i++) if ((i + j) & 1) { const k = Math.min(1, 0.25 + j * 0.13); g.fillRect(i * q + q * (1 - k) / 2, my(1.24) + j * q + q * (1 - k) / 2, q * k, q * k); } }
    else if (pat === 'tiger') { g.fillStyle = B; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = my(1.44) + i * 32, l = mx(0.13) * (0.65 + rnd() * 0.5); g.beginPath(); g.moveTo(s * mx(0.26), y - 11); g.quadraticCurveTo(s * (mx(0.26) - l * 0.6), y - 7, s * (mx(0.26) - l * 1.5), y + 15); g.quadraticCurveTo(s * (mx(0.26) - l * 0.6), y + 9, s * mx(0.26), y + 11); g.fill(); } }
    else if (pat === 'flame') { for (const [col, h, n] of [[D, 1.24, 7], [B, 1.13, 9], ['#ffd23a', 1.02, 11]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-half, H); const w = half * 1.1 / n; for (let i = 0; i <= n; i++) { const x = -half * 0.55 + i * w; g.quadraticCurveTo(x - w * 0.15, my(h) + 46, x + w * 0.18 * (i % 2 ? 1 : -1), my(h) - 26 - rnd() * 34); g.quadraticCurveTo(x + w * 0.2, my(h) + 26, x + w * 0.5, my(h) + 62); } g.lineTo(half, H); g.fill(); } }
    else if (pat === 'circuit') { g.fillStyle = D; g.fillRect(-half, 0, W, H); g.strokeStyle = B; g.fillStyle = B; g.lineWidth = 3.5; for (let i = 0; i < 26; i++) { let x = Math.round((rnd() - 0.5) * 14) * 16, y = Math.round(rnd() * 28) * 18; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (rnd() < 0.5) x += (rnd() < 0.5 ? -1 : 1) * 32; else y += 36; g.lineTo(x, y); } g.stroke(); g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); } }
    else if (pat === 'crown') { g.fillStyle = D; g.fillRect(-half, my(1.0), W, H); g.fillStyle = B; g.fillRect(-half, my(1.0) - 6, W, 6); g.save(); g.translate(0, my(1.16)); g.scale(bk ? 1.15 : 1.35, bk ? 1.15 : 1.35); g.beginPath(); g.moveTo(-44, 28); g.lineTo(-52, -18); g.lineTo(-24, 4); g.lineTo(0, -34); g.lineTo(24, 4); g.lineTo(52, -18); g.lineTo(44, 28); g.closePath(); g.fill(); for (const [x, y] of [[-52, -24], [0, -41], [52, -24]]) { g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); } g.fillStyle = D; g.fillRect(-42, 18, 84, 4); g.restore(); }
    if (bk && Number.isInteger(pal.sg) && !['check', 'tiger', 'flame', 'circuit', 'camo', 'star', 'crown'].includes(pat)) {      // the stars of the sign, woven into the back: the same cloth, a little lighter (or darker, on white)
      const c = lumOf(pal.shirt) > 0.62 ? mixc(pal.shirt, '#0a1a3a', 0.46) : mixc(pal.shirt, '#ffffff', 0.30), q = figure(pal.sg).p; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < q.length; i += 3) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); }
      const r = Math.min(mx(0.19) / (x1 - x0), (my(1.10) - my(1.27)) / (y1 - y0)); drawFigure(g, pal.sg, -(x0 + x1) / 2 * r, my(1.185) + (y0 + y1) / 2 * r, r, { col: c, w: 2, line: 0.75, star: 3.8 });
    }
    // seams
    g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * mx(0.185), my(1.52)); g.quadraticCurveTo(s * mx(0.165), my(1.40), s * mx(0.20), my(1.30)); g.stroke(); }
    g.beginPath(); g.moveTo(-half, my(0.925)); g.lineTo(half, my(0.925)); g.stroke();
    if (!bk) {   // the game's own crest: a ball with a crown of three dots
      const x = mx(0.075), y = my(1.355); g.fillStyle = pat === 'split' ? A : B; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = pat === 'split' ? B : A; g.lineWidth = 2.5; g.beginPath(); g.arc(x - 13, y, 11, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(x + 13, y, 11, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
    } else if (pal.name) {
      const nm = String(pal.name).replace(/^AI·/, '').split('·')[0].slice(0, 10); g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 46; g.font = `800 ${fs}px Duel, "Arial Narrow", "PingFang TC", "Noto Sans TC", sans-serif`; const w = g.measureText(nm).width; if (w > mx(0.27)) { fs *= mx(0.27) / w; g.font = `800 ${fs}px Duel, "Arial Narrow", "PingFang TC", "Noto Sans TC", sans-serif`; }
      const y = my(1.335); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = ['fade', 'side', 'plain', 'sash', 'chest'].includes(pat) ? A : D; g.strokeText(nm, 0, y); g.fillStyle = lumOf(pal.shirt) > 0.8 ? '#1d2436' : '#ffffff'; g.fillText(nm, 0, y);
    }
    g.restore();
  }
  return own(c);
}
export function legTex(pal) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), A = css(pal.shorts), B = pal.pat === 'plain' ? A : (lumOf(pal.shorts) > 0.75 ? css(lumOf(pal.shirt) > 0.75 ? pal.sole : pal.shirt) : trimOf(pal));
  g.fillStyle = A; g.fillRect(0, 0, W, H);
  if (pal.bot === 'skirt') { g.fillStyle = B; g.fillRect(0, H - 26, W, 12); }
  else { for (const x of [0, W / 2, W]) { g.fillStyle = B; g.fillRect(x - 22, 0, 44, H); g.fillStyle = A; g.fillRect(x - 17, 0, 5, H); g.fillRect(x + 12, 0, 5, H); } g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2; g.beginPath(); const y = H * (1 - (0.655 - 0.55) / 0.52); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  return own(c);
}
function own(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.userData.own = true; return t; }

// which parts of the model this look wears
const HAIR_UNDER_CAP = { short: 'buzz', buzz: 'buzz', swept: 'buzz', messy: 'buzz', curly: 'buzz', beard: 'buzz', pony: 'pony', bun: 'pony', buns: 'pony', long: 'pony' };
export function heroParts(pal) {      // (the sleeveless shirt is for the man only: on her the straps sink into the shoulders as soon as an arm comes forward)
  const top = pal.top === 'tank' && pal.fig === 'f' ? 'tee' : pal.top || 'tee', cap = pal.head === 'cap', hs = pal.hs || 'short', W = pal.wrist || 'band';
  const s = new Set(['skin', 'eyes', 'brows', 'mouth', 'socks', 'shoes', top === 'tank' ? 'top_tank' : 'top_tee', top === 'tank' ? 'top_tank_trim' : 'top_tee_trim']);
  if (top === 'polo') s.add('top_polo');
  if (pal.bot === 'skirt' && pal.fig === 'f') { s.add('bot_skirt'); s.add('bot_under'); } else s.add('bot_shorts');
  if (W === 'band') s.add('wrist_r'); if (W === 'sleeve') s.add('armsleeve_r');
  s.add('hair_' + (cap ? HAIR_UNDER_CAP[hs] || 'buzz' : hs === 'beard' ? 'buzz' : hs)); if (hs === 'beard') s.add('beard');
  return s;
}
const PARTS = /^(skin|eyes|brows|mouth|socks|shoes|beard|top_\w+|bot_\w+|wrist_[lr]|armsleeve_[lr]|hair_[a-z]+)/;
export function partName(o) { for (let q = o; q; q = q.parent) { const n = (q.name || '').replace(/_\d+$/, ''); if (q !== o && q.isBone) break; if (PARTS.test(n) && !/^(shoe_[abc]|hair_\w+_)/.test(n)) return n; } return ''; }

export function heroMat(src, part, pal, fx, shell) {
  const n = src.name.replace(/\.\d+$/, '').replace(/^(shirt|shorts)_\w+$/, '$1'), m = src.clone(); if (m.normalMap && n !== 'skin') m.normalMap.anisotropy = 4; m.name = n; m.userData = { real: true };
  const front = /skirt/.test(part) ? 0.05 : /^top_/.test(part) ? 0.03 : /^bot_/.test(part) ? 0.012 : 0, reg = /skirt/.test(part) ? 'skirt' : n === 'shirt' ? 'top' : /^bot_/.test(part) ? 'bot' : 'other';
  const wh = c => { const q = new THREE.Color(c); return lumOf(c) > 0.86 ? q.multiplyScalar(0.86) : q; }, S = (col, rough, kind = 'cloth') => { m.color.copy(wh(col)); m.roughness = rough; m.metalness = 0; return painted(m, kind, fx, { front, reg, fold: part === 'top_polo' }); };      // (fold: the inside of a collar stays behind the neck)
  // even the fairest skin throws back only ~70 % of the light
  if (n === 'skin') { { const c = m.color.set(pal.skin), q = c.r > 0.55 ? 0.55 + (c.r - 0.55) * 0.42 : c.r; c.multiplyScalar(1.72 * q / Math.max(c.r, 1e-3)); const w = Math.max(0, Math.min(1, (q - 0.4) / 0.3)); c.g *= 1 - 0.07 * w; c.b *= 1 - 0.03 * w; } m.vertexColors = true; m.roughness = 0.52; m.metalness = 0; if (m.normalScale) m.normalScale.multiplyScalar(0.95); return painted(m, 'skin', fx, { hair: new THREE.Color(pal.hair).multiplyScalar(0.8) }); }
  if (n === 'shirt') { S('#ffffff', 0.84); m.map = kitTex(pal); m.vertexColors = true; }
  else if (n === 'shorts') { S('#ffffff', 0.80); m.map = legTex(pal); m.vertexColors = true; }
  else if (n === 'trim') S(trimOf(pal), 0.8); else if (n === 'under') S(mixc(pal.shorts, '#1b2335', 0.22), 0.85);
  else if (n === 'socks') { S('#f6f6f2', 0.92); m.vertexColors = true; }
  else if (n === 'shoe_a') { S(pal.shoe, 0.46, 'plain'); m.vertexColors = true; } else if (n === 'shoe_b') { S('#ffffff', 0.55, 'plain'); m.vertexColors = true; } else if (n === 'shoe_c') { S(pal.sole, 0.42, 'plain'); m.vertexColors = true; }
  else if (n === 'band') S(pal.acc, 0.95);
  else if (n.startsWith('hair') || n === 'beard') { { const c = new THREE.Color(pal.hair); m.color.copy(c.multiplyScalar(lumOf(pal.hair) > 0.45 ? 1.0 : 1.35)); } m.roughness = 0.82; m.metalness = 0; m.vertexColors = true; m.side = shell ? THREE.FrontSide : THREE.DoubleSide; if (shell) { m.alphaToCoverage = true; m.transparent = false; } painted(m, 'hair', fx, { shell }); }
  else if (n === 'brows') { S(new THREE.Color(pal.hair).multiplyScalar(0.8), 0.9, 'brow'); m.alphaToCoverage = true; }
  else if (n === 'eyes') { m.color.setScalar(1); m.roughness = 0.12; m.metalness = 0; m.userData.iris = new THREE.Color(irisOf(pal)); painted(m, 'eyes', fx); }
  else if (n === 'mouth') { m.color.setScalar(1); m.vertexColors = true; m.roughness = 0.34; m.metalness = 0; }      // teeth, gums and tongue, coloured by their vertices
  return m;
}
// weights are kept in bytes. They must add up to exactly 255: one too few, and a player at the baseline has that point pulled 5 cm towards the middle of the court
const weigh = (at, i, w) => { const q = w.map(v => Math.round(v * 255)); q[0] += 255 - q[0] - q[1] - q[2] - q[3]; at.setXYZW(i, q[0] / 255, q[1] / 255, q[2] / 255, q[3] / 255); };      // (the largest comes first)
// a skirt is worn under the shirt: where the two overlap it lies a finger's breadth inside it and moves with it, or it comes through the hem in ragged pieces
function tuckSkirt(tops, skirts) {
  const pts = []; let hem = 9; for (const o of tops) { restAttr(o); const Q = o.geometry.attributes.aR.array, a = o.geometry.attributes, ids = o.skeleton.bones.map(b => b.name); let lo = 9; for (let i = 1; i < Q.length; i += 3) lo = Math.min(lo, Q[i]); hem = Math.min(hem, lo);
    for (let i = 0; i < a.aR.count; i++) { const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; if (y > lo + 0.16 || Math.abs(x) > 0.3) continue; pts.push({ o, lo, y, a: Math.atan2(x, z), r: Math.hypot(x, z), w: [0, 1, 2, 3].map(e => [ids[a.skinIndex.getComponent(i, e)], a.skinWeight.getComponent(i, e)]) }); } }
  if (!pts.length) return; const v = new THREE.Vector3(), m = new THREE.Matrix4();
  for (const o of skirts) {
    restAttr(o); const a = o.geometry.attributes, Q = a.aR.array, k = o.skeleton, idx = {}; k.bones.forEach((b, i) => { idx[b.name] = i; }); m.multiplyMatrices(k.bones[0].matrixWorld, k.boneInverses[0]).multiply(o.bindMatrix).invert();
    for (let i = 0; i < a.aR.count; i++) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], r = Math.hypot(x, z), th = Math.atan2(x, z); let u = (y - hem + 0.055) / 0.045; if (u <= 0) continue; u = Math.min(1, u); u = u * u * (3 - 2 * u);
      let sum = 0, R = 0; const w = new Map(); for (const p of pts) { let d = Math.abs(p.a - th); if (d > Math.PI) d = 2 * Math.PI - d; const dy = p.y - Math.max(y, p.lo + 0.004); if (d > 0.35 || Math.abs(dy) > 0.05) continue; const c = Math.exp(-d * d / 0.008 - dy * dy / 0.0002); sum += c; R += p.r * c; for (const [n, q] of p.w) if (q > 0) w.set(n, (w.get(n) || 0) + q * c); }
      if (sum < 1e-6) continue; const to = Math.min(r, R / sum - 0.018), q = r > 1e-4 ? (r + (to - r) * u) / r : 1; Q[i * 3] = x * q; Q[i * 3 + 2] = z * q; v.set(x * q, y, z * q).applyMatrix4(m); a.position.setXYZ(i, v.x, v.y, v.z);
      const t = new Map(); for (const [n, c] of w) if (idx[n] != null) t.set(idx[n], c / sum * u); for (let e = 0; e < 4; e++) { const c = a.skinWeight.getComponent(i, e) * (1 - u); if (c > 0) { const n = a.skinIndex.getComponent(i, e); t.set(n, (t.get(n) || 0) + c); } }
      const l = [...t].sort((p, c) => c[1] - p[1]).slice(0, 4), s = l.reduce((p, c) => p + c[1], 0) || 1; while (l.length < 4) l.push([0, 0]); a.skinIndex.setXYZW(i, l[0][0], l[1][0], l[2][0], l[3][0]); weigh(a.skinWeight, i, l.map(q => q[1] / s));
    }
    a.position.needsUpdate = a.skinIndex.needsUpdate = a.skinWeight.needsUpdate = a.aR.needsUpdate = true;
  }
}
// the lower edge of a shirt moves with the shorts under it: it takes over their bone weights (fading out upwards), so a
// bent hip no longer pushes the shorts through the shirt. Done once per model, in the rest pose
export function hemFollows(root) {
  const by = {}; root.traverse(o => { if (o.isSkinnedMesh) { const n = partName(o); if (/^(bot_shorts|bot_skirt|top_tee|top_tank)$/.test(n)) (by[n] = by[n] || []).push(o); } });
  if (by.bot_skirt) { tuckSkirt([...(by.top_tee || []), ...(by.top_tank || [])], by.bot_skirt); return; }
  const B = by.bot_shorts && by.bot_shorts[0]; if (!B) return;
  restAttr(B); const g = B.geometry.attributes, R = g.aR.array, near = [], ids = B.skeleton.bones.map(b => b.name); let top = -9;
  for (let j = 0; j < g.aR.count; j++) top = Math.max(top, R[j * 3 + 1]);
  const own = [...(by.top_tee || []), ...(by.top_tank || [])], R2 = 0.03 * 0.03; for (let j = 0; j < g.aR.count; j++) near.push(j); near.sort((a, b) => R[a * 3 + 1] - R[b * 3 + 1]);
  for (const o of own) {
    restAttr(o); const a = o.geometry.attributes, Q = a.aR.array, idx = {}; o.skeleton.bones.forEach((b, i) => { idx[b.name] = i; });
    for (let i = 0; i < a.aR.count; i++) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; let k = (top - 0.004 - y) / 0.045; if (k <= 0) continue; k = Math.min(1, k); k = k * k * (3 - 2 * k);
      let lo = 0, hi = near.length; while (lo < hi) { const m = (lo + hi) >> 1; if (R[near[m] * 3 + 1] < y - 0.03) lo = m + 1; else hi = m; }
      const w = new Map(); let sum = 0;
      for (let q = lo; q < near.length; q++) { const j = near[q], dy = R[j * 3 + 1] - y; if (dy > 0.03) break; const dx = R[j * 3] - x, dz = R[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d > R2) continue; const c = Math.exp(-d / 0.00012); sum += c; for (let e = 0; e < 4; e++) { const v = g.skinWeight.getComponent(j, e) * c; if (v > 0) { const n = ids[g.skinIndex.getComponent(j, e)]; w.set(n, (w.get(n) || 0) + v); } } }
      if (sum < 1e-6) continue; const m = new Map(); for (const [n, v] of w) if (idx[n] != null) m.set(idx[n], v / sum * k); for (let e = 0; e < 4; e++) { const v = a.skinWeight.getComponent(i, e) * (1 - k); if (v > 0) { const n = a.skinIndex.getComponent(i, e); m.set(n, (m.get(n) || 0) + v); } }
      const t = [...m].sort((p, q) => q[1] - p[1]).slice(0, 4), s = t.reduce((p, q) => p + q[1], 0) || 1; while (t.length < 4) t.push([0, 0]); a.skinIndex.setXYZW(i, t[0][0], t[1][0], t[2][0], t[3][0]); weigh(a.skinWeight, i, t.map(q => q[1] / s));
    }
    a.skinIndex.needsUpdate = a.skinWeight.needsUpdate = true;
  }
}
// one skeleton for all the parts (SkeletonUtils.clone gives every mesh its own copy)
export function shareSkeleton(meshes) {
  const first = meshes.find(m => m.isSkinnedMesh); if (!first) return;
  const same = (a, b) => a.bones.length === b.bones.length && a.boneInverses.every((q, i) => q.equals(b.boneInverses[i]));
  for (const m of meshes) if (m.isSkinnedMesh && m !== first && same(m.skeleton, first.skeleton)) { m.skeleton.dispose(); m.skeleton = first.skeleton; }
}
// a ponytail on two bones: hangs down, lags behind the head
export function swingTail(P, dt, kb) {
  const B = P.real.bones, R = P.real.R.rest; if (!B.tail_1 || !P.real.wq.head) return;
  const T = P.pt || (P.pt = { a: 0, va: 0, b: 0, vb: 0, a2: 0, p: null, q: new THREE.Quaternion() });
  const hp = P.real.wp.head.clone().add(P.real.cont.position.clone().multiply(new THREE.Vector3(-1, 1, 1)).divideScalar(kb));
  const h = Math.min(0.033, Math.max(0.001, dt)), qh = P.real.wq.head.clone().multiply(R.head.q.clone().invert());   // head turn from the rest pose
  const v = T.p ? hp.clone().sub(T.p).divideScalar(h) : new THREE.Vector3(); T.p = hp;
  if (v.length() > 15) v.set(0, 0, 0);
  const inv = qh.clone().invert(), lv = v.applyQuaternion(inv), up = new THREE.Vector3(0, 1, 0).applyQuaternion(inv), k = (x, a) => Math.max(-a, Math.min(a, x));
  const ta = k(Math.atan2(up.z, up.y) * 0.85 + lv.z * 0.16 - lv.y * 0.10, 1.25), tb = k(-Math.atan2(up.x, up.y) * 0.8 - lv.x * 0.14, 0.9);
  T.va += ((ta - T.a) * 70 - T.va * 7) * h; T.a = k(T.a + T.va * h, 1.5); T.vb += ((tb - T.b) * 70 - T.vb * 7) * h; T.b = k(T.b + T.vb * h, 1.1); T.a2 += (T.a - T.a2) * Math.min(1, h * 9);
  const set = (n, par, a, b) => { const q = T.q.setFromEuler(new THREE.Euler(a, 0, b)), pq = R[par].q; B[n].quaternion.copy(pq.clone().invert().multiply(q).multiply(pq).multiply(R[n].lq)); };
  set('tail_1', 'head', T.a, T.b); set('tail_2', 'tail_1', T.a2 * 0.5 + (T.a2 - T.a) * 0.8, T.b * 0.4);
}
