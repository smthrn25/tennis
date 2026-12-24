// Particles on the graphics chip: every spark, bolt, petal, snowflake and flake of confetti goes out in ONE draw call.
// A particle is written once, when it is born; where it is, how big and what colour all follow from its age in the
// vertex shader, so a thousand of them cost the processor next to nothing. Bright ones add light (and bloom), matte
// ones cover: both in the same blend (colour is premultiplied, "matte" says how much of what is behind is hidden).
import * as THREE from 'three';

const MAX = 2600, LONG = 800, ST = 24, NONE = 1e6, FLOOR = 0.025;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, rnd = () => Math.random(), rn = () => (Math.random() + Math.random() + Math.random()) * 2 / 1.5 - 2;      // rn: about -2..2, mostly near 0
// what a particle looks like: cells of one 4 x 4 picture, drawn here from formulas (16 and 17 are drawn in the shader)
const GLOW = 0, STREAK = 1, TWINKLE = 2, CLOUD = 3, SMOKE = 4, PAPER = 5, PETAL = 6, SHARD = 7, BOLT = 8, FLAKE = 9, STAR = 10, HEART = 11, FLAME = 12, BUBBLE = 13, BLADE = 14, PAW = 15, RING = 16, RAYS = 17, BURST = 18, HOOP = 19, FLAT = 32;

