// Picture finishing: the scene is drawn in high dynamic range with MSAA, then bloom, tone curve, colour grade and
// vignette are applied in one last pass. A governor lowers resolution/samples when the phone cannot hold 60 fps.
import * as THREE from 'three';

const VS = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// q: how much of everything else there is (0 all of it .. 4: the setting for the least). The steps are small, so that one of them is hardly seen; the last one is only taken by hand.
const LEVELS = [{ dpr: 2, ms: 4, bloom: 5, q: 0, crowd: 1 }, { dpr: 1.8, ms: 4, bloom: 5, q: 0, crowd: 1 }, { dpr: 1.62, ms: 4, bloom: 5, q: 1, crowd: 0.8 }, { dpr: 1.45, ms: 2, bloom: 4, q: 2, crowd: 0.65 }, { dpr: 1.3, ms: 2, bloom: 4, q: 2, crowd: 0.65 }, { dpr: 1.15, ms: 2, bloom: 4, q: 3, crowd: 0.45 }, { dpr: 1.2, ms: 0, bloom: 0, q: 4, crowd: 0.25 }], SLOW = 5;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.ok = !!(renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float'));
    this.level = 0; this.w = this.h = 0; this.auto = true; this.onLevel = null; this.settle = 2; this.g = { T: 0, n: 0, c: 0, bad: 0, ok: 0, up: 0, hold: 30, want: 0, probe: -1, cap: 0, t: 0, f: 60 };
    this.thin = this.canThin(); this.alpha = false; this.discard();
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
    this.comp = M({ t: { value: null }, b: { value: null }, bk: { value: 0.4 }, ex: { value: 1 }, sat: { value: 1.1 }, con: { value: 1.05 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0.32 }, zoom: { value: 0 }, asp: { value: 2 }, flash: { value: 0 }, lines: { value: 0 }, seed: { value: 0 }, al: { value: 0 }, dt: { value: null }, dz: { value: null }, dq: { value: new THREE.Vector4() }, dx: { value: new THREE.Vector2() }, sk: { value: new THREE.Vector4() }, lo: { value: new THREE.Vector3(1, 1, 1) } }, `uniform sampler2D t, b, dt; uniform vec3 lo; uniform highp sampler2D dz; uniform vec4 dq, sk; uniform vec2 dx; uniform float bk, ex, sat, con, vig, zoom, asp, flash, lines, seed, al; uniform vec3 lift, gain; varying vec2 vU;
      // filmic shoulder that keeps hues clean (peak compressed first, then a gentle toe)
      vec3 curve(vec3 c) { float p = max(c.r, max(c.g, c.b)); const float s = 0.62; if (p > s) { float d = 1.0 - s, q = 1.0 - d * d / (p + d - s); c *= q / p; float g = 1.0 - 1.0 / (0.16 * (p - q) + 1.0); c = mix(c, vec3(q), g); } return c; }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      vec2 P;
      float behind(float x, float y) { return clamp(1.0 - dq.x * (dq.z - texture2D(dz, P + dx * vec2(x, y)).r * (dq.z - dq.y)) / (dq.y * dq.z), 0.0, 1.0); }
      void main() { P = vU; if (sk.w > 0.0) { vec2 e = (vU - sk.xy) * vec2(asp, 1.0); float r = length(e), w = max(0.016, sk.z * 0.30), q = (r - sk.z) / w; P -= e / max(r, 1e-4) / vec2(asp, 1.0) * sk.w * q * exp(-q * q); }      // (a wave in the air: the picture behind its edge is bent)
        vec2 d = P - 0.5; vec3 c;
        if (zoom > 0.001) { c = vec3(0.0); float w = 0.0; for (int i = 0; i < 7; i++) { float f = float(i) / 6.0; vec2 q = P - d * f * zoom * dot(d, d) * 2.2; float k = 1.0 - f * 0.6; c += texture2D(t, q).rgb * k; w += k; } c /= w; } else c = texture2D(t, P).rgb; c *= lo;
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
  // The smoothed picture is drawn into a buffer with four depths for every point, and those are never looked at again: about 20 MB that a phone would carry to its memory with every
  // picture. Said before the smoothing, while the drawing is still open, they stay in the chip (three.js says it only on one kind of headset, and too late for an iPhone).
  // The buffer that the smoothed picture goes into is all written anew, so what was in it need not be fetched first, and its own depths are only wanted by the lens.
  discard() {
    const gl = this.r.getContext(), f = gl.blitFramebuffer; this.toss = false; if (!f || !gl.invalidateFramebuffer) return; const D = [gl.DEPTH_ATTACHMENT], K = [gl.COLOR_ATTACHMENT0], B = [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT];
    gl.blitFramebuffer = (a, b, c, d, e, g, h, i, m, q) => {
      const t = this.toss && m === gl.COLOR_BUFFER_BIT, z = t && this.rt.depthTexture ? B : K; if (t) { gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, D); gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, z); }
      f.call(gl, a, b, c, d, e, g, h, i, m, q); if (t) { if (z === B) gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, D); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, K); }
    };
    this.endD = [gl.DEPTH];
  }
  // Light with 11, 11 and 10 bits for red, green and blue instead of 16 for each: half of what has to be carried to the memory and back, four times over for the smoothing, and the same
  // picture to the eye. Not every device can draw into it, so it is tried once. (No room for how much is covered: see alpha.)
  // cut: what does not fit is cut off, not rounded; then everything would come out a trace too dark, which is made up for in the last pass (lo).
  canThin() {
    const gl = this.r.getContext(); if (!this.ok || !gl.renderbufferStorageMultisample || !this.r.extensions.has('EXT_color_buffer_float')) return false; const old = gl.getParameter(gl.FRAMEBUFFER_BINDING), b = gl.createRenderbuffer(), t = gl.createTexture(), f = gl.createFramebuffer(), h = gl.createFramebuffer(), o = gl.createTexture(), e = gl.createFramebuffer(); let ok = false;
    try {
      while (gl.getError() && !gl.isContextLost()); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.R11F_G11F_B10F, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.clearColor(3, 0.5, 0.25, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R11F_G11F_B10F, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); ok = ok && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      if (ok) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, h); gl.blitFramebuffer(0, 0, 4, 4, 0, 0, 4, 4, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, h); const p = new Float32Array(4); gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.FLOAT, p); ok = !gl.getError() && Math.abs(p[0] - 3) < 0.1 && Math.abs(p[1] - 0.5) < 0.02 && Math.abs(p[2] - 0.25) < 0.02; }
    } catch (x) { ok = false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); for (const q of [f, h, e]) gl.deleteFramebuffer(q); gl.deleteRenderbuffer(b); gl.deleteTexture(t); gl.deleteTexture(o); this.r.state.reset(); return ok;
  }
  cutTest() {
    this.cut = false; if (!this.thin) return; const r = this.r, old = r.getRenderTarget(), gl = r.getContext(), a = new THREE.WebGLRenderTarget(4, 4, Object.assign({ depthBuffer: false }, this.kind)), m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'void main() { gl_FragColor = vec4(0.50625); }', depthTest: false, depthWrite: false, toneMapped: false }), p = new Float32Array(4);
    try { this.pass(m, a); gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.FLOAT, p); this.cut = p[0] > 0.49 && p[0] < 0.504; } catch (e) { console.warn('cut', e); } r.setRenderTarget(old); a.dispose(); m.dispose();
  }
  get kind() { return this.thin && !this.alpha ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType }; }
  get low() { return LEVELS.length - 1; }
  get levels() { return LEVELS; }
  get q() { return LEVELS[this.level].q; }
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
  setLevel(n) { n = Math.max(0, Math.min(LEVELS.length - 1, n)); this.g.want = n; if (n === this.level) return; this.level = n; this.w = 0; if (this.onLevel) this.onLevel(n); }
  size(w, h) {
    const L = LEVELS[this.level]; if (w === this.w && h === this.h) { if (this.rt.al !== this.alpha && this.thin) { const z = this.rt.depthTexture; this.rt.dispose(); this.rt = this.main(w, h, L, z); } return; } this.w = w; this.h = h; if (this.rt) this.rt.dispose(); (this.mips || []).forEach(m => m.dispose()); (this.half || []).forEach(m => m.dispose()); this.half = null; if (this.lens === undefined) { this.lensTest(); this.cutTest(); }
    this.rt = this.main(w, h, L, this.lens && L.bloom ? new THREE.DepthTexture(w, h) : null); this.mips = []; let a = w, b = h; for (let i = 0; i < L.bloom; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
  }
  // the picture of the scene itself. alpha: how much of every point is covered is kept too (only for cutting a figure out)
  main(w, h, L, z) { const t = new THREE.WebGLRenderTarget(w, h, Object.assign({ samples: L.ms, depthBuffer: true, stencilBuffer: false, resolveDepthBuffer: false, depthTexture: z }, this.kind)); t.al = this.alpha; return t; }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r; if (!this.ok) { r.setRenderTarget(null); r.render(scene, camera); return; }
    this.draw(scene, camera); this.show(); this.ready = false;
  }
  // The two halves of a picture. draw(): everything that is work, kept in buffers of our own; show(): the last pass, which puts it on the screen. A match takes them apart (see AHEAD in
  // index.html): the screen gets a picture that is already finished, and the next one is made while that one is shown. ready: a finished one is waiting.
  get fits() { const c = this.r.domElement; return this.ready && !!this.rt && c.width === this.w && c.height === this.h; }
  draw(scene, camera) {
    const r = this.r;
    const c = r.domElement; this.size(c.width, c.height); const lens = this.dofK > 0.02 && !!this.rt.depthTexture; this.rt.resolveDepthBuffer = lens; r.setRenderTarget(this.rt); this.toss = true; r.render(scene, camera); this.toss = false;
    const ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const m = this.mips, u = this.comp.uniforms;
    if (lens) this.soften(camera); else { u.dq.value.w = 0; u.dt.value = u.dz.value = null; }
    if (m.length) {
      this.bright.uniforms.t.value = this.rt.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, m[0]);
      for (let i = 1; i < m.length; i++) { this.down.uniforms.t.value = m[i - 1].texture; this.down.uniforms.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); this.pass(this.down, m[i]); }
      r.autoClear = false; for (let i = m.length - 1; i > 0; i--) { this.up.uniforms.t.value = m[i].texture; this.up.uniforms.px.value.set(1 / m[i].width, 1 / m[i].height); this.up.uniforms.k.value = 0.85; this.pass(this.up, m[i - 1]); } r.autoClear = ac; u.b.value = m[0].texture;
    } else u.b.value = this.black;
    if (this.cut && this.thin && !this.rt.al) u.lo.value.set(1.0055, 1.0055, 1.011); else u.lo.value.set(1, 1, 1);
    u.t.value = this.rt.texture; u.asp.value = this.w / this.h; r.shadowMap.autoUpdate = sh; this.ready = true;
  }
  show() {
    const r = this.r, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.pass(this.comp, null); r.shadowMap.autoUpdate = sh;
    if (this.endD) { const gl = r.getContext(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, this.endD); }      // (the screen has depths of its own, which nobody asks for)
  }
  // Call once per displayed frame with the real frame time (s); calm: nothing would be disturbed now (no ball in play). The step down is taken between the points unless it is
  // urgent, because the buffers are made anew. What counts is how many pictures really arrived in a second and a half: the middle one of many frame times says "fine" while every third
  // picture comes late. When the phone has been quiet for a while the picture gets better again; if that was too early, the next try waits twice as long.
  govern(dt, calm = true) {
    if (!this.auto || !this.ok) return; const g = this.g; if (dt > 0.12) { g.T = g.n = g.c = 0; return; }
    if (this.dofK > 0.02) {     // with the lens on the time says nothing about the game itself; too slow with it, and only the lens goes
      g.T = g.n = g.c = 0; const q = this.lt || (this.lt = []); q.push(dt); if (q.length >= 90) { if (q.sort((x, y) => x - y)[45] > 0.026) this.lens = false; q.length = 0; } return;
    }
    if (calm && g.want !== this.level) { this.setLevel(g.want); this.settle = 0.8; g.T = g.n = g.c = 0; return; }
    if (this.settle > 0) { this.settle -= dt; return; }
    g.T += dt; g.n++; if (dt > 0.029 && dt < 0.038) g.c++; if (g.T < 1.5) return;
    const f = g.n / g.T, cap = g.c > g.n * (g.cap > g.t ? 0.75 : 0.93), L = this.level; g.t += g.T; g.f = f; g.T = g.n = g.c = 0;
    if (g.probe >= 0) {     // steady at 30: is it the picture, or does the phone allow no more (low-power mode)? Half the points for a moment tell.
      const b = g.probe; g.probe = -1; if (cap) { g.cap = g.t + (g.cap ? 900 : 180); g.want = b; } else g.hold = 20; return;
    }
    if (cap) { if (g.cap < g.t && calm && L < SLOW) { g.probe = L; g.want = SLOW; } return; }
    if (f < 54) {
      g.ok = 0; g.bad++; if (g.up > 0) { g.hold = Math.min(300, g.hold * 2); g.up = 0; } if ((g.bad > 1 || f < 45) && L < SLOW) { g.want = Math.min(SLOW, L + (f < 40 ? 2 : 1)); g.bad = 0; if (f < 45) { this.setLevel(g.want); this.settle = 0.8; } }
    } else { g.bad = 0; g.up -= 1.5; if (f > 57.5) { g.ok += 1.5; if (g.ok > g.hold && L > 0) { g.want = L - 1; g.ok = 0; g.up = 25; } } }
  }
}
