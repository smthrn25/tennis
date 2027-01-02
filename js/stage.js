// The light of a match. At night the court is a lit stage: the stands lie in the dark, coloured spots travel over them,
// beams stand in the air, phones glitter in the crowd, the LED boards answer to what happens and a hard court mirrors it
// all. The game only says what has happened (cue) and how tense it is (tension); how that looks is decided here.
// While the ball is in play everything calms down, so that nothing competes with the ball.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2, NS = 3, es = t => t * t * (3 - 2 * t);
const arr = f => Array.from({ length: NS }, f);
export const U = {
  uHouse: { value: 1 }, uPool: { value: 0 }, uSP: { value: arr(() => V(0, 30, 0)) }, uSD: { value: arr(() => V(0, -1, 0)) }, uSC: { value: arr(() => V(0, 0, 0)) },
  uMir: { value: null }, uMirD: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirK: { value: V(0, 0, 0) }, uT: { value: 0 },
  uEv: { value: new THREE.Vector4(0, 0, 0, 0) }, uEA: { value: C('#d8ef3a') }, uEB: { value: C('#ffffff') }, uEvT: { value: null }, uEvN: { value: 3 },
  // what happens on the court (js/paint.js), in the game's own x and z. uWv: where the wave of colour starts, how far its front and its tail have come (m); uWvK: how strong on the floor, in the stands, at its edge, and the time of the boxes (-1: none)
  uWv: { value: new THREE.Vector4(0, 0, 0, -2) }, uShot: { value: 0 }, uWvK: { value: new THREE.Vector4(0, 0, 0, -1) }, uWvC: { value: C('#e3f73c') }, uWvD: { value: C('#0e1f66') },
  // light along the lines: from where, how far it is, how bright. The word on the ground: its sheet; its middle and half its size; the side it is read from, how far the can has come, if there is one, how many letters. uNz: what makes paint look like paint
  uLp: { value: new THREE.Vector4(0, 0, 0, 0) }, uWdT: { value: null }, uWdP: { value: new THREE.Vector4(0, 0, 1, 1) }, uWdK: { value: new THREE.Vector4(-1, 0, 0, 0) }, uWdC: { value: C('#f6f9ff') }, uNz: { value: null },
  // the light on the ground of an arena (js/arena.js), worked out before: its picture; which end one looks from, if there is one, how far the shadows reach (1: as they are, more: as in the evening, less: noon), how much of it comes straight from the sun or the lamps; between which brightnesses the sun begins
  // the star map under the feet of whoever has a super shot ready: x, z, how big (m), how far its ring has turned; its colour and brightness; its picture (red, green: the figures of the two players' signs, blue: the ring)
  uSn: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uSnC: { value: [C('#ffb060'), C('#8ac8ff')] }, uMap: { value: null }, uSd: { value: 1 },
  // what an element does to the ground (js/elem.js): where (x, z), how far it has spread (m), how strong; which (0 fire, 1 earth, 2 wind, 3 water), its age (s), a turn, how much of the light is out. uEt: cracks, clouds, ripples
  uEm: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uEk: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uEt: { value: null },
  // the stadium goes dark for a super shot: how dark; the colour of the light that is left; where the guardian stands and where the ball is (in the world), and how bright they are
  uDark: { value: 0 }, uDkC: { value: C('#ff7a2a') }, uDkG: { value: new THREE.Vector4(0, 13, 33, 0) }, uDkB: { value: new THREE.Vector4(0, 1, 0, 0) },
  uGs: { value: null }, uGsK: { value: new THREE.Vector4(1, 0, 1, 0.7) }, uGsV: { value: new THREE.Vector2(0.24, 0.44) }, uSw: { value: null }, uSwK: { value: 0 }
};
export const LMK = 2.2;      // (how bright white is in those pictures: the same number in tools/blender/arena.py and tools/arena_tex.py)
const WAVE = `uniform vec4 uWv, uWvK; uniform vec3 uWvC, uWvD;
      float wave(vec2 p) { float d = distance(p, uWv.xy); return (1.0 - smoothstep(uWv.z - 0.5, uWv.z, d)) * smoothstep(uWv.w - 0.5, uWv.w, d); }
      float waveRim(vec2 p) { float d = distance(p, uWv.xy), a = max(uWv.z - d, 0.0) * 0.55 + step(uWv.z, d) * 40.0, b = max(d - uWv.w, 0.0) * 0.8 + step(d, uWv.w) * 40.0; return exp(-a) + 0.7 * exp(-b) * step(0.0, uWv.w); }
`;
const SPOTS = `uniform float uHouse, uShot; uniform vec3 uSP[${NS}], uSD[${NS}], uSC[${NS}];
      vec3 spots(vec3 p) { vec3 c = vec3(0.0); for (int i = 0; i < ${NS}; i++) { vec3 v = p - uSP[i]; float z = dot(v, uSD[i]), r = length(v - uSD[i] * z), R = 0.7 + z * 0.15; c += uSC[i] * (1.0 - smoothstep(R * 0.25, R, r)) * step(0.0, z); } return c; }
      `;
const DARK = `uniform float uDark; uniform vec3 uDkC; uniform vec4 uDkG, uDkB;
      vec3 dark(vec3 c, vec3 p) { if (uDark <= 0.0) return c; vec3 a = p - uDkG.xyz, b = p - uDkB.xyz; float k = uDkG.w / (1.0 + dot(a, a) * 0.0022) + uDkB.w / (1.0 + dot(b, b) * 0.22); return mix(c, c * 0.06 + mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))), 0.35) * uDkC * k, uDark); }
      `;
