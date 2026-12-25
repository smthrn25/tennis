// Picture finishing: the scene is drawn in high dynamic range with MSAA, then bloom, tone curve, colour grade and
// vignette are applied in one last pass. A governor lowers resolution/samples when the phone cannot hold 60 fps.
import * as THREE from 'three';

const VS = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LEVELS = [{ dpr: 2, ms: 4, bloom: 5, crowd: 1 }, { dpr: 1.7, ms: 4, bloom: 5, crowd: 0.8 }, { dpr: 1.45, ms: 2, bloom: 4, crowd: 0.65 }, { dpr: 1.2, ms: 2, bloom: 0, crowd: 0.45 }, { dpr: 1.2, ms: 0, bloom: 0, crowd: 0.25 }];

export class Post {
  constructor(renderer) {
    this.r = renderer; this.ok = !!(renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float'));
    this.level = 0; this.w = this.h = 0; this.auto = true; this.samples = []; this.onLevel = null; this.settle = 2;
    this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    this.bright = M({ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vU;
      vec3 s(vec2 o) { vec3 c = min(texture2D(t, vU + o * px).rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); float k = max(0.0, l - th) / max(l, 1e-4); return c * k / (1.0 + l * k * 0.25); }
      void main() { gl_FragColor = vec4((s(vec2(-1, -1)) + s(vec2(1, -1)) + s(vec2(-1, 1)) + s(vec2(1, 1))) * 0.25, 1.0); }`);
    this.down = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px; varying vec2 vU; vec3 s(float x, float y) { return texture2D(t, vU + vec2(x, y) * px).rgb; }
      void main() { gl_FragColor = vec4(s(0., 0.) * 0.25 + (s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.)) * 0.125 + (s(-2., 0.) + s(2., 0.) + s(0., 2.) + s(0., -2.)) * 0.0625, 1.0); }`);
    this.up = M({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vU; vec3 s(float x, float y) { return texture2D(t, vU + vec2(x, y) * px).rgb; }
      void main() { gl_FragColor = vec4((s(0., 0.) * 4.0 + (s(-1., 0.) + s(1., 0.) + s(0., 1.) + s(0., -1.)) * 2.0 + s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.)) / 16.0 * k, 1.0); }`);
    this.up.blending = THREE.CustomBlending; this.up.blendSrc = THREE.OneFactor; this.up.blendDst = THREE.OneFactor; this.up.transparent = true;
    this.comp = M({ t: { value: null }, b: { value: null }, bk: { value: 0.4 }, ex: { value: 1 }, sat: { value: 1.1 }, con: { value: 1.05 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0.32 }, zoom: { value: 0 }, asp: { value: 2 }, flash: { value: 0 }, lines: { value: 0 }, seed: { value: 0 }, al: { value: 0 }, dt: { value: null }, dz: { value: null }, dq: { value: new THREE.Vector4() }, dx: { value: new THREE.Vector2() }, sk: { value: new THREE.Vector4() } }, `uniform sampler2D t, b, dt; uniform highp sampler2D dz; uniform vec4 dq, sk; uniform vec2 dx; uniform float bk, ex, sat, con, vig, zoom, asp, flash, lines, seed, al; uniform vec3 lift, gain; varying vec2 vU;
      // filmic shoulder that keeps hues clean (peak compressed first, then a gentle toe)
      vec3 curve(vec3 c) { float p = max(c.r, max(c.g, c.b)); const float s = 0.62; if (p > s) { float d = 1.0 - s, q = 1.0 - d * d / (p + d - s); c *= q / p; float g = 1.0 - 1.0 / (0.16 * (p - q) + 1.0); c = mix(c, vec3(q), g); } return c; }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      vec2 P;
      float behind(float x, float y) { return clamp(1.0 - dq.x * (dq.z - texture2D(dz, P + dx * vec2(x, y)).r * (dq.z - dq.y)) / (dq.y * dq.z), 0.0, 1.0); }
      void main() { P = vU; if (sk.w > 0.0) { vec2 e = (vU - sk.xy) * vec2(asp, 1.0); float r = length(e), w = max(0.016, sk.z * 0.30), q = (r - sk.z) / w; P -= e / max(r, 1e-4) / vec2(asp, 1.0) * sk.w * q * exp(-q * q); }      // (a wave in the air: the picture behind its edge is bent)
        vec2 d = P - 0.5; vec3 c;
        if (zoom > 0.001) { c = vec3(0.0); float w = 0.0; for (int i = 0; i < 7; i++) { float f = float(i) / 6.0; vec2 q = P - d * f * zoom * dot(d, d) * 2.2; float k = 1.0 - f * 0.6; c += texture2D(t, q).rgb * k; w += k; } c /= w; } else c = texture2D(t, P).rgb;
        if (dq.w > 0.0) c = mix(c, texture2D(dt, P).rgb, smoothstep(0.0, 1.0, (behind(0., 0.) * 2.0 + behind(1., 0.) + behind(-1., 0.) + behind(0., 1.) + behind(0., -1.)) / 6.0 * dq.w));
        c += texture2D(b, P).rgb * bk; c *= ex; c = curve(c); c = srgb(c);
        c = (c - 0.45) * con + 0.45; float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat); c = c * gain + lift * (1.0 - c);
        vec2 e = d * vec2(1.0, 0.92); c *= 1.0 - vig * smoothstep(0.20, 0.62, dot(e, e) * 1.55); c += flash;
        if (lines > 0.01) { vec2 g = d * vec2(asp, 1.0); float a = floor((atan(g.y, g.x + 1e-4) + 3.1416) * 26.0), h = fract(sin(a * 12.99 + seed * 7.13) * 43758.5); c += lines * 0.34 * step(0.72, h) * smoothstep(0.42 + 0.4 * fract(h * 17.0), 1.05, length(g)); }
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; if (al > 0.5) c = vec3(texture2D(t, vU).a); gl_FragColor = vec4(c, 1.0); }`);      // (al: how much of the point is covered at all, for cutting a figure out)
    // The lens (filmed shots only, see focus()): what lies BEHIND the one being filmed goes soft and far lights open into discs. Nothing in front is ever blurred, so no
    // outline can smear. 1: half size, colour of the far things only + how far out of focus (a). 2: a disc of 48 looks around each point. 3: the gaps between the looks filled.
    this.far = M({ t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() }, q: { value: new THREE.Vector3() } }, `uniform sampler2D t; uniform highp sampler2D z; uniform vec2 px; uniform vec3 q; varying vec2 vU; vec4 s; float m;
      void one(float x, float y) { vec2 u = vU + px * vec2(x, y); float a = clamp(1.0 - q.x * (q.z - texture2D(z, u).r * (q.z - q.y)) / (q.y * q.z), 0.0, 1.0); vec3 c = min(texture2D(t, u).rgb, vec3(16.0)); float l = max(c.r, max(c.g, c.b)); s += vec4(c * (1.0 + 1.1 * a * smoothstep(0.9, 2.6, l)), 1.0) * a; m = max(m, a); }
      void main() { s = vec4(0.0); m = 0.0; one(-0.5, -0.5); one(0.5, -0.5); one(-0.5, 0.5); one(0.5, 0.5); gl_FragColor = vec4(s.rgb / max(s.a, 1e-4), m); }`);
    this.disc = M({ t: { value: null }, px: { value: new THREE.Vector2() }, R: { value: 8 } }, `uniform sampler2D t; uniform vec2 px; uniform float R; varying vec2 vU;
      void main() { vec4 c = texture2D(t, vU); float in0 = step(0.004, c.a), rad = in0 > 0.5 ? max(c.a * R, 0.75) : R * 0.5, w = in0; vec3 s = c.rgb * in0; vec2 o = vec2(1.0, 0.0);
        for (int i = 1; i < 48; i++) { o = mat2(-0.737369, 0.675490, -0.675490, -0.737369) * o; float r = sqrt(float(i) / 48.0) * rad; vec4 q = texture2D(t, vU + o * r * px); float k = smoothstep(r - 1.5, r + 0.5, q.a * R) * step(0.004, q.a); s += q.rgb * k; w += k; }
        gl_FragColor = vec4(s / max(w, 1e-3), max(c.a, step(0.5, w) * 0.004)); }`);
    this.fill = M({ t: { value: null }, px: { value: new THREE.Vector2() }, R: { value: 8 } }, `uniform sampler2D t; uniform vec2 px; uniform float R; varying vec2 vU; vec4 s; vec2 h;
      void one(float x, float y) { vec4 q = texture2D(t, vU + h * vec2(x, y)); float k = step(0.002, q.a); s += vec4(q.rgb, 1.0) * k; }
      void main() { vec4 c = texture2D(t, vU); h = px * clamp(c.a * R * 0.17, 0.5, 2.2); s = vec4(c.rgb, 1.0) * step(0.002, c.a); one(1., 0.); one(-1., 0.); one(0., 1.); one(0., -1.); one(.7, .7); one(-.7, .7); one(.7, -.7); one(-.7, -.7); gl_FragColor = vec4(s.rgb / max(s.a, 1.0), c.a); }`);
    this.dofD = 0; this.dofK = 0; this.lens = undefined;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
  }
  get dpr() { return Math.min(LEVELS[this.level].dpr, window.devicePixelRatio || 1); }
  get crowd() { return LEVELS[this.level].crowd; }
  // d: up to how many metres from the camera everything is sharp; k: how strong (0 = off, the normal case: then none of this costs anything)
  focus(d, k) { this.dofD = d; this.dofK = k; }
  // Can this device hand over the depth of a smoothed picture? Two areas at known depths are drawn and read back once; if they come out wrong there is no lens, and nothing else changes.
  lensTest() {
    this.lens = false; if (!this.ok) return; const r = this.r, old = r.getRenderTarget(), bad = [];
    try {
      const a = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(8, 8) }), b = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false }), sc = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2); bad.push(a, b, g);
      for (const x of [-1, 1]) { const m = new THREE.ShaderMaterial({ uniforms: { x: { value: x } }, vertexShader: 'uniform float x; void main() { gl_Position = vec4(position.x * 0.5 + x * 0.5, position.y, x * 0.5, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide }), q = new THREE.Mesh(g, m); q.frustumCulled = false; sc.add(q); bad.push(m); }
      const show = new THREE.ShaderMaterial({ uniforms: { t: { value: a.depthTexture } }, vertexShader: VS, fragmentShader: 'uniform highp sampler2D t; varying vec2 vU; void main() { gl_FragColor = vec4(texture2D(t, vU).r, 0.0, 0.0, 1.0); }', depthTest: false, depthWrite: false, toneMapped: false }); bad.push(show);
      r.setRenderTarget(a); r.render(sc, this.cam); this.pass(show, b); const p = new Uint8Array(256); r.readRenderTargetPixels(b, 0, 0, 8, 8, p); const at = x => p[(4 * 8 + x) * 4];
      this.lens = Math.abs(at(1) - 64) < 4 && Math.abs(at(6) - 191) < 4;
    } catch (e) { console.warn('lens', e); }
    r.setRenderTarget(old); for (const o of bad) o.dispose();
  }
  soften(camera) {
    const w = Math.max(2, this.w >> 1), h = Math.max(2, this.h >> 1); if (!this.half) this.half = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }));
    const [a, b] = this.half, z = this.rt.depthTexture, u = this.comp.uniforms, R = this.dofK * 0.021 * h, f = this.far.uniforms;
    f.t.value = this.rt.texture; f.z.value = z; f.px.value.set(1 / this.w, 1 / this.h); f.q.value.set(this.dofD, camera.near, camera.far); this.pass(this.far, a);
    for (const [m, from, to] of [[this.disc, a, b], [this.fill, b, a]]) { m.uniforms.t.value = from.texture; m.uniforms.px.value.set(1 / w, 1 / h); m.uniforms.R.value = R; this.pass(m, to); }
    u.dt.value = a.texture; u.dz.value = z; u.dx.value.set(1 / this.w, 1 / this.h); u.dq.value.set(this.dofD, camera.near, camera.far, R * 2 / 1.6);
  }
  // a wave in the air: where its middle is (0..1 of the picture), how wide it has become and how strongly it bends (both in picture heights); 0: none
  wave(x, y, R, k) { this.comp.uniforms.sk.value.set(x, y, R, k); }
  setLook(k) { const u = this.comp.uniforms; u.ex.value = k.exp; u.sat.value = k.grade.sat; u.con.value = k.grade.con; u.lift.value.set(...k.grade.lift); u.gain.value.set(...k.grade.gain); this.bright.uniforms.th.value = k.bloom[0]; u.bk.value = this.bk = k.bloom[1]; u.vig.value = k.vig ?? 0.32; }
  setLevel(n) { n = Math.max(0, Math.min(LEVELS.length - 1, n)); if (n === this.level) return; this.level = n; this.w = 0; if (this.onLevel) this.onLevel(n); }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; const L = LEVELS[this.level]; if (this.rt) this.rt.dispose(); (this.mips || []).forEach(m => m.dispose()); (this.half || []).forEach(m => m.dispose()); this.half = null; if (this.lens === undefined) this.lensTest();
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: L.ms, depthBuffer: true, stencilBuffer: false, resolveDepthBuffer: false, depthTexture: this.lens && L.bloom ? new THREE.DepthTexture(w, h) : null }); this.mips = []; let a = w, b = h; for (let i = 0; i < L.bloom; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r; if (!this.ok) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const c = r.domElement; this.size(c.width, c.height); const lens = this.dofK > 0.02 && !!this.rt.depthTexture; this.rt.resolveDepthBuffer = lens; r.setRenderTarget(this.rt); r.render(scene, camera);
    const ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const m = this.mips, u = this.comp.uniforms;
    if (lens) this.soften(camera); else { u.dq.value.w = 0; u.dt.value = u.dz.value = null; }
    if (m.length) {
      this.bright.uniforms.t.value = this.rt.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, m[0]);
      for (let i = 1; i < m.length; i++) { this.down.uniforms.t.value = m[i - 1].texture; this.down.uniforms.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); this.pass(this.down, m[i]); }
      r.autoClear = false; for (let i = m.length - 1; i > 0; i--) { this.up.uniforms.t.value = m[i].texture; this.up.uniforms.px.value.set(1 / m[i].width, 1 / m[i].height); this.up.uniforms.k.value = 0.85; this.pass(this.up, m[i - 1]); } r.autoClear = ac; u.b.value = m[0].texture;
    } else u.b.value = this.black;
    u.t.value = this.rt.texture; u.asp.value = this.w / this.h; this.pass(this.comp, null); r.shadowMap.autoUpdate = sh;
  }
  // call once per displayed frame with the real frame time (s)
  govern(dt) {
    if (!this.auto || !this.ok) return; if (dt > 0.12) { this.samples.length = 0; return; }
    if (this.dofK > 0.02) {     // with the lens on the time says nothing about the game itself; too slow with it, and only the lens goes
      this.samples.length = 0; const q = this.lt || (this.lt = []); q.push(dt); if (q.length >= 90) { if (q.sort((x, y) => x - y)[45] > 0.026) this.lens = false; q.length = 0; } return;
    }
    if (this.settle > 0) { this.settle -= dt; return; }
    this.samples.push(dt); if (this.samples.length < 90) return; const a = this.samples.sort((x, y) => x - y)[45]; this.samples.length = 0;
    if (this.tried !== undefined) {     // did the last step down help? if not, something else caps the rate (low-power mode): go back
      if (a > this.tried * 0.93) { this.setLevel(this.level - 1); this.auto = false; return; } this.tried = undefined;
    }
    if (a > 0.0205 && this.level < 3) { this.tried = a; this.settle = 0.8; this.setLevel(this.level + 1); }
  }
}