function picture() {
  const S = 128, N = 4, cv = document.createElement('canvas'); cv.width = cv.height = S * N; const c = cv.getContext('2d'), im = c.createImageData(S * N, S * N), D = im.data;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, fill = (d, e = 0.03) => ss(e, -e, d), hyp = Math.hypot, ex = Math.exp;
  const seg = (x, y, a, b, u, v) => { const dx = u - a, dy = v - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1); return hyp(x - a - dx * t, y - b - dy * t); };
  const h2 = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; };
  const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;
  const star5 = (x, y, r, rf) => { const k = 0.809016994, l = 0.587785252; x = Math.abs(x); let q = 2 * Math.max(k * x - l * y, 0); x -= q * k; y += q * l; q = 2 * Math.max(-k * x - l * y, 0); x += q * k; y += q * l; x = Math.abs(x); y -= r; const bx = rf * l, by = rf * k - r, h = clamp((x * bx + y * by) / (bx * bx + by * by), 0, 1); return hyp(x - bx * h, y - by * h) * Math.sign(y * bx - x * by); };
  const heart = (x, y) => { x = Math.abs(x); y += 0.55; if (x + y > 1) return hyp(x - 0.25, y - 0.75) - 0.3535; const m = 0.5 * Math.max(x + y, 0); return Math.min(hyp(x, y - 1), hyp(x - m, y - m)) * Math.sign(x - y); };
  const inked = (d, w) => { const a = fill(d - w), i = a - fill(d); return [a, 0, i]; };
  const bolt = [[-0.95, 0], [-0.58, 0.26], [-0.34, -0.24], [0.02, 0.3], [0.28, -0.22], [0.6, 0.18], [0.95, 0]], tri = [[-0.8, -0.5], [0.85, -0.12], [-0.15, 0.72]];
  const lick = (x, y, w0, y0, y1, e = 0.85) => { const t = (y - y0) / (y1 - y0); if (t <= 0 || t >= 1) return 0; const w = w0 * Math.sqrt(t) * Math.pow(1 - t, e) * 2.15, cx = 0.2 * Math.sin(t * 4.2) * t; return ss(w, w * 0.35, Math.abs(x - cx)) * ss(0, 0.1, t); };
  // [mask, hot core, ink] at x, y in -1..1 (y up)
  const F = [
    (x, y) => { const r = hyp(x, y); return [ex(-r * r * 4.6) * ss(1, 0.75, r), ex(-r * r * 26), 0]; },
    (x, y) => { const t = clamp((x + 0.96) / 1.5, 0, 1), w = 0.04 + 0.26 * Math.pow(t, 1.4), cap = x > 0.54 ? ex(-((x - 0.54) ** 2) / 0.03) : 1, q = y / w; return [ex(-q * q * 1.6) * Math.pow(t, 0.9) * cap, ex(-q * q * 9) * t * t * cap, 0]; },
    (x, y) => { const a = Math.abs(x), b = Math.abs(y), r = hyp(x, y), arm = (p, q) => Math.max(0, 1 - p) ** 2 * ex(-q * 30 / (1.15 - p)); const v = arm(a, b) + arm(b, a) + 0.7 * ex(-r * r * 16); return [Math.min(1, v), Math.min(1, ex(-r * r * 60) + 0.5 * v * v), 0]; },
    (x, y) => { let d = 9; for (const [a, b, r] of [[0, -0.05, 0.5], [-0.42, -0.16, 0.36], [0.44, -0.14, 0.34], [-0.2, 0.3, 0.36], [0.26, 0.28, 0.33], [0, -0.38, 0.36]]) d = Math.min(d, hyp(x - a, y - b) - r); return [fill(d, 0.09), 0, 0.3 * ss(0.25, -0.75, y - x * 0.2)]; },
    (x, y) => { const r = hyp(x, y), n = fbm(x * 2.6 + 3, y * 2.6 + 9); return [ss(1, 0.15, r + (n - 0.5) * 0.9) * (0.35 + 0.65 * n) * ss(1, 0.8, r), 0, 0]; },
    (x, y) => [fill(Math.max(Math.abs(x) - 0.9, Math.abs(y) - 0.6), 0.04), 0, 0],
    (x, y) => { const t = clamp((y + 0.92) / 1.8, 0, 1), w = 0.6 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.75) + 0.02, n = y > 0.5 ? (y - 0.5) * 0.55 - Math.abs(x) : -1; return [y > -0.93 && y < 0.88 ? fill(Math.max(Math.abs(x) - w, n), 0.05) : 0, 0.5 * ss(-0.1, 0.8, y), 0.16 * ss(0.05, 0, Math.abs(x) * 0.5) * ss(0.4, -0.6, y)]; },
    (x, y) => { let d = -9; for (let i = 0; i < 3; i++) { const [a, b] = tri[i], [u, v] = tri[(i + 1) % 3], l = hyp(u - a, v - b); d = Math.max(d, ((x - a) * (v - b) - (y - b) * (u - a)) / l); } return [fill(d), 0, x * 0.4 + y > 0.05 ? 0 : 0.3]; },
    (x, y) => { let d = 9; for (let i = 0; i < 6; i++) d = Math.min(d, seg(x, y, ...bolt[i], ...bolt[i + 1])); const e = ss(1, 0.86, Math.abs(x)) * ss(1, 0.8, Math.abs(y)); return [Math.min(1, ex(-d * 10) * 0.75 + ex(-d * d * 676)) * e, ex(-d * d * 1150) * e, 0]; },
    (x, y) => { const r = hyp(x, y); let a = Math.atan2(y, x), s = Math.PI / 3; a = Math.abs(a - Math.round(a / s) * s); const u = r * Math.cos(a), v = r * Math.sin(a); const d = Math.min(seg(u, v, 0, 0, 0.88, 0) - 0.05, seg(u, v, 0.42, 0, 0.6, 0.24) - 0.045, seg(u, v, 0.66, 0, 0.78, 0.17) - 0.04); return [Math.min(1, fill(d, 0.035) + 0.25 * ex(-Math.max(0, d) * 9)) * ss(1, 0.9, r), 0.7 * fill(d + 0.02, 0.03), 0]; },
    (x, y) => { const q = inked(star5(x, y + 0.04, 0.74, 0.44) - 0.04, 0.13); q[1] = 0.55 * ex(-((x + 0.16) ** 2 * 26 + (y - 0.2) ** 2 * 14)); return q; },
    (x, y) => { const q = inked(heart(x * 0.78, y * 0.78) * 1.2, 0.12); q[1] = 0.6 * ex(-((x + 0.3) ** 2 * 30 + (y - 0.32) ** 2 * 22)); return q; },
    (x, y) => [lick(x, y, 0.62, -0.92, 0.95), lick(x, y, 0.42, -0.86, 0.5, 1.35), 0],
    (x, y) => { const r = hyp(x, y); return [Math.min(1, ex(-(((r - 0.76) / 0.075) ** 2)) + fill(r - 0.76) * 0.14 + ex(-((x + 0.32) ** 2 + (y - 0.34) ** 2) * 60)), ex(-((x + 0.32) ** 2 + (y - 0.34) ** 2) * 80), 0]; },
    (x, y) => { const t = (y + 0.95) / 1.9; if (t <= 0 || t >= 1) return [0, 0, 0]; const w = 0.17 * Math.pow(1 - t, 0.7) * ss(0, 0.12, t) + 0.01, X = x - 0.42 * t * t + 0.12; return [fill(Math.abs(X) - w, 0.035), 0, X > 0 ? 0.25 : 0]; },
    (x, y) => { let d = hyp(x * 0.92, (y + 0.32) * 1.15) - 0.4; for (const [a, b, r] of [[-0.62, 0.08, 0.19], [-0.25, 0.5, 0.21], [0.25, 0.5, 0.21], [0.62, 0.08, 0.19]]) d = Math.min(d, hyp((x - a) * 1.12, (y - b) * 0.9) - r); return [fill(d, 0.04), 0, 0]; }
  ];
  for (let k = 0; k < 16; k++) { const X = (k % N) * S, Y = (k >> 2) * S; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = F[k]((i + 0.5) / S * 2.08 - 1.04, 1.04 - (j + 0.5) / S * 2.08), o = ((Y + j) * S * N + X + i) * 4, e = i < 2 || j < 2 || i > S - 3 || j > S - 3 ? 0 : 255; D[o] = q[0] * e; D[o + 1] = q[1] * e; D[o + 2] = q[2] * e; D[o + 3] = 255; } }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2; return t;
}

