// The particles of the human edition, drawn by the graphics chip (the cats keep js/spark.js and js/fx.js). Five kinds, one draw call each:
//   thread  a thin line of light along the way the thing has really gone: sparks, fountains, fireworks, streaks of air, lightning
//   dot     a small light, a glint, a drop of water, a patch of light on the ground
//   puff    dust, mist and fire: moving pictures of real clouds (img/puffs.webp, tools/fx), lit by the lamps of the place
//   chunk   solid: stones, crumbs of clay, splinters, ice; small bodies with light and shade
//   leaf    flat: paper, petals, blades of grass, fibres; they flutter, and lie on the court afterwards
// A particle is written once, when it is born; everything after that follows from its age in the vertex shader. Nothing here is asked by the game itself.
import * as THREE from 'three';

const ST = 28, NONE = 1e6, FLOOR = 0.012, rnd = Math.random, cl = (x, a, b) => x < a ? a : x > b ? b : x;
// how the books of img/puffs.webp grow (told by tools/fx/bake.py): size at first, power
export const BOOK = { burst: 0, ground: 1, wisp: 2, fire: 3 }, GROW = [[0.48, 2.25], [0.52, 2.25], [0.56, 3.25], [0.58, 1.0]];

/* where a particle is at the age t, and how fast. aM: gravity, drag, when it reaches the court (or: -1..-4 drawn in to a point that moves, -11..-14 goes along with it), seed; aW: whirl (m), whirls per second, bounce */
const PATH = `
attribute vec4 aP, aV, aC, aD, aS, aM, aW; uniform float uT, uH; uniform vec3 uA[4], uWd;
vec3 anchor(float i) { return i < 0.5 ? uA[0] : i < 1.5 ? uA[1] : i < 2.5 ? uA[2] : uA[3]; }
float hash(float n) { return fract(sin(n * 91.7 + 13.1) * 43758.5453); }
void path(float t, out vec3 p, out vec3 v) {
  float g = aM.x, dr = aM.y, tf = aM.z, sd = aM.w; p = aP.xyz; v = aV.xyz;
  if (tf < -0.5 && tf > -9.5) { float k = clamp(t / aV.w, 0.0, 1.0), u = 1.0 - k, a = k * k * 3.4; vec3 o = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a)); p = anchor(-tf - 1.0) + o * u * u; v = -o; return; }
  if (tf < -9.5) { p += anchor(-tf - 11.0); tf = ${NONE.toFixed(1)}; }
  float t0 = min(t, tf), x0 = exp(-dr * t0), e = dr > 0.001 ? (1.0 - x0) / dr : t0;
  p += aV.xyz * e + uWd * (t0 - e); p.y += dr > 0.001 ? g / dr * (t0 - e) : 0.5 * g * t0 * t0; v = aV.xyz * x0; v.y += g * e;
  if (t > tf) {      // it has come down: three jumps, each lower, then it slides to a stop
    float t1 = t - tf, G = max(-g, 1.0), vb = max(0.0, -v.y) * aW.z, y = 0.0; vec2 h = v.xz * 0.62; bool fly = false; v = vec3(0.0);
    for (int i = 0; i < 3; i++) { float T = 2.0 * vb / G; if (t1 < T) { y = vb * t1 - 0.5 * G * t1 * t1; p.xz += h * t1; v = vec3(h.x, vb - G * t1, h.y); fly = true; break; } p.xz += h * T; t1 -= T; vb *= aW.z; h *= 0.55; }
    if (!fly) p.xz += h * (1.0 - exp(-7.0 * t1)) / 7.0; p.y = ${FLOOR.toFixed(3)} + y;
  }
  if (aW.x > 0.0) { float a = t * aW.y * 6.283, w = aW.x * t * t / (t * t + 0.05); vec3 q = aP.xyz * 1.3 + aV.xyz * 0.07; p += w * vec3(sin(a + sd * 6.0 + q.y * 2.0) + 0.5 * sin(a * 2.3 + sd * 17.0), 0.7 * sin(a * 0.83 + sd * 11.0 + q.x * 2.0), cos(a * 1.1 + sd * 9.0 + q.z * 2.0) + 0.5 * cos(a * 1.9 + sd * 23.0)); p.y = max(p.y, ${FLOOR.toFixed(3)}); }
}
`;
// the lamps of the scene as the shaders of the lit kinds want them: up to three far ones, the sky, and a flare: whatever burns near by
const LAMPS = `uniform vec3 uLd[3], uLc[3], uSk, uGr, uFc; uniform vec4 uFl;
vec3 flare(vec3 w, out vec3 d) { d = uFl.xyz - w; float q = dot(d, d); d /= sqrt(q + 1e-4); return uFc * uFl.w / (0.35 + q); }
`;
const FLIP = 'vec3 inW(vec3 p) { return (modelMatrix * vec4(p, 1.0)).xyz; }\n';

