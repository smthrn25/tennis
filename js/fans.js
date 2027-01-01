// The audience of the human edition: sixteen hundred people who sit, watch the ball, clap, jump up, hide their faces.
// One picture holds every pose of every movement (tools/crowd: real people sitting and getting up, the arms solved on top);
// the graphics chip looks the pose up for each person, so nobody costs anything here except when they change their mind.
import * as THREE from 'three';
import { inStand } from './stage.js?v=134';

const C = c => new THREE.Color(c), TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, STRIDE = 24;
export const KIND = ['m1', 'm2', 'm3', 'm4', 'f1', 'f2', 'f3', 'f4'];
// for each movement: how much of the look at the ball is left, the face (0 calm, 1 smile, 2 shouting for joy, 3 oh!, 4 sour)
const HOW = { sit: [1, 0], sit2: [1, 0], lean: [1, 0], tense: [1, 0.2], cross: [1, 0], fold: [1, 0], clap1: [0.8, 1], clap2: [0.7, 1.4], clap3: [0.7, 1.6], clap4: [0.4, 2], slow: [0.6, 1], cheer: [0.4, 2], pump: [0.6, 2], up: [0.8, 1.4], down: [0.7, 1], gasp: [0.9, 3], head: [0.5, 4], palm: [0, 4], yes: [0.5, 2], what: [0.8, 3.6], sip: [0.3, 0], talk: [0, 1], talk2: [0, 1], ola: [0.3, 2] };
let D = null;      // the file, unpacked
export const fansU = { uBones: { value: null }, uNow: { value: 0 }, uUni: { value: 0 }, uClip: { value: [] }, uHow: { value: [] }, uSee: { value: new THREE.Vector3() }, uSee2: { value: new THREE.Vector3() }, uGaze: { value: 1 }, uHd: { value: [] }, uFc: { value: [] } };