const VS = `
attribute vec4 aP, aV, aC, aD, aS, aM; uniform float uT, uH, uB, uMt; uniform vec3 uA[4]; varying vec2 vU; varying vec4 vC; varying vec3 vS;
vec3 turn(vec3 v, vec3 n, float a) { float s = sin(a), c = cos(a); return v * c + cross(n, v) * s + n * dot(n, v) * (1.0 - c); }
void main() {
  float t = uT - aP.w, L = aV.w, k = t / L; if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float K = aC.w, fl = step(31.5, K); K -= fl * 32.0; float sd = aM.w, g = aM.x, dr = aM.y, tf = aM.z; vec3 p = aP.xyz, v = vec3(0.0); vec2 q = position.xy;
  float r = fract(sin(sd * 91.7 + aP.w * 13.1) * 43758.5453);
  if (fl > 0.5) p += normalize(aV.xyz) * g * t;                                     // lies in a plane, may drift along its normal
  else if (tf < -0.5 && tf > -9.5) {                                                // drawn in to a point that moves (the racket)
    int i = int(-tf - 0.5); vec3 c = i == 0 ? uA[0] : i == 1 ? uA[1] : i == 2 ? uA[2] : uA[3]; float u = 1.0 - k, w = u * u, a = k * k * 4.6;
    vec3 o = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a)); vec3 o2 = vec3(o.x * cos(a * 0.7) - o.y * sin(a * 0.7), o.x * sin(a * 0.7) + o.y * cos(a * 0.7), o.z);
    p = c + o2 * w; v = -o2 * 2.0 * u / L;
  } else {
    if (tf < -9.5) { int i = int(-tf - 10.5); p += i == 0 ? uA[0] : i == 1 ? uA[1] : i == 2 ? uA[2] : uA[3]; tf = 1e6; }      // goes along with a point that moves
    float t0 = min(t, tf), x0 = exp(-dr * t0), e = dr > 0.001 ? (1.0 - x0) / dr : t0;
    p += aV.xyz * e; p.y += dr > 0.001 ? g / dr * (t0 - e) : 0.5 * g * t0 * t0; v = aV.xyz * x0; v.y += g * e;
    if (t > tf) { float t1 = t - tf, vb = -v.y * 0.42, y = vb * t1 + 0.5 * g * t1 * t1; float s = min(t1, 0.5); p.x += v.x * 0.55 * (s - s * s); p.z += v.z * 0.55 * (s - s * s); v.y = y > 0.0 ? vb + g * t1 : 0.0; v.xz *= 0.55 * max(0.0, 1.0 - 2.0 * s); p.y = max(${FLOOR}, ${FLOOR} + y); }      // one bounce, then it lies there
  }
  float s = mix(aS.x, aS.y, k * (2.0 - k)), li = 1.0; vec4 m; vec2 off = vec2(0.0);
  float roll = sd + aS.w * t;
  if (fl > 0.5) { vec3 n = normalize(aV.xyz), a = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), b = cross(n, a); float cs = cos(roll), sn = sin(roll); p += (a * (q.x * cs - q.y * sn) + b * (q.x * sn + q.y * cs)) * s; m = modelViewMatrix * vec4(p, 1.0); }
  else if (aS.z < -0.5) {                                                           // paper, petals, splinters: they tumble
    vec3 n = normalize(vec3(sin(sd * 71.0), 0.6 * cos(sd * 37.0), sin(sd * 113.0 + 1.0)) + 0.01), a = turn(vec3(1.0, 0.0, 0.0), n, roll), b = turn(vec3(0.0, 1.0, 0.0), n, roll);
    float sw = min(t, 1.0) * (aS.z < -1.5 ? 1.0 : 0.0); p.x += sin(t * 2.7 + sd * 6.0) * 0.17 * sw; p.z += cos(t * 2.1 + sd * 9.0) * 0.13 * sw;
    p += (a * q.x + b * q.y) * s; vec3 f = cross(a, b); li = 0.62 + 0.38 * abs(f.y) + 0.8 * pow(abs(dot(f, vec3(0.36, 0.8, 0.48))), 14.0); m = modelViewMatrix * vec4(p, 1.0); }
  else {
    m = modelViewMatrix * vec4(p, 1.0); float z = max(0.1, -m.z);
    if (aS.z > 0.0) { vec3 vv = mat3(modelViewMatrix) * v; vec2 d = vv.xy + m.xy * vv.z / z; float l = length(d); vec2 ax = l > 0.0001 ? d / l : vec2(1.0, 0.0); off = ax * (q.x - 0.36) * (s * 1.6 + min(l, 40.0) * aS.z) + vec2(-ax.y, ax.x) * q.y * s; }
    else { float cs = cos(roll), sn = sin(roll); off = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * s; }
  }
  float z = max(0.1, -m.z), px = s * uH / z, sm = clamp(px / 1.6, 0.0, 1.0);        // thinner than a dot of the screen: keep the dot, dim it
  m.xy += off / max(sm, 0.08); gl_Position = projectionMatrix * m;
  float mt = floor(aD.w) * 0.25, h = fract(aD.w), al = 1.0 - smoothstep(h, 1.0, k); al *= mix(1.0, smoothstep(0.0, 0.07, k), step(0.9, mt)) * smoothstep(0.7, 2.2, z) * mix(sm, 1.0, fl);
  if (K > 1.5 && K < 2.5) al *= 0.5 + 0.5 * sin(t * (22.0 + r * 26.0) + r * 40.0); if (K > 11.5 && K < 12.5) al *= 0.75 + 0.25 * sin(t * 60.0 + r * 40.0);
  if (tf < -0.5 && tf > -9.5) al = smoothstep(0.0, 0.3, k) * (0.35 + 0.65 * k);
  vC = vec4(mix(aC.rgb, aD.rgb, smoothstep(0.0, 1.0, k)) * al * li * mix(uB, uMt, mt), al * mt); vS = vec3(K, k, r);
  vec2 uv = vec2(q.x + 0.5, 0.5 - q.y); vU = K > 15.5 ? uv : (vec2(mod(K, 4.0), floor(K * 0.25)) + uv) * 0.25;
}`;
const FS = `
uniform sampler2D map; varying vec2 vU; varying vec4 vC; varying vec3 vS;
void main() {
  vec3 m = vec3(0.0);
  if (vS.x > 15.5) {
    vec2 q = vU * 2.0 - 1.0; float r = length(q), a = atan(q.y, q.x + 1e-5);
    if (vS.x > 17.5) {      // cut out of paper: a star with long and short points that opens from the middle; a thin hoop
      float e; if (vS.x < 18.5) { float f = (a + 3.14159 + vS.z * 6.0) * 1.7507, i = floor(f), n = fract(sin(mod(i, 11.0) * 12.99 + vS.z * 78.2) * 43758.5), d = abs(fract(f) - 0.5) * 2.0, o = mix(0.34, 0.60 + 0.38 * n, pow(1.0 - d, 1.25)); e = min(o - r, r - 1.05 * smoothstep(0.30, 1.0, vS.y)); } else e = min(0.98 - r, r - 0.98 + mix(0.20, 0.015, vS.y)); m.r = smoothstep(-0.6, 0.6, e / max(fwidth(r), 0.0005)); }
    else if (vS.x < 16.5) { float w = mix(0.36, 0.06, vS.y), n = 0.7 + 0.3 * sin(a * 5.0 + vS.z * 20.0) * sin(a * 11.0 - vS.z * 31.0 + vS.y * 5.0), d = (r - 0.97 + w * 0.5) / w; m.r = (exp(-d * d * 7.0) * n + 0.10 * smoothstep(1.0, 0.0, r)) * smoothstep(1.0, 0.95, r); m.g = exp(-d * d * 40.0) * n * 0.6; }
    else { float f = (a + 3.14159) * 5.093, i = floor(f), n = fract(sin(i * 12.99 + vS.z * 78.2) * 43758.5), d = abs(fract(f) - 0.5) * 2.0, e = 0.35 + 0.65 * n; m.r = smoothstep(1.0, 0.2, d + r / e * 0.55) * smoothstep(e, e * 0.35, r) * smoothstep(0.02 + 0.5 * vS.y, 0.12 + 0.6 * vS.y, r); m.g = m.r * m.r * 0.7; }
  } else m = texture2D(map, vU).rgb;
  if (m.r < 0.004) { gl_FragColor = vec4(0.0); return; }
  float top = max(vC.r, max(vC.g, vC.b)); vec3 c = mix(vC.rgb, vec3(top * 1.35), m.g * 0.9); c = mix(c, vec3(0.006, 0.010, 0.040) * vC.a, m.b);
  gl_FragColor = vec4(c * m.r, m.r * vC.a);
  #include <colorspace_fragment>
}`;