// ---- thread: position.x along it (0 the head, 1 the end), position.y across; aS: width at birth and death, how long (seconds of flight), how much the end tapers; aD.w: how long it stays bright; aC.w: 1 = lightning from aP to aP + aV, 2 = a straight line there
const THREAD_V = PATH + `varying vec3 vC; varying vec2 vU; varying float vA; uniform float uB;
void main() {
  float t = uT - aP.w, L = aV.w; if (t < 0.0 || t >= L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = t / L, s = position.x, sd = aM.w; vec3 p, v, d;
  if (aC.w > 1.5) { p = aP.xyz + aV.xyz * s; d = v = aV.xyz; }
  else if (aC.w > 0.5) {
    float step_ = floor(t * 38.0), n = s * 9.0, i = floor(n), f = fract(n), q0 = i + sd * 31.0 + step_ * 7.0; vec3 a = vec3(hash(q0), hash(q0 + 71.0), hash(q0 + 153.0)) - 0.5, b = vec3(hash(q0 + 1.0), hash(q0 + 72.0), hash(q0 + 154.0)) - 0.5;
    float env = sin(3.1416 * clamp(s, 0.0, 1.0)), l = length(aV.xyz); vec3 bow = vec3(sin(sd * 40.0), cos(sd * 53.0), sin(sd * 67.0)) * 0.16; p = aP.xyz + aV.xyz * s + (mix(a, b, f) * 0.30 + bow) * env * l; d = aV.xyz + (b - a) * 2.2 * l * env; v = d; if (aM.z < -9.5) p += anchor(-aM.z - 11.0);
  } else {
    float ts = max(t - s * min(aS.z, t), 0.0), de = min(aS.z, t) * 0.07 + 0.002; vec3 o; path(ts, p, v); path(ts + de, o, d); d = o - p; if (dot(d, d) < 1e-10) d = v;
  }
  vec4 m = modelViewMatrix * vec4(p, 1.0); vec3 dv = mat3(modelViewMatrix) * d; float z = max(0.1, -m.z); vec2 ax = dv.xy + m.xy * dv.z / z; float l = length(ax); ax = l > 1e-6 ? ax / l : vec2(0.0, 1.0);
  float w = mix(aS.x, aS.y, k) * mix(1.0, 1.0 - 0.85 * s, aS.w), px = w * uH / z, thin = clamp(px / 1.25, 0.0, 1.0); w /= max(thin, 0.05);      // (never thinner than a dot of the screen: it gets fainter instead)
  m.xy += vec2(-ax.y, ax.x) * position.y * w * 1.6 + ax * (s < 0.01 ? w * 0.8 : 0.0); gl_Position = projectionMatrix * m;
  float al = (1.0 - smoothstep(aD.w, 1.0, k)) * thin * smoothstep(0.4, 1.4, z); al *= aW.w > 0.0 ? 1.0 - aW.w * (0.5 + 0.5 * sin(t * (31.0 + 40.0 * hash(sd)) + sd * 50.0)) : 1.0;
  vC = mix(aC.rgb, aD.rgb, clamp(k * 1.15 + s * 0.35, 0.0, 1.0)); vA = al * uB * (aC.w > 0.5 ? 1.0 : pow(1.0 - s, 1.35)); vU = vec2(s, position.y);
}`;
const THREAD_F = `varying vec3 vC; varying vec2 vU; varying float vA;
void main() { float v = vU.y * 1.6, a = exp(-v * v * 3.0) * vA; if (a < 0.002) discard; vec3 c = vC + vec3(max(vC.r, max(vC.g, vC.b))) * 0.55 * exp(-v * v * 16.0) * (1.0 - vU.x); gl_FragColor = vec4(c * a, a * 0.12);
  #include <colorspace_fragment>
}`;

// ---- dot: aS: size at birth and death, stretch (drops: seconds of flight), turning; aC.w: 0 light, 1 glint, 2 drop, 3 patch on the ground, 4 disc out of focus; aD.w: how long it stays
const DOT_V = PATH + LAMPS + FLIP + `varying vec4 vC; varying vec2 vU; varying vec3 vK, vE; uniform float uB;
void main() {
  float t = uT - aP.w, L = aV.w; if (t < 0.0 || t >= L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = t / L, K = aC.w; vec3 p, v; path(t, p, v); vec2 q = position.xy; float s = mix(aS.x, aS.y, k * (2.0 - k)); vec4 m; vE = vec3(0.0);
  if (K > 2.5 && K < 3.5) { m = modelViewMatrix * vec4(p + vec3(q.x, 0.0, q.y) * s, 1.0); }
  else {
    m = modelViewMatrix * vec4(p, 1.0); float z = max(0.1, -m.z), px = s * uH / z, thin = K > 1.5 && K < 2.5 ? clamp(px / 1.6, 0.0, 1.0) : clamp(px / 2.4, 0.0, 1.0); s /= max(thin, 0.05); vE.x = thin;
    if (aS.z > 0.0) { vec3 vv = mat3(modelViewMatrix) * v; vec2 d = vv.xy + m.xy * vv.z / z; float l = length(d); vec2 ax = l > 1e-4 ? d / l : vec2(0.0, 1.0); q = ax * q.y * (s + min(l, 30.0) * aS.z) + vec2(-ax.y, ax.x) * q.x * s; } else { float a = aM.w * (K > 0.5 && K < 1.5 ? 0.0 : 6.283) + aS.w * t; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q * s; }
    m.xy += q;
  }
  gl_Position = projectionMatrix * m; float z = max(0.1, -m.z), al = (1.0 - smoothstep(aD.w, 1.0, k)) * smoothstep(0.35, 1.3, z); if (K < 0.5 || K > 3.5) al *= smoothstep(0.0, 0.05, k); if (K > 0.5 && K < 1.5) al *= aW.w > 0.0 ? pow(0.5 + 0.5 * sin(t * (14.0 + 12.0 * hash(aM.w)) + aM.w * 40.0), 3.0) : 1.0;
  if (K < 0.5 && aW.w > 0.0) al *= 1.0 - aW.w * (0.5 + 0.5 * sin(t * (23.0 + 40.0 * hash(aM.w)) + aM.w * 50.0));
  if (K < 1.5 || K > 3.5) al *= vE.x; vU = position.xy * 2.0; vE.y = K; vE.z = aM.w;
  if (K > 1.5 && K < 2.5) { vec3 w = inW(p), d, f = flare(w, d); vK = (uLc[0] * 0.8 + uLc[1] + uLc[2] + uSk + f * 1.2) * 0.31831; vC = vec4(aC.rgb, al); } else { vK = vec3(0.0); vC = vec4(mix(aC.rgb, aD.rgb, k) * uB, al); }
}`;
const DOT_F = `varying vec4 vC; varying vec2 vU; varying vec3 vK, vE;
void main() {
  float r = length(vU), K = vE.y; if (r > 1.0) discard; vec4 o;
  if (K < 0.5) { float g = exp(-r * r * 26.0) + 0.16 * exp(-r * r * 5.0) * (1.0 - r); o = vec4((vC.rgb * g + max(vC.r, max(vC.g, vC.b)) * 0.5 * exp(-r * r * 70.0)) * vC.a, g * 0.1 * vC.a); }
  else if (K < 1.5) { vec2 a = abs(vU); float h = exp(-a.y * 46.0 / (1.05 - a.x)) * pow(1.0 - a.x, 2.6), v = exp(-a.x * 60.0 / (1.05 - a.y)) * pow(max(0.0, 1.0 - a.y * 1.7), 2.4) * 0.6, g = h + v + 1.3 * exp(-r * r * 160.0) + 0.05 * exp(-r * r * 9.0) * (1.0 - r); o = vec4(vC.rgb * g * vC.a, 0.0); }
  else if (K < 2.5) { float z = sqrt(max(0.0, 1.0 - r * r)); vec3 n = vec3(vU, z); float rim = pow(1.0 - z, 1.6), hi = pow(max(0.0, dot(n, normalize(vec3(0.35, 0.72, 0.6)))), 38.0), lo = smoothstep(0.1, 1.0, dot(n, normalize(vec3(-0.3, -0.8, 0.45)))); float a = smoothstep(1.0, 0.82, r) * vC.a; vec3 c = vC.rgb * vK * (0.10 + 0.55 * rim + 0.75 * lo) + vK * hi * 7.0; o = vec4(c * a, a * (0.18 + 0.5 * rim)); }
  else if (K < 3.5) { float g = exp(-r * r * 4.2) * (1.0 - r * r); o = vec4(vC.rgb * g * vC.a, 0.0); }
  else { float g = smoothstep(1.0, 0.86, r) * (0.55 + 0.45 * smoothstep(0.5, 0.95, r)); o = vec4(vC.rgb * g * vC.a, 0.0); }
  gl_FragColor = o;
  #include <colorspace_fragment>
}`;