export async function loadFans(url, job) {
  if (D) return D; let B0 = null; try { B0 = await job; } catch (e) {} const B = B0 || await (await fetch(url)).arrayBuffer(), n = new DataView(B).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))), O = 4 + n, bod = ['m', 'f'], NJ = 17, W = NJ * 3 * 2, half = THREE.DataUtils.toHalfFloat;
  let rows = 0; const clip = {}; H.clips.forEach((c, i) => { clip[c.name] = Object.assign(c, { id: i, row: rows, len: c.n / c.fps }); rows += c.n + 1; });
  const px = new Uint16Array(W * rows * 4), P = new Float32Array(NJ * 3), R = new Float32Array(NJ * 9);
  bod.forEach((b, bi) => { const J = H.body[b].joints, r = H.rows[b], pp = new Int16Array(B, O + r.p, H.clips.reduce((a, c) => a + c.n, 0) * 3), qq = new Int16Array(B, O + r.q, pp.length / 3 * NJ * 4); let f = 0;
    for (const c of H.clips) { for (let i = 0; i <= c.n; i++) { const s = f + (i < c.n ? i : c.loop ? 0 : c.n - 1); let o = ((c.row + i) * W + bi * NJ * 3) * 4;
      for (let j = 0; j < NJ; j++) { const k = (s * NJ + j) * 4, x = qq[k] / 32767, y = qq[k + 1] / 32767, z = qq[k + 2] / 32767, w = qq[k + 3] / 32767, m = j * 9, g = j * 3, u = H.parent[j], a = J[j];
        R[m] = 1 - 2 * (y * y + z * z); R[m + 1] = 2 * (x * y - z * w); R[m + 2] = 2 * (x * z + y * w); R[m + 3] = 2 * (x * y + z * w); R[m + 4] = 1 - 2 * (x * x + z * z); R[m + 5] = 2 * (y * z - x * w); R[m + 6] = 2 * (x * z - y * w); R[m + 7] = 2 * (y * z + x * w); R[m + 8] = 1 - 2 * (x * x + y * y);
        if (u < 0) for (let e = 0; e < 3; e++) P[e] = pp[s * 3 + e] / 8192; else { const v = u * 9, dx = a[0] - J[u][0], dy = a[1] - J[u][1], dz = a[2] - J[u][2]; for (let e = 0; e < 3; e++) P[g + e] = P[u * 3 + e] + R[v + e * 3] * dx + R[v + e * 3 + 1] * dy + R[v + e * 3 + 2] * dz; }
        for (let e = 0; e < 3; e++) { const q = m + e * 3; px[o++] = half(R[q]); px[o++] = half(R[q + 1]); px[o++] = half(R[q + 2]); px[o++] = half(P[g + e] - R[q] * a[0] - R[q + 1] * a[1] - R[q + 2] * a[2]); } } } f += c.n; } });
  const T = new THREE.DataTexture(px, W, rows, THREE.RGBAFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.generateMipmaps = false; T.needsUpdate = true;
  const G = {}; for (const k in H.mesh) { const m = H.mesh[k]; if (m.of) continue; const g = new THREE.InstancedBufferGeometry(), A = (n, a) => g.setAttribute(n, a); A('aP', new THREE.BufferAttribute(new Int16Array(B, O + m.p, m.n * 4), 4)); A('normal', new THREE.BufferAttribute(new Int8Array(B, O + m.N, m.n * 4), 4, true)); A('aS', new THREE.BufferAttribute(new Uint8Array(B, O + m.s, m.n * 4), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B, O + m.i, m.t), 1)); G[k] = g; }
  for (const k in H.mesh) { const m = H.mesh[k]; if (m.of) G[k] = { attributes: G[m.of].attributes, index: new THREE.BufferAttribute(new Uint16Array(B, O + m.i, m.t), 1) }; }      // (for whoever is far away: the same points, fewer triangles; tools/crowd/lod.mjs)
  fansU.uBones.value = T; fansU.uClip.value = H.clips.map(c => new THREE.Vector4(c.row, c.n, c.fps, c.name === 'slow' ? 2 : c.loop)); fansU.uHow.value = H.clips.map(c => new THREE.Vector2(...(HOW[c.name] || [1, 0])));
  fansU.uHd.value = bod.map(b => new THREE.Vector3(...H.body[b].joints[4])); fansU.uFc.value = bod.map(b => new THREE.Vector4(H.body[b].eye[0], H.body[b].eye[1], H.body[b].mouth[0], H.body[b].eye[2]));
  return D = { clip, clips: H.clips, seat: H.seat, G, T, rows, W };
}
export const fansReady = () => !!D;