export const GL = WAVE + SPOTS + DARK;      // (for materials that are written out in full: js/arena.js)
// A picture that changes during a match (the score, the count of a rally, the word on the boards). It is painted by the processor and sent as plain figures: an iPhone that is asked to take
// a canvas as a texture first has to wait for the canvas, which lives with the graphics chip, and the chip is busy just then (v138).
export function sheet(w, h, space, aniso = 1, mips = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), px = new Uint8Array(w * h * 4), t = new THREE.DataTexture(px, w, h);
  t.colorSpace = space; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.anisotropy = aniso; t.userData.canvas = c;
  t.userData.send = () => { const s = g.getImageData(0, 0, w, h).data, r = w * 4; for (let y = 0; y < h; y++) px.set(s.subarray(y * r, y * r + r), (h - 1 - y) * r); t.needsUpdate = true; }; t.userData.send(); return t;
}
export const MIRROR = 1;      // the layer of everything that is seen in the floor

/* ---------------- materials ---------------- */
const VW = s => 'varying vec3 vWp;\n' + s.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWp = (modelMatrix * wq).xyz; }');
function patch(m, key, f) {
  const old = m.onBeforeCompile, k0 = m.customProgramCacheKey, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
  m.onBeforeCompile = (sh, r) => { if (old) old.call(m, sh, r); Object.assign(sh.uniforms, U); f(sh); }; m.customProgramCacheKey = () => (own ? k0.call(m) : '') + key; return m;
}
// anything standing round the court: lit by what spills over from it, less and less with the distance, and by the spots
export function inStand(m) {
  return patch(m, '|stand', sh => { sh.vertexShader = VW(sh.vertexShader);
    sh.fragmentShader = GL + `varying vec3 vWp;
      float house(vec3 p) { vec2 d = max(abs(p.xz) - vec2(12.6, 17.8), 0.0); return mix(uHouse, 1.0, exp(-dot(d, d) * 0.035 - max(p.y - 1.4, 0.0) * 0.16)); }
      ` + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * mix(house(vWp), 1.0, uShot) + diffuseColor.rgb * spots(vWp) * (1.0 - 0.7 * uShot);\nif (uWvK.y > 0.0) { vec2 wp = vec2(-vWp.x, vWp.z); outgoingLight += (0.10 + diffuseColor.rgb) * uWvC * uWvK.y * (1.0 - 0.75 * uShot) * (0.45 * wave(wp) + 1.1 * waveRim(wp)); }\noutgoingLight = dark(outgoingLight, vWp);\n#include <opaque_fragment>'); });
}
// what an element leaves on the ground: fire burns cracks into it, earth breaks it up, wind combs it, water floods it. c: the light of the ground, changed here; returns how wet it is
const ELEM = `uniform vec4 uEm[3], uEk[3]; uniform sampler2D uEt;
      float elem(inout vec3 c, vec2 gp, vec3 cam, vec3 gE) { float wet = 0.0;
        for (int i = 0; i < 3; i++) { vec4 e = uEm[i], h = uEk[i]; vec2 q = gp - e.xy; float d = length(q); if (e.w <= 0.0 || d > e.z * 1.25) continue; float t = h.y, R = e.z; vec3 b = texture2D(uEt, q * 0.055 + h.z).rgb, a = texture2D(uEt, (q + (b.g - 0.5) * 0.5) * 0.17 + h.z).rgb; float m = (1.0 - smoothstep(R * 0.62, R, d + (b.g - 0.5) * R * 0.55)) * e.w, in_ = exp(-d * d / (R * R * 0.16));
          if (h.x < 0.5) { float fl = 0.62 + 0.38 * sin(t * 7.0 + b.g * 21.0 + d * 2.0), k = max(1.0 - smoothstep(0.02, 0.15 + 0.12 * in_, a.r), 0.55 * (1.0 - smoothstep(0.02, 0.10, b.r))), g = pow(a.g, 2.2) * in_; c *= 1.0 - 0.74 * m; vec3 f = mix(vec3(1.0, 0.16, 0.015), vec3(1.0, 0.62, 0.18), smoothstep(0.35, 1.0, k * (0.6 + in_))); c += f * m * (k * k * 2.6 * fl + g * 1.5 + 0.10 * in_); }
          else if (h.x < 1.5) { float w = 0.05 + 0.13 * in_, k = 1.0 - smoothstep(w * 0.3, w, a.r), k2 = 1.0 - smoothstep(0.015, 0.075, b.r), li = texture2D(uEt, (q + (b.g - 0.5) * 0.5 + 0.10) * 0.17 + h.z).r - a.r, cr = max(k, k2 * 0.9); c *= mix(1.0, 0.90 + 1.1 * clamp(li * 2.2, -0.3, 0.4), m); c = mix(c, vec3(0.012, 0.009, 0.006), cr * m * 0.94); c += vec3(1.0, 0.62, 0.20) * m * k * in_ * 2.8 * exp(-t * 0.8) + c * 0.45 * m * (1.0 - cr) * smoothstep(0.5, 0.8, b.g); }
          else if (h.x < 2.5) { float an = atan(q.y, q.x) / 6.2831853, l = log(d + 0.35); float s = texture2D(uEt, vec2(an * 2.0 + l * 0.62 - t * 0.55, l * 0.30 + t * 0.10)).g, s2 = texture2D(uEt, vec2(an * 5.0 + l * 1.3 - t * 1.2, l * 0.16 + 0.4)).g; float k = smoothstep(0.52, 0.78, s) * 0.8 + smoothstep(0.58, 0.80, s2); k *= smoothstep(0.0, 0.5, d); c = mix(c, c * 0.80, m * 0.7) + vec3(0.55, 1.0, 0.82) * m * k * (0.16 + 0.55 * exp(-t * 0.9)) + vec3(0.40, 1.0, 0.76) * m * 0.22 * exp(-abs(d - R * 0.72) * 3.0); }
          else { vec2 w1 = texture2D(uEt, q * 0.13 + vec2(t * 0.035, -t * 0.028)).gb, w2 = texture2D(uEt, q * 0.11 - vec2(t * 0.03, t * 0.037) + 0.4).gb; float rp = 0.0; for (int j = 0; j < 3; j++) { float r0 = (t - float(j) * 0.34) * 2.7; rp += exp(-abs(d - r0 + (w1.x - 0.5) * 0.3) * 6.5) * step(0.0, r0) * exp(-r0 * 0.24); } float ca = pow(max(0.0, 1.0 - abs(w1.x - w2.x) * 3.2), 9.0) * 0.6 + w1.y * w2.y * 1.6; vec3 v = normalize(cam - vec3(-gp.x, 0.0, gp.y)); float fr = pow(1.0 - v.y, 3.0); c = mix(c, c * vec3(0.24, 0.42, 0.58) + vec3(0.004, 0.030, 0.062), m * 0.94); c += m * (vec3(0.18, 0.62, 1.0) * ca * 0.42 + vec3(0.62, 0.90, 1.0) * rp * 0.95 + vec3(0.10, 0.22, 0.34) * fr) * (0.35 + 0.65 * min(gE.g, 1.0)); c += vec3(0.7, 0.92, 1.0) * 0.5 * smoothstep(0.35, 0.5, m) * (1.0 - smoothstep(0.5, 0.8, m)) * smoothstep(0.45, 0.75, b.g) * e.w; wet = max(wet, m); } }
        return wet; }
`;
// the floor: brightest where the match is, and polished if there is a mirror picture for it. grain: glsl, 0..1
export function onFloor(m, grain = '0.5') {
  return patch(m, '|floor', sh => { sh.vertexShader = VW(sh.vertexShader);
    sh.fragmentShader = WAVE + DARK + ELEM + `varying vec3 vWp; uniform float uPool; uniform sampler2D uMir, uMirD, uWdT, uNz; uniform mat4 uMirM; uniform vec3 uMirK, uWdC; uniform sampler2D uGs, uSw; uniform float uSwK; uniform vec4 uSn[2]; uniform vec3 uSnC[2]; uniform sampler2D uMap; uniform vec4 uLp, uWdP, uWdK, uGsK; uniform vec2 uGsV; uniform float uSd; float gLn = 0.0, gWet = 0.0;      // (gLn: how much of a white line is here, set by the court; gWet: fresh paint)
      ` + sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec2 pd = max(abs(vWp.xz) - vec2(4.6, 10.4), 0.0), gp = vec2(-vWp.x, vWp.z); vec3 gE = vec3(clamp(dot(outgoingLight, vec3(0.3, 0.6, 0.1)) / max(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), 0.02), 0.0, 1.4));
        if (uGsK.y > 0.0) {      // the light on the ground is baked (img/ground-*); the shadows of the players are taken out of what the sun gives
          vec2 sn = vec2(-vWp.x, -vWp.z) * uGsK.x; vec3 G = texture2D(uGs, clamp(vec2((sn.x + 15.0) / 30.0, 0.5 - sn.y / 37.77), 0.003, 0.997)).rgb; float lo = 0.0, hi = 0.0;
          #if NUM_DIR_LIGHTS > 0
          for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float e = dot(directionalLights[i].color, vec3(0.3, 0.6, 0.1)) * max(dot(normal, directionalLights[i].direction), 0.0) * RECIPROCAL_PI; hi += e; lo += i > 0 ? e : 0.0; }
          #endif
          float s = clamp((dot(reflectedLight.directDiffuse, vec3(0.3, 0.6, 0.1)) / max(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)), 0.001) - lo) / max(hi - lo, 0.001), 0.0, 1.0), v = smoothstep(uGsV.x, uGsV.y, dot(G, vec3(0.3, 0.6, 0.1))); gE = G * ${LMK.toFixed(2)} * (1.0 - uGsK.w * v * (1.0 - s)); outgoingLight = diffuseColor.rgb * gE + totalSpecular * v * s * 0.7; }
        if (uSwK > 0.001) {      // a point is over: the shadows of an arcade shoot across the court (js/paint.js; img/sweep.webp, z: how far they are stretched)
          vec2 sn = vec2(-vWp.x, -vWp.z) * uGsK.x; float d = sn.x + 15.0, k = uGsK.z, m = k >= 1.0 ? d / k : d < 7.0 * k ? d / k : 7.0 + (d - 7.0 * k) * 23.0 / (30.0 - 7.0 * k); float l = dot(texture2D(uSw, clamp(vec2(m / 30.0, 0.5 - sn.y / 37.77), 0.003, 0.997)).rgb, vec3(0.3, 0.6, 0.1)); outgoingLight *= mix(1.0, 0.26 + 0.74 * smoothstep(0.41, 0.57, l), uSwK); }
        outgoingLight *= 1.0 - uPool * smoothstep(0.0, 10.5, length(pd));
        outgoingLight = dark(outgoingLight, vWp); gWet = elem(outgoingLight, gp, cameraPosition, gE);
        for (int i = 0; i < 2; i++) { vec4 s = uSn[i]; vec2 q = gp - s.xy; float r = length(q) / max(s.z, 0.001); if (r < 1.0) { vec2 v = vec2(-q.x, q.y) * uSd / s.z * 0.5; float a = s.w, k = texture2D(uMap, mat2(cos(a), sin(a), -sin(a), cos(a)) * v + 0.5).b; vec3 f = texture2D(uMap, v + 0.5).rgb; k = max(k, i == 0 ? f.r : f.g); outgoingLight = mix(outgoingLight, outgoingLight * 0.62, 0.8 * (1.0 - smoothstep(0.86, 1.0, r))) + uSnC[i] * (k * 1.5 + 0.10 * exp(-r * r * 3.0) + 0.05 * (1.0 - smoothstep(0.93, 1.0, r))); } }
        if (uLp.w > 0.0) { float a = (distance(gp, uLp.xy) - uLp.z) * 0.62; outgoingLight += gLn * vec3(1.0, 1.0, 0.72) * uLp.w * exp(-a * a) * 2.4; }
        if (uWdK.z > 0.0 || uWvK.w >= 0.0) { vec4 n1 = texture2D(uNz, gp * vec2(0.36, 0.16)), n2 = texture2D(uNz, gp * vec2(0.075, 0.045) + 0.37);      // (longer than wide: from where one looks, a drop is round)
          float inC = step(abs(gp.x), 5.485) * step(abs(gp.y), 11.885), tz = uWvK.w; if (tz >= 0.0 && tz < 1.2 && inC > 0.5) { vec2 b = vec2(step(-4.115, gp.x) + step(0.0, gp.x) + step(4.115, gp.x), step(-6.4, gp.y) + step(0.0, gp.y) + step(6.4, gp.y)); float r = uWdK.x < 0.0 ? b.y : 3.0 - b.y, on = tz - r * 0.11 - b.x * 0.05; outgoingLight += uWdC * gE * step(0.0, on) * exp(-on * 8.0) * 0.40; }      // (box by box)
          if (uWdK.z > 0.0) { vec2 q = (gp - uWdP.xy) / uWdP.zw * -uWdK.x * 0.5 + 0.5; vec3 w = texture2D(uWdT, q).rgb * step(max(abs(q.x - 0.5), abs(q.y - 0.5)), 0.5);
            // the can goes over every letter in four strokes, there and back; the first drops, then more and more until it covers
            float N = uWdK.w, lx = q.x * N + (n2.g - 0.5) * 0.16, li = clamp(floor(lx), 0.0, N - 1.0), y = (1.0 - q.y) * 4.0 + (n1.g - 0.5) * 0.3 + (n2.g - 0.5) * 0.5, r = clamp(floor(y), 0.0, 3.0), x = clamp(lx - li, 0.0, 1.0), go = clamp((uWdK.y - (li + (r + mix(x, 1.0 - x, mod(r, 2.0))) * 0.25) / N) * N * 2.6, 0.0, 1.0);
            // the letter covers, its edge is eaten by single drops; round it hangs what the wind took: drops, fewer and fewer, and a breath of colour. Where two strokes meet the paint is thinner. It goes as it came: grain by grain
            float near = smoothstep(15.0, 5.0, distance(vWp, cameraPosition)), gr = mix(n1.r, texture2D(uNz, gp * vec2(1.02, 0.60) + 0.13).r, near), core = smoothstep(0.36, 0.62, w.g + (gr - 0.5) * 0.24), hz = smoothstep(0.0, 0.5, w.b) * (1.0 - 0.86 * smoothstep(0.42, 0.74, w.b)), band = smoothstep(0.18, 0.5, abs(fract((1.0 - q.y) * 4.0 + (n2.g - 0.5) * 0.14) - 0.5));
            float ink = max(core, max(0.9 * smoothstep(gr - 0.06, gr + 0.12, hz * 0.60), 0.44 * hz)) * smoothstep(gr * 0.72, gr * 0.72 + 0.28, go) * (1.0 - core * (0.085 * band + 0.05 * n2.a)) * smoothstep(gr * 0.8 - 0.1, gr * 0.8 + 0.1, uWvK.x * 1.1); gWet += ink * (1.0 - smoothstep(1.0, 2.2, uWdK.z));
            outgoingLight = mix(outgoingLight, uWdC * (0.88 + 0.22 * n2.b + 0.16 * (n1.g - 0.5)) * gE, ink * 0.97); } }
        if (uMirK.y > 0.0) { vec4 q = uMirM * vec4(vWp, 1.0); vec2 u = q.xy / q.w; float g = ${grain} - 0.5, c = normalize(cameraPosition - vWp).y, f = (uMirK.x + uMirK.y * pow(1.0 - c, 3.0)) * (1.0 + 1.6 * gWet); u += g * vec2(0.008, 0.022);
          // the further a thing is from the floor, the softer its reflection: 0.3 and 700 are the camera's near and far
          vec3 rd = normalize(vWp - cameraPosition), ra = max(abs(rd), 1e-4); float wall = min((15.0 - vWp.x * sign(rd.x)) / ra.x, (${(18.885).toFixed(3)} - vWp.z * sign(rd.z)) / ra.z);      // (as far as the boards at most: that changes smoothly over the floor)
          float dz = texture2D(uMirD, u).r, far = min(210.0 / (700.0 - dz * 699.7) - q.w, wall), lod = clamp(log2(1.0 + max(far, 0.0) * 1.1) * 1.25, 0.3, 5.6), o = 0.0022 * exp2(lod * 0.72);
          vec3 s = texture2D(uMir, u, lod).rgb * 0.28 + (texture2D(uMir, u + vec2(0.0, o), lod).rgb + texture2D(uMir, u - vec2(0.0, o), lod).rgb) * 0.20 + (texture2D(uMir, u + vec2(o * 0.8, -o * 2.2), lod).rgb + texture2D(uMir, u + vec2(-o * 0.8, o * 2.2), lod).rgb) * 0.16;
          outgoingLight += min(s, vec3(4.0)) * f * (1.0 + g * 0.9); } }
      #include <opaque_fragment>`); });
}
// an LED board, len x h metres: its picture, and over it whatever is announced
export function led(m, len, h, flip, cat) {
  return patch(m, '|led' + (flip ? 1 : 0) + (cat ? 'c' : ''), sh => { sh.uniforms.uLen = { value: len / h };
    sh.vertexShader = 'varying vec2 vB; uniform float uLen;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = vec2((1.0 - uv.x) * uLen, uv.y);');
    sh.fragmentShader = 'varying vec2 vB; uniform float uLen, uT; uniform vec4 uEv; uniform vec3 uEA, uEB, uWvD; uniform sampler2D uEvT; uniform float uEvN;\n' + sh.fragmentShader.replace('#include <map_fragment>', cat ? `#include <map_fragment>
      { vec3 b = diffuseColor.rgb;
        if (uEv.x > 0.0) { float t = uEv.z, m = abs(vB.x - uLen * 0.5), w = smoothstep(0.0, 1.2, t * 46.0 - m) * uEv.x, ch = fract(vB.x * 0.16 - t * uEv.y - abs(vB.y - 0.5) * 0.30), st = smoothstep(0.50, 0.53, ch) * (1.0 - smoothstep(0.80, 0.83, ch));
          float wd = texture2D(uEvT, vec2(vB.x / 16.0 - t * 0.05, vB.y)).r, edge = smoothstep(1.6, 0.0, abs(t * 46.0 - m)) * step(t, 1.2); vec3 e = mix(mix(uEA * 0.07, uEA * 0.62, st) * (0.75 + 0.25 * sin(t * uEv.w)), uEB * 1.35, wd) + edge * vec3(1.6); b = mix(b, e, w); }
        vec2 g = abs(fract(vB * 36.0) - 0.5); float far = smoothstep(0.22, 0.75, fwidth(vB.y * 36.0)); diffuseColor.rgb = b * mix(1.55 * (1.0 - smoothstep(0.26, 0.46, max(g.x, g.y))), 1.0, far); }` : `#include <map_fragment>
      { vec3 b = diffuseColor.rgb;      // (two flat colours by turns, a white line between them, the word in each in the colour of the other)
        if (uEv.x > 0.0) { float t = uEv.z, m = abs(vB.x - uLen * 0.5), w = smoothstep(0.0, 0.3, t * 46.0 - m) * uEv.x, u = vB.x / 16.0 - t * 0.022 * uEv.y, n = u * uEvN, od = step(0.5, fract(n * 0.5)), ln = 1.0 - smoothstep(0.0, 0.012, min(fract(n), 1.0 - fract(n)) - 0.006);
          float wd = texture2D(uEvT, vec2(u, vB.y)).r, fl = smoothstep(2.4, 0.0, abs(t * 46.0 - m)) * step(t, 1.2) + (1.0 - smoothstep(0.0, 0.16, fract(t * uEv.w * 0.16))) * 0.35 * step(t, 1.4); vec3 A = uEA * 0.95, D = uWvD * 0.9, e = mix(mix(A, D, od), mix(D, A, od), wd); e = mix(e, vec3(1.05), ln) + fl * vec3(1.3); b = mix(b, e, w); }
        vec2 g = abs(fract(vB * 36.0) - 0.5); float far = smoothstep(0.22, 0.75, fwidth(vB.y * 36.0)); diffuseColor.rgb = b * mix(1.55 * (1.0 - smoothstep(0.26, 0.46, max(g.x, g.y))), 1.0, far); }`); });
}