// ---- puff: aS: size at birth and at the end, how thick, turning; aC.w: which book + 8 x turned over + 16 x drawn out along its way (in halves); aD.rgb: (fire) how hot, how much soot, how it is stretched; (dust) glow of its own; aD.w: how long it stays; aW.w: how fast it thins out, aW.z: where in the book it starts (0-1)
const PUFF_V = PATH + LAMPS + FLIP + `varying vec4 vU, vB; varying vec3 vC, vR, vT, vF, vK, vG, vM; varying vec4 vO;
uniform vec2 uGw[4]; uniform float uPl; uniform vec4 uBl;
void lamp(vec3 d, vec3 c, inout vec3 r, inout vec3 l, inout vec3 t, inout vec3 b, inout vec3 f, inout vec3 k) { vec3 q = d * d; r += c * (d.x > 0.0 ? q.x : 0.0); l += c * (d.x > 0.0 ? 0.0 : q.x); t += c * (d.y > 0.0 ? q.y : 0.0); b += c * (d.y > 0.0 ? 0.0 : q.y); f += c * (d.z > 0.0 ? q.z : 0.0); k += c * (d.z > 0.0 ? 0.0 : q.z); }
void main() {
  float t = uT - aP.w, L = aV.w; if (t < 0.0 || t >= L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = t / L, B = mod(aC.w, 8.0), over = mod(aC.w, 16.0) > 7.5 ? -1.0 : 1.0, far = floor(aC.w / 16.0) * 0.5; int b = int(B + 0.5); vec3 p, v; path(t, p, v); vec2 q = position.xy, gw = uGw[b]; float s = mix(aS.x, aS.y, gw.x + (1.0 - gw.x) * (1.0 - pow(1.0 - k, gw.y)));
  float a = b == 1 ? 0.0 : (aM.w - 0.5) * (b == 3 ? 0.5 : 1.1) + aS.w * t, cs = cos(a), sn = sin(a); vec3 w = inW(p); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), Z = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  if (b == 1) { Y = normalize(mix(vec3(0.0, 1.0, 0.0), Y, 0.35)); w += X * q.x * s + Y * (q.y + 0.46) * s * 0.5; }
  else if (b == 3) { vec2 o = vec2(q.x * 0.62 * aD.w, (q.y + 0.325) * (1.0 + 0.05 * min(length(v), 8.0))) * s; o = vec2(o.x * cs - o.y * sn, o.x * sn + o.y * cs); vec3 yy = normalize(vec3(0.0, 1.0, 0.0) + mat3(modelMatrix) * v * 0.5); vec2 ay = vec2(dot(yy, X), dot(yy, Y)); ay = dot(ay, ay) > 0.01 ? normalize(ay) : vec2(0.0, 1.0); w += (X * ay.y - Y * ay.x) * o.x + (X * ay.x + Y * ay.y) * o.y; }
  else { vec2 o = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * s; w += X * o.x + Y * o.y; if (far > 0.0) { vec3 D = normalize(mat3(modelMatrix) * aV.xyz + vec3(0.0, 1e-4, 0.0)); w += D * dot(X * o.x + Y * o.y, D) * far; } }
  vec4 m = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * m; float z = max(0.1, -m.z); vec3 bl = (modelViewMatrix * vec4(uBl.xyz, 1.0)).xyz; vM = m.xyz; vB = vec4(bl.xy / max(0.1, -bl.z), -bl.z, uBl.w * (0.42 + 0.022 * max(0.0, -bl.z)));
  // which pictures of the book (they lie closer together at the start), and how far between them
  float n = min(30.99, 31.0 * pow(aW.z + (1.0 - aW.z) * k, 0.741)), i0 = floor(n), i1 = i0 + 1.0; vec2 uv = vec2(q.x * over + 0.5, 0.5 - q.y) * 0.984 + 0.008; vU = vec4((vec2(mod(i0, 16.0), B * 2.0 + floor(i0 / 16.0)) + uv) / vec2(16.0, 8.0), (vec2(mod(i1, 16.0), B * 2.0 + floor(i1 / 16.0)) + uv) / vec2(16.0, 8.0));
  float hold = b == 3 ? 0.75 : aD.w, al = (1.0 - smoothstep(hold, 1.0, k)) * smoothstep(0.0, 0.03, k) * smoothstep(0.5, 1.8, z); vO = vec4(n - i0, aS.z * (1.0 - aW.w * k), al, w.y); vC = aC.rgb; vG = aD.rgb;
  if (b == 3) { vG.x *= 1.0 - 0.35 * k; vR = vT = vF = vK = vec3(0.0); vF.x = B; return; }
  vec3 r = vec3(0.0), l = r, tp = r, bt = r, f = r, bk = r, d; vec3 fl = flare(w, d);
  for (int i = 0; i < 4; i++) { vec3 D = i < 3 ? uLd[i] : d, c = i < 3 ? uLc[i] : fl; D = vec3(dot(D, X), dot(D, Y), dot(D, Z)); D = vec3((D.x * cs + D.y * sn) * over, -D.x * sn + D.y * cs, D.z); lamp(D, c, r, l, tp, bt, f, bk); }
  tp += uSk * 0.45; f += uSk * 0.35 + uGr * 0.2; bt += uGr * 0.25; float g = 0.31831 * uPl; vR = (r - l) * g; vT = (tp - bt) * g; vF = (f + 1.86 * (l + bt)) * g; vK = bk * g;      // (uPl: the baked floodlight on the courts is brighter than the lamps that light people)
}`;
const PUFF_F = `uniform sampler2D map; varying vec4 vU, vB; varying vec3 vC, vR, vT, vF, vK, vG, vM; varying vec4 vO;
void main() {
  vec3 q = mix(texture2D(map, vU.xy).rgb, texture2D(map, vU.zw).rgb, vO.x); float soft = smoothstep(-0.02, 0.10, vO.w) * vO.z;
  if (vB.w > 0.0) { float z = max(0.1, -vM.z), d = length(vM.xy / z - vB.xy) * vB.z / vB.w; soft *= 1.0 - 0.9 * (1.0 - smoothstep(0.15, 1.0, d)) * smoothstep(-0.3, 0.2, vB.z - z); }      // whatever is between the eye and the ball thins out round it: the ball can always be seen
  if (vU.y > 0.75) {      // fire: the hotter the whiter; soot in front of it takes light away
    float e = q.g * soft, h = clamp(q.r * 1.4 * vG.x, 0.0, 1.25), s = q.b * 0.45 * vG.y * soft; vec3 c = vec3(1.0, 0.09, 0.012) * smoothstep(0.02, 0.50, h) + vec3(0.0, 0.25, 0.0) * smoothstep(0.15, 0.95, h) + vec3(0.0, 0.22, 0.16) * smoothstep(0.80, 1.25, h); c *= 0.05 + 5.4 * h * h * h; c = mix(c, vC * dot(c, vec3(0.5, 0.4, 0.1)) * 1.6, vG.z);
    e *= vO.y; float a = clamp(e * 0.85 + s, 0.0, 0.94); gl_FragColor = vec4(c * e, a);
  } else {
    float A = q.g, a = (1.0 - pow(max(0.0, 1.0 - A * 0.985), max(0.02, vO.y))) * soft; if (a < 0.002) discard;
    float F = 1.02 - 0.38 * A, K = max(0.12, 1.25 - A * 1.02) * 1.25; vec3 c = max(vec3(0.0), q.b * vR + q.r * vT + F * vF + K * vK); gl_FragColor = vec4((vC * c + vG) * a, a);
  }
  #include <colorspace_fragment>
}`;