let mat = null;
function material() {
  if (mat) return mat; const m = new THREE.MeshLambertMaterial({ color: '#ffffff' }), NC = D.clips.length;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, fansU);
    sh.vertexShader = `#define SIP ${D.clip.sip.id}.0
      attribute vec4 aP, aS, i0, i1, i2, i3, i4, i5; uniform highp sampler2D uBones; uniform highp float uNow, uUni, uGaze; uniform vec4 uClip[${NC}], uFc[2]; uniform vec2 uHow[${NC}]; uniform vec3 uSee, uSee2, uHd[2];
      varying vec3 vR, vC1, vC2; varying vec4 vK; varying vec4 vF; varying float vSun;      // rest place; colours; part, style, chance, light; mouth, face, body, front
      vec3 unp(float f) { return pow(vec3(mod(f, 256.0), mod(floor(f / 256.0), 256.0), floor(f / 65536.0)) / 255.0, vec3(2.2)); }
      highp float rowOf(float c, highp float t0, float sp) { vec4 k = uClip[int(c + 0.5)]; highp float f = (uNow - t0) * sp * k.z; f = k.w > 1.5 ? fract(uUni) * k.y : k.w > 0.5 ? mod(f, k.y) : clamp(f, 0.0, k.y - 1.0); return (k.x + f + 0.5) / ${D.rows}.0; }
      void bone(float j, highp float r, out vec4 a, out vec4 b, out vec4 c) { highp float x = (j * 3.0 + 0.5) / ${D.W}.0, d = 1.0 / ${D.W}.0; a = textureLod(uBones, vec2(x, r), 0.0); b = textureLod(uBones, vec2(x + d, r), 0.0); c = textureLod(uBones, vec2(x + 2.0 * d, r), 0.0); }
      ` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        // i0: place and facing. i1: four colours. i2: second colour, style, light, size. i3: movement now: which, since when, how fast, fade begins. i4: movement before; fade time. i5: chance, body, look aside, lag
        float bd = i5.y; highp float rB = rowOf(i3.x, i3.y, i3.z), rA = rowOf(i4.x, i4.y, i4.z); float fw = smoothstep(0.0, 1.0, (uNow - i3.w) / i4.w), w0 = aS.z / 255.0; vec4 a, b, c, a1, b1, c1; float jo = bd * 17.0;
        if (fw < 1.0) { bone(aS.x + jo, rA, a, b, c); if (w0 < 0.99) { bone(aS.y + jo, rA, a1, b1, c1); a = mix(a1, a, w0); b = mix(b1, b, w0); c = mix(c1, c, w0); } } else { a = vec4(0.0); b = a; c = a; }
        if (fw > 0.0) { vec4 p, q, r; bone(aS.x + jo, rB, p, q, r); if (w0 < 0.99) { bone(aS.y + jo, rB, a1, b1, c1); p = mix(a1, p, w0); q = mix(b1, q, w0); r = mix(c1, r, w0); } a = mix(a, p, fw); b = mix(b, q, fw); c = mix(c, r, fw); }
        vec4 rp = vec4(aP.xyz / 8192.0, 1.0); vec3 P = vec3(dot(a, rp), dot(b, rp), dot(c, rp)), objectNormal = normalize(vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)));
        // the head follows the ball, each a little later than the next one, and not everybody all the time
        float hw = (aS.x > 3.5 && aS.x < 4.5 ? w0 : 0.0) + (aS.y > 3.5 && aS.y < 4.5 ? 1.0 - w0 : 0.0); hw += 0.45 * ((aS.x > 2.5 && aS.x < 3.5 ? w0 : 0.0) + (aS.y > 2.5 && aS.y < 3.5 ? 1.0 - w0 : 0.0));
        vec2 how = mix(uHow[int(i4.x + 0.5)], uHow[int(i3.x + 0.5)], fw);
        if (hw > 0.0) { vec4 hd = vec4(uHd[int(bd + 0.5)], 1.0); vec3 pv = vec3(dot(a, hd), dot(b, hd), dot(c, hd)), tg = mix(uSee, uSee2, i5.w) - i0.xyz - vec3(0.0, 1.2, 0.0); float yw = atan(tg.x, tg.z) - i0.w; yw = mod(yw + 3.14159, 6.28318) - 3.14159; yw = clamp(yw, -1.05, 1.05) * how.x * uGaze + i5.z * (1.0 - 0.75 * how.x * uGaze); float pt = clamp(-tg.y / max(length(tg.xz), 1.0), -0.5, 0.45) * how.x * uGaze;
          yw *= hw; pt *= hw; float cy = cos(yw), sy = sin(yw), cp = cos(pt), sp = sin(pt); P -= pv; P.yz = vec2(cp * P.y - sp * P.z, sp * P.y + cp * P.z); P.xz = vec2(cy * P.x + sy * P.z, -sy * P.x + cy * P.z); P += pv; objectNormal.yz = vec2(cp * objectNormal.y - sp * objectNormal.z, sp * objectNormal.y + cp * objectNormal.z); objectNormal.xz = vec2(cy * objectNormal.x + sy * objectNormal.z, -sy * objectNormal.x + cy * objectNormal.z); }
        float cw = cos(i0.w), sw = sin(i0.w); P *= i2.w; P = i0.xyz + vec3(cw * P.x + sw * P.z, P.y, -sw * P.x + cw * P.z); objectNormal = vec3(cw * objectNormal.x + sw * objectNormal.z, objectNormal.y, -sw * objectNormal.x + cw * objectNormal.z);`)
      .replace('#include <begin_vertex>', `float pc = aP.w; if (pc > 7.5 && abs(i3.x - SIP) > 0.5 && abs(i4.x - SIP) > 0.5) P = i0.xyz; vec3 transformed = P; vR = rp.xyz; vC2 = unp(i2.x); vC1 = pc < 0.5 ? unp(i1.x) : pc < 1.5 ? unp(i1.y) : pc < 2.5 ? unp(i1.z) : pc < 3.5 ? unp(i1.w) : pc < 4.5 ? mix(vec3(0.82), vec3(0.06, 0.06, 0.08), step(0.6, fract(i5.x * 7.3))) : pc < 5.5 ? vec3(0.02) : pc < 6.5 ? vec3(0.8) : pc < 7.5 ? vC2 : mix(vec3(0.85), vC2, step(0.5, i5.x));
        if (pc > 0.5 && pc < 1.5) vC2 = unp(i1.z); float lk = floor(i2.z / 4.0); vSun = lk < 0.5 ? -1.0 : lk - 1.0; vK = vec4(pc, i2.y, i5.x, (0.32 + 0.68 * aS.w / 255.0) * mod(i2.z, 4.0)); vF = vec4(how.y, hw, bd, normal.z);`);
    sh.fragmentShader = `varying float vSun; varying vec3 vR, vC1, vC2; varying vec4 vK, vF; uniform vec4 uFc[2]; uniform highp float uNow;
      float el(vec2 p, vec2 r, float w) { return 1.0 - smoothstep(1.0 - w / r.y, 1.0 + w / r.y, length(p / r)); }
      vec3 person() { vec3 c = vC1; float pc = vK.x, st = vK.y, ax = abs(vR.x), w = fwidth(vR.y) + fwidth(vR.x);
        if (pc < 0.5) {      // a top: plain, stripes, a band, other sleeves, an open jacket, a print
          if (st > 0.5 && st < 1.5) c = mix(c, vC2, smoothstep(-0.5, 0.5, (abs(fract(vR.y * 11.0) - 0.5) - 0.25) / max(w * 11.0, 0.02)) * (1.0 - smoothstep(0.02, 0.05, w)) + 0.5 * smoothstep(0.02, 0.05, w));
          else if (st > 1.5 && st < 2.5) c = mix(c, vC2, smoothstep(w, -w, abs(vR.y - 1.27) - 0.055) * step(ax, 0.23));
          else if (st > 2.5 && st < 3.5) c = mix(c, vC2, smoothstep(-w, w, ax - 0.205 + (vR.y - 1.42) * 0.55));
          else if (st > 3.5 && st < 4.5 && vF.w > -0.1) { float o = 0.034 + 0.03 * smoothstep(1.25, 1.5, vR.y) + 0.02 * smoothstep(1.1, 0.85, vR.y); c = mix(c, vC2, smoothstep(w, -w, ax - o)); c *= 1.0 - 0.45 * smoothstep(0.010 + w, 0.0, abs(ax - o - 0.006)); }
          else if (st > 4.5 && vF.w > 0.2) c = mix(c, vC2, smoothstep(w, -w, length((vR.xy - vec2(0.0, 1.27)) * vec2(1.0, st > 5.5 ? 1.7 : 1.0)) - 0.066) * 0.9);
        } else if (pc < 1.5 && vF.y > 0.3) {      // a face
          vec4 f = vF.z < 0.5 ? uFc[0] : uFc[1]; vec2 p = vec2(ax, vR.y); float fr = smoothstep(f.w - 0.035, f.w - 0.015, vR.z), a = max(w * 0.75, 0.0012), ms = vF.x; vec3 hr = vC2;
          if (fr > 0.0) { vec2 e = p - f.xy; float bl = step(0.985, sin(uNow * (0.9 + 0.7 * vK.z) + vK.z * 40.0)), up = ms > 2.5 && ms < 3.5 ? 1.25 : 1.0, sq = ms > 1.5 && ms < 2.3 ? 0.62 : 1.0; c = mix(c, c * vec3(0.72, 0.60, 0.56), 0.55 * el(e + vec2(0.0, -0.002), vec2(0.021, 0.0125), a * 2.0) * fr);
            float sg = step(0.86, fract(vK.z * 13.7)); if (sg > 0.5) { float g = max(el(e + vec2(-0.001, 0.003), vec2(0.0235, 0.0165), a), step(ax, f.x) * step(abs(e.y - 0.002), 0.0022)); c = mix(c, vec3(0.025, 0.03, 0.04), g * fr * 0.96); }
            else { float ey = el(e, vec2(0.0135, 0.0068 * up * sq * (1.0 - 0.8 * bl)), a); c = mix(c, vec3(0.80, 0.78, 0.75), ey * fr); c = mix(c, vec3(0.035, 0.022, 0.016), el(e, vec2(0.0068, 0.0066 * up * sq * (1.0 - 0.8 * bl)), a) * fr); c = mix(c, vec3(0.05, 0.03, 0.025), 0.75 * el(e - vec2(0.001, 0.0066 * up * sq), vec2(0.0155, 0.0022), a) * fr); }
            float by = 0.0205 + (ms > 2.5 ? 0.005 : 0.0) + (ms > 3.7 ? (0.012 - e.x) * 0.25 - 0.006 : 0.0) - e.x * e.x * 9.0; c = mix(c, hr * 0.75, 0.85 * el(e - vec2(0.002, by), vec2(0.0185, 0.0034), a) * fr * (1.0 - sg * 0.6));
            // the mouth: a line, a smile, wide open, round
            float o = ms < 1.0 ? 0.0 : ms < 2.0 ? (ms - 1.0) * 0.55 : ms < 3.0 ? mix(1.0, 0.72, ms - 2.0) : mix(0.72, 0.18, ms - 3.0), cv = ms < 2.0 ? min(ms, 1.0) * 10.0 : ms < 3.0 ? mix(10.0, 0.0, ms - 2.0) : -6.0 * (ms - 3.0), ww = ms < 2.0 ? 0.021 : ms < 3.0 ? mix(0.023, 0.013, ms - 2.0) : mix(0.013, 0.020, ms - 3.0), talk = 0.75 + 0.25 * sin(uNow * 9.0 + vK.z * 50.0); vec2 q = vec2(p.x, vR.y - f.z - cv * p.x * p.x + 0.010 * o); vec2 r = vec2(ww, 0.0024 + 0.0165 * o * talk);
            c = mix(c, c * vec3(0.72, 0.42, 0.40), el(q, r + vec2(0.004, 0.0036), a) * fr); float md = el(q, r, a) * fr; c = mix(c, mix(vec3(0.16, 0.035, 0.035), vec3(0.09, 0.012, 0.016), o), md); if (o > 0.3) c = mix(c, vec3(0.82, 0.80, 0.76), md * smoothstep(0.35, 0.5, q.y / r.y) * (ms < 2.6 ? 1.0 : 0.3)); }
          float bd = step(0.62, fract(vK.z * 5.1)) * step(vF.z, 0.5); if (bd > 0.5) { float eg = f.z + 0.012 - 0.022 * smoothstep(0.028, 0.048, ax) + 0.066 * smoothstep(0.050, 0.080, ax), j = smoothstep(-0.007, 0.009, eg - vR.y); j = max(j, 0.9 * el(vec2(ax, vR.y - f.z - 0.0145), vec2(0.026, 0.0046), a));      // along the jaw, up to the ears
            j *= smoothstep(f.z - 0.080, f.z - 0.058, vR.y) * smoothstep(f.w - 0.13, f.w - 0.07, vR.z) * (1.0 - el(vec2(p.x, vR.y - f.z + 0.004), vec2(0.022, 0.011), 0.003)); c = mix(c, hr * 0.8, (0.38 + 0.44 * fract(vK.z * 31.0)) * clamp(j, 0.0, 1.0)); }
        } else if (pc > 1.5 && pc < 2.5) c *= 0.82 + 0.36 * smoothstep(-0.2, 0.9, vF.w + 0.4 * sin(vR.x * 190.0 + vR.y * 60.0) * (1.0 - smoothstep(0.004, 0.012, w)));
        return c * vK.w; }
      ` + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = person();').replace('#include <opaque_fragment>', `if (vSun > -0.5) { vec3 wn = inverseTransformDirection(normal, viewMatrix), ey = normalize(cameraPosition - vWp), kl = normalize(vec3(-vWp.x * 0.75, 15.0, -vWp.z * 0.55)), rl = normalize(vec3(vWp.x * 0.5, 9.0, vWp.z * 0.5));      // (in an arena: how bright it is where somebody sits is known; the lamps stand on the roof opposite and over their heads, and between the benches it is dark)
        float ao = mix(0.34, 1.0, smoothstep(0.42, 1.12, vR.y)), k0 = max(dot(wn, kl), 0.0), r0 = max(dot(wn, rl), 0.0) * pow(1.0 - max(dot(wn, ey), 0.0), 2.0); outgoingLight = vSun > 0.5 ? outgoingLight * mix(0.7, 1.0, ao) : diffuseColor.rgb * (0.30 + 0.98 * k0) * ao + (diffuseColor.rgb + 0.05) * r0 * 1.1; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fans'; return mat = inStand(m);
}