/* ---------------- the floor's mirror picture ---------------- */
// the players, the ball, the boards and the lamps, drawn once more from under the floor into a small picture with mipmaps
export class Mirror {
  constructor(kind) { this.kind = kind || { type: THREE.HalfFloatType }; this.cam = new THREE.PerspectiveCamera(); this.rt = null; this.on = false; this.clear = new THREE.Color(); this.cam.layers.set(MIRROR); this.a = V(0, 0, 0); this.b = V(0, 0, 0); }
  render(r, scene, camera, w, h) {
    if (!this.on) { U.uMirK.value.y = 0; return; } const W = Math.max(64, w >> 1), H = Math.max(64, h >> 1);
    if (!this.rt || this.rt.width !== W || this.rt.height !== H) { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); } this.rt = new THREE.WebGLRenderTarget(W, H, Object.assign({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H) }, this.kind)); }
    const v = this.cam, a = this.a, b = this.b; camera.updateMatrixWorld(); camera.getWorldPosition(a); camera.getWorldDirection(b); v.position.set(a.x, -a.y, a.z); v.lookAt(a.x + b.x, -(a.y + b.y), a.z + b.z); v.updateMatrixWorld(); v.projectionMatrix.copy(camera.projectionMatrix); v.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    U.uMirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const bg = scene.background, sh = r.shadowMap.autoUpdate, old = r.getRenderTarget(), al = r.getClearAlpha(); r.getClearColor(this.clear); scene.background = null; r.shadowMap.autoUpdate = false; r.setClearColor(0x000000, 0); const k = U.uMirK.value.y; U.uMirK.value.y = 0; U.uMir.value = U.uMirD.value = null;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, v); r.setRenderTarget(old); scene.background = bg; r.shadowMap.autoUpdate = sh; r.setClearColor(this.clear, al); U.uMirK.value.y = k; U.uMir.value = this.rt.texture; U.uMirD.value = this.rt.depthTexture;
  }
}

