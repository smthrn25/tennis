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
  uEv: { value: new THREE.Vector4(0, 0, 0, 0) }, uEA: { value: C('#d8ef3a') }, uEB: { value: C('#ffffff') }, uEvT: { value: null }
};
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
    sh.fragmentShader = `varying vec3 vWp; uniform float uHouse; uniform vec3 uSP[${NS}], uSD[${NS}], uSC[${NS}];
      float house(vec3 p) { vec2 d = max(abs(p.xz) - vec2(12.6, 17.8), 0.0); return mix(uHouse, 1.0, exp(-dot(d, d) * 0.035 - max(p.y - 1.4, 0.0) * 0.16)); }
      vec3 spots(vec3 p) { vec3 c = vec3(0.0); for (int i = 0; i < ${NS}; i++) { vec3 v = p - uSP[i]; float z = dot(v, uSD[i]), r = length(v - uSD[i] * z), R = 0.7 + z * 0.15; c += uSC[i] * (1.0 - smoothstep(R * 0.25, R, r)) * step(0.0, z); } return c; }
      ` + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * house(vWp) + diffuseColor.rgb * spots(vWp);\n#include <opaque_fragment>'); });
}
// the floor: brightest where the match is, and polished if there is a mirror picture for it. grain: glsl, 0..1
export function onFloor(m, grain = '0.5') {
  return patch(m, '|floor', sh => { sh.vertexShader = VW(sh.vertexShader);
    sh.fragmentShader = `varying vec3 vWp; uniform float uPool; uniform sampler2D uMir, uMirD; uniform mat4 uMirM; uniform vec3 uMirK;
      ` + sh.fragmentShader.replace('#include <opaque_fragment>', `{ vec2 pd = max(abs(vWp.xz) - vec2(4.6, 10.4), 0.0); outgoingLight *= 1.0 - uPool * smoothstep(0.0, 10.5, length(pd));
        if (uMirK.y > 0.0) { vec4 q = uMirM * vec4(vWp, 1.0); vec2 u = q.xy / q.w; float g = ${grain} - 0.5, c = normalize(cameraPosition - vWp).y, f = uMirK.x + uMirK.y * pow(1.0 - c, 3.0); u += g * vec2(0.008, 0.022);
          // the further a thing is from the floor, the softer its reflection: 0.3 and 700 are the camera's near and far
          vec3 rd = normalize(vWp - cameraPosition), ra = max(abs(rd), 1e-4); float wall = min((15.0 - vWp.x * sign(rd.x)) / ra.x, (${(18.885).toFixed(3)} - vWp.z * sign(rd.z)) / ra.z);      // (as far as the boards at most: that changes smoothly over the floor)
          float dz = texture2D(uMirD, u).r, far = min(210.0 / (700.0 - dz * 699.7) - q.w, wall), lod = clamp(log2(1.0 + max(far, 0.0) * 1.1) * 1.25, 0.3, 5.6), o = 0.0022 * exp2(lod * 0.72);
          vec3 s = texture2D(uMir, u, lod).rgb * 0.28 + (texture2D(uMir, u + vec2(0.0, o), lod).rgb + texture2D(uMir, u - vec2(0.0, o), lod).rgb) * 0.20 + (texture2D(uMir, u + vec2(o * 0.8, -o * 2.2), lod).rgb + texture2D(uMir, u + vec2(-o * 0.8, o * 2.2), lod).rgb) * 0.16;
          outgoingLight += min(s, vec3(4.0)) * f * (1.0 + g * 0.9); } }
      #include <opaque_fragment>`); });
}
// an LED board, len x h metres: its picture, and over it whatever is announced
export function led(m, len, h, flip) {
  return patch(m, '|led' + (flip ? 1 : 0), sh => { sh.uniforms.uLen = { value: len / h };
    sh.vertexShader = 'varying vec2 vB; uniform float uLen;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = vec2((1.0 - uv.x) * uLen, uv.y);');
    sh.fragmentShader = 'varying vec2 vB; uniform float uLen, uT; uniform vec4 uEv; uniform vec3 uEA, uEB; uniform sampler2D uEvT;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 b = diffuseColor.rgb;
        if (uEv.x > 0.0) { float t = uEv.z, m = abs(vB.x - uLen * 0.5), w = smoothstep(0.0, 1.2, t * 46.0 - m) * uEv.x, ch = fract(vB.x * 0.16 - t * uEv.y - abs(vB.y - 0.5) * 0.30), st = smoothstep(0.50, 0.53, ch) * (1.0 - smoothstep(0.80, 0.83, ch));
          float wd = texture2D(uEvT, vec2(vB.x / 16.0 - t * 0.05, vB.y)).r, edge = smoothstep(1.6, 0.0, abs(t * 46.0 - m)) * step(t, 1.2); vec3 e = mix(mix(uEA * 0.07, uEA * 0.62, st) * (0.75 + 0.25 * sin(t * uEv.w)), uEB * 1.35, wd) + edge * vec3(1.6); b = mix(b, e, w); }
        vec2 g = abs(fract(vB * 36.0) - 0.5); float far = smoothstep(0.22, 0.75, fwidth(vB.y * 36.0)); diffuseColor.rgb = b * mix(1.55 * (1.0 - smoothstep(0.26, 0.46, max(g.x, g.y))), 1.0, far); }`); });
}

/* ---------------- the floor's mirror picture ---------------- */
// the players, the ball, the boards and the lamps, drawn once more from under the floor into a small picture with mipmaps
export class Mirror {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.rt = null; this.on = false; this.clear = new THREE.Color(); this.cam.layers.set(MIRROR); this.a = V(0, 0, 0); this.b = V(0, 0, 0); }
  render(r, scene, camera, w, h) {
    if (!this.on) { U.uMirK.value.y = 0; return; } const W = Math.max(64, w >> 1), H = Math.max(64, h >> 1);
    if (!this.rt || this.rt.width !== W || this.rt.height !== H) { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); } this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H) }); }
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
const EV_ME = '#d8ef3a', EV_OP = '#ff3b5c';
export function createStage({ surf, night, group, crowd, XS, ZB, H, back }) {
  const K = LOOK[surf] || LOOK.hard, sp = K.c.map(C), S = { t: 0, live: 0, hot: 0, hotC: null, ev: null, ten: 0, house: 1, beam: 0, ph: 0, show: 0 }, tmp = V(0, 0, 0), up = V(0, 1, 0), at = V(0, 0, 0), aw = V(0, 0, 0), white = C('#ffffff'), big = V(2.3, 44, 2.3), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color(), own = [];
  // heads on the roofs: [x, y, z, way it looks (turn), phase, colour]
  const heads = []; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) heads.push([s * (XS + back - 0.6), H + 3.3, (i - 1.5) * 8.4, s * Math.PI / 2, i * 1.7 + s, i % 3]); for (const x of [-12.2, -8, 8, 12.2]) heads.push([x, H + 1.5, s * (ZB + back), s > 0 ? 0 : Math.PI, x * 0.37 + s, (Math.abs(x) > 10 ? 0 : 1)]); }
  let beams = null, phones = [], pool = null;
  if (night) {
    const g = new THREE.CylinderGeometry(1, 0.03, 1, 20, 1, true); g.translate(0, 0.5, 0);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide, uniforms: {},
      vertexShader: 'varying float vL, vE, vN; varying vec3 vK; void main() { vL = position.y; vec4 w = instanceMatrix * vec4(position, 1.0), mv = modelViewMatrix * w; vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(position.x, 0.0, position.z) / 1.0); vE = abs(dot(n, normalize(mv.xyz))); vK = instanceColor; vN = -mv.z; gl_Position = projectionMatrix * mv; }',      // (vN: a beam the camera stands in would only be fog over the picture)
      fragmentShader: 'varying float vL, vE, vN; varying vec3 vK; void main() { float a = pow(vE, 2.2) * pow(1.0 - vL, 1.7) * smoothstep(0.0, 0.02, vL) * smoothstep(7.0, 24.0, vN); gl_FragColor = vec4(vK * a, 1.0);\n#include <colorspace_fragment>\n}' });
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
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const tx = new THREE.CanvasTexture(cv); tx.wrapS = THREE.RepeatWrapping; tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 8; own.push(tx); let said = null;
  function say(w) { if (w === said) return; said = w; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#fff'; g.font = '900 italic 46px Duel,"Arial Black","Helvetica Neue","PingFang TC","Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = g.measureText(w).width > 300 ? 2 : 3; for (let i = 0; i < n; i++) g.fillText(w, (i + 0.5) * 1024 / n, 34, 1024 / n - 60); tx.needsUpdate = true; }
  U.uEvT.value = tx; U.uEv.value.set(0, 0, 0, 0); U.uPool.value = night ? K.pool : surf === 'hard' ? 0.16 : 0.10; U.uHouse.value = S.house = night ? K.house : 0.80; for (const c of U.uSC.value) c.set(0, 0, 0); U.uMirK.value.set(K.mir[0] * (night ? 1 : 0.45), K.mir[1] * (night ? 1 : 0.42), 0);
  const O = {
    K, S, mirror: K.mir[1] > 0,
    // k: how big (1 a winner .. 3 the match), me: is it good for the player looking, word: what the boards write
    cue(k, me, word, T = 1.9 + k * 0.7, color) { S.hot = Math.max(S.hot, Math.min(1.6, 0.7 + k * 0.3)); S.hotT = T; S.hotC = C(color || (me ? EV_ME : EV_OP)); S.ev = { t: 0, T, w: word, c: S.hotC, sp: 1.5 + k * 0.4, pu: 14 }; say(word); },
    // 0 .. 1; word and colour for the boards while it lasts
    tension(v, me, word) { if (v && !(S.ten > 0)) { S.tc = C(me ? EV_ME : EV_OP); S.tw = word; S.tt = 0; } S.ten = v; },
    // the walk-on and the winner's moment: the full show
    party(v) { S.show = v; },
    // all beams on one spot (nobody: the show goes on as before)
    aim(p) { if (p) { S.am = p; S.aw = 1; } else S.aw = 0; },
    update(dt, live) {
      if (!(dt > 0)) return; const d = Math.min(dt, 0.05); S.t += d; U.uT.value = (U.uT.value + d) % 1000; const L = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * d));
      if (S.hotT > 0) S.hotT -= d; else S.hot = L(S.hot, 0, 2.2); S.live = L(S.live, live ? 1 : 0, live ? 5 : 2); const hot = Math.max(S.hot, S.show), calm = S.live * (1 - 0.6 * Math.min(1, S.hot));
      // boards
      const e = S.ev, E = U.uEv.value; if (e) { e.t += d; if (e.t > e.T) S.ev = null; E.set(cl((e.T - e.t) / 0.35), e.sp, e.t, e.pu); U.uEA.value.copy(e.c); } else if (S.ten > 0) { if (said !== S.tw) say(S.tw); S.tt += d; E.set(L(E.x, 0.9, 6), 0.35, S.tt + 1.2, 5.2); U.uEA.value.copy(S.tc); } else E.x = L(E.x, 0, 8) < 0.01 ? 0 : L(E.x, 0, 8);
      if (!night) return;
      S.house = L(S.house, K.house * (1 - 0.45 * S.ten) * (1 - 0.25 * Math.min(1, hot)) * (1 - 0.5 * (S.ak || 0)), 2.5); U.uHouse.value = S.house;
      // spots over the stands
      for (let i = 0; i < NS; i++) { const w = 0.20 + 0.32 * Math.min(1, hot), a = S.sa ? S.sa[i] : 0, q = (S.sa || (S.sa = [0, 2.1, 4.2])); q[i] = a + d * w * (i % 2 ? -1 : 1); const A = q[i], y = 3.2 + 2.6 * Math.sin(A * 1.7 + i), x = Math.sin(A) * (XS + 5), z = Math.cos(A) * (ZB + 5); U.uSP.value[i].set(-Math.sin(A) * 9, 17, -Math.cos(A) * 11); U.uSD.value[i].set(x, y, z).sub(U.uSP.value[i]).normalize();
        col.copy(sp[i]); if (S.hotC && S.hot > 0.02) col.lerp(S.hotC, Math.min(1, S.hot) * (i ? 0.85 : 0.5)); const k = (0.55 + 1.5 * hot) * (1 - 0.72 * calm) * (1 - 0.5 * S.ten); U.uSC.value[i].set(col.r * k, col.g * k, col.b * k); }
      // beams
      S.ak = L(S.ak || 0, S.aw || 0, S.aw ? 5 : 3); if (S.am) { pool.visible = S.ak > 0.01; pool.position.x = S.am.x; pool.position.z = S.am.z; pool.material.uniforms.k.value = S.ak; }
      S.beam = L(S.beam, (0.30 + 0.85 * hot) * (1 - 0.62 * calm) * (1 - 0.35 * S.ten), 4); const M = beams.instanceMatrix; S.bt = (S.bt || 0) + d * (0.35 + 1.5 * hot);
      heads.forEach((h, i) => { const u = S.bt + h[4], in_ = S.ten * 0.9, el = 0.95 + 0.30 * Math.sin(u * 0.9) - in_ * 0.2, az = h[3] + 0.85 * Math.sin(u * 0.61 + h[4]) * (1 - in_ * 0.6); tmp.set(-Math.sin(az) * Math.cos(el) * 0.55, Math.sin(el), -Math.cos(az) * Math.cos(el) * 0.55).normalize(); if (S.ak > 0.002) { const w = es(cl(S.ak * 1.5 - (i % 8) * 0.06)); aw.set(S.am.x - h[0], 0.4 - h[1], S.am.z - h[2]).normalize(); tmp.lerp(aw, w).normalize(); } qt.setFromUnitVectors(up, tmp); m4.compose(at.set(h[0], h[1], h[2]), qt, big); M.array.set(m4.elements, i * 16);
        col.copy(sp[h[5]]); if (S.hotC && S.hot > 0.02) col.lerp(S.hotC, Math.min(1, S.hot) * 0.8); const k = S.beam * (0.7 + 0.3 * Math.sin(u * 2.3)) * (1 + 0.9 * S.ak); if (S.ak > 0.01) col.lerp(white, 0.55 * S.ak); beams.instanceColor.setXYZ(i, col.r * k, col.g * k, col.b * k); }); M.needsUpdate = beams.instanceColor.needsUpdate = true;
      S.ph = L(S.ph, live ? 0.06 : cl(0.22 + 0.7 * hot + 0.45 * S.ten), live ? 3 : 1.4); phones.mat.uniforms.uOn.value = S.ph;
    },
    resize(h) { if (phones.mat) phones.mat.uniforms.uHt.value = h; },
    dispose() { if (beams) beams.dispose(); own.forEach(o => o.dispose()); U.uEvT.value = null; }
  };
  return O;
}