const tint = (v, t) => { const f = [v % 256, Math.floor(v / 256) % 256, Math.floor(v / 65536)].map((q, i) => Math.min(255, Math.round(q * Math.pow(t[i], 1 / 2.2)))); return f[0] + f[1] * 256 + f[2] * 65536; };
export const pack = c => { const q = C(c), f = v => Math.round(Math.pow(cl(v), 1 / 2.2) * 255); return f(q.r) + f(q.g) * 256 + f(q.b) * 65536; };
const SKIN = ['#f0c8a6', '#e3b088', '#c98f66', '#8d5d3f', '#f2c29e', '#d9a27a'], HAIR = ['#17120f', '#1e1612', '#2b1d14', '#3d291b', '#5a3a22', '#8a5a30', '#b98d4e', '#8d8d92', '#7a2f1c'], LEGS = ['#2b3350', '#33415f', '#4a4a52', '#7a6a58', '#25252b', '#b9a88a', '#5d6b7d'];

// seats: [x, y of the floor, z, facing, section, kind (or any), colour of the top (or any), light: red, green, blue and how much of it is the sun (or: as everything else)]
export function createFans({ seats, cloth, night, density = 1, rnd = Math.random }) {
  const n = seats.length, M = new Float32Array(n * STRIDE), pick = a => a[Math.floor(rnd() * a.length)], rr = (a, b) => a + (b - a) * rnd(), group = new THREE.Group(), K = D.clip, U = fansU;
  const P = { n, seats, type: new Uint8Array(n), side: new Int8Array(n), e: new Float32Array(n), lag: new Float32Array(n), base: new Uint8Array(n), at: new Float32Array(n), plan: Array.from({ length: n }, () => []), busy: new Float32Array(n), up: new Uint8Array(n), tint: [], M };
  // (hats and caps are for the sun: few of them at night)
  const cnt = new Int32Array(8), W = night ? [1, 1, 0.3, 1, 1.1, 0.4, 1, 0.12] : [1, 0.9, 0.7, 0.9, 1, 0.7, 0.9, 0.5], sum = W.reduce((a, b) => a + b, 0), kind = () => { let r = rnd() * sum, k = 0; while (k < 7 && (r -= W[k]) > 0) k++; return k; };
  for (let i = 0; i < n; i++) { const s = seats[i], o = i * STRIDE, t = s[5] ?? kind(), f = t > 3 ? 1 : 0; P.type[i] = t; cnt[t]++; P.e[i] = rnd(); P.lag[i] = cl(0.42 * Math.exp((rnd() + rnd() + rnd() - 1.5) * 0.75), 0.14, 1.4);
    M[o] = s[0]; M[o + 1] = s[1]; M[o + 2] = s[2]; M[o + 3] = s[3] + rr(-0.10, 0.10); M[o + 4] = pack(pick(cloth)); M[o + 5] = pack(pick(SKIN)); M[o + 6] = pack(pick(HAIR)); M[o + 7] = pack(pick(LEGS));
    const long = t === 1 || t === 3 || t === 6; M[o + 8] = pack(pick(cloth)); M[o + 9] = long && rnd() < 0.6 ? 4 : rnd() < 0.42 ? 0 : 1 + Math.floor(rnd() * 5.99) % 6; if (M[o + 9] === 4 && !long) M[o + 9] = 0; M[o + 10] = night ? rr(0.72, 0.95) : rr(0.86, 1.04);
    if (s[6]) M[o + 4] = pack(s[6]), M[o + 8] = pack(s[6].clone().lerp(C(rnd() < 0.6 ? '#fff4e0' : '#1c1230'), 0.35 + 0.4 * rnd())), M[o + 7] = pack(s[6].clone().lerp(C(rnd() < 0.55 ? '#fbe6d0' : '#4a3050'), 0.30 + 0.3 * rnd())), M[o + 6] = pack(C(pick(HAIR)).lerp(C('#8a5648'), 0.30));
    // (the light of an arena is known for every seat: in the shade what is left of it lies in the colours, in the sun the sun itself does it)
    if (s[7]) { const [r, g, b, sn] = s[7], l = 0.3 * r + 0.6 * g + 0.1 * b, u = sn > 0.5 ? 1 : 0, k = u ? 1 : cl(l * (night ? 0.95 : 1.15), night ? 0.09 : 0.24, night ? 0.62 : 3), t = u ? [1, 1, 1] : [r / l, g / l, b / l].map(v => 1 + cl((v - 1) * 0.45, -0.28, 0.24)); P.tint[i] = t; if (l > 0) for (const q of [4, 5, 6, 7, 8]) M[o + q] = tint(M[o + q], t); M[o + 10] = Math.min(3.9, k * rr(0.92, 1.06)) + 4 * (1 + u); } M[o + 11] = rr(0.94, 1.05);
    M[o + 20] = rnd(); M[o + 21] = f; M[o + 22] = rnd() < 0.18 ? rr(-0.7, 0.7) : rr(-0.12, 0.12); M[o + 23] = rnd(); base(i, true); }
  function base(i, now) { const r = rnd(), b = r < 0.34 ? 'sit' : r < 0.56 ? 'sit2' : r < 0.72 ? 'lean' : r < 0.88 ? 'cross' : 'fold'; P.base[i] = K[b].id; if (now) { const o = i * STRIDE, c = K[b], q = -rnd() * c.len; for (const e of [12, 16]) { M[o + e] = c.id; M[o + e + 1] = q; M[o + e + 2] = 1; } M[o + 15] = -9; M[o + 19] = 0.1; M[o + 14] = M[o + 18] = rr(0.8, 1.15); } }
  // three meshes for each kind: near, in the stands, and far (hardly thirty points high: there most triangles would be smaller than a point)
  const mk = (t, lod, cap) => { const g0 = D.G[KIND[t] + '_' + lod], g = new THREE.InstancedBufferGeometry(); for (const k of ['aP', 'normal', 'aS']) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const b = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * STRIDE), STRIDE); b.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 6; i++) g.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(b, 4, i * 4)); g.instanceCount = 0; const m = new THREE.Mesh(g, material()); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.visible = false; group.add(m); return { m, g, b, a: b.array, cap, n: 0 }; };
  const NEAR = 40, L0 = KIND.map((_, t) => mk(t, 0, NEAR)), L1 = KIND.map((_, t) => mk(t, 1, Math.max(1, cnt[t]))), L2 = D.G[KIND[0] + '_2'] ? KIND.map((_, t) => mk(t, 2, Math.max(1, cnt[t]))) : L1, LL = [...new Set([...L0, ...L1, ...L2])], VP = new THREE.Matrix4(); let dirty = true, fr = 0, share = 1; const lastCam = new THREE.Vector3(), lastDir = new THREE.Vector3();
  const F = {
    P, group, K, dirty() { dirty = true; }, lit: seats.length > 0 && !!seats[0][7], wear: (i, c) => P.tint[i] ? tint(pack(c), P.tint[i]) : pack(c), get share() { return share; }, set share(v) { share = v; dirty = true; }, hide: () => false,      // (lit: in an arena; wear: a colour as it looks in the light of that seat)
    // from now on (or at a time to come) somebody does something else
    go(i, name, at = 0, fade = 0.3, sp = 1, off = 0) { P.plan[i].push([at || U.uNow.value, K[name].id, fade, sp, off]); },
    clear(i) { P.plan[i].length = 0; },
    update(dt, cam, lodAt = 0.17, farAt = 0.052) {
      const now = U.uNow.value; fr++;
      for (let i = 0; i < n; i++) { const q = P.plan[i]; while (q.length && q[0][0] <= now) { const s = q.shift(), o = i * STRIDE; M[o + 16] = M[o + 12]; M[o + 17] = M[o + 13]; M[o + 18] = M[o + 14]; M[o + 12] = s[1]; M[o + 13] = now - s[4]; M[o + 14] = s[3]; M[o + 15] = now; M[o + 19] = s[2]; dirty = true; } }
      const e = cam.matrixWorld.elements, cut = Math.hypot(e[12] - lastCam.x, e[13] - lastCam.y, e[14] - lastCam.z) > 1.5 || Math.hypot(e[8] - lastDir.x, e[9] - lastDir.y, e[10] - lastDir.z) > 0.12; if (!dirty && !cut && fr % 5) return; dirty = false; lastCam.set(e[12], e[13], e[14]); lastDir.set(e[8], e[9], e[10]);
      group.updateWorldMatrix(true, false); VP.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix).multiply(group.matrixWorld); const v = VP.elements, kx = Math.abs(cam.projectionMatrix.elements[0]) * 1.5 + 0.3, ky = cam.projectionMatrix.elements[5] * 1.5 + 0.3; for (const L of LL) L.n = 0;
      for (let i = 0; i < n; i++) { if (P.e[i] > 1 || M[i * STRIDE + 20] > share || F.hide(seats[i][4])) continue; const o = i * STRIDE, x = M[o], y = M[o + 1] + 0.8, z = M[o + 2], w = v[3] * x + v[7] * y + v[11] * z + v[15]; if (w < 0.2) continue; const X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13]; if (X > w + kx || X < -w - kx || Y > w + ky || Y < -w - ky) continue;
        const big = 0.65 * cam.projectionMatrix.elements[5] / w, t = P.type[i], L = big > lodAt && L0[t].n < NEAR ? L0[t] : big > farAt ? L1[t] : L2[t], a = L.a; let k = L.n++ * STRIDE; for (let q = o; q < o + STRIDE; q++) a[k++] = M[q]; }
      for (const L of LL) { L.m.visible = L.n > 0; L.g.instanceCount = L.n; if (L.n) { L.b.clearUpdateRanges(); L.b.addUpdateRange(0, L.n * STRIDE); L.b.needsUpdate = true; } }
    },
    warm() { for (const L of LL) { L.a.set(M.subarray(0, STRIDE)); L.n = 1; L.m.visible = true; L.g.instanceCount = 1; L.b.needsUpdate = true; } dirty = true; },
    count: () => [L0, L1, L2].map(q => q.reduce((a, l) => a + l.n, 0)),
    dispose() { for (const L of LL) L.g.dispose(); }
  };
  return F;
}