/* ---------------- beams, phones, the desk ---------------- */
const LOOK = {      // colours of the moving lights, how dark the stands are, how strongly the court falls off, the mirror
  hard: { c: ['#2fd8ff', '#ff3fc4', '#6a5cff'], house: 0.17, pool: 0.66, mir: [0.07, 0.80] },
  clay: { c: ['#ffb04a', '#ff5a2a', '#ffd9a0'], house: 0.22, pool: 0.68, mir: [0, 0] },
  grass: { c: ['#fff0c8', '#8fe0a0', '#9fd0ff'], house: 0.24, pool: 0.66, mir: [0, 0] }
};
const LOOKA = {      // the same for the stadiums: their light is in their pictures (house: 1), what moves is white
  hard: { c: ['#dfe8ff', '#a9c4f5', '#ffffff'], house: 1, pool: 0.22, mir: [0.05, 0.62] },
  clay: { c: ['#fff0dc', '#ffd9ae', '#ffffff'], house: 1, pool: 0.22, mir: [0, 0] },
  grass: { c: ['#eef6ff', '#c8e6d6', '#ffffff'], house: 1, pool: 0.22, mir: [0, 0] }
};
const EV_ME = '#d8ef3a', EV_OP = '#ff3b5c';
const SUN = [{ k: 0, a: 0 }, { k: 0, a: 2 }];
export const MINE = '#2f5a9c', YOURS = '#4d566b';      // (good for whoever looks, bad for them)
export function createStage({ surf, night, group, crowd, XS, ZB, H, back, cat, arena }) {
  const K = (arena ? LOOKA : LOOK)[surf] || LOOK.hard, sp = K.c.map(C), S = { t: 0, live: 0, hot: 0, hotC: null, ev: null, ten: 0, house: 1, beam: 0, ph: 0, show: 0 }, tmp = V(0, 0, 0), up = V(0, 1, 0), at = V(0, 0, 0), aw = V(0, 0, 0), white = C('#ffffff'), big = V(2.3, 44, 2.3), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color(), own = [];
  // heads on the roofs: [x, y, z, way it looks (turn), phase, colour]
  const heads = []; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) heads.push([s * (XS + back - (arena ? 0.1 : 0.6)), H + (arena ? 6.0 : 3.3), (i - 1.5) * 8.4, s * Math.PI / 2, i * 1.7 + s, i % 3]); for (const x of [-12.2, -8, 8, 12.2]) heads.push([x, H + (arena ? 5.4 : 1.5), s * (ZB + back), s > 0 ? 0 : Math.PI, x * 0.37 + s, (Math.abs(x) > 10 ? 0 : 1)]); }
  let beams = null, phones = [], pool = null;
  if (night) {
    const g = new THREE.CylinderGeometry(1, 0.03, 1, 20, 1, true); g.translate(0, 0.5, 0);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide, uniforms: {},
      vertexShader: 'varying float vL, vE, vN; varying vec3 vK; void main() { vL = position.y; vec4 w = instanceMatrix * vec4(position, 1.0), mv = modelViewMatrix * w; vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(position.x, 0.0, position.z) / 1.0); vE = abs(dot(n, normalize(mv.xyz))); vK = instanceColor; vN = -mv.z; gl_Position = projectionMatrix * mv; }',      // (vN: a beam the camera stands in would only be fog over the picture)
      fragmentShader: `varying float vL, vE, vN; varying vec3 vK; void main() { float a = pow(vE, ${arena ? '3.6' : '2.2'}) * pow(1.0 - vL, ${arena ? '2.4' : '1.7'}) * smoothstep(0.0, 0.02, vL) * smoothstep(7.0, 24.0, vN); gl_FragColor = vec4(vK * a, 1.0);\n#include <colorspace_fragment>\n}` });
    beams = new THREE.InstancedMesh(g, m, heads.length); beams.setColorAt(0, col.set(0)); beams.frustumCulled = false; beams.renderOrder = 6; group.add(beams); own.push(g, m);
    // phones held up in the crowd
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { uT: U.uT, uOn: { value: 0 }, uHt: { value: 800 } },
      vertexShader: 'attribute vec4 aP; uniform float uT, uOn, uHt; varying vec3 vK; void main() { vec3 p = position; float on = smoothstep(aP.y, aP.y + 0.12, uOn); p.y += 0.28 * on; p.xz += 0.10 * on * vec2(sin(uT * 1.9 + aP.x), cos(uT * 1.7 + aP.x)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float s = projectionMatrix[1][1] * uHt * 0.5 / -mv.z; gl_PointSize = clamp(s * 0.16, 1.5, 9.0) * step(0.02, on); vK = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.86, 0.66), aP.z) * on * (0.55 + 0.45 * sin(uT * aP.w + aP.x * 9.0)) * 1.5; }',
      fragmentShader: 'varying vec3 vK; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vK * pow(max(0.0, 1.0 - d), 1.6), 1.0);\n#include <colorspace_fragment>\n}' }); own.push(pm);
    for (const q of crowd) { const P = [], A = []; let i = 0; for (const s of q.seats) { if ((i++ * 7) % 5 > 1) continue; P.push(s[0] + Math.sin(s[3]) * 0.2, s[1] + 0.72, s[2] + Math.cos(s[3]) * 0.2); A.push(Math.random() * TAU, 0.05 + 0.85 * Math.random(), Math.random() < 0.3 ? 1 : 0, 0.6 + Math.random() * 2.2); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('aP', new THREE.Float32BufferAttribute(A, 4)); const o = new THREE.Points(pg, pm); o.frustumCulled = false; o.renderOrder = 6; q.parent.add(o); own.push(pg); phones.push(o); }
    phones.mat = pm;
    // the pool under the beams when they meet on somebody
    const dg = new THREE.PlaneGeometry(9, 9); dg.rotateX(-Math.PI / 2); const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { k: { value: 0 }, c: { value: C('#dfe9ff') } },
      vertexShader: 'varying vec2 vU; void main() { vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 vU; void main() { float r = length(vU) * 2.0; gl_FragColor = vec4(c * k * (0.19 * smoothstep(0.62, 0.40, r) + 0.15 * pow(max(0.0, 1.0 - r), 2.0)), 1.0);\n#include <colorspace_fragment>\n}' });
    pool = new THREE.Mesh(dg, dm); pool.position.y = 0.03; pool.renderOrder = 2; pool.visible = false; group.add(pool); own.push(dg, dm);
  }
  // what the boards say
  const tx = cat ? new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1024, height: 64 })) : sheet(1024, 64, THREE.NoColorSpace, 8), cv = cat ? tx.image : tx.userData.canvas; tx.wrapS = THREE.RepeatWrapping; if (cat) { tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 8; } own.push(tx); let said = null;
  function say(w) { if (w === said) return; said = w; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#fff'; g.font = (cat ? '900 italic 46px Duel,"Arial Black",' : '500 34px Jost,Sans,') + '"Helvetica Neue","PingFang TC","Noto Sans TC",sans-serif'; try { g.letterSpacing = cat ? '0px' : '12px'; } catch (e) { }; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = g.measureText(w).width > 300 ? 2 : 3; U.uEvN.value = n; for (let i = 0; i < n; i++) g.fillText(w, (i + 0.5) * 1024 / n, 34, 1024 / n - 60); if (cat) tx.needsUpdate = true; else tx.userData.send(); }
  U.uEvT.value = tx; U.uEv.value.set(0, 0, 0, 0); U.uPool.value = arena ? (night ? K.pool : 0) : night ? K.pool : surf === 'hard' ? 0.16 : 0.10; U.uHouse.value = S.house = arena ? 1 : night ? K.house : 0.80; for (const c of U.uSC.value) c.set(0, 0, 0); U.uMirK.value.set(K.mir[0] * (night ? 1 : arena ? 0 : 0.45), K.mir[1] * (night ? 1 : arena ? 0 : 0.42), 0);
  if (arena && !U.uSw.value) new THREE.TextureLoader().load('img/sweep.webp', t => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; U.uSw.value = t; });
  const O = {
    K, S, mirror: K.mir[1] > 0 && (night || !arena),
    // k: how big (1 a winner .. 3 the match), me: is it good for the player looking, word: what the boards write
    // the star map under a player (i: which of the two pools, col: its colour, on: is it there, k: how sure of it, dt: seconds since the last call)
    sun(i, x, z, col, on, k, dt) { const v = U.uSn.value[i], q = SUN[i]; q.k = Math.max(0, Math.min(1, q.k + dt * (on ? 2.2 : -4))); q.a += dt * (0.10 + 0.25 * k + (1 - q.k) * 2.4); const t = q.k, b = t <= 0 ? 0 : on ? 1 - Math.pow(1 - t, 3) : t * t; v.set(x, z, 1.55 * b, q.a % (Math.PI * 2)); U.uSnC.value[i].set(col).multiplyScalar(0.75 + 0.35 * k); },
    cue(k, me, word, T = 1.9 + k * 0.7, color, wait = 0) { S.hot = Math.max(S.hot, Math.min(1.6, 0.7 + k * 0.3)); S.hotT = T; S.hotC = C(arena ? color || (me ? '#dbe7ff' : '#9aa6bf') : color || (me ? EV_ME : EV_OP)); S.ev = { t: -wait, T, w: word, c: arena ? C(color || (me ? MINE : YOURS)) : S.hotC, sp: 1.5 + k * 0.4, pu: 14 }; say(word); },
    // 0 .. 1; word and colour for the boards while it lasts
    tension(v, me, word) { if (v && !(S.ten > 0)) { S.tc = C(arena ? (me ? MINE : YOURS) : me ? EV_ME : EV_OP); S.tw = word; S.tt = 0; } S.ten = v; },
    // the walk-on and the winner's moment: the full show
    party(v) { S.show = v; },
    // a picture of the audience: white light on their faces instead of the colours
    shot(v) { U.uShot.value = v * (night ? 1.35 : 1); },
    // all beams on one spot (nobody: the show goes on as before)
    aim(p) { if (p) { S.am = p; S.aw = 1; } else S.aw = 0; },
    update(dt, live) {
      if (!(dt > 0)) return; const d = Math.min(dt, 0.05); S.t += d; U.uT.value = (U.uT.value + d) % 1000; const L = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * d));
      if (S.hotT > 0) S.hotT -= d; else S.hot = L(S.hot, 0, 2.2); S.live = L(S.live, live ? 1 : 0, live ? 5 : 2); const hot = Math.max(S.hot, S.show), calm = S.live * (1 - 0.6 * Math.min(1, S.hot));
      // boards
      const e = S.ev, E = U.uEv.value; if (e) { e.t += d; if (e.t > e.T) S.ev = null; E.set(e.t < 0 ? 0 : cl((e.T - e.t) / 0.35), e.sp, e.t, e.pu); U.uEA.value.copy(e.c); } else if (S.ten > 0) { if (said !== S.tw) say(S.tw); S.tt += d; E.set(L(E.x, 0.9, 6), 0.35, S.tt + 1.2, 5.2); U.uEA.value.copy(S.tc); } else E.x = L(E.x, 0, 8) < 0.01 ? 0 : L(E.x, 0, 8);
      if (!night) return;
      S.house = L(S.house, K.house * (1 - 0.45 * S.ten) * (1 - 0.25 * Math.min(1, hot)) * (1 - 0.5 * (S.ak || 0)), 2.5); U.uHouse.value = S.house;
      // spots over the stands
      for (let i = 0; i < NS; i++) { const w = 0.20 + 0.32 * Math.min(1, hot), a = S.sa ? S.sa[i] : 0, q = (S.sa || (S.sa = [0, 2.1, 4.2])); q[i] = a + d * w * (i % 2 ? -1 : 1); const A = q[i], y = 3.2 + 2.6 * Math.sin(A * 1.7 + i), x = Math.sin(A) * (XS + 5), z = Math.cos(A) * (ZB + 5); U.uSP.value[i].set(-Math.sin(A) * 9, 17, -Math.cos(A) * 11); U.uSD.value[i].set(x, y, z).sub(U.uSP.value[i]).normalize();
        col.copy(sp[i]); if (S.hotC && S.hot > 0.02) col.lerp(S.hotC, Math.min(1, S.hot) * (i ? 0.85 : 0.5)); const k = (0.55 + 1.5 * hot) * (1 - 0.72 * calm) * (1 - 0.5 * S.ten); U.uSC.value[i].set(col.r * k, col.g * k, col.b * k); }
      // beams
      S.ak = L(S.ak || 0, S.aw || 0, S.aw ? 5 : 3); if (S.am) { pool.visible = S.ak > 0.01; pool.position.x = S.am.x; pool.position.z = S.am.z; pool.material.uniforms.k.value = S.ak; }
      S.beam = L(S.beam, arena ? Math.max(0, hot - 0.12) * 0.34 * (1 - 0.62 * calm) : (0.30 + 0.85 * hot) * (1 - 0.62 * calm) * (1 - 0.35 * S.ten), 4); const M = beams.instanceMatrix; S.bt = (S.bt || 0) + d * (0.35 + 1.5 * hot);
      heads.forEach((h, i) => { const u = S.bt + h[4], in_ = S.ten * 0.9, el = 0.95 + 0.30 * Math.sin(u * 0.9) - in_ * 0.2, az = h[3] + 0.85 * Math.sin(u * 0.61 + h[4]) * (1 - in_ * 0.6); tmp.set(-Math.sin(az) * Math.cos(el) * 0.55, Math.sin(el), -Math.cos(az) * Math.cos(el) * 0.55).normalize(); if (S.ak > 0.002) { const w = es(cl(S.ak * 1.5 - (i % 8) * 0.06)); aw.set(S.am.x - h[0], 0.4 - h[1], S.am.z - h[2]).normalize(); tmp.lerp(aw, w).normalize(); } qt.setFromUnitVectors(up, tmp); m4.compose(at.set(h[0], h[1], h[2]), qt, big); M.array.set(m4.elements, i * 16);
        col.copy(sp[h[5]]); if (S.hotC && S.hot > 0.02) col.lerp(S.hotC, Math.min(1, S.hot) * 0.8); const k = S.beam * (0.7 + 0.3 * Math.sin(u * 2.3)) * (1 + 0.9 * S.ak) * (1 - (S.dk || 0)); if (S.ak > 0.01) col.lerp(white, 0.55 * S.ak); beams.instanceColor.setXYZ(i, col.r * k, col.g * k, col.b * k); }); M.needsUpdate = beams.instanceColor.needsUpdate = true;
      const dk = S.dk || 0; S.ph = L(S.ph, dk > 0.1 ? 0.95 * dk : live ? 0.06 : cl(0.22 + 0.7 * hot + 0.45 * S.ten), dk > 0.1 ? 7 : live ? 3 : 1.4); phones.mat.uniforms.uOn.value = S.ph;
    },
    resize(h) { if (phones.mat) phones.mat.uniforms.uHt.value = h; },
    dispose() { if (beams) beams.dispose(); own.forEach(o => o.dispose()); U.uEvT.value = null; }
  };
  return O;
}
