// How the powers of js/power.js look (v130). Seven signs have an animal on the court (js/beast.js): it stands low beside its player, on the side where the ball is not, or off the court,
// and it thins out where the ball flies behind it. The other five keep the figure of their constellation over the far stand (js/elem.js) and do one thing on the court, made of threads of
// light like the animals: the way of the ball while time runs back, under stars that turn the wrong way (Virgo), the ground that tips over (Libra), a bow (Sagittarius), water over the whole half (Aquarius), another one of the player (Gemini; index.html moves it).
import * as THREE from 'three';
import { createBeast } from './beast.js?v=139';
import { ELS } from './signs.js?v=139';
export const FILE = { fish: ['fish', 'fish'], claw: ['claw', 'claw'], roar: ['lion'], dash: ['ram'], butt: ['bull'], leap: ['goat'], sting: ['scorpion'] };
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), to = (a, b, k, dt) => a + (b - a) * Math.min(1, dt * k), hyp = Math.hypot;
const OVER = { transparent: true, depthWrite: false, toneMapped: true, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, END = '\n if (!(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b >= 0.0)) discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const HOLE = `uniform vec4 uBall; float hole(vec3 w) { vec3 b = uBall.xyz - cameraPosition; float L = length(b), a = dot(w, b) / L, r = length(w - b * (a / L)) / max(a, 0.3) * L; return uBall.w * (1.0 - smoothstep(0.30, 0.95, r)) * step(a, L - 0.10); }`;
/* ---- threads: a list of lines, each as broad as uW, turned to the camera. FALL: the water that comes down from the stand to the pool (uA, uB) ---- */
const LVS = `${HOLE} attribute vec3 aT; attribute vec4 aU; uniform float uHt, uW, uT; uniform vec3 uA, uB; varying vec4 vA;
  #ifdef FALL
  vec3 way(float t) { float a = aT.x + t * 5.0 - uT * 2.0, r = aT.y * (0.35 + 0.75 * t); return vec3(mix(uA.x, uB.x, t) + cos(a) * r * (1.0 + 5.0 * t * t * t), uA.y + (uB.y - uA.y) * t * t + sin(a) * r * 0.4, mix(uA.z, uB.z, t) + sin(a) * r); }
  #endif
  void main() {
  #ifdef FALL
    vec4 w = vec4(way(aU.x), 1.0); vec3 d = normalize(way(aU.x + 0.02) - way(aU.x - 0.02));
  #else
    vec4 w = modelMatrix * vec4(position, 1.0); vec3 d = normalize(mat3(modelMatrix) * aT + vec3(1e-6));
  #endif
    vec3 e = normalize(cameraPosition - w.xyz), q = cross(d, e); q /= max(length(q), 0.05); float z = -(viewMatrix * w).z, px = z * 2.0 / (projectionMatrix[1][1] * uHt), wd = uW * (0.6 + 0.8 * aU.z), hw = max(wd, 0.6 * px); w.xyz += q * aU.y * hw; vA = vec4(aU.xyz, aU.w * min(1.0, wd / hw) * (1.0 - 0.95 * hole(w.xyz - cameraPosition))); gl_Position = projectionMatrix * viewMatrix * w; }`;
const LFS = `uniform float uT, uK, uGo, uOut, uRun; uniform vec3 c1, c2; varying vec4 vA; void main() { float t = vA.x, r = vA.z, pu = pow(max(0.0, 1.0 - abs(fract(t * 1.0 - uT * uRun * (0.7 + 0.6 * r) + r * 7.0) - 0.5) * 3.2), 2.0), a = vA.w * (1.0 - smoothstep(uGo - 0.08, uGo + 0.001, t)) * smoothstep(uOut - 0.001, uOut + 0.12, t) * (1.0 - vA.y * vA.y), tip = smoothstep(uGo - 0.16, uGo, t) * step(uGo, 1.0), h = 0.45 + 0.9 * pu + 1.2 * tip;
    vec3 c = mix(mix(c1, c2, smoothstep(0.45, 1.0, h)), vec3(1.0, 0.99, 0.97), smoothstep(1.0, 1.9, h) * 0.8); gl_FragColor = vec4(c * h * 1.7, 0.55) * a * uK;` + END;
// f(t) -> [x, y, z]; k: how bright; n: how many pieces
function strands(L) {
  let nv = 0, ni = 0; for (const l of L) { nv += (l.n + 1) * 2; ni += l.n * 6; } const P = new Float32Array(nv * 3), T = new Float32Array(nv * 3), W = new Float32Array(nv * 4), I = new Uint32Array(ni); let v = 0, k = 0, s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const l of L) { const r = l.r ?? rn(); for (let j = 0; j <= l.n; j++) { const t = j / l.n, p = l.f(t), a = l.f(Math.max(0, t - 0.5 / l.n)), b = l.f(Math.min(1, t + 0.5 / l.n)); for (const e of [-1, 1]) { P.set(p, v * 3); T.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], v * 3); W.set([(l.t0 || 0) + ((l.t1 ?? 1) - (l.t0 || 0)) * t, e, r, (l.k ?? 1) * (l.ends === 0 ? 1 : Math.min(1, 6 * t, 6 * (1 - t) + 0.02))], v * 4); v++; } if (j < l.n) { const o = v - 2; I.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], k); k += 6; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.BufferAttribute(T, 3)); g.setAttribute('aU', new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
/* ---- the poison round somebody's feet ---- */
const DVS = 'varying vec2 vU; void main() { vU = position.xy; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }';
const DFS = `uniform sampler2D uEt; uniform float uT, uK, uGo; uniform vec3 c1, c2; varying vec2 vU; void main() { float r = length(vU), an = atan(vU.y, vU.x), n = texture2D(uEt, vec2(an / 6.2832 * 2.0 + uT * 0.10, r * 0.8 - uT * 0.05)).g, b = exp(-pow((r - 0.52) / 0.16, 2.0)), h = b * (0.25 + 1.5 * pow(max(n - 0.35, 0.0) * 1.7, 2.0)); vec3 c = mix(c1, c2, clamp(h, 0.0, 1.0)) * h * 1.3; gl_FragColor = vec4(c, b * 0.40) * uGo * uK;` + END;
/* ---- water over one half of the court (Aquarius): it comes in from one side with foam at its edge, the lamps lie on it, and whatever falls or steps into it makes rings (uR: x, z, how old, how strong).
   uF: where its edge is (m from the net, and on which side the water is: 1 behind it, -1 before it) ---- */
const WVS = 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const WFS = `uniform sampler2D uEt; uniform float uT, uK; uniform vec2 uF; uniform vec4 uR[6]; uniform vec3 c0, c1, c2; varying vec3 vP;
  float A(vec2 p) { return texture2D(uEt, p * 0.085 + uT * vec2(0.016, 0.011)).g; } float B(vec2 p) { return texture2D(uEt, p * 0.21 + vec2(0.3, 0.7) - uT * vec2(0.022, -0.017)).g; } float H(vec2 p) { return A(p) + 0.45 * B(p); }
  void main() { vec2 p = vP.xz; float z = abs(p.y), a0 = A(p), b0 = B(p), e = (z - uF.x) * uF.y + (a0 - 0.5) * 1.5, sd = 7.9 + (b0 - 0.5) * 1.0 - abs(p.x), nt = z - 0.10 - 0.10 * b0, bk = 16.6 - z, in0 = smoothstep(0.0, 0.10, e) * smoothstep(0.0, 0.5, sd) * smoothstep(0.0, 0.08, nt) * smoothstep(0.0, 1.5, bk); if (in0 < 0.004) discard;
    vec2 g = vec2(H(p + vec2(0.06, 0.0)) - H(p - vec2(0.06, 0.0)), H(p + vec2(0.0, 0.06)) - H(p - vec2(0.0, 0.06))) * 2.6; float rg = 0.0;
    for (int i = 0; i < 6; i++) { vec4 r = uR[i]; if (r.w > 0.0) { vec2 d = p - r.xy; float l = length(d) + 1e-3, q = l - 0.12 - r.z * 1.7, m = r.w * exp(-r.z * 1.9) * exp(-q * q * 7.0); g += d / l * cos(q * 15.0) * m * 0.55; rg += max(0.0, cos(q * 15.0)) * m; } }
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(cameraPosition - vP), R = reflect(-v, n); float f = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0), sp = 0.0; for (int i = 0; i < 4; i++) { vec3 L = normalize(vec3(i < 2 ? 0.75 : -0.75, 0.62, i == 0 || i == 2 ? 0.55 : -0.55)); sp += pow(max(dot(R, L), 0.0), 90.0); }
    float D = sign(R.z) * 18.3 - vP.z, y = D / (abs(R.z) < 1e-3 ? 1e-3 : R.z) * R.y, bd = smoothstep(0.25, 0.45, y) * smoothstep(1.55, 1.25, y), cr = smoothstep(1.6, 2.4, y) * smoothstep(9.0, 5.0, y) * (0.5 + 0.8 * texture2D(uEt, vec2(vP.x * 0.2, y * 0.3)).g), web = pow(max(0.0, 1.0 - abs(a0 - b0) * 6.0), 4.0), foam = smoothstep(0.55, 0.05, e) * (0.45 + 0.9 * b0) + 0.30 * smoothstep(0.22, 0.0, nt), h = 0.09 + 0.11 * web + 0.25 * f + (1.5 * bd + 0.35 * cr) * min(1.0, f * 2.2 + 0.10) + 0.85 * sp + 0.9 * foam + 0.55 * rg; vec3 c = mix(c0 * 0.55, c1, smoothstep(0.08, 0.60, h)); c = mix(c, c2, smoothstep(0.50, 1.20, h)); c = mix(c, vec3(0.94, 0.98, 1.0), smoothstep(0.9, 1.7, h) * 0.8);
    gl_FragColor = vec4(c * h * 1.05, 0.46 + 0.30 * f + 0.25 * min(foam, 1.0)) * in0 * uK;` + END;
/* ---- the ground that tips over: a sheet with lines, light running down to the low side ---- */
const SVS = 'varying vec2 vU; varying float vY; void main() { vU = vec2(position.x, position.z); vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }';
const SFS = `uniform sampler2D uEt; uniform float uT, uK, uS, uR; uniform vec3 c1, c2; varying vec2 vU; varying float vY; float ln(float x, float n) { float g = abs(fract(x * n + 0.5) - 0.5) / max(fwidth(x * n), 1e-4); return 1.0 - min(g * 0.7, 1.0); }
  void main() { float e = min(1.0 - abs(vU.x), min(vU.y, 1.0 - vU.y) * 2.0), ed = 1.0 - smoothstep(0.0, 0.035, e), li = max(ln(vU.x, 5.0), ln(vU.y, 5.0) * 0.9), n = texture2D(uEt, vec2(vU.x * 0.35 - uS * uR * 0.30, vU.y * 2.2)).g, st = pow(smoothstep(0.48, 0.80, n), 2.0) * abs(uS), up = smoothstep(-0.02, 0.60, vY), h = 0.10 + 0.55 * li + 1.1 * ed + 0.75 * st + 0.35 * up; if (vY < -0.02) discard;
    vec3 c = mix(c1, c2, clamp(h, 0.0, 1.0)); gl_FragColor = vec4(c * h * 0.85, 0.10 + 0.32 * clamp(h, 0.0, 1.0)) * uK;` + END;
/* ---- the other one of the player: his own body as dark glass with light on its edges (Gemini) ---- */
const BVS = `${HOLE} #include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n varying vec3 vN, vV, vP; varying float vH; void main() {\n#include <beginnormal_vertex>\n#include <morphnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\n vec4 w = modelMatrix * vec4(transformed, 1.0); vP = position; vN = mat3(modelMatrix) * objectNormal; vV = cameraPosition - w.xyz; vH = hole(-vV); gl_Position = projectionMatrix * viewMatrix * w; }`.replace('; } #include', '; }\n#include');
const BFS = `uniform sampler2D uEt; uniform float uT, uK, uGo; uniform vec3 c0, c1, c2; varying vec3 vN, vV, vP; varying float vH; void main() { vec3 n = normalize(vN + vec3(1e-5)), v = normalize(vV); if (dot(n, v) < 0.0) n = -n; float d = clamp(dot(n, v), 0.0, 1.0), rim = pow(1.0 - d, 2.2), q = texture2D(uEt, vP.xy * 1.6 + vP.z * vec2(0.5, 0.8)).g, s = texture2D(uEt, vec2(vP.x * 5.0 + vP.z * 5.0, vP.y * 0.5 - uT * 0.10)).g; if (q > uGo * 1.3) discard;
    float edge = smoothstep(q + 0.30, q, uGo * 1.3) * step(uGo, 0.98), L = max(dot(n, normalize(vec3(0.25, 0.85, 0.0) + v * 0.3)), 0.0), st = pow(smoothstep(0.40, 0.85, s), 2.0), h = 0.06 + 0.34 * L * L + 0.95 * rim + 0.40 * st * (0.3 + L) + edge * 1.6; vec3 c = mix(c0 * 0.9, c1, smoothstep(0.05, 0.55, h)); c = mix(c, c2, smoothstep(0.50, 1.2, h)); gl_FragColor = vec4(c * h * 1.25, 0.80) * uK * (1.0 - 0.94 * vH);` + END;

export function createGuards(X, W) {
  const S = () => X.S(), pl = i => S().players[i], at = p => ({ x: p.wx ?? p.x, z: p.wz ?? p.z }), scene = X.scene, uT = { value: 0 }, uHt = { value: 393 }, uBall = { value: new THREE.Vector4() }, pool = [[], []], C = () => ({ value: new THREE.Color() });
  const tint = (u, el) => { if (u.el === el) return; u.el = el; ['c0', 'c1', 'c2'].forEach((k, j) => { if (u[k]) u[k].value.set(ELS[el].c[j]); }); };
  // a thing made of threads / a round place: made when it is wanted for the first time
  const made = [], keep = m => { m.frustumCulled = false; m.visible = false; m.onBeforeRender = r => { const t = r.getRenderTarget(); uHt.value = t ? t.height : r.domElement.height; }; made.push(m); return m; };
  const lines = (g, w, run = 0.5, fall) => { const u = { uT, uHt, uBall, uW: { value: w }, uK: { value: 0 }, uGo: { value: 1.2 }, uOut: { value: -0.2 }, uRun: { value: run }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, c1: C(), c2: C() }, m = keep(new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: LVS, fragmentShader: LFS, defines: fall ? { FALL: 1 } : {} }, OVER)))); m.u = u; m.renderOrder = 24; return m; };
  const flat = (g, u, vs, fs, order) => { const m = keep(new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: vs, fragmentShader: fs, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, OVER)))); m.u = u; m.renderOrder = order; scene.add(m); return m; };      // (something that lies on the ground)
  const parts = [{}, {}], part = (i, n) => parts[i][n] || (parts[i][n] = NEW[n]());

  const G0 = {};

  /* ---- animals ---- */
  const CHAIN = [['head', -0.12, 0.6], ['b1', 0.10, 0], ['b2', 0.18, -0.7], ['b3', 0.24, -1.4], ['t1', 0.30, -2.1], ['t2', 0.30, -2.9], ['t3', 0.26, -3.7]];
  // the two fish: beside him while they carry him, round him when he is there, and on their way when the ball is gone
  function fish(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), r = q.r, out = q.ph === 'out'; if (!v.on) { const h = r ? Math.atan2(r.x - p.x, r.z - p.z) : p.s < 0 ? 0 : Math.PI; Object.assign(v, { on: 1, h, w: 0, a: 0, sp: 6, go: 0, T: q.t, px: P.x, pz: P.z, f: q.A.map((_, j) => ({ ph: j * 2.2, x: P.x, y: 0.5, z: P.z, yaw: h, pi: 0, ro: 0 })) }); }
    v.go = Math.min(1, v.go + dt / 0.30); v.T += dt; const mx = P.x - v.px, mz = P.z - v.pz, sp = dt > 0 ? Math.min(16, hyp(mx, mz) / dt) : 0; v.px = P.x; v.pz = P.z; v.sp = to(v.sp, sp, 9, dt); if (sp > 2.5) v.h += wrap(Math.atan2(mx, mz) - v.h) * Math.min(1, dt * 12); const run = r && r.a < r.T && r.d > 0.7 && !q.hit ? 1 : 0; v.w = to(v.w, run ? 0 : 1, 6, dt); if (r) v.sd = r.sd * X.rightSign(p);
    const fw = p.s < 0 ? 0 : Math.PI, sd = v.sd || 1;
    v.f.forEach((f, j) => {
      const A = q.A[j], k = j ? 1 : -1, c = Math.cos(v.h), n = Math.sin(v.h); let x, y, z, yaw, pi = 0, ro = 0;
      if (out || q.hit) { if (!f.o) { const e = f.x > P.x ? 1 : -1; f.o = { yaw: f.yaw, v: 4.0, e, to: e * Math.PI / 2 - e * Math.cos(fw) * 0.45 }; } f.o.v = Math.max(2.6, f.o.v - dt * 2); f.o.yaw += wrap(f.o.to - f.o.yaw) * Math.min(1, dt * 5); f.pi = to(f.pi, -0.30, 3, dt);      // (off to the sides: never up in front of the camera)
        x = f.x + Math.sin(f.o.yaw) * f.o.v * Math.cos(f.pi) * dt; z = f.z + Math.cos(f.o.yaw) * f.o.v * Math.cos(f.pi) * dt; y = f.y - Math.sin(f.pi) * f.o.v * dt; f.yaw = f.o.yaw; f.ro = to(f.ro, -k * 0.3, 4, dt); }
      else {
        const L = k * (0.78 + 0.07 * Math.sin(v.T * 5 + j * 2)), F = 0.30 + 0.16 * Math.sin(v.T * 3.3 + j * 2.4), x1 = P.x + c * L + n * F, z1 = P.z - n * L + c * F, y1 = 0.56 + 0.10 * Math.sin(v.T * 4.4 + j * 1.8), o = (Math.cos(v.h) * k > 0 ? 1 : -1) === sd, x2 = P.x + sd * (o ? 0.42 : -1.12) + 0.05 * Math.sin(v.T * 2.6 + j), z2 = P.z + p.s * (o ? 1.02 : -0.10) + 0.10 * Math.sin(v.T * 2.1 + j * 2), y2 = (o ? 0.34 : 0.50) + 0.07 * Math.sin(v.T * 3.1 + j * 2.6);      // (he waits for the ball: one lies behind his feet, one on the side where the racket is not)
        const w = sm(v.w); x = lerp(x1, x2, w); z = lerp(z1, z2, w); y = lerp(y1, y2, w); yaw = v.h + k * 0.06 * Math.sin(v.T * 6 + j) + wrap(fw + (o ? sd : -sd) * Math.sign(Math.cos(fw)) * (o ? 0.75 : 0.10) - v.h) * w; ro = -k * 0.30 * (1 - w); pi = 0.10 * Math.cos(v.T * 4.4 + j * 1.8); f.yaw += wrap(yaw - f.yaw) * Math.min(1, dt * 14); f.pi = to(f.pi, pi, 8, dt); f.ro = to(f.ro, ro, 8, dt);
      }
      f.x = x; f.y = y; f.z = z; const sw = out || q.hit ? 6 : lerp(v.sp, 4.5, v.w); f.ph += dt * (5 + 1.15 * sw); const am = 0.75 + 0.035 * sw;
      A.turns(t => { for (const [b, a, o] of CHAIN) t(b, 0, a * am * Math.sin(f.ph + o)); const s1 = Math.sin(f.ph * 0.5 + 1); t('finL', 0.10 * s1, 0, -0.18 - 0.22 * s1); t('finR', 0.10 * s1, 0, 0.18 + 0.22 * s1); t('tipL', 0.2 * s1, 0, -0.3 * Math.sin(f.ph * 0.5)); t('tipR', 0.2 * s1, 0, 0.3 * Math.sin(f.ph * 0.5)); t('dor', 0, 0, 0.12 * Math.sin(f.ph - 1)); t('dot', 0, 0.22 * Math.sin(f.ph - 1.6), 0.16 * Math.sin(f.ph - 1.8)); }, dt);
      A.place(f.x, f.y, f.z, f.yaw, f.pi, f.ro, 0.80); A.u.uWind.value.set(0, 0, -0.03 * sw); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, run ? 0.55 : 0.2, 6, dt);
    });
  }
  // the two claws: open at his shoulders, then at the ball from both sides, then off
  function claw(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), b = X.ball(), h = b.hold && b.hold.i === q.i ? b.hold : null, B = X.ballAt(), f = -p.s, done = q.hit || q.ph === 'out'; if (!v.on) Object.assign(v, { on: 1, go: 0, g: 0, op: 0.62, t: 0, r: 0, c: q.A.map(() => ({})) });
    v.go = Math.min(1, v.go + dt / 0.26); v.t += dt; v.g = done ? v.g : to(v.g, h ? 1 : 0, h ? 24 : 8, dt); if (done) v.r = Math.min(1, v.r + dt / 0.5); const shut = h ? cl(1 - (h.t - 0.02) / 0.07) : 1; v.op = done ? to(v.op, 0.7, 18, dt) : h ? 0.115 + 0.50 * shut + 0.014 * Math.sin(v.t * 55) : to(v.op, 0.70 + 0.10 * Math.sin(v.t * 7), 10, dt);
    if (!done || !v.B) v.B = [B.x, B.y, B.z];
    q.A.forEach((A, j) => {
      const k = j ? 1 : -1, c = v.c[j], K = 1.06, sd = h ? h.sd * X.rightSign(p) : v.sd || 1; v.sd = sd; const o = k === Math.sign(sd) ? 1 : 0;      // (o: the one on the outer side; the other comes over his shoulder)
      const hx = P.x + k * 1.22, hy = 1.02 + 0.06 * Math.sin(v.t * 5 + j * 2), hz = P.z - f * 0.35, aim = (x, y, z) => { const dx = v.B[0] - x, dy = v.B[1] - y, dz = v.B[2] - z; return [Math.atan2(dx, dz), -Math.atan2(dy, hyp(dx, dz))]; };
      const fy = f > 0 ? 0 : Math.PI, near = cl(1 - (hyp(v.B[0] - P.x, v.B[2] - P.z) - 2.5) / 5), yw = fy - k * f * (0.10 + 0.30 * near), pi = -1.02 + 0.55 * near + 0.05 * Math.sin(v.t * 3 + j);      // waiting: raised at his sides, open, the way a crab threatens; they come down as the ball comes near
      const ex = k * (o ? 0.90 : 0.55), ey = o ? 0.10 : 0.72, ez = f * (o ? -0.25 : 0.42), m = hyp(ex, ey, ez), D = 1.13 * K, gx = v.B[0] + ex / m * D, gy = v.B[1] + ey / m * D, gz = v.B[2] + ez / m * D, [y2, p2] = aim(gx, gy, gz);      // at the ball: its two points meet there
      const w = sm(v.g), bk = sm(v.r) * 0.75; let x = lerp(hx, gx, w), y = lerp(hy, gy, w), z = lerp(hz, gz, w); const yaw = yw + wrap(y2 - yw) * w, pit = lerp(pi, p2, w); x -= Math.sin(yaw) * Math.cos(pit) * bk; z -= Math.cos(yaw) * Math.cos(pit) * bk; y += Math.sin(pit) * bk + 0.5 * bk; c.ro = to(c.ro || 0, w > 0.5 ? k * (o ? 0.25 : -0.2) : k * 1.45, 9, dt);
      A.turns(t => { t('fing', -v.op, 0); t('wrist', 0.10 * Math.sin(v.t * 4 + j), k * 0.12); t('arm', -0.30 - 0.05 * Math.sin(v.t * 3 + j), k * 0.55); }, dt); A.place(x, y, z, yaw, pit, c.ro, K, k); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, h ? 0.75 : 0.25, 12, dt);
    });
    v.see = h || v.g > 0.05 ? 0 : 1;
    // where he aims: light runs over the ground to that side, for both to see
    const L = part(q.i, 'aim'), le = h && q.lean != null ? 1 : 0; v.lk = to(v.lk || 0, le, le ? 14 : 9, dt); if (le) { v.lx = v.lx == null ? q.lean : to(v.lx, q.lean, 16, dt); v.lt = (v.lt || 0) + dt; } L.visible = v.lk > 0.02 && v.lx != null; if (L.visible) { tint(L.u, q.el); const x1 = v.lx * 3.4, z1 = f * 9.2, dx = x1 - P.x, dz = z1 - P.z; L.position.set(P.x + dx * 0.04, 0.03, P.z + dz * 0.04); L.rotation.set(0, Math.atan2(dx, dz), 0); L.scale.set(1, 1, hyp(dx, dz)); L.u.uGo.value = 1.15 * sm((v.lt || 0) / 0.20); L.u.uK.value = 0.9 * v.lk; }
  }
  // which side of him the ball does not come to
  const away = p => { const b = X.ball(), c = X.contact(p), x = c ? c.x : b.x; return x >= at(p).x ? -1 : 1; };
  // the lion: off the court, on the side where the ball is not, further up: from there it roars across at the other one and nobody has it in front of him (v130: on the court it was in the way)
  function lion(q, dt) {
    const p = pl(q.i), v = q.v, A = q.A[0], b = X.ball(), f = -p.s, fy = f > 0 ? 0 : Math.PI; if (!v.on) { const P = at(p), sd = P.x > 0.8 ? -1 : P.x < -0.8 ? 1 : away(p); Object.assign(v, { on: 1, go: 0, sd, x: sd * 7.15, z: p.s * 6.6 }); A.ST.act.length = 0; A.G.scale.set(1, 1, 1); }
    v.go = Math.min(1, v.go + dt / (q.hit ? 0.16 : 0.42)); if (q.hit && !v.ro) { v.ro = 1; A.play('roar', { at: 0.42, rate: 1.25, fin: 0.10, out: 0.3 }); }
    const o = pl(1 - q.i); A.step(dt, { x: v.x, y: 0, z: v.z, yaw: fy - v.sd * f * 0.62, sp: 0, look: q.hit ? [o.x, 1.4, o.z] : [b.x, b.y, b.z], lk: q.hit ? 0.35 : 0.8 }); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, q.hit ? 0.9 : 0.35, 10, dt);
  }
  // the ram: gallops beside him, on the side where the racket is not; as soon as he is there its light goes over into him and it is out of the way (v131: it used to stand beside him until he struck)
  function ram(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), A = q.A[0], b = X.ball(), f = -p.s, fy = f > 0 ? 0 : Math.PI, r = q.r; if (!v.on) { const sd = r ? -r.sd * X.rightSign(p) : away(p); Object.assign(v, { on: 1, go: 0, sd, h: fy, x: P.x + sd * 1.15, z: P.z - f * 0.9, px: P.x, pz: P.z, sp: 5, w: 0 }); A.ST.act.length = 0; A.ST.r = A.ST.w = 1; A.G.scale.set(0.84, 0.84, 0.84); }
    v.go = Math.min(1, v.go + dt / 0.24); const run = r && r.a < r.T && !q.hit, gone = q.ph === 'out', x0 = v.x, z0 = v.z; if (r && !v.to && (q.hit || r.at - S().time < 0.32)) { v.to = 1; A.play('toss', { at: 0.02, rate: 1, fin: 0.10, out: 0.25 }); }
    if (q.hit) { v.o = Math.max(1.5, (v.o ?? 4.2) - dt * 4); v.x += v.sd * v.o * 0.35 * dt; v.z += f * v.o * dt; } else { const k = Math.min(1, dt * 9); v.x += (P.x + v.sd * 1.20 - v.x) * k; v.z += (P.z - f * 0.35 - v.z) * k; }
    const vx = v.x - x0, vz = v.z - z0, sp = dt > 0 ? hyp(vx, vz) / dt : 0; v.sp = to(v.sp, Math.min(sp, 9), 9, dt); const h0 = v.h, want = v.sp > 2.2 && (run || gone) ? Math.atan2(vx, vz) : fy + v.sd * f * -0.10; v.h += wrap(want - v.h) * Math.min(1, dt * 9); A.step(dt, { x: v.x, y: 0, z: v.z, yaw: v.h, sp: v.sp, turn: dt > 0 ? wrap(v.h - h0) / dt : 0, look: run ? null : [b.x, b.y, b.z], lk: 0.5 }); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, run || q.hit ? 0.7 : 0.35, 10, dt); if (q.hit || gone || r && r.a > r.T - 0.16) v.lv = (v.lv || 0) + dt; if (v.lv) { A.u.uOff.value = cl(v.lv / 0.30); A.u.uK.value = 1 - sm(v.lv / 0.24); if (v.lv > 0.24) A.G.visible = false; }
  }
  // the bull: beside him, head low; the faster the ball the hotter it is; its horns go up with his racket
  function bull(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), A = q.A[0], b = X.ball(), f = -p.s, fy = f > 0 ? 0 : Math.PI; if (!v.on) { const sd = away(p); Object.assign(v, { on: 1, go: 0, sd, x: P.x + sd * 1.45, z: P.z - f * 0.55, sp: 0, hot: cl(((b.v0 || 20) * 3.6 - 62) / 75) }); A.ST.act.length = 0; A.G.scale.set(0.94, 0.94, 0.94); }
    v.go = Math.min(1, v.go + dt / 0.36); if (!v.to && (q.hit || (p.sw && !p.sw.hit && p.sw.tc - p.sw.t < 0.3))) { v.to = 1; A.play('toss', { at: q.hit ? 0.24 : 0.04, rate: 1.05, fin: 0.08, out: 0.3 }); }
    const x0 = v.x, z0 = v.z; if (!q.hit) { v.x = to(v.x, P.x + v.sd * 1.45, 5, dt); v.z = to(v.z, P.z - f * 0.55, 5, dt); } v.sp = to(v.sp, dt > 0 ? Math.min(6, hyp(v.x - x0, v.z - z0) / dt) : 0, 8, dt); A.step(dt, { x: v.x, y: 0, z: v.z, yaw: fy - v.sd * f * 0.12, sp: v.sp, look: q.hit ? null : [b.x, b.y, b.z], lk: 0.6 }); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, q.hit ? 0.5 + 0.6 * v.hot : 0.25 + 0.4 * v.hot, 10, dt);
  }
  // the sea-goat: up out of the ground where the ball lands, its horns throw the ball up, over in an arc and gone
  function goat(q, dt) {
    const p = pl(q.i), v = q.v, A = q.A[0], r = q.r; if (!v.on) { Object.assign(v, { on: 1, ph: 0, go: 0, x: r ? r.tx : p.x, z: r ? r.tz : p.z }); const P = at(p), e = P.x >= v.x ? -1 : 1; v.h = Math.atan2(e * 1.0, -p.s * -0.45); }
    if (!r) { A.G.visible = false; return; } const t = q.t - (r.up && !v.up ? (v.up = q.t) : v.up ?? r.tt), T = 0.24, u = t / T; if (r.up && v.u0 == null) v.u0 = 1; A.G.visible = !!A.ready && t > -0.30;
    // where its middle is: straight up until the ball is on its horns, then along an arc
    const k = Math.max(0, t), up = t < 0 ? lerp(-1.9, -0.05, sm((t + 0.30) / 0.30)) : -0.05 + 4.6 * k - 6.2 * k * k, go = t < 0 ? 0 : 1.9 * k, sx = Math.sin(v.h), sz = Math.cos(v.h), pit = t < 0 ? -1.05 : -1.05 + cl(k / 0.75) * 2.05; v.ph += dt * 9; void u; void T;
    A.turns(R => { const w = Math.sin(v.ph), c = 0.05 + 0.10 * cl(k / 0.4); R('neck', t < 0 ? 0.42 : lerp(0.42, -0.45, sm(k / 0.12)) + 0.3 * sm((k - 0.2) / 0.4), 0); R('head', t < 0 ? 0.35 : lerp(0.35, -0.35, sm(k / 0.12)), 0); R('b1', c, 0.05 * w); R('b2', c, 0.10 * Math.sin(v.ph - 0.7)); R('b3', c, 0.13 * Math.sin(v.ph - 1.3)); R('b4', c, 0.16 * Math.sin(v.ph - 1.9)); R('b5', c, 0.18 * Math.sin(v.ph - 2.5)); R('fluke', 0.2, 0.2 * Math.sin(v.ph - 3)); R('armL', -0.5, 0, 0.1); R('foreL', 1.2, 0); R('handL', 0.7, 0); R('armR', -0.9, 0, -0.1); R('foreR', 1.4, 0); R('handR', 0.8, 0); R('finL', 0, 0, -0.3); R('finR', 0, 0, 0.3); }, dt);
    A.place(v.x + sx * go, up, v.z + sz * go, v.h, pit, 0, 1.05); v.go = 1; A.u.uGo.value = sm((t + 0.32) / 0.26); A.u.uFrom.value.set(-v.x, 0.1, v.z); A.u.uOff.value = cl((t - 0.42) / 0.7); A.u.uHot.value = to(A.u.uHot.value, t > -0.05 ? 0.8 : 0.35, 12, dt); v.see = cl(Math.abs(t) / 0.12 - 0.4); v.gone = t > 1.15; if (v.gone) A.G.visible = false;
  }
  // the scorpion: beside him, low, the tail over it; it strikes when he does
  function scorpion(q, dt) {
    const p = pl(q.i), v = q.v, P = at(p), A = q.A[0], f = -p.s, fy = f > 0 ? 0 : Math.PI; if (!v.on) { const sd = away(p); Object.assign(v, { on: 1, go: 0, sd, x: P.x + sd * 1.45, z: P.z - f * 0.30, t: 0, st: 0, w: 0 }); } v.go = Math.min(1, v.go + dt / 0.36); v.t += dt; const x0 = v.x, z0 = v.z; if (!q.hit) { v.x = to(v.x, P.x + v.sd * 1.45, 6, dt); v.z = to(v.z, P.z - f * 0.30, 6, dt); } const sp = dt > 0 ? Math.min(6, hyp(v.x - x0, v.z - z0) / dt) : 0; v.w += dt * (2 + 5 * sp); v.mv = to(v.mv || 0, cl(sp / 1.2), 8, dt); if (q.hit) v.st += dt;
    const s = v.st, wind = q.hit ? 0 : 1, hit = q.hit ? sm(s / 0.09) * (1 - sm((s - 0.20) / 0.35)) : 0, idle = 0.05 * Math.sin(v.t * 2.2), arm = q.hit ? 0.5 : 0;
    A.turns(R => { R('t1', 0.05 * wind + idle + 0.42 * hit, 0.05 * Math.sin(v.t * 1.3)); R('t2', -0.04 + idle + 0.30 * hit, 0); R('t3', -0.05 + idle + 0.20 * hit, 0); R('t4', 0.05 - 0.25 * hit, 0); R('t5', 0.05 - 0.55 * hit, 0); R('t6', 0.15 * Math.sin(v.t * 3) - 0.75 * hit, 0); for (const [n, k] of [['L', 1], ['R', -1]]) { R('arm' + n, -0.10 - 0.12 * arm, k * (0.10 + 0.08 * Math.sin(v.t * 1.7 + k))); R('fore' + n, -0.10 + 0.05 * Math.sin(v.t * 2.3 + k), 0); R('hand' + n, -0.10, k * 0.10); R('fing' + n, 0, k * (0.25 + 0.20 * Math.max(0, Math.sin(v.t * 6 + k)))); R('jaw' + n, 0, k * 0.2 * Math.sin(v.t * 9)); for (let j = 1; j < 5; j++) { const a = Math.sin(v.w * 3 + j * Math.PI * 0.5 + (k > 0 ? 0 : Math.PI)); R('l' + j + n, 0, 0.22 * v.mv * a, k * 0.14 * v.mv * Math.max(0, Math.cos(v.w * 3 + j * Math.PI * 0.5 + (k > 0 ? 0 : Math.PI)))); } } }, dt);
    A.place(v.x, 0.02, v.z, fy - v.sd * f * 0.16, 0, 0, 1.12); A.u.uWind.value.set(0, 0, 0); A.u.uGo.value = sm(v.go); A.u.uHot.value = to(A.u.uHot.value, q.hit ? 1.0 : 0.3, 14, dt);
    // the poison flies: from the point of its tail to the other one's feet
    const L = part(q.i, 'bolt'), o = at(pl(1 - q.i)); if (q.hit && s < 0.62) { if (!v.tip) { const w = A.bone('t6'); v.tip = [v.x + (w.x - A.G.position.x) * 1.1, 1.25, v.z + f * 0.75]; } const [x, y, z] = v.tip, dx = o.x - x, dz = o.z - z, d = hyp(dx, dz); tint(L.u, q.el); L.visible = true; L.position.set(x, y, z); L.rotation.set(Math.atan2(y - 0.25, d), Math.atan2(dx, dz), 0, 'YXZ'); L.scale.set(1, 2.4, hyp(d, y - 0.25)); L.u.uK.value = 1; L.u.uGo.value = s / 0.26 * 1.1; L.u.uOut.value = (s - 0.12) / 0.45 * 1.15 - 0.12; } else L.visible = false;
  }
  const DRAW = { fish, claw, roar: lion, dash: ram, butt: bull, leap: goat, sting: scorpion };

  /* ---- the rest: one thing on the court ---- */
  // Virgo: the way the ball has come, drawn in the air; the ball runs back along it. Then it stays faintly: that is how it will come again. Over the far stand the stars draw their circles backwards
  const wayGeo = P => { const n = P.length - 1, at = t => { const f = cl(t) * n, i = Math.min(n - 1, Math.floor(f)), a = P[Math.max(0, i)], b = P[Math.max(0, i) + 1] || a, k = f - i; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }, L = [{ n: 90, k: 1, r: 0.2, ends: 0, f: at }];
    for (let j = 0; j < 4; j++) L.push({ n: 90, k: 0.55, f: t => { const p = at(t), a = j * 1.571 + t * n * 0.045; return [p[0] + Math.cos(a) * 0.11, p[1] + Math.sin(a) * 0.11, p[2]]; } });
    for (let i = 14; i < n; i += 14) { const t = i / n, c = at(t); for (let j = 0; j < 2; j++) L.push({ n: 14, k: 0.8, t0: t, t1: t + 1e-3, ends: 0, r: 0.5, f: u => { const a = u * 3.1416 + j * 3.1416, r = 0.23; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]]; } }); }      // (rings at equal times, like the marks of a clock)
    return strands(L); };
  const skyGeo = () => { let s = 11; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; for (let j = 0; j < 120; j++) { const r = 0.50 + 1.9 * Math.pow(rn(), 0.9), a = rn() * 6.283, w = 0.35 + 0.75 * rn(); L.push({ n: 26, k: 0.35 + 0.65 * rn(), f: t => [Math.cos(a + w * t) * r, Math.sin(a + w * t) * r, 0] }); } return strands(L); };
  function back(q, dt) {
    const i = q.i, v = q.v, o = parts[i], on = q.k === 'back' && q.ph !== 'off'; if (!on) { if (o.way) o.way.visible = false; if (o.sky) o.sky.visible = false; return; }
    const M = part(i, 'way'), K = part(i, 'sky'), h = q.way && q.rw ? q.way : null; tint(M.u, q.el); tint(K.u, q.el);
    if (h && v.way !== h) { v.way = h; M.geometry.dispose(); M.geometry = wayGeo(h.P); v.n = h.P.length / 120; v.f = 0; } if (h && X.ball().hold !== h) v.f += dt; const run = h && X.ball().hold === h, end = q.hit || q.ph === 'out'; v.e = to(v.e || 0, end ? 1 : 0, 8, dt);
    M.visible = !!h && v.way === h; if (M.visible) { M.u.uGo.value = run ? Math.max(0.02, 1 - (h.u || 0)) : 1.2; M.u.uOut.value = run ? -0.2 : cl(v.f / Math.max(0.1, v.n)) * 1.12 - 0.12; M.u.uK.value = (run ? 1.3 : 0.42) * (1 - v.e); }
    const g = X.fig && X.fig(); v.a = (v.a || 0) + dt * (run ? 5.5 : 0.16); K.visible = !!g; if (g) { const s = g.h * 0.80, f = Math.sign(g.z) || 1; K.position.set(0, g.y + 0.5 * g.h, g.z + 1.5 * f); K.scale.set(s, s, 1); K.rotation.z = v.a * f; K.u.uGo.value = 0.10 + 1.1 * sm(q.t / 0.45); K.u.uK.value = (run ? 1.5 : 0.75) * sm(q.t / 0.2) * (q.ph === 'out' ? 1 - sm(q.t / 0.8) : 1); }
  }
  // Libra: a sheet of light over that half of the court, like the pan of a balance: it tips to the side the ball slides to
  const HL = X.HL, CW = 5.485;
  function tilt(q, dt) {
    const i = q.i, on = q.ph !== 'off' && q.k === 'tilt', v = q.v; if (!on && !parts[i].tilt) return; const M = part(i, 'tilt'); if (!on) { M.visible = false; return; }
    const f = -pl(i).s, l = q.tl; v.a = to(v.a || 0, l ? -l.s * 0.085 : 0.022 * Math.sin(q.t * 3.6), l ? 7 : 5, dt); tint(M.u, q.el); M.visible = true; M.position.set(0, 0.03 + CW * Math.abs(Math.sin(v.a)), 0.5 * f); M.rotation.set(0, 0, v.a); M.scale.set(CW, 1, (HL - 0.5) * f); M.u.uS.value = l ? l.s : 0; M.u.uR.value += dt * (l ? 1.5 : 0.1); M.u.uK.value = (l ? 1 : 0.55) * sm(q.t / 0.35) * (q.ph === 'out' ? 1 - sm(q.t / 0.6) : 1);
  }
  // Sagittarius: a bow beside him, its string drawn; the first arrow goes with the ball, the second one waits at his shoulder
  const bowGeo = () => { const L = []; for (const s of [-1, 1]) for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283, w = j === 0 ? 0 : 0.026; L.push({ n: 22, t0: 0, t1: 0.8, k: j ? 0.75 : 1, f: t => { const y = 0.92 * t, th = 1 - 0.75 * t; return [Math.cos(a) * w * th, s * y, 0.30 - 0.52 * t * t + 0.20 * Math.pow(t, 7) + Math.sin(a) * w * th]; } }); } return strands(L); }, strGeo = () => strands([-1, 1].map(s => ({ n: 6, k: 0.9, ends: 0, f: t => [0, s * 0.92 * (1 - t), -0.02 - t] }))), arrGeo = () => { const L = []; for (let j = 0; j < 5; j++) { const a = j / 5 * 6.283, w = 0.011; L.push({ n: 16, k: 1, ends: 0, f: t => [Math.cos(a) * w, Math.sin(a) * w, -0.5 + 1.0 * t] }); } for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283; L.push({ n: 6, k: 1, t0: 0.9, t1: 1, ends: 0, f: t => [Math.cos(a) * 0.045 * (1 - t), Math.sin(a) * 0.045 * (1 - t), 0.46 + 0.17 * t] }); } for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) { const a = k / 3 * 6.283 + 0.5; L.push({ n: 5, k: 0.7, t0: 0, t1: 0.2, f: t => { const r = 0.012 + 0.055 * t; return [Math.cos(a) * r, Math.sin(a) * r, -0.32 - j * 0.032 - 0.06 * t]; } }); } return strands(L); };
  function bow(q, dt) {
    const i = q.i, v = q.v, p = pl(i), on = q.k === 'bow' && (q.ph !== 'off' || q.arrow || v.fly); if (!on) { if (parts[i].bow) parts[i].bow.G.visible = false; return; }
    const o = part(i, 'bow'), P = at(p), f = -p.s;
    for (const m of [o.b, o.s, ...o.a]) tint(m.u, q.el); if (!v.on) Object.assign(v, { on: 1, sd: away(p), x: P.x, z: P.z, dr: 0 }); v.x = to(v.x, P.x, 14, dt); v.z = to(v.z, P.z, 14, dt); v.dr = q.hit ? to(v.dr, 0.02, 40, dt) : to(v.dr, 0.42, 3.2, dt);
    const g = q.ph === 'on' ? sm(q.t / 0.3) * (q.hit ? 1 - 0.0 * q.th : 1) : q.ph === 'out' ? 1 - sm(q.t / 0.5) : 0, bx = v.x + v.sd * 1.35, by = 1.25, bz = v.z + f * 0.10, UP = 0.66, yaw = (f > 0 ? 0 : Math.PI) - v.sd * f * 0.16, ro = Math.PI / 2 - v.sd * f * 0.42;
    o.G.visible = g > 0; o.G.position.set(bx, by, bz); o.G.rotation.set(-UP, yaw, ro, 'YXZ'); o.b.u.uK.value = 0.95 * g; o.s.u.uK.value = 0.8 * g; o.b.u.uGo.value = q.ph === 'on' && !q.hit ? 0.1 + 1.1 * sm(q.t / 0.32) : 1.2; o.s.scale.z = Math.max(0.02, v.dr); o.b.scale.z = 1 + 0.35 * v.dr;
    // the arrows
    const d = [Math.sin(yaw) * Math.cos(UP), Math.sin(UP), Math.cos(yaw) * Math.cos(UP)], put = (m, x, y, z, k) => { m.visible = k > 0.01; m.position.set(x, y, z); m.rotation.set(-UP, yaw, 0, 'YXZ'); m.u.uK.value = k; };
    { const s = 0.5 - v.dr, T = q.hit ? q.th : 0, fl = q.hit ? 26 * T : 0; if (q.ph === 'on' && T < 0.45) put(o.a[0], bx + d[0] * (s + fl), by + d[1] * (s + fl), bz + d[2] * (s + fl), g * (1 - sm(T / 0.42))); else o.a[0].visible = false; }
    { v.a2 = to(v.a2 || 0, q.arrow || (q.ph === 'on' && !q.hit) ? 1 : 0, 8, dt); if (v.fly) { v.f2 = (v.f2 || 0) + dt; if (v.f2 > 0.45) { v.fly = 0; v.f2 = 0; v.a2 = 0; } } const w = q.arrow ? 1 : 0, T = v.fly ? v.f2 : 0, ax = v.x + v.sd * (0.60 + 0.35 * (1 - w)), ay = 1.55 + 0.03 * Math.sin(uT.value * 3), az = v.z + f * 0.15, fl = 26 * T; put(o.a[1], ax + d[0] * fl, ay + d[1] * fl, az + d[2] * fl, (v.fly ? 1 - sm(T / 0.42) : v.a2 * (w ? 0.95 : 0.45)) * (S().phase === 'inPlay' || v.fly ? 1 : 0)); }
  }
  // Aquarius: water comes down over the far stand, runs over that whole half and drains off again when its time is over
  const RING = [];      // what has made rings: { x, z, t, a }
  G0.drop = (x, z, a) => { RING.push({ x, z, t: 0, a }); if (RING.length > 6) RING.shift(); };
  function pour(q, dt) {
    const i = q.i, w = q.pud, o = parts[i]; if (!w) { if (o.pool) o.pool.visible = o.fall.visible = false; return; } const D = part(i, 'pool'), F = part(i, 'fall');
    tint(D.u, q.el); tint(F.u, q.el); const own = i === S().local, t = w.t, g = own && X.fig && X.fig(), u = D.u; F.visible = !!g && t < 1.9; if (F.visible) { F.u.uA.value.set(0.075 * g.h * Math.sign(g.z), g.y + 0.85 * g.h, g.z); F.u.uB.value.set(0, 0.05, w.s * (HL + 1.4)); F.u.uGo.value = t / 0.30 * 1.1; F.u.uOut.value = (t - 1.0) / 0.8 * 1.2 - 0.12; F.u.uK.value = 0.95; F.u.uW.value = 0.075; }
    // over there it runs from his back line to the net; on the side of the one who looks it comes from the net towards him
    const T = own ? 0.75 : 0.65, k = cl((t - (own ? 0.14 : 0)) / T), e = 1 - (1 - k) * (1 - k); u.uF.value.set(own ? lerp(16.5, -1.2, e) : lerp(-0.5, 18, e), own ? 1 : -1); D.visible = k > 0; D.position.y = 0.034; D.scale.set(1, 1, w.s); u.uK.value = 1 - sm((w.off || 0) / 1.1); u.uR.value.forEach((v, j) => { const r = RING[j]; if (r) v.set(-r.x, r.z, r.t, r.a); else v.w = 0; }); for (const r of RING) r.t += dt; while (RING.length && RING[0].t > 2) RING.shift();
  }
  // Scorpio: the poison round the feet of whoever has it
  function venom(i, dt) { const p = pl(i), q = W.s[1 - i], on = p.psn != null && S().phase === 'inPlay' && !X.replaying(), v = parts[i]; if (!on && !v.ven) return; const D = part(i, 'ven'); D.k = to(D.k || 0, on ? 1 : 0, 5, dt); D.visible = D.k > 0.02; if (!D.visible) return; const P = at(p); tint(D.u, q.el); D.position.set(P.x, 0.022, P.z); D.scale.setScalar(0.85); D.u.uK.value = D.k; D.u.uGo.value = p.ill < 3 ? 0.42 + 0.14 * p.ill : 0.55 + 0.45 * cl((S().time - (p.psn ?? 0)) / 4); }

  // everything besides the animals themselves. What an ability needs is made when it is chosen (NEED; with a ! what the other one gets to see), so that it goes to the graphics chip
  // while the screen is dark before the match, and not in the middle of the rally in which it is used for the first time
  const NEW = {
    aim: () => { const m = lines(strands(Array.from({ length: 7 }, (_, j) => ({ n: 40, k: j ? 0.7 : 1, r: j / 7, f: t => [(j - 3) * (0.05 + 0.13 * t) + 0.05 * Math.sin(t * 14 + j * 2), 0, t] }))), 0.040, 1.6); scene.add(m); return m; },
    bolt: () => { const m = lines(strands(Array.from({ length: 9 }, (_, j) => ({ n: 26, r: j / 9, f: t => [0.10 * Math.sin(t * 11 + j * 2.1) * Math.sin(Math.PI * t), 0.55 * Math.sin(Math.PI * t) + 0.08 * Math.cos(t * 9 + j * 1.7), t] }))), 0.020, 1.5); scene.add(m); return m; },
    way: () => { const m = lines(new THREE.BufferGeometry(), 0.030, -2.2); scene.add(m); return m; },
    sky: () => { const m = lines(skyGeo(), 0.085, 0.3); scene.add(m); return m; },
    tilt: () => { const u = { uT, uEt: X.tex, uK: { value: 0 }, uS: { value: 0 }, uR: { value: 0 }, c1: C(), c2: C() }, g = new THREE.PlaneGeometry(2, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5); return flat(g, u, SVS, SFS, 8); },
    bow: () => { const G = new THREE.Group(), b = lines(bowGeo(), 0.012, 0.6), s = lines(strGeo(), 0.007, 0.8), a = [0, 1].map(() => lines(arrGeo(), 0.013, 1.2)); G.add(b, s); for (const m of a) scene.add(m); for (const m of [b, s]) m.visible = true; scene.add(G); return { G, b, s, a }; },
    pool: () => { const g = new THREE.PlaneGeometry(18, 17.5); g.rotateX(-Math.PI / 2); g.translate(0, 0, 8.75); return flat(g, { uT, uEt: X.tex, uK: { value: 0 }, uF: { value: new THREE.Vector2(20, 1) }, uR: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, c0: C(), c1: C(), c2: C() }, WVS, WFS, 5); },
    fall: () => { const g = strands(Array.from({ length: 54 }, () => ({ n: 30, f: () => [0, 0, 0] }))), T = g.attributes.aT; let s = 3; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < T.count; k += 62) { const a = rn() * 6.283, r = Math.sqrt(rn()) * 0.75; for (let j = 0; j < 62; j++) T.setXYZ(k + j, a, r, 0); } const m = lines(g, 0.045, -1.6, true); scene.add(m); return m; },
    ven: () => { const m = flat(new THREE.CircleGeometry(1.1, 48), { uT, uEt: X.tex, uK: { value: 0 }, uGo: { value: 1 }, c1: C(), c2: C() }, DVS, DFS, 7); m.rotation.x = -Math.PI / 2; return m; }
  }, NEED = { claw: ['aim'], sting: ['bolt', '!ven'], back: ['way', 'sky'], tilt: ['tilt'], bow: ['bow'], pour: ['pool', 'fall'] };

  const show = (q, v) => q.A.forEach(a => { a.G.visible = v && !!a.ready; }), G = G0;
  // the animals of this match
  G.wear = q => { const A = pool[q.i], F = FILE[q.k] || []; for (const n of NEED[q.k] || []) n[0] === '!' ? part(1 - q.i, n.slice(1)) : part(q.i, n); A.forEach(a => { a.G.visible = false; }); q.A = F.map((f, j) => { const a = A[j] || (A[j] = createBeast({ scene, tex: X.tex })); a.u.uBall = a.u.uBall || uBall; a.set(f, q.el).then(ok => { if (ok) { a.u.uGo.value = 0; q.warm = 3; } }); return a; }); };
  G.hide = () => { for (const A of pool) A.forEach(a => { a.G.visible = false; }); for (const m of made) m.visible = false; for (const o of parts) { if (o.bow) { o.bow.G.visible = false; o.bow.b.visible = o.bow.s.visible = true; } } };
  // one picture. Gives back how dark it is and where their light falls
  G.frame = dt => {
    if (!W.on || !S()) return null; let dark = 0, lamp = null; const rp = X.replaying(), B = X.ballAt(), b = X.ball(); uT.value = (uT.value + dt) % 600; uBall.value.set(-B.x, B.y, B.z, b.act && !b.dead ? 1 : 0);
    if (rp) { for (const m of made) m.visible = false; for (const o of parts) if (o.bow) o.bow.G.visible = false; return { dark: 0, lamp: null }; } for (const o of parts) if (o.bow) o.bow.b.visible = o.bow.s.visible = true;
    for (const q of W.s) {
      if (!q.A) continue; back(q, dt); tilt(q, dt); if (q.k === 'bow') bow(q, dt); else if (parts[q.i].bow) parts[q.i].bow.G.visible = false; pour(q, dt); venom(q.i, dt);
      if (q.warm > 0 && q.A.every(a => a.ready)) { q.warm--; if (q.ph === 'off') { q.A.forEach(a => { a.u.uGo.value = 1; a.u.uK.value = 0; a.place(0, -20, 0, 0); a.G.visible = q.warm > 0; }); continue; } }      // (what the graphics chip has to know about them is sent before they are needed)
      const on = q.ph !== 'off', out = q.ph === 'out', D = q.k === 'roar' ? 0.65 : 0.8; if (!on) { if (parts[q.i].aim) parts[q.i].aim.visible = false; q.dark = to(q.dark, 0, 5, dt); show(q, false); dark = Math.max(dark, q.dark); continue; }
      const c = at(pl(q.i)); q.dark = to(q.dark, out ? 0 : 0.52, out ? 3 : 9, dt); dark = Math.max(dark, q.dark); if (!q.A.length) continue; show(q, true);
      for (const a of q.A) { a.u.uK.value = 1; a.u.uOff.value = out ? cl(q.t / D) : 0; a.u.uFrom.value.set(-c.x, q.k === 'fish' ? 0.45 : 1.25, c.z); } if (q.k === 'roar') q.A[0].u.uFrom.value.set((c.x > 0 ? 1 : -1) * 6.4, 1.0, c.z * 0.7); if (q.A.every(a => a.ready)) DRAW[q.k](q, dt); for (const a of q.A) a.u.uBall.value.set(-B.x, B.y, B.z, b.act && !b.dead ? q.v.see ?? 1 : 0); const g = q.A[0].G.position, g2 = (q.A[1] || q.A[0]).G.position; lamp = { x: (g.x + g2.x) / 2, z: (g.z + g2.z) / 2, i: q.i, k: out ? 1 - cl(q.t / D) : 1 };
    }
    return { dark, lamp };
  };
  G.rec = () => { if (!W.on) return null; const a = W.s.map(q => q.ph !== 'off' && q.A ? q.A.map(b => b.G.visible ? b.snap() : null) : null); return a[0] || a[1] ? a : null; };
  G.replay = (a, b, w) => { if (!W.on) return; W.s.forEach((q, i) => (q.A || []).forEach((A, j) => { const f = a && a[i] && a[i][j], g = b && b[i] && b[i][j]; A.G.visible = !!(f || g) && !!A.ready; A.u.uBall.value.w = 0; if (f || g) A.show(f || g, f && g ? g : null, w); })); };
  // the light the other one of the player is made of (index.html puts it on his figure)
  G.body = el => { const u = { uEt: X.tex, uT, uBall, uK: { value: 1 }, uGo: { value: 0 }, c0: C(), c1: C(), c2: C() }; tint(u, el); const m = new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: BVS, fragmentShader: BFS }, OVER, { depthWrite: true })); m.u = u; return m; };
  return G;
}