export function createSparks(scene) {
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * ST), ST, 1), A = buf.array, g = new THREE.InstancedBufferGeometry(), end = new Float32Array(MAX); buf.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < MAX; i++) { A[i * ST + 3] = -9; A[i * ST + 7] = 0.001; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  ['aP', 'aV', 'aC', 'aD', 'aS', 'aM'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = MAX;
  // two rings: what lives for seconds (paper, petals, motes) keeps its own places, or a few fountains would write over the confetti while it is still in the air
  const RING_L = { o: 0, n: LONG, at: 0, first: -1, count: 0 }, RING_S = { o: LONG, n: MAX - LONG, at: 0, first: -1, count: 0 }, RINGS = [RING_L, RING_S]; let all = false;
  buf.onUpload(() => { all = false; for (const r of RINGS) { r.first = -1; r.count = 0; } });      // (a picture that was not drawn leaves it for the next one)
  const U = { uT: { value: 0 }, uH: { value: 800 }, uB: { value: 1 }, uMt: { value: 1 }, map: { value: picture() }, uA: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -5, 0)) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'sparks'; mesh.visible = false; mesh.layers.enable(1); scene.add(mesh);
  mesh.onBeforeRender = (r, s, cam) => { const t = r.getRenderTarget(); U.uH.value = cam.projectionMatrix.elements[5] * (t ? t.height : r.domElement.height) * 0.5; };
  let T = 0, last = -1, Q = 1, Z = 1; const jobs = [], C = new THREE.Color();
  const lin = (hex, k = 1) => { C.set(hex); return [C.r * k, C.g * k, C.b * k]; };
  /* a style: k kind, c colours (one is picked), e colour at the end, hot brightness (above 1 it blooms), l life [from, to], s size [birth, death], sr how much sizes differ,
     g gravity, d drag, st streak length (seconds of flight; -1 tumbles, -2 tumbles and sways), sp spin, up: keeps its top up, h how long it stays fully visible (0-0.98), m matte (0 light only .. 1 covers, in quarters), b bounces on the court */
  const sty = o => { const q = Object.assign({ k: GLOW, hot: 1, l: [0.4, 0.6], s: [0.1, 0], sr: 0.35, g: 0, d: 0, st: 0, sp: 0, h: 0, m: 0, b: 0 }, o); q.C = q.c.map(x => Array.isArray(x) ? x : lin(x, q.hot)); q.E = q.e ? q.e.map(x => lin(x, q.eh ?? q.hot * 0.6)) : null; q.W = Math.min(0.98, q.h) + Math.round(q.m * 4); return q; };
  function floorAt(y, vy, gr, d, life) {      // when it reaches the court
    if (!(gr < 0)) return NONE; const h = y - FLOOR; if (h <= 0) return 0.001; let t = (vy + Math.sqrt(vy * vy - 2 * gr * h)) / -gr; if (!d) return t;
    for (let i = 0; i < 6; i++) { const x = Math.exp(-d * t), e = (1 - x) / d, f = h + vy * e + gr / d * (t - e), v = vy * x + gr * e; if (v > -1e-3) { t += 0.1; continue; } t = Math.max(0.001, t - f / v); if (t > life + 1) break; } return t;
  }
  // one particle; ago: it was born that long before now; k: scales its size; mode: -1..-4 drawn in to anchor 0..3, -11..-14 goes along with it
  function put(q, x, y, z, vx = 0, vy = 0, vz = 0, k = 1, ago = 0, mode = 0, col = null) {
    if (Q <= 0) return;      // turned off
    const R = q.l[1] > 2.4 ? RING_L : RING_S, i = (R.o + R.at) * ST, life = q.l[0] + (q.l[1] - q.l[0]) * rnd(), c = col || q.C[(rnd() * q.C.length) | 0], e = q.E ? q.E[(rnd() * q.E.length) | 0] : c, sz = k * Z * (1 + (rnd() * 2 - 1) * q.sr), dead = T - ago + life;
    A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = T - ago; A[i + 4] = vx; A[i + 5] = vy; A[i + 6] = vz; A[i + 7] = life; A[i + 8] = c[0]; A[i + 9] = c[1]; A[i + 10] = c[2]; A[i + 11] = q.k; A[i + 12] = e[0]; A[i + 13] = e[1]; A[i + 14] = e[2]; A[i + 15] = q.W;
    A[i + 16] = q.s[0] * sz; A[i + 17] = q.s[1] * sz; A[i + 18] = q.st; A[i + 19] = q.sp ? q.sp * (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd()) : 0; A[i + 20] = q.g; A[i + 21] = q.d; A[i + 22] = mode || (q.b ? floorAt(y, vy, q.g, q.d, life) : NONE); A[i + 23] = q.up ? (rnd() - 0.5) * 0.5 : rnd() * 6.283;
    if (R.first < 0) R.first = R.at; R.count++; R.at = (R.at + 1) % R.n; if (dead > last) last = dead;
  }
  const n = x => { x *= Q; return x <= 0 ? 0 : (x | 0) + (rnd() < x % 1 ? 1 : 0); };      // how many, at the present quality
  const flat = (k, x, y, z, nx, ny, nz, life, s0, s1, col, hot = 1, drift = 0, end = null, m = 0, h = 0) => { if (Q > 0) put({ k: k + FLAT, C: [lin(col, hot)], E: end ? [lin(end, hot * 0.5)] : null, l: [life, life], s: [s0, s1], sr: 0, st: 0, sp: 0, g: drift, d: 0, W: h + Math.round(m * 4), b: 0 }, x, y, z, nx, ny, nz); };
  const cone = (q, m, x, y, z, d, sp, wide, k = 1) => { for (let i = n(m); i > 0; i--) { const v = sp * (0.35 + 0.85 * rnd()); put(q, x, y, z, d.x * v + rn() * wide * sp * 0.5, d.y * v + rn() * wide * sp * 0.5, d.z * v + rn() * wide * sp * 0.5, k); } };
  const ball = (q, m, x, y, z, sp, up = 0, k = 1) => { for (let i = n(m); i > 0; i--) { const u = rnd() * 2 - 1, a = rnd() * 6.283, w = Math.sqrt(1 - u * u), v = sp * (0.4 + 0.6 * rnd()); put(q, x, y, z, Math.cos(a) * w * v, u * v + up, Math.sin(a) * w * v, k); } };
  const out = (q, m, x, y, z, sp, up, k = 1) => { for (let i = n(m); i > 0; i--) { const a = rnd() * 6.283, v = sp * (0.5 + 0.6 * rnd()); put(q, x + Math.cos(a) * 0.05, y, z + Math.sin(a) * 0.05, Math.cos(a) * v, up * (0.4 + 0.8 * rnd()), Math.sin(a) * v, k); } };

  return {
    mesh, U, K: { GLOW, STREAK, TWINKLE, CLOUD, SMOKE, PAPER, PETAL, SHARD, BOLT, FLAKE, STAR, HEART, FLAME, BUBBLE, BLADE, PAW, RING, RAYS, BURST, HOOP }, sty, put, flat, cone, ball, out, n, lin,
    get q() { return Q; }, set q(v) { if (v !== Q) Z = v > 0 && v < 1 ? v ** -0.25 : 1; Q = v; }, get t() { return T; }, get live() { let k = 0; for (let i = 0; i < MAX; i++) if (A[i * ST + 3] + A[i * ST + 7] > T && A[i * ST + 3] <= T) k++; return k; },
    anchor(i, x, y, z) { U.uA.value[i].set(x, y, z); },
    // f(dt, age) is called every frame for a while: fountains, rockets
    job(life, f, wait = 0) { if (jobs.length < 24) jobs.push({ t: -wait, life, f }); },
    clear() { jobs.length = 0; for (let i = 0; i < MAX; i++) A[i * ST + 3] = -99; all = true; last = -1; mesh.visible = false; },
    tick(dt) {
      if (dt > 0) { T += dt; for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; j.t += dt; if (j.t >= j.life) { jobs.splice(i, 1); continue; } if (j.t >= 0) j.f(dt, j.t); } }
      if (T > 600) { for (let i = 0; i < MAX; i++) A[i * ST + 3] -= T; last -= T; T = 0; all = true; }      // start the clock again before it gets coarse
      U.uT.value = T; mesh.visible = last > T;
    },
    // what was born since the last picture goes to the graphics chip, one piece from each ring (two where the ring closes)
    send() {
      if (!all && RING_L.first < 0 && RING_S.first < 0) return; buf.clearUpdateRanges(); if (all) buf.addUpdateRange(0, MAX * ST);
      else for (const r of RINGS) if (r.first >= 0) { if (r.count >= r.n) buf.addUpdateRange(r.o * ST, r.n * ST); else { const e = r.first + r.count; buf.addUpdateRange((r.o + r.first) * ST, (Math.min(e, r.n) - r.first) * ST); if (e > r.n) buf.addUpdateRange(r.o * ST, (e - r.n) * ST); } }
      buf.needsUpdate = true;
    }
  };
}