// ---- chunk: aS: length, width, height, turns per second; aC.w: shine (0..1), +2: ice, it lets light through; aD.rgb: glow (hot stone), aD.w: how long it stays
const CHUNK_V = PATH + LAMPS + FLIP + `varying vec3 vC, vN, vW; varying vec4 vG; varying float vS;
vec3 turn(vec3 v, vec3 n, float a) { float s = sin(a), c = cos(a); return v * c + cross(n, v) * s + n * dot(n, v) * (1.0 - c); }
void main() {
  float t = uT - aP.w, L = aV.w; if (t < 0.0 || t >= L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = t / L, sd = aM.w, tf = aM.z; vec3 p, v; path(t, p, v); float ta = min(t, tf > 0.0 ? tf + 0.25 : t); vec3 n = normalize(vec3(sin(sd * 71.0), cos(sd * 37.0), sin(sd * 113.0 + 1.0)) + 0.01); float a = sd * 40.0 + aS.w * 6.283 * ta;
  float sc = (1.0 - smoothstep(aD.w, 1.0, k)) * smoothstep(0.0, 0.03, k); vec3 q = turn(position * aS.xyz * sc, n, a), N = turn(normalize(normal / max(aS.xyz, vec3(1e-4))), n, a); vec4 w = modelMatrix * vec4(p + q, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * N; gl_Position = projectionMatrix * viewMatrix * w; vC = aC.rgb; vS = aC.w; vG = vec4(aD.rgb, 1.0 - k);
}`;
const CHUNK_F = LAMPS + `varying vec3 vC, vN, vW; varying vec4 vG; varying float vS;
void main() {
  vec3 n = normalize(vN), e = normalize(cameraPosition - vW), d, c = mix(uGr, uSk, n.y * 0.5 + 0.5), s = vec3(0.0); float ice = step(1.5, vS), sh = vS - ice * 2.0; vec3 fl = flare(vW, d);
  for (int i = 0; i < 4; i++) { vec3 l = i < 3 ? uLd[i] : d, q = i < 3 ? uLc[i] : fl; float o = dot(n, l); c += q * mix(max(0.0, o), 0.45 + 0.55 * abs(o), ice * 0.7); s += q * pow(max(0.0, dot(n, normalize(l + e))), mix(14.0, 60.0, sh)); }
  float f = pow(1.0 - max(0.0, dot(n, e)), 3.0); vec3 o = vC * c * 0.31831 + s * sh * (0.4 + 2.6 * ice) + (uSk * 0.31831) * f * (0.25 + ice) + vG.rgb * vG.a; gl_FragColor = vec4(o, 1.0);
  #include <colorspace_fragment>
}`;

