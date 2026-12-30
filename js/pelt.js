// What shows on the player's own body while the stars light up (v118): the lion's mane round the head and over the shoulders, fur along the forearms, claws of light on the free hand,
// a glow in the corners of the eyes. More of it and longer with every star; the face stays free. When the guardian comes down, all of it flies off the body.
// Every hair hangs on one bone of the player (js/human.js: metres, y up, z where he looks, feet at y = -1) and falls, trails and trembles in the shader.
import * as THREE from 'three';
import { ELS, SIGNS } from './signs.js?v=128';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, C = c => new THREE.Color(c), M = 7, BN = ['head', 'neck_01', 'spine_03', 'lowerarm_l', 'lowerarm_r', 'index_03_l', 'middle_03_l', 'ring_03_l', 'pinky_03_l', 'clavicle_l', 'clavicle_r'];
const VS = `uniform mat4 uF[${BN.length}]; uniform float uT, uK, uOut, uHt; uniform vec3 uWind; attribute vec3 aD, aN; attribute vec4 aU; attribute vec4 aS; varying vec4 vA; varying vec3 vB;
  void main() { float t = aU.x, r = aU.z, r2 = fract(r * 17.31), r3 = fract(r * 91.7), on = smoothstep(aS.w - 0.04, aS.w + 0.10, uK); mat4 k = uF[int(aS.x)]; vec4 w = k * vec4(position, 1.0); mat3 m3 = mat3(k); vec3 d = normalize(m3 * aD), n = normalize(m3 * aN), s = normalize(cross(d, n) + vec3(1e-4)); float L = aS.y * (0.35 + 0.65 * on) * mix(1.0, 0.30 + 0.78 * uK, aS.z) * (1.0 + uOut * 1.6), h = aS.z, cu = (r3 - 0.5) * 1.1 * h;
    vec3 a = vec3(0.0, -1.0, 0.0) * h * 0.95 + uWind * h * (0.7 + 0.6 * r2) + s * cu + n * 0.10 * h, tr = (s * sin(uT * 2.3 + r * 40.0) + n * cos(uT * 1.9 + r * 23.0)) * 0.035 * h; w.xyz += L * (d * t + (a * 0.55 + tr) * t * t) + s * sin(t * 6.0 + r * 9.0) * 0.012 * h * t; d = normalize(d + (a * 1.1 + tr * 2.0) * t);
    float o = clamp(uOut * 1.5 - 0.5 * r2, 0.0, 1.0); w.xyz += n * o * (0.2 + 0.7 * r3) + vec3(0.0, o * o * 1.4, 0.0) + s * sin(o * 5.0 + r * 6.0) * 0.4 * o;
    vec3 e = normalize(cameraPosition - w.xyz), q = cross(d, e); float sl = length(q); q /= max(sl, 0.05); vec4 mv = viewMatrix * w; float px = -mv.z * 2.0 / (projectionMatrix[1][1] * uHt), wd = mix(0.0075, 0.0021, min(1.0, h * 2.4)) * (0.6 + 0.8 * r) * (1.0 - 0.82 * t), hw = max(wd, 0.5 * px);
    float lit = max(dot(n, normalize(vec3(0.25, 0.85, 0.0) + e * 0.45)), 0.0), hd = dot(d, normalize(vec3(0.0, 0.9, 0.0) + e)), H = pow(max(0.0, 1.0 - hd * hd), 14.0); vB = vec3(0.15 + 0.85 * lit, 1.0 - clamp(dot(n, e), 0.0, 1.0), H); vA = vec4(t, aU.y, r, on * min(1.0, wd / hw) * (1.0 - o) * mix(1.0, smoothstep(-0.55, 0.0, dot(n, e) + 0.6 * t), h)); w.xyz += q * aU.y * hw; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform float uT, uB; uniform vec3 c0, c1, c2; varying vec4 vA; varying vec3 vB; void main() { float t = clamp(vA.x, 0.0, 1.0), r = vA.z, vy = max(vB.y, 0.0), vh = max(vB.z, 0.0), r2 = fract(r * 17.3), pu = pow(max(0.0, 1.0 - abs(fract(uT * (0.18 + 0.25 * r2) + r) * 1.6 - 0.3 - t) * 5.0), 2.0), h = (vB.x * (0.35 + 0.35 * r2) + 0.55 * vh * (0.3 + r2) + 0.35 * vy * vy * vy + pu * 0.7 * (0.3 + 0.7 * r2)) * (0.45 + 0.9 * r2 * r2), a = smoothstep(1.0, 0.55, t) * (1.0 - 0.55 * abs(vA.y)) * vA.w;
    vec3 c = mix(c0 * 0.9, c1, smoothstep(0.08, 0.50, h)); c = mix(c, c2, smoothstep(0.50, 1.05, h)); gl_FragColor = vec4(c * (0.08 + h) * 1.45 * a * uB, a * 0.62); if (!(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b >= 0.0)) discard;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// every kind of animal: hairs as [bone, root, way, slope, length, how much it hangs and trails (0: a claw), from which share of the stars on]
const KIND = {
  lion(add, rn) {
    // from the hair line back over the crown, down the neck and between the shoulders; round the face a short crest that stands off
    const O = [0, 1.085, -0.012], R = [0.086, 0.126, 0.110]; let n = 0;
    while (n < 1150) { const u = rn() * 2 - 1, f = rn() * 6.2832, q = Math.sqrt(1 - u * u), x = q * Math.sin(f), y = u, z = q * Math.cos(f); if (y < -0.8) continue; if (z > 0.34 && y < 0.74) continue; const e = z > 0.08 && y < 0.8 ? 1 : 0, up = cl(y), bk = cl(-z), dn = cl(-y + 0.1);
      add('head', [O[0] + x * R[0], O[1] + y * R[1], O[2] + z * R[2]], [x * (e ? 0.80 : 0.42), y * 0.20 - 0.42 * (1 - up) + (e ? 0.12 : 0), -0.62 - 0.35 * up + (e ? 0.22 : 0)], [x, y, z], e ? 0.10 + 0.08 * rn() : 0.17 + 0.17 * rn() + 0.08 * bk + 0.05 * dn, e ? 0.7 : 1, 0.05 + 0.80 * Math.sqrt(rn())); n++; }
    for (let i = 0; i < 460; i++) { const f = rn() * 6.2832, x = Math.sin(f), z = Math.cos(f), v = rn(); if (z > 0.05) { i--; continue; } const w = 0.060 + 0.10 * v * v; add(v < 0.45 ? 'neck_01' : 'spine_03', [x * w * (1 + 0.15 * v), 0.950 - 0.095 * v, -0.045 + z * w * (z > 0 ? 0.75 : 0.70)], [x * 0.55, -0.55 - 0.3 * v, z * 0.45 - 0.22], [x * 0.7, 0.5, z * 0.8], 0.16 + 0.17 * rn(), 1, 0.30 + 0.55 * rn()); }
    for (const s of [1, -1]) for (let i = 0; i < 330; i++) { const u = 0.10 + 0.84 * Math.pow(rn(), 0.8), f = rn() * 6.2832, A = [0.499, 0.543, -0.056], B = [0.704, 0.322, 0.064], ax = [0.632, -0.681, 0.370], r = 0.041 - 0.014 * u, e1 = [0.733, 0.680, 0], e2 = [-0.2516, 0.2712, 0.9291], g = [0, 1, 2].map(k => e1[k] * Math.cos(f) + e2[k] * Math.sin(f)); add(s > 0 ? 'lowerarm_l' : 'lowerarm_r', [0, 1, 2].map(k => (A[k] + (B[k] - A[k]) * u + g[k] * r) * (k ? 1 : s)), [0, 1, 2].map(k => (ax[k] * 1.0 + g[k] * 0.32) * (k ? 1 : s)), g.map((v, k) => k ? v : v * s), 0.050 + 0.055 * rn(), 0.5, 0.35 + 0.6 * rn()); }
    for (const [b, p, z0] of [['index_03_l', [0.790, 0.170, 0.150], 0.45], ['middle_03_l', [0.802, 0.150, 0.125], 0.55], ['ring_03_l', [0.795, 0.155, 0.096], 0.65], ['pinky_03_l', [0.772, 0.170, 0.066], 0.75]]) for (let i = 0; i < 9; i++) { const f = i / 9 * 6.2832, x = Math.cos(f), y = Math.sin(f); add(b, [p[0] + x * 0.005, p[1], p[2] + y * 0.005], [0.12 - x * 0.09, -1, 0.10 - y * 0.09], [x, 0.2, y], 0.052 + 0.006 * rn(), 0.0, z0); }
  }
};
export const PELT = KIND;
function build(id) {
  const P = [], D = [], N = [], U = [], A = [], I = []; let s = 21, v = 0; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  KIND[id]((b, p, d, n, L, h, k) => { const r = rn(), j = BN.indexOf(b); for (let i = 0; i < M; i++) for (const e of [-1, 1]) { P.push(...p); D.push(...d); N.push(...n); U.push(i / (M - 1), e, r, 0); A.push(j, L, h, k); } for (let i = 0; i < M - 1; i++) { const a = v + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } v += M * 2; }, rn);
  const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); F('position', P, 3); F('aD', D, 3); F('aN', N, 3); F('aU', U, 4); F('aS', A, 4); g.setIndex(v < 65535 ? I : new THREE.BufferAttribute(new Uint32Array(I), 1)); return g;
}
const GEO = {};
export function createPelt(scene) {
  const u = { uF: { value: BN.map(() => new THREE.Matrix4()) }, uT: { value: 0 }, uK: { value: 0 }, uB: { value: 1 }, uOut: { value: 0 }, uHt: { value: 393 }, uWind: { value: new THREE.Vector3() }, c0: { value: C('#000') }, c1: { value: C('#000') }, c2: { value: C('#000') } };
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.visible = false; m.renderOrder = 12; m.matrixAutoUpdate = false; m.onBeforeRender = r => { const t = r.getRenderTarget(); u.uHt.value = t ? t.height : r.domElement.height; }; scene.add(m);
  let sign = -1, who = null, rig = null, out = -1; const pv = new THREE.Vector3(), nv = new THREE.Vector3();
  return { m, u, set(i) { if (i === sign) return; sign = i; const id = SIGNS[i].g; if (!KIND[id]) { m.geometry = new THREE.BufferGeometry(); return; } m.geometry = GEO[id] || (GEO[id] = build(id)); ['c0', 'c1', 'c2'].forEach((k, j) => u[k].value.set(ELS[SIGNS[i].el].c[j])); },
    // k: how much of it there is (0..1); body: the group of the player; fly: it leaves the body now
    frame(dt, body, k, fly) {
      if (fly && out < 0 && u.uK.value > 0.02) out = 0; if (out >= 0) { out += dt / 0.75; u.uOut.value = cl(out); if (out >= 1) { out = -1; u.uK.value = 0; u.uOut.value = 0; } } else u.uK.value += (k - u.uK.value) * Math.min(1, dt * 3.5);
      m.visible = !!body && body.visible && sign >= 0 && u.uK.value > 0.02; if (!m.visible) { rig = body && rig && who === body ? rig : null; return; }
      if (who !== body || !rig) { who = body; rig = null; body.traverse(o => { if (!rig && o.isSkinnedMesh && o.skeleton.bones.length > 50) { const S = o.skeleton; rig = BN.map(n => { const i = S.bones.findIndex(b => b.name === n); return i < 0 ? null : [S.bones[i], S.boneInverses[i]]; }); } }); if (!rig) { m.visible = false; return; } pv.setFromMatrixPosition(rig[0][0].matrixWorld); }
      if (dt > 0) { nv.setFromMatrixPosition(rig[0][0].matrixWorld); const x = nv.x, y = nv.y, z = nv.z; nv.sub(pv).multiplyScalar(-0.16 / dt); if (nv.length() > 1.5) nv.setLength(1.5); u.uWind.value.lerp(nv, Math.min(1, dt * 10)); pv.set(x, y, z); u.uT.value = (u.uT.value + dt) % 600; }
      m._r = rig; },
    // right before the picture: where the bones are now
    send() { if (m.visible && rig) for (let i = 0; i < BN.length; i++) if (rig[i]) u.uF.value[i].multiplyMatrices(rig[i][0].matrixWorld, rig[i][1]); }
  };
}
