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
    this.comp = M({ t: { value: null }, b: { value: null }, bk: { value: 0.4 }, ex: { value: 1 }, sat: { value: 1.1 }, con: { value: 1.05 }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vig: { value: 0.32 }, zoom: { value: 0 }, asp: { value: 2 }, flash: { value: 0 }, lines: { value: 0 }, seed: { value: 0 }, al: { value: 0 } }, `uniform sampler2D t, b; uniform float bk, ex, sat, con, vig, zoom, asp, flash, lines, seed, al; uniform vec3 lift, gain; varying vec2 vU;
      // filmic shoulder that keeps hues clean (peak compressed first, then a gentle toe)
      vec3 curve(vec3 c) { float p = max(c.r, max(c.g, c.b)); const float s = 0.62; if (p > s) { float d = 1.0 - s, q = 1.0 - d * d / (p + d - s); c *= q / p; float g = 1.0 - 1.0 / (0.16 * (p - q) + 1.0); c = mix(c, vec3(q), g); } return c; }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main() { vec2 d = vU - 0.5; vec3 c;
        if (zoom > 0.001) { c = vec3(0.0); float w = 0.0; for (int i = 0; i < 7; i++) { float f = float(i) / 6.0; vec2 q = vU - d * f * zoom * dot(d, d) * 2.2; float k = 1.0 - f * 0.6; c += texture2D(t, q).rgb * k; w += k; } c /= w; } else c = texture2D(t, vU).rgb;
        c += texture2D(b, vU).rgb * bk; c *= ex; c = curve(c); c = srgb(c);
        c = (c - 0.45) * con + 0.45; float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat); c = c * gain + lift * (1.0 - c);
        vec2 e = d * vec2(1.0, 0.92); c *= 1.0 - vig * smoothstep(0.20, 0.62, dot(e, e) * 1.55); c += flash;
        if (lines > 0.01) { vec2 g = d * vec2(asp, 1.0); float a = floor((atan(g.y, g.x + 1e-4) + 3.1416) * 26.0), h = fract(sin(a * 12.99 + seed * 7.13) * 43758.5); c += lines * 0.34 * step(0.72, h) * smoothstep(0.42 + 0.4 * fract(h * 17.0), 1.05, length(g)); }
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; if (al > 0.5) c = vec3(texture2D(t, vU).a); gl_FragColor = vec4(c, 1.0); }`);      // (al: how much of the point is covered at all, for cutting a figure out)
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
  }
  get dpr() { return Math.min(LEVELS[this.level].dpr, window.devicePixelRatio || 1); }
  get crowd() { return LEVELS[this.level].crowd; }
  setLook(k) { const u = this.comp.uniforms; u.ex.value = k.exp; u.sat.value = k.grade.sat; u.con.value = k.grade.con; u.lift.value.set(...k.grade.lift); u.gain.value.set(...k.grade.gain); this.bright.uniforms.th.value = k.bloom[0]; u.bk.value = this.bk = k.bloom[1]; }
  setLevel(n) { n = Math.max(0, Math.min(LEVELS.length - 1, n)); if (n === this.level) return; this.level = n; this.w = 0; if (this.onLevel) this.onLevel(n); }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; const L = LEVELS[this.level]; if (this.rt) this.rt.dispose(); (this.mips || []).forEach(m => m.dispose());
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: L.ms, depthBuffer: true, stencilBuffer: false }); this.mips = []; let a = w, b = h; for (let i = 0; i < L.bloom; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); }
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r; if (!this.ok) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const c = r.domElement; this.size(c.width, c.height); r.setRenderTarget(this.rt); r.render(scene, camera);
    const ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const m = this.mips, u = this.comp.uniforms;
    if (m.length) {
      this.bright.uniforms.t.value = this.rt.texture; this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, m[0]);
      for (let i = 1; i < m.length; i++) { this.down.uniforms.t.value = m[i - 1].texture; this.down.uniforms.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); this.pass(this.down, m[i]); }
      r.autoClear = false; for (let i = m.length - 1; i > 0; i--) { this.up.uniforms.t.value = m[i].texture; this.up.uniforms.px.value.set(1 / m[i].width, 1 / m[i].height); this.up.uniforms.k.value = 0.85; this.pass(this.up, m[i - 1]); } r.autoClear = ac; u.b.value = m[0].texture;
    } else u.b.value = this.black;
    u.t.value = this.rt.texture; u.asp.value = this.w / this.h; this.pass(this.comp, null); r.shadowMap.autoUpdate = sh;
  }
  // call once per displayed frame with the real frame time (s)
  govern(dt) {
    if (!this.auto || !this.ok) return; if (dt > 0.12) { this.samples.length = 0; return; } if (this.settle > 0) { this.settle -= dt; return; }
    this.samples.push(dt); if (this.samples.length < 90) return; const a = this.samples.sort((x, y) => x - y)[45]; this.samples.length = 0;
    if (this.tried !== undefined) {     // did the last step down help? if not, something else caps the rate (low-power mode): go back
      if (a > this.tried * 0.93) { this.setLevel(this.level - 1); this.auto = false; return; } this.tried = undefined;
    }
    if (a > 0.0205 && this.level < 3) { this.tried = a; this.settle = 0.8; this.setLevel(this.level + 1); }
  }
}