// ---- leaf: position.x across, position.y along (-0.5..0.5); aS: length, width, bend, turns per second; aC.w: 0 paper, 1 petal, 2 blade, 3 fibre, 4 flake of ice; aW.w: how far it swings to the side; aD.rgb: what shines through; aD.w: how long it stays
const LEAF_V = PATH + LAMPS + FLIP + `varying vec3 vC, vG; varying vec3 vU; varying float vA;
vec3 turn(vec3 v, vec3 n, float a) { float s = sin(a), c = cos(a); return v * c + cross(n, v) * s + n * dot(n, v) * (1.0 - c); }
void main() {
  float t = uT - aP.w, L = aV.w; if (t < 0.0 || t >= L) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = t / L, sd = aM.w, tf = aM.z, K = aC.w, r = hash(sd); vec3 p, v; path(t, p, v); float down = tf > 0.0 ? smoothstep(tf - 0.12, tf + 0.10, t) : 0.0, ta = min(t, tf > 0.0 ? tf : t), sw = aW.w * min(1.0, ta * 1.6);
  p.x += sin(ta * (2.1 + r) + sd * 6.0) * sw; p.z += cos(ta * (1.7 + r) + sd * 9.0) * sw * 0.8;
  float w = aS.w * 6.283; vec3 q = vec3(position.x * aS.y, 0.0, position.y * aS.x), N = vec3(0.0, 1.0, 0.0); float b = aS.z * (1.0 + 0.4 * sin(ta * 9.0 + sd * 30.0)) * (1.0 - 0.75 * down), h = position.y * 2.0; q.y += b * aS.x * (h * h - 0.33); N = normalize(vec3(0.0, 1.0, -4.0 * b * position.y));
  float roll = sd * 50.0 + w * ta * (0.7 + 0.6 * r), lean = 0.9 * sin(ta * (1.3 + r * 1.4) * 2.0 + sd * 12.0) + (r - 0.5), yaw = sd * 90.0 + ta * (r - 0.5) * 5.0; roll = mix(roll, floor(roll / 3.1416 + 0.5) * 3.1416 + (r - 0.5) * 0.10, down); lean *= 1.0 - down * 0.96;
  q = turn(turn(turn(q, vec3(0.0, 0.0, 1.0), roll), vec3(1.0, 0.0, 0.0), lean), vec3(0.0, 1.0, 0.0), yaw); N = turn(turn(turn(N, vec3(0.0, 0.0, 1.0), roll), vec3(1.0, 0.0, 0.0), lean), vec3(0.0, 1.0, 0.0), yaw);
  p.y = max(p.y, ${FLOOR.toFixed(3)} + abs(q.y) * down); vec4 W = modelMatrix * vec4(p + q, 1.0); vec3 n = normalize(mat3(modelMatrix) * N), e = normalize(cameraPosition - W.xyz), d; if (dot(n, e) < 0.0) n = -n; vec4 m = viewMatrix * W; float z = max(0.1, -m.z), px = min(aS.x, aS.y) * uH / z; gl_Position = projectionMatrix * m;
  vec3 c = mix(uGr, uSk, n.y * 0.5 + 0.5) * 1.1, g = vec3(0.0), s = vec3(0.0), fl = flare(W.xyz, d); for (int i = 0; i < 4; i++) { vec3 l = i < 3 ? uLd[i] : d, u = i < 3 ? uLc[i] : fl; float o = dot(n, l); c += u * max(0.0, o); g += u * max(0.0, -o); s += u * pow(max(0.0, dot(n, normalize(l + e))), K > 3.5 ? 70.0 : 22.0); }
  vC = aC.rgb * c * 0.31831; vG = aD.rgb * (g + 0.3 * uSk) * 0.31831 + s * (K > 3.5 ? 4.0 : K > 0.5 ? 0.06 : 0.10); vU = vec3(position.x * 2.0, position.y * 2.0, K); vA = (1.0 - smoothstep(aD.w, 1.0, k)) * smoothstep(0.0, 0.02, k) * smoothstep(0.3, 1.0, z) * clamp(px / 1.1, 0.25, 1.0);
}`;
const LEAF_F = `varying vec3 vC, vG; varying vec3 vU; varying float vA;
void main() {
  float x = vU.x, y = vU.y, K = vU.z, d = 1.0;
  if (K > 3.5) { float a = atan(y, x), r = length(vU.xy); a = abs(mod(a, 1.0472) - 0.5236); d = 0.92 - r * cos(0.5236 - a) / 0.866 * 0.95; }
  else if (K > 0.5 && K < 1.5) { float h = y * 0.5 + 0.5, w = 0.98 * pow(sin(3.1416 * pow(clamp(h, 0.0, 1.0), 0.78)), 0.72); d = min(w - abs(x), h > 0.8 ? 1.0 - (h - 0.80) * 5.0 * (1.1 - abs(x) * 2.2) : 1.0); }
  else if (K > 1.5 && K < 2.5) { float h = y * 0.5 + 0.5; d = pow(1.0 - h, 0.6) * smoothstep(0.0, 0.08, h) - abs(x); }
  float a = clamp(d / max(fwidth(d), 1e-4) + 0.5, 0.0, 1.0) * vA; if (a < 0.01) discard; float v = K > 0.5 && K < 1.5 ? 0.88 + 0.12 * cos(x * 22.0) * (1.0 - y * 0.5) : K > 1.5 && K < 2.5 ? 0.82 + 0.18 * abs(x) : 1.0; vec3 c = (vC + vG) * v; gl_FragColor = vec4(c * a, a);
  #include <colorspace_fragment>
}`;

const strip = n => { const P = [], I = []; for (let i = 0; i <= n; i++) { P.push(i / n, -1, 0, i / n, 1, 0); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } return { P, I }; };
const quad = () => ({ P: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], I: [0, 1, 2, 0, 2, 3] });
const sheet = n => { const P = [], I = []; for (let i = 0; i <= n; i++) { P.push(-0.5, i / n - 0.5, 0, 0.5, i / n - 0.5, 0); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } } return { P, I }; };
function stone() {      // a rough lump: a ball of twenty faces with some corners knocked in, every face flat
  const g = new THREE.IcosahedronGeometry(0.5, 0), a = g.attributes.position, h = (x, y, z) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return q - Math.floor(q); }; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 0.72 + 0.5 * h(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)); a.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return { P: Array.from(a.array), N: Array.from(g.attributes.normal.array), I: Array.from({ length: a.count }, (_, i) => i) };
}

// the sheet and three smaller sizes of it: halved step by step, so that no picture runs into its neighbour (with only these the graphics chip never goes further down)
function loadSheet(U, src) {
  new THREE.ImageLoader().load(src, im => {
    const M = [im]; for (let w = im.width >> 1, h = im.height >> 1, k = 0; k < 3; k++, w >>= 1, h >>= 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(M[k], 0, 0, w, h); M.push(c); }
    const t = new THREE.Texture(im); t.mipmaps = M; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; U.map.value = t;
  });
}

export function createVfx(scene, G = {}) {
  const U = { uT: { value: 0 }, uH: { value: 800 }, uB: { value: 1 }, uA: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -5, 0)) }, uWd: { value: new THREE.Vector3() }, map: { value: null }, uGw: { value: GROW.map(q => new THREE.Vector2(...q)) },
    uLd: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 1, 0)) }, uLc: { value: [0, 1, 2].map(() => new THREE.Color(0)) }, uSk: { value: new THREE.Color(1, 1, 1) }, uGr: { value: new THREE.Color(0.3, 0.3, 0.3) }, uFl: { value: new THREE.Vector4(0, 0, 0, 0) }, uFc: { value: new THREE.Color(1, 1, 1) }, uPl: { value: 1 }, uBl: { value: new THREE.Vector4(0, 0, 0, 0) } };
  loadSheet(U, G.sheet || 'img/puffs.webp?v=p0bdb459');
  let T = 0, Q = 1; const pools = [], OVER = { transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  // the lamps as they are at this moment (js: the lights of the stadium go down for a super shot)
  const _a = new THREE.Vector3(); function lamps() {
    const L = G.lights; if (!L) return; const h = L[0]; U.uSk.value.copy(h.color).multiplyScalar(h.intensity); U.uGr.value.copy(h.groundColor).multiplyScalar(h.intensity);
    for (let i = 0; i < 3; i++) { const l = L[i + 1]; if (!l) { U.uLc.value[i].setRGB(0, 0, 0); continue; } _a.copy(l.position).sub(l.target.position); _a.x = -_a.x; U.uLd.value[i].copy(_a).normalize(); U.uLc.value[i].copy(l.color).multiplyScalar(l.intensity); }
  }
  function pool(name, max, long, geo, vs, fs, mat, order, mirror) {      // long: so many places are kept for what lives for seconds, or a few fountains would write over the paper that is still in the air
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * ST), ST, 1), A = buf.array, g = new THREE.InstancedBufferGeometry(); buf.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < max; i++) { A[i * ST + 3] = -99; A[i * ST + 7] = 0.001; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(geo.P), 3)); if (geo.N) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(geo.N), 3)); g.setIndex(geo.I); ['aP', 'aV', 'aC', 'aD', 'aS', 'aM', 'aW'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = max;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: vs, fragmentShader: fs }, OVER, mat))); m.frustumCulled = false; m.renderOrder = order; m.name = 'fx-' + name; m.visible = false; if (mirror) m.layers.enable(1); scene.add(m);
    m.onBeforeRender = (r, s, cam) => { const t = r.getRenderTarget(); U.uH.value = cam.projectionMatrix.elements[5] * (t ? t.height : r.domElement.height) * 0.5; lamps(); m.material.uniformsNeedUpdate = true; };
    const lf = name === 'dot', R = [{ o: lf ? 0 : max - long, n: long, at: 0, s: 0, a: -1, b: -1 }, { o: lf ? long : 0, n: max - long, at: 0, s: 0, a: -1, b: -1 }], q = { name, max, A, buf, m, g, R, last: -1, all: false, hi: 0 }; g.instanceCount = 1; buf.onUpload(() => { q.all = false; for (const r of R) r.a = r.b = -1; }); pools.push(q); return q;
  }
  const POOL = {
    chunk: pool('chunk', 420, 0, stone(), CHUNK_V, CHUNK_F, { transparent: false, depthWrite: true, blending: THREE.NoBlending, side: THREE.FrontSide }, 0, false),
    leaf: pool('leaf', 1300, 900, sheet(5), LEAF_V, LEAF_F, {}, 5, false),
    puff: pool('puff', 280, 40, quad(), PUFF_V, PUFF_F, {}, 6, false),
    thread: pool('thread', 1900, 0, strip(7), THREAD_V, THREAD_F, {}, 7, true),
    dot: pool('dot', 1100, 260, quad(), DOT_V, DOT_F, {}, 7, true)
  };
  const K = { thread: { LINE: 0, BOLT: 1, TIE: 2 }, dot: { GLOW: 0, GLINT: 1, DROP: 2, PATCH: 3, DISC: 4 }, puff: BOOK, chunk: {}, leaf: { PAPER: 0, PETAL: 1, BLADE: 2, FIBRE: 3, FLAKE: 4 } };
  const C = new THREE.Color(), lin = (hex, k = 1) => { C.set(hex); return [C.r * k, C.g * k, C.b * k]; };
  /* a style. p: which kind; k: which sort of it; c: colours (one is picked), hot: how bright; e, eh: colour at the end; l: life [from, to]; s: size [birth, death]; sr: how much sizes differ; g, d: gravity, drag; sp: turns per second; h: how long it stays (0-0.98)
     w: [how far it is whirled about, whirls a second]; b: how well it bounces (0: it does not know the court); x: the third number of the size (thread: length in seconds, puff: thickness, chunk: length [from, to] is s, width and height x) ; y: the fourth */
  const sty = o => { const q = Object.assign({ p: 'dot', k: 0, hot: 1, l: [0.4, 0.6], s: [0.1, 0], sr: 0.35, g: 0, d: 0, sp: 0, h: 0, w: null, b: 0, x: 0, y: 0, f: 0 }, o); q.P = POOL[q.p]; q.C = q.c.map(x => Array.isArray(x) ? x : lin(x, q.hot)); q.E = q.e ? q.e.map(x => Array.isArray(x) ? x : lin(x, q.eh ?? q.hot * 0.6)) : null; return q; };
  function floorAt(y, vy, gr, d, life) {      // when it reaches the court
    if (!(gr < 0)) return NONE; const h = y - FLOOR; if (h <= 0) return 0.001; let t = (vy + Math.sqrt(vy * vy - 2 * gr * h)) / -gr; if (!d) return t;
    for (let i = 0; i < 7; i++) { const x = Math.exp(-d * t), e = (1 - x) / d, f = h + vy * e + gr / d * (t - e), v = vy * x + gr * e; if (v > -1e-3) { t += 0.1; continue; } t = Math.max(0.001, t - f / v); if (t > life + 1) break; } return t;
  }
  // the first place where nobody lives any more (v137: before, they went round in a ring, and the chip worked through all places for a handful of sparks); if all are taken, one after the other
  const slot = (P, R) => { const A = P.A; let k = P.name === 'puff' ? R.n : R.s; for (; k < R.n; k++) { const e = (R.o + k) * ST; if (A[e + 3] + A[e + 7] <= T) { R.s = k + 1; return k; } } R.s = R.n; k = R.at; R.at = (k + 1) % R.n; return k; };      // (smoke still goes round: who comes later lies over who was there before)
  // one particle; k: scales its size; ago: it was born that long before now; mode: -1..-4 drawn in to anchor 0..3, -11..-14 goes along with it; col: a colour of its own (linear, three numbers)
  function put(q, x, y, z, vx = 0, vy = 0, vz = 0, k = 1, ago = 0, mode = 0, col = null) {
    if (Q <= 0) return; const P = q.P, life = q.l[0] + (q.l[1] - q.l[0]) * rnd(), R = P.R[0].n && life > 2.4 ? P.R[0] : P.R[1], A = P.A, j = R.o + slot(P, R), i = j * ST, c = col || q.C[(rnd() * q.C.length) | 0], e = q.E ? q.E[(rnd() * q.E.length) | 0] : c, sz = k * (1 + (rnd() * 2 - 1) * q.sr), dead = T - ago + life, seed = rnd(), sp = q.sp ? q.sp * (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd()) : 0;
    A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = T - ago; A[i + 4] = vx; A[i + 5] = vy; A[i + 6] = vz; A[i + 7] = life; A[i + 8] = c[0]; A[i + 9] = c[1]; A[i + 10] = c[2]; A[i + 11] = q.k; A[i + 12] = e[0]; A[i + 13] = e[1]; A[i + 14] = e[2]; A[i + 15] = q.h;
    let a = q.s[0] * sz, b = q.s[1] * sz, u = q.x, w = q.y;
    if (q.p === 'puff') { A[i + 11] = q.k + (rnd() < 0.5 ? 8 : 0) + 16 * Math.round(2 * (q.far || 0)); w = sp; if (q.k === 3) { A[i + 12] = q.heat ?? 1; A[i + 13] = q.soot ?? 1; A[i + 14] = q.tint ?? 0; A[i + 15] = q.wide ?? 1; } else if (!q.E) A[i + 12] = A[i + 13] = A[i + 14] = 0; }
    else if (q.p === 'chunk') { const m = (q.s[0] + (q.s[1] - q.s[0]) * rnd() ** 2) * k; a = m; b = m * (q.x || 0.7) * (0.75 + 0.5 * rnd()); u = m * (q.y || 0.6) * (0.75 + 0.5 * rnd()); w = sp; if (!q.E) A[i + 12] = A[i + 13] = A[i + 14] = 0; }
    else if (q.p === 'leaf') { u = q.x * (0.5 + rnd()); w = sp; if (!q.E) { A[i + 12] = c[0] * 0.5; A[i + 13] = c[1] * 0.5; A[i + 14] = c[2] * 0.5; } }
    else if (q.p === 'dot') w = sp;
    A[i + 16] = a; A[i + 17] = b; A[i + 18] = u; A[i + 19] = w; A[i + 20] = q.g; A[i + 21] = q.d; A[i + 22] = mode || (q.b && q.p !== 'puff' ? floorAt(y, vy, q.g, q.d, life) : NONE); A[i + 23] = seed; A[i + 24] = q.w ? q.w[0] * (0.5 + rnd()) : 0; A[i + 25] = q.w ? q.w[1] * (0.7 + 0.6 * rnd()) : 0; A[i + 26] = q.b; A[i + 27] = q.f;
    if (R.a < 0 || j < R.a) R.a = j; if (j > R.b) R.b = j; if (j >= P.hi) P.hi = j + 1; if (dead > P.last) P.last = dead;
  }
  const n = x => { x *= Q; return x <= 0 ? 0 : (x | 0) + (rnd() < x % 1 ? 1 : 0); };      // how many, at the present quality
  const gs = () => (rnd() + rnd() + rnd()) * 2 / 1.5 - 2;      // about -2..2, mostly near 0
  // thrown: along d with a spread; all round; outwards over the ground
  const cone = (q, m, x, y, z, d, sp, wide, k = 1) => { for (let i = n(m); i > 0; i--) { const v = sp * (0.25 + 0.95 * rnd() ** 1.5); put(q, x, y, z, d.x * v + gs() * wide * sp * 0.5, d.y * v + gs() * wide * sp * 0.5, d.z * v + gs() * wide * sp * 0.5, k); } };
  const ball = (q, m, x, y, z, sp, up = 0, k = 1) => { for (let i = n(m); i > 0; i--) { const u = rnd() * 2 - 1, a = rnd() * 6.283, w = Math.sqrt(1 - u * u), v = sp * (0.3 + 0.7 * rnd()); put(q, x, y, z, Math.cos(a) * w * v, u * v + up, Math.sin(a) * w * v, k); } };
  const out = (q, m, x, y, z, sp, up, k = 1, r = 0.05) => { for (let i = n(m); i > 0; i--) { const a = rnd() * 6.283, v = sp * (0.4 + 0.7 * rnd()); put(q, x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * v, up * (0.3 + 0.9 * rnd()), Math.sin(a) * v, k); } };
  let seen = -9; const jobs = [], FLR = { t: 9, T: 1, k: 0 };
  return {
    pools, U, K, POOL, sty, put, n, lin, cone, ball, out, gs,
    get q() { return Q; }, set q(v) { Q = v; }, get t() { return T; }, get live() { let k = 0; for (const P of pools) for (let i = 0; i < P.max; i++) if (P.A[i * ST + 3] + P.A[i * ST + 7] > T && P.A[i * ST + 3] <= T) k++; return k; },
    anchor(i, x, y, z) { U.uA.value[i].set(x, y, z); }, wind(x, z) { U.uWd.value.set(x, 0, z); }, see(x, y, z) { U.uBl.value.set(x, y, z, 1); seen = T; },      // see: where the ball is
    // something burns or flashes here: dust, stones and paper near it are lit (one at a time, the strongest)
    flare(x, y, z, col, k, T_) { const now = FLR.k * Math.max(0, 1 - FLR.t / FLR.T); if (Q <= 0 || k < now * 0.8) return; Object.assign(FLR, { t: 0, T: T_, k }); U.uFl.value.set(-x, y, z, k); U.uFc.value.set(col); },
    // f(dt, age) is called every frame for a while: fountains, rockets
    job(life, f, wait = 0) { if (jobs.length < 40) jobs.push({ t: -wait, life, f }); },
    clear() { jobs.length = 0; FLR.t = 9; U.uFl.value.w = 0; for (const P of pools) { for (let i = 0; i < P.max; i++) P.A[i * ST + 3] = -99; P.all = true; P.last = -1; P.hi = 0; P.R[0].s = P.R[1].s = 0; P.m.visible = false; } },
    tick(dt) {
      if (dt > 0) { T += dt; for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; j.t += dt; if (j.t >= j.life) { jobs.splice(i, 1); continue; } if (j.t >= 0) j.f(dt, j.t); } FLR.t += dt; const u = Math.max(0, 1 - FLR.t / FLR.T); U.uFl.value.w = FLR.k * u * u * (0.88 + 0.12 * Math.sin(T * 47)); }
      if (T > 600) { for (const P of pools) { for (let i = 0; i < P.max; i++) P.A[i * ST + 3] -= T; P.last -= T; P.all = true; } seen -= T; T = 0; }      // start the clock again before it gets coarse
      U.uBl.value.w = Math.min(1, Math.max(0, 1 - (T - seen - 0.08) / 0.2)); U.uT.value = T; for (const P of pools) { P.m.visible = P.last > T; P.R[0].s = P.R[1].s = 0; if (!P.m.visible) P.hi = 0; else { const A = P.A; while (P.hi > 0 && A[(P.hi - 1) * ST + 3] + A[(P.hi - 1) * ST + 7] <= T) P.hi--; } }
    },
    // what was born since the last picture goes to the graphics chip, one piece from each half
    send() {
      for (const P of pools) {
        const { buf, R, max } = P; P.g.instanceCount = Math.max(1, P.hi); if (!P.all && R[0].a < 0 && R[1].a < 0) continue; buf.clearUpdateRanges(); if (P.all) buf.addUpdateRange(0, max * ST);
        else for (const r of R) if (r.a >= 0) buf.addUpdateRange(r.a * ST, (r.b - r.a + 1) * ST);
        buf.needsUpdate = true;
      }
    }
  };
}
