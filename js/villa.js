// The house of the menus (human edition, v109): the title page is the front of a house in the sun with a niche for every page; every other page is written on a painted
// wall. Whatever is tapped, the picture dives into the wall right under the finger, a ball hits it, and it comes back out as the new page.
// The front and the light it gets from the sky and from coloured walls: tools/blender/villa.py. The sun, its shadows and everything that moves are live.
// Coordinates as one sees them: x right, y up, z towards the viewer, in metres (the group turns them into those of the game).
import * as THREE from 'three';

const T15 = Math.tan(Math.PI / 12), SUN = new THREE.Vector3(-.42, .52, .745).normalize(), LMK = 1.4, C = c => new THREE.Color(c), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
export const PIG = { wall: '#efe3cf', career: '#2447b8', quick: '#d2502e', online: '#d4467a', drill: '#e0a020', tour: '#12614a', look: '#7fb4d6', gear: '#5b2352', set: '#8f86c9', clay: '#c4532a', hard: '#2b62d9', grass: '#2f7d4a', hot: '#e4432b', ink: '#1c1230', cream: '#fff4e0' };
// which wall belongs to which page. g: what throws a shadow on it [kind, x, y, size, how dark], me: where the figure stands (metres in front of the wall), dark: the writing is dark
export const PAGES = {
  scMenu: { front: true }, scCareer: { pig: 'career', g: ['palm', .1, 2.2, 3.6, .62] }, scAI: { pig: 'quick', g: ['fence', 0, 0, 2.6, .42] }, scOnline: { pig: 'online', g: ['olive', -.4, 1.6, 3.4, .5], alone: true }, scLobby: { pig: 'online', g: ['fence', 0, 0, 2.6, .4], alone: true },
  scDrill: { pig: 'drill', dark: true, g: ['fence', 0, 0, 2.6, .34], alone: true, low: 86 }, scDrEnd: { pig: 'drill', dark: true, g: ['palm', -.6, 2.2, 3.6, .4] }, scTour: { pig: 'tour', g: ['olive', -.8, 1.7, 3.2, .55], alone: true, wide: true }, scLook: { pig: 'look', dark: true, g: ['palm', 1.4, 2.6, 3.4, .34] },
  scGear: { pig: 'gear', g: ['arch', 0, 0, 1, .74] }, scSet: { pig: 'set', dark: true, g: ['palm', .9, 2.3, 3.6, .36] }, scHelp: { pig: 'set', dark: true, g: ['olive', .2, 1.7, 3.4, .3], alone: true }, scData: { pig: 'set', dark: true, g: ['olive', .2, 1.7, 3.4, .3], alone: true }, scVs: { pig: 'career', g: ['none', 0, 0, 1, 0] }
};
export const LOOK = { sky: { top: '#2c7bd6', mid: '#74b8ee', hor: '#d9ecf6', gnd: '#c98d6c', sun: [-.42, .52, -.745], sunCol: '#fff0d2', disc: 2, glow: .25, cover: .30, lit: '#ffffff', shade: '#cfd9ea', stars: 0 },
  fog: ['#f3dcc4', 200, 900], hemi: ['#cfe0ff', '#c9785a', 1.35], sun: ['#fff0dc', 4.4, [-4.2, 5.2, -7.45]], fill: ['#ffcfa6', .55], rim: ['#fff2e0', .5], exp: .86, vig: .10, hero: ['#ffe2bd', .8], env: ['#5b9fe0', '#ffe9d2', '#c9785a', 3],
  grade: { sat: 1.02, con: 1.06, lift: [.004, .002, .008], gain: [1., 1., 1.02] }, bloom: [1.7, .10], lampK: 0 };
export const NICHE = { scCareer: [-1.82, -.54, 0, 2.4], scAI: [-.39, .45, 0, 2.4], scOnline: [.6, 1.44, 0, 2.4], scDrill: [1.59, 2.43, 0, 2.4], scTour: [2.58, 3.42, 0, 2.4], scLook: [3.62, 4.28, 1.78, 2.4], scGear: [3.62, 4.28, .98, 1.6], scSet: [3.62, 4.28, .18, .8] };
const HOME = { scLobby: 'scOnline', scDrEnd: 'scDrill', scVs: 'scCareer', scHelp: 'scSet', scData: 'scSet' }, nicheOf = id => NICHE[id] ? id : HOME[id];
export const TITLES = { scCareer: '生涯', scAI: '快速比賽', scOnline: '連線對戰', scDrill: '練習', scTour: '錦標賽', scLook: '外觀', scGear: '收藏', scSet: '設定', scHelp: '操作說明', scData: '數據' };
const IN = .25, OUT = .66;

/* ---------------- walls: plaster in the sun ---------------- */
const VS = `#include <common>
#include <shadowmap_pars_vertex>
uniform float z0; varying vec3 vP, vN;
#ifdef HOUSE
attribute vec4 color; attribute vec2 uv1; varying vec3 vC; varying vec2 vL;
#endif
#ifdef PROP
attribute vec4 color; varying vec3 vC;
#endif
#ifdef SIGN
varying vec2 vU;
#endif
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vP = vec3(-w.x, w.y, z0 - w.z); vec3 n = mat3(modelMatrix) * objectNormal; vN = vec3(-n.x, n.y, -n.z);
  #ifdef HOUSE
  vC = color.rgb; vL = uv1;
  #endif
  #ifdef PROP
  vC = color.rgb;
  #endif
  #ifdef SIGN
  vU = uv;
  #endif
}`;
const FS = `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D pl, gb; uniform vec3 sunC, skyC, pf; uniform vec4 gz; uniform float gk, time, pre; varying vec3 vP, vN;
const vec3 S = vec3(${SUN.x.toFixed(5)}, ${SUN.y.toFixed(5)}, ${SUN.z.toFixed(5)});
#ifdef HOUSE
uniform sampler2D lm; uniform vec4 hot; uniform float hk; varying vec3 vC; varying vec2 vL;
#endif
#ifdef PROP
varying vec3 vC; uniform vec3 pb;
#endif
#ifdef PAGE
uniform vec3 pa, pb, pc; uniform vec4 hit; uniform float split;
#endif
#ifdef SIGN
uniform sampler2D tx; uniform vec3 ink, pg; uniform float inn, al; varying vec2 vU;
#endif
// what stands between this point and the sun, seen from the sun
float gobo(vec3 p) {
  if (gz.w < .005) return 0.; vec3 U = normalize(vec3(S.z, 0., -S.x)), V = cross(S, U); vec2 q = vec2(dot(p, U), dot(p, V)); float sw = gk < 1.5 ? .035 : .012; q += sw * vec2(sin(time * .9 + q.y * 1.7) + .4 * sin(time * 2.3 + q.y * 4.), cos(time * .7 + q.x * 1.3)); vec2 u = (q - gz.xy) / gz.z + .5;
  if (gk > 2.5) { vec2 a = p.xy - gz.xy; float w = gz.z * .62, h = 1.35; a.x -= 0.; float d = a.y < h ? abs(a.x) - w : length(a - vec2(0., h)) - w; return smoothstep(-.012, .012, d) * gz.w; }
  if (gk < 1.5 && (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.)) return 0.; return texture2D(gb, u).r * gz.w; }
float line(float d, float w, float n) { return smoothstep(w + .008, w - .008, abs(d) + (n - .5) * .018); }
void main() {
  vec3 n = normalize(vN), an = abs(n), Tn, Bn; vec2 q; if (an.z >= an.x && an.z >= an.y) { q = vP.xy; Tn = vec3(1., 0., 0.); Bn = vec3(0., 1., 0.); } else if (an.x >= an.y) { q = vP.zy; Tn = vec3(0., 0., 1.); Bn = vec3(0., 1., 0.); } else { q = vP.xz; Tn = vec3(1., 0., 0.); Bn = vec3(0., 0., 1.); }
  vec3 m = texture2D(pl, q / 2.9).rgb, m2 = texture2D(pl, q / .83 + .37).rgb; float up = step(an.x, an.y) * step(an.z, an.y); vec2 b = ((m.rg - .5) * .50 + (m2.rg - .5) * .22) * (1. - .55 * up); vec3 nn = normalize(n - Tn * b.x - Bn * b.y);
  float tone = m.b * .7 + m2.b * .3; vec3 a, G;
  #ifdef HOUSE
    a = vC; vec3 l = texture2D(lm, vL).rgb; G = l * ${LMK.toFixed(2)}; if (an.y > .7 && vP.y < .001 && vP.z > .0) { a = pf; }
    if (vP.z < -.004 && vP.x > hot.x && vP.x < hot.y && vP.y > hot.z && vP.y < hot.w) a = mix(a, a * 1.5 + .05, hk);
  #endif
  #ifdef PAGE
    float fl = step(.5, n.y); vec3 pig = pb; if (hit.z < 30.) { float d = length(vP.xy - hit.xy) + (texture2D(pl, vP.xy / 1.3).b - .5) * .55 + (m2.b - .5) * .16; pig = mix(pa, pb, smoothstep(hit.z + .02, hit.z - .02, d)); }
    if (split > -90.) pig = vP.x < split ? pb : pc;
    a = mix(pig, pf, fl); float F = .5 * (1. - vP.y / sqrt(vP.y * vP.y + 26.)), Ff = .5 * (1. - vP.z / sqrt(vP.z * vP.z + 18.)); vec3 sf = sunC * S.y * .9, sw = sunC * S.z * .9;
    G = mix(skyC * .62 + pf * sf * F, skyC * (1. - Ff) + pig * sw * Ff, fl); G *= 1. - .30 * exp(-(fl > .5 ? vP.z : vP.y) * 5.5);
  #endif
  #ifdef PROP
    a = vC; G = mix(pf * sunC * S.y * .35, skyC, n.y * .5 + .5) * (1. - .35 * exp(-vP.y * 6.));
  #endif
  float alpha = 1.;
  #ifdef SIGN
    a = ink; float F = .5 * (1. - vP.y / sqrt(vP.y * vP.y + 26.)); G = mix(skyC * .62 + pf * sunC * S.y * .9 * F, skyC * .30 + sunC * .035 + pg * sunC * .16, inn) * (1. - .30 * exp(-vP.y * 5.5)); float t = texture2D(tx, vU).r; alpha = smoothstep(.30, .62, t + (m2.b - .5) * .16 * step(t, .985)) * (.90 + .10 * m.b) * al; if (alpha < .01) discard;
  #endif
  #if !defined(PROP) && !defined(SIGN)
  if (an.y > .7 && vP.y < .01) { float ln = max(line(vP.z - LZ, .05, m2.b), max(line(vP.x - LX, .05, m2.b) * step(LZ, vP.z), 0.)); a = mix(a, vec3(.93, .88, .80), ln * (.82 + .18 * m2.b)); }
  #endif
  a *= .90 + .20 * tone;
  float sh = 1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow dl = directionalLightShadows[0]; sh = receiveShadow ? getShadow(directionalShadowMap[0], dl.shadowMapSize, dl.shadowIntensity, dl.shadowBias, dl.shadowRadius, vDirectionalShadowCoord[0]) : 1.;
  #endif
  sh *= 1. - gobo(vP); float nl = max(dot(nn, S), 0.); vec3 c = a * (sunC * nl * sh + G * mix(1., .82 + .36 * nn.y * .5 + .18, .0));
  gl_FragColor = vec4(c, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createVilla(o) {
  const V = { ready: false, on: false, at: 'scMenu', f: null, G: new THREE.Group(), t: 0, z0: 9.4, PIG, LOOK, PAGES, NICHE }, G = V.G; G.visible = false; G.scale.z = -1; G.position.z = V.z0; o.scene.add(G);
  const tx = (u, srgb, rep = true) => { const t = new THREE.TextureLoader().load(u); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const pl = tx('./img/plaster.webp'), gob = { palm: tx('./img/gobo-palm.webp', 0, false), fence: tx('./img/gobo-fence.webp'), olive: tx('./img/gobo-olive.webp') }, GK = { none: 0, palm: 1, fence: 2, olive: 2, arch: 3 };
  const sunC = C(LOOK.sun[0]).multiplyScalar(LOOK.sun[1] / Math.PI), shared = { pl: { value: pl }, sunC: { value: sunC }, skyC: { value: C('#a9bfe0').multiplyScalar(.62) }, pf: { value: C(PIG.clay) }, time: { value: 0 }, z0: { value: V.z0 }, pre: { value: 1 } };
  const mat = (d, u = {}, LX = -99, LZ = 2.35) => new THREE.ShaderMaterial({ lights: true, defines: { [d]: 1, LX: LX.toFixed(3), LZ: LZ.toFixed(3) }, vertexShader: VS, fragmentShader: FS, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), shared, { gb: { value: gob.palm }, gz: { value: new THREE.Vector4(0, 0, 1, 0) }, gk: { value: 1 } }, u) });
  // the front
  const hm = mat('HOUSE', { lm: { value: null }, hot: { value: new THREE.Vector4() }, hk: { value: 0 } }, -99, 2.35); hm.uniforms.gz.value.set(-1.55, 1.95, 3.6, .55); V.house = new THREE.Group(); G.add(V.house); V.hm = hm;
  // the wall of a page, with the ground in front of it
  const pm = mat('PAGE', { pa: { value: C(PIG.quick) }, pb: { value: C(PIG.quick) }, pc: { value: C(PIG.quick) }, hit: { value: new THREE.Vector4(0, 0, 99, 0) }, split: { value: -99 } }, -99, 1.62); V.pm = pm; V.page = new THREE.Group(); G.add(V.page);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), pm); wall.position.y = 8; const flo = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), pm); flo.rotation.x = -Math.PI / 2; flo.position.z = 8; wall.receiveShadow = flo.receiveShadow = true; V.page.add(wall, flo); { const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), pm); f.rotation.x = -Math.PI / 2; f.position.z = 19; V.house.add(f); }      /* (held upright one looks from further away than the baked ground reaches) */
  V.load = async (glb, on) => { const g = await glb('./models/villa.glb'); let m = null; const EX = {}; g.scene.traverse(q => { if (q.isMesh) { if (q.name === 'house') m = q; else EX[q.name] = q; } }); g.scene.updateMatrixWorld(true); const h = new THREE.Mesh(m.geometry, hm); m.matrixWorld.decompose(h.position, h.quaternion, h.scale); h.castShadow = h.receiveShadow = true; V.house.add(h);      /* (the numbers in the file are packed: its own matrix unpacks them) */ const l = tx('./img/villa-lm.webp', true, false); l.flipY = false; l.channel = 1; hm.uniforms.lm.value = l; for (const k in EX) { const q = EX[k], e = new THREE.Mesh(q.geometry, V.prm); q.matrixWorld.decompose(e.position, e.quaternion, e.scale); e.castShadow = e.receiveShadow = true; const w = new THREE.Group(); w.add(e); V.ex[k] = w; } V.stock(); V.ready = true; V.dress(V.at); if (on) on(); };
  V.ex = {}; V.prm = mat('PROP');

  /* ---------------- what moves: one yellow ball in every niche; they take turns, so that something is always going on but never everything ---------------- */
  // a path is a list of touches [time, x, y, z]; in between the ball flies as it does under the same pull everywhere
  const PULL = 7.2, BR = .072, touch = (P, t) => { let i = 0; while (i < P.length - 2 && t >= P[i + 1][0]) i++; const a = P[i], b = P[i + 1], T = b[0] - a[0], u = clamp((t - a[0]) / T, 0, 1), h = b[4] ? 0 : PULL * T * T / 8, near = Math.min(t - a[0], b[0] - t); return [mix(a[1], b[1], u), mix(a[2], b[2], u) + 4 * h * u * (1 - u), mix(a[3], b[3], u), near < .05 && !b[4] && !(a[4] && i === 0) ? 1 - .26 * (1 - near / .05) * Math.min(1, h * 5) : 1, i]; };
  const paths = () => {
    const P = {}, cx = k => (NICHE[k][0] + NICHE[k][1]) / 2; { const [a, b] = NICHE.scCareer, x0 = a + .06, w = (b - .02 - x0) / 6, z = -.31, st = i => [x0 + w * (i + .5), .14 * (i + 1) + BR]; const L = [[0, ...st(0), z]]; let t = .3; L.push([t, ...st(0), z, 1]); for (let i = 1; i < 6; i++) { t += .40; L.push([t, ...st(i), z]); } t += .62; L.push([t, ...st(5), z]); t += .34; L.push([t, ...st(5), z]); t += .5; L.push([t, ...st(5), z, 1]); for (let i = 3; i >= 0; i -= 1) { t += i === 0 ? .30 : .27; L.push([t, ...st(i), z]); } t += .16; L.push([t, ...st(0), z]); P.scCareer = L; }
    { const x = cx('scAI'), z = -.30; const L = [[0, x, BR, z]]; let t = 0; for (const d of [.62, 1.16, 1.02, .74, .52, .36, .24, .15, .09]) { t += d; L.push([t, x, BR, z]); } P.scAI = L; }
    { const c = cx('scOnline'), z = -.31, l = c - .25, r = c + .25; const L = [[0, l, BR, z], [.80, l, .46, z]]; let t = .8; for (let i = 0; i < 6; i++) { t += .66; L.push([t, i % 2 ? l : r, .42 + .06 * (i % 3), z]); } L.push([t + .30, l - .04, BR, z], [t + .62, l, BR, z], [t + .84, l + .02, BR, z], [t + .98, l, BR, z]); P.scOnline = L; }
    { const c = cx('scDrill'), h = .62, zw = -.53, z = -.20; const L = [[0, c, BR, z]]; let t = 0; for (let i = 0; i < 3; i++) { t += .52; L.push([t, c + [.0, -.13, .02][i], h + [.02, .10, -.01][i], zw + BR]); t += .40; L.push([t, c, BR, z]); } for (const d of [.42, .28, .17, .1]) { t += d; L.push([t, c, BR, z]); } P.scDrill = L; }
    { const c = cx('scTour'), y = .34 + .375 * 1.25 + BR * .6, z = -.32; const L = [[0, c, y, z], [1.02, c, y, z], [1.98, c, y, z], [2.26, c, y, z], [2.40, c, y, z]]; P.scTour = L; }
    return P; };
  // words painted on plaster: one letter under the other, h metres high each; inn: on the back of a niche
  V.words = (txt, h, ink, inn, across) => { const n = [...txt].length, q = inn ? 128 : 230, p = Math.round(q * .80), c = document.createElement('canvas'); c.width = across ? p * n : p; c.height = across ? q : q * n; const m = mat('SIGN', { tx: { value: null }, ink: { value: C(ink).multiplyScalar(ink === PIG.cream ? 1.22 : 1) }, inn: { value: inn ? 1 : 0 }, pg: { value: C(typeof inn === 'string' ? inn : '#808080') }, al: { value: 1 } }); m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; const w = new THREE.Mesh(new THREE.PlaneGeometry(across ? h * n * .8 : h * .8, across ? h : h * n), m); w.receiveShadow = true; w.renderOrder = 1;
    w.draw = s => { const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 ${q * .96}px ${o.face}`; if (across) { const tw = x.measureText(s).width, k = Math.min(1, c.width * .98 / tw); x.save(); x.translate(c.width / 2, q * .5); x.scale(k, 1); const b = x.measureText('國'); x.fillText(s, 0, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); x.restore(); } else [...s].forEach((ch, i) => { const b = x.measureText(ch), cy = q * (i + .5); x.fillText(ch, p / 2 - (b.actualBoundingBoxRight - b.actualBoundingBoxLeft) / 2, cy + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); }); if (!m.uniforms.tx.value) { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; m.uniforms.tx.value = t; } m.uniforms.tx.value.needsUpdate = true; }; w.draw(txt); return w; };
  V.stock = () => {
    V.balls = {}; const P = paths(); let at = 0; for (const k in P) { const m = new THREE.Mesh(o.ball.geometry, o.ball.material); m.castShadow = true; m.scale.setScalar(BR / o.ballR); V.house.add(m); const T = P[k][P[k].length - 1][0]; V.balls[k] = { m, P: P[k], T, at, hit: -9 }; at += T * .62; } V.loop = Math.max(at + 1.2, 9);
    const put = (g, k, x, y, z, ry = 0, s = 1) => { const e = V.ex[k]; if (!e) return null; const c = e.clone(); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(s); g.add(c); return c; };
    put(V.house, 'cacti', 5.36, 0, .5); put(V.house, 'palm', 3.05, 4.05, -2.4); put(V.house, 'cypress', -1.15, 0, -2.6); put(V.house, 'cypress', -4.1, 0, -3.0, .6, 1.1);
    V.signs = {}; for (const [k, t, h, dy, ink] of [['scCareer', '生涯', .56, .30, PIG.cream], ['scAI', '快速比賽', .385, .25, PIG.cream], ['scOnline', '連線對戰', .385, .25, PIG.cream], ['scDrill', '練習', .385, .25, PIG.ink], ['scTour', '錦標賽', .385, .25, PIG.cream]]) { const w = V.words(t, h, ink, PIG[PAGES[k].pig]), n = NICHE[k]; w.position.set((n[0] + n[1]) / 2, n[3] - dy - h * [...t].length / 2, -.596); w.material.uniforms.gb.value = hm.uniforms.gb.value; w.material.uniforms.gz.value = hm.uniforms.gz.value; V.house.add(w); V.signs[k] = w; }
    for (const [k, t] of [['scLook', '外觀'], ['scGear', '收藏'], ['scSet', '設定']]) { const w = V.words(t, .27, PIG.ink, false), n = NICHE[k]; w.position.set(n[1] + .19, (n[2] + n[3]) / 2, .004); w.material.uniforms.gb.value = hm.uniforms.gb.value; w.material.uniforms.gz.value = hm.uniforms.gz.value; V.house.add(w); V.signs[k] = w; }
    { const w = V.rankSign = V.words('世界第 800 名', .20, PIG.ink, false, true); w.position.set((NICHE.scCareer[0] + NICHE.scCareer[1]) / 2, 2.625, .004); w.material.uniforms.gb.value = hm.uniforms.gb.value; w.material.uniforms.gz.value = hm.uniforms.gz.value; V.house.add(w); if (V.rankT) V.rank(V.rankT); }
    V.props = {}; const own = (id, ...L) => { const g = new THREE.Group(); g.visible = false; V.page.add(g); V.props[id] = g; for (const e of L) put(g, ...e); return g; };
    own('scCareer', ['stairs', -1.55, 0, .5, Math.PI]); own('scTour', ['cup', 0, 0, .62]);  
    const b = V.pb = new THREE.Mesh(o.ball.geometry, o.ball.material); b.castShadow = true; b.visible = false; V.page.add(b); V.stocked = true;
  };
  V.rank = t => { V.rankT = t; if (V.rankSign && V.rankSign.now !== t) { V.rankSign.now = t; V.rankSign.draw(t); } };      // the number over the first arch
  const tickBalls = dt => { for (const k in V.balls) { const b = V.balls[k]; let t = V.t % V.loop - b.at; if (t < 0) t += V.loop; if (b.hit > -9) { b.hit += dt; t = b.hit; if (b.hit > b.T) b.hit = -9; } else if (b.block) { if (t < .1 || t > b.T) b.block = false; else t = 0; } const q = touch(b.P, Math.min(t, b.T)), g = BR / o.ballR; b.m.position.set(q[0], q[1] - BR * (1 - q[3]), q[2]); b.m.scale.set(g * (2 - q[3]) ** .5, g * q[3], g * (2 - q[3]) ** .5); if (t < b.T) b.m.rotation.z -= dt * (q[4] % 2 ? 7 : 5); } };
  V.poke = id => { const b = V.balls && V.balls[id], n = NICHE[id]; V.hotId = id || ''; if (n) hm.uniforms.hot.value.set(n[0], n[1], n[2], n[3]); if (b && b.hit < 0) { b.hit = 0; b.block = true; } };      // a finger on a niche: the sun comes in and its ball jumps

  /* ---------------- where the camera stands: the wall is always seen square on, whatever the shape of the screen; the middle of the lens is moved instead ---------------- */
  // {X, Y, D: the camera, D from the plane at zp; px, py: where on the screen the lens looks}
  V.k = (D, fov) => o.size()[1] / (2 * D * Math.tan(fov * Math.PI / 360));      // pixels per metre at this distance
  V.rest = id => {
    const [W, H] = o.size(), s = o.safe(), P = PAGES[id] || PAGES.scSet, tall = W < H * 1.2;
    if (P.front) {
      const L = Math.max(16, s.l), R = Math.max(16, s.r), x1 = 4.62, wx = Math.max(300, W - L - R), kk = a => Math.min(wx / (x1 - a), H * (tall ? .16 : .217)); let x0 = tall ? -2.7 : -3.02; if (!tall && (L + W - R) / 2 - ((x0 + x1) / 2 + 2.3) * kk(x0) < 150) x0 = -(2.3 * wx + (150 - L) * x1) / (wx - 150 + L);      /* (a narrow screen: the front steps back until there is room for the figure) */ const k = kk(x0), fov = tall ? 50 : 30, D = H / (2 * k * Math.tan(fov * Math.PI / 360)), cx = (Math.max(16, s.l) + W - Math.max(16, s.r)) / 2 - (x0 + x1) / 2 * k, fy = tall ? H * .50 : H * .765;
      return { X: .35, Y: 1.5, D, fov, zp: 0, k, ox: cx, oy: fy };
    }
    const fov = tall ? 44 : 30, D = tall ? 8.2 : 6., k = H / (2 * D * Math.tan(fov * Math.PI / 360)); return { X: 0, Y: tall ? 1.6 : 1.35, D, fov, zp: 0, k, ox: W / 2, oy: tall ? (id === 'scLook' ? H * .45 : id === 'scVs' ? H * .86 : H * .93) : H * .905 };
  };
  V.px = (r, x, y) => [r.ox + x * r.k, r.oy - y * r.k]; V.pt = (r, px, py) => [(px - r.ox) / r.k, (r.oy - py) / r.k];
  V.view = r => { const [px, py] = V.px(r, r.X, r.Y); return { X: r.X, Y: r.Y, Z: r.D + r.zp, fov: r.fov, px, py }; };
  // nearer to the wall by the factor q, the point under the finger stays where it is
  V.dive = (r, f, q, zp = 0) => { const [hx, hy] = V.hitAt(r, f, zp), D = (r.D - zp) * q, k = V.k(D, r.fov), e = 1 - q, X = mix(r.X, hx, e), Y = mix(r.Y, hy, e); return { X, Y, Z: D + zp, fov: r.fov, px: f[0] + (X - hx) * k, py: f[1] + (hy - Y) * k }; };
  V.hitAt = (r, f, zp = 0) => { const [cx, cy] = V.px(r, r.X, r.Y), k = V.k(r.D - zp, r.fov); return [r.X + (f[0] - cx) / k, r.Y - (f[1] - cy) / k]; };      // the point of the plane zp under this pixel
  let v = null; V.now = () => v;
  V.set = (camera) => { const [W, H] = o.size(); if (!v) return; camera.fov = v.fov; camera.setViewOffset(W, H, W / 2 - v.px, H / 2 - v.py, W, H); camera.updateProjectionMatrix(); };
  V.cam = want => { want.pos.set(v.X, v.Y, V.z0 - v.Z); want.tgt.set(v.X, v.Y, V.z0 - v.Z + 10); want.fov = v.fov; return 400; };
  V.finger = [0, 0];

  /* ---------------- turning a page ---------------- */
  const depth = id => { const n = NICHE[nicheOf(id)]; return n ? (n[2] > 0 ? -.43 : -.59) : 0; };
  const center = id => { const n = NICHE[nicheOf(id)], r = V.rest('scMenu'); return n ? V.px(r, (n[0] + n[1]) / 2, mix(n[2], n[3], .45)) : [o.size()[0] / 2, o.size()[1] / 2]; };
  V.dress = id => {      // the wall for this page
    if (!PAGES[id].front) setTimeout(() => V.at === id && V.layout(id), 0);
    const P = PAGES[id] || PAGES.scSet, u = pm.uniforms, g = P.g || ['none', 0, 0, 1, 0]; V.house.visible = !!P.front; V.page.visible = !P.front; for (const k in V.props) V.props[k].visible = k === id;  if (P.front) return; u.split.value = -99; u.hit.value.z = 99; u.pb.value.set(V.pigOf(id)); u.gb.value = gob[g[0]] || gob.palm; u.gk.value = GK[g[0]]; u.gz.value.set(g[1], g[2], g[3], g[4]); if (g[0] === 'arch') u.gz.value.set(o.meX(id)[0], 0, 1.3, g[4]);
    if (id === 'scVs' && o.vs) { const q = o.vs(); u.split.value = V.pt(V.rest(id), o.size()[0] / 2, 0)[0]; u.pb.value.set(q[0]); u.pc.value.set(q[1]); }
  };
  V.pigOf = id => { const P = PAGES[id] || PAGES.scSet; return id === 'scAI' && o.surf ? { hard: PIG.hard, clay: PIG.clay, grass: PIG.grass }[o.surf()] || PIG[P.pig] : PIG[P.pig] || PIG.quick; };
  // paint: the wall changes its colour from where it was hit
  V.splash = (col, at, T = .55) => { const u = pm.uniforms; u.pa.value.copy(u.pb.value); u.pb.value.set(col); if (V.reflood) V.reflood(); const r = V.rest(V.at), p = V.pt(r, at ? at[0] : o.size()[0] / 2, at ? at[1] : o.size()[1] / 2); u.hit.value.set(p[0], p[1], 0, 0); V.sp = { t: 0, T }; };
  V.go = (id, now) => { if (!PAGES[id]) id = 'scSet'; if (V.at === id && !V.f) { V.dress(id); return; } if (now || !V.on || !V.ready) { V.at = id; V.f = null; V.dress(id); V.style(); return; } const from = V.f ? (V.f.t > IN ? V.f.to : V.f.from) : V.at; const a = V.finger.slice(), fr = PAGES[from].front, to = PAGES[id].front; if (fr) { const n = NICHE[nicheOf(id)], w = V.pt(V.rest(from), ...a); if (n && !(w[0] > n[0] && w[0] < n[1] && w[1] > n[2] && w[1] < n[3])) a.splice(0, 2, ...center(id)); } if (to && !fr) { const n = PAGES[nicheOf(from)], c = C(PIG[n ? n.pig : 'quick']); if (!c.equals(pm.uniforms.pb.value)) V.splash(c, a, IN * .95); } V.f = { t: V.f && V.f.t < IN ? V.f.t : 0, from, to: id, p: a, p2: to ? center(from) : a, done: false }; V.poke(''); };
  // the page itself (html) is glued to the wall: it grows out of the point under the finger just as the wall does
  V.style = () => { for (const e of document.querySelectorAll('.screen')) { if (e.style.transform) { e.style.transform = ''; e.style.transformOrigin = ''; e.style.opacity = ''; } e.classList.remove('gone'); } };
  const el = id => document.getElementById(id);
  // the ball that hit the wall drops to the ground and stays there
  V.throwBall = p => { const b = V.pb; if (!b) return; const r = V.rest(V.at), w = V.pt(r, p[0], p[1]), W = o.size()[0], s = clamp(w[0], V.pt(r, 30, 0)[0], V.pt(r, W - 30, 0)[0]); b.visible = true; b.r = .052; b.scale.setScalar(b.r / o.ballR); b.p = [s, Math.max(.3, w[1]), .07]; b.v = [(Math.random() - .5) * 1.1, 1.3, .95]; b.run = 3.2; };
  const tickBall = dt => { const b = V.pb; if (!b || !b.visible) return; if (b.run > 0) { b.run -= dt; for (let k = 0; k < 2; k++) { const h = dt / 2; b.v[1] -= 8.5 * h; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * h; if (b.p[1] < b.r) { b.p[1] = b.r; b.v[1] = Math.abs(b.v[1]) > .35 ? -b.v[1] * .60 : 0; b.v[0] *= .82; b.v[2] *= .74; } if (b.p[2] > 2.0) b.v[2] = 0; } b.rotation.z -= b.v[0] * dt / b.r; b.rotation.x += b.v[2] * dt / b.r; } b.position.set(b.p[0], b.p[1], b.p[2]); };
  // the name of the page, painted on its wall next to the figure; whatever stands around
  V.layout = id => {
    const P = PAGES[id] || {}; if (P.front || !V.stocked) return; const r = V.rest(id), [W, H] = o.size(), s = o.safe(), t = TITLES[id], tall = W < H * 1.2, c = o.card(id), x0 = Math.max(16, s.l); if (V.title && V.title.txt !== t + P.dark) { V.page.remove(V.title); V.title.geometry.dispose(); V.title.material.uniforms.tx.value.dispose(); V.title.material.dispose(); V.title = null; }
    if (t && !tall) { const n = [...t].length, side = P.alone && !P.wide, top = side ? 68 : 20, room = side ? 100 : 112, h = Math.min((r.oy - top - 8 - (P.low || 0)) / n, room / .8) / r.k; if (!V.title) { V.title = V.words(t, 1, P.dark ? PIG.ink : PIG.cream, false); V.title.txt = t + P.dark; V.page.add(V.title); } V.title.visible = true; V.title.scale.set(h, h, 1); const w = h * .8 * r.k, x = side ? x0 + 2 + Math.max(w, 60) / 2 : c - 18 - w / 2, y = top + h * n * r.k / 2, q = V.pt(r, x, y); V.title.position.set(q[0], q[1], .006); V.title.material.uniforms.gb.value = pm.uniforms.gb.value; V.title.material.uniforms.gz.value = pm.uniforms.gz.value; V.title.material.uniforms.gk.value = pm.uniforms.gk.value; } else if (V.title) V.title.visible = false;
    const g = V.props[id]; if (g && g.children[0]) { const e = g.children[0], fx = o.meX(id)[0]; if (id === 'scCareer') e.position.set(fx - .15, 0, .06); if (id === 'scTour') e.position.set(V.pt(r, x0 + 44, 0)[0] * .92, 0, .55); }
  };
  V.tick = dt => {
    V.t += dt; shared.time.value = V.t; tickBall(dt); if (V.house.visible) { tickBalls(dt); const u = hm.uniforms.hk; u.value += ((V.hotId ? 1 : 0) - u.value) * Math.min(1, dt * (V.hotId ? 22 : 9)); } if (V.sp) { V.sp.t += dt; const e = 1 - Math.pow(1 - Math.min(1, V.sp.t / V.sp.T), 3); pm.uniforms.hit.value.z = e * 9; if (V.sp.t >= V.sp.T) { V.sp = null; pm.uniforms.hit.value.z = 99; } }
    const f = V.f; if (f) {
      f.t += dt; const a = el(f.from), b = el(f.to), fr = PAGES[f.from], to = PAGES[f.to];
      if (f.t < IN) {
        const e = f.t / IN, zp = fr.front ? depth(f.to) : 0, r = V.rest(f.from), q = Math.pow(fr.front ? .055 : .16, e * e * (1.6 - .6 * e)); v = V.dive(r, f.p, q, zp); if (a && a !== b) { a.classList.add('gone'); a.style.transformOrigin = `${f.p[0]}px ${f.p[1]}px`; a.style.transform = `scale(${(1 / q).toFixed(4)})`; a.style.opacity = clamp(1.25 - e * 1.7, 0, 1); } if (b && b !== a) b.style.opacity = 0;
      } else {
        if (!f.done) { f.done = true; const was = fr.front ? C(PIG[PAGES[nicheOf(f.to)] ? PAGES[nicheOf(f.to)].pig : 'quick']) : pm.uniforms.pb.value.clone(); V.at = f.to; V.dress(f.to); if (!to.front && f.to !== 'scVs' && !was.equals(pm.uniforms.pb.value)) { const c = pm.uniforms.pb.value.clone(); pm.uniforms.pb.value.copy(was); V.splash(c, f.p2, .5); } if (!to.front) V.throwBall(f.p2); if (a && a !== b) { a.classList.remove('gone'); a.style.transform = a.style.opacity = a.style.transformOrigin = ''; } if (o.turned) o.turned(f.to, f.p); }
        const e = Math.min(1, (f.t - IN) / OUT), s = 1 - Math.pow(1 - e, 4), zp = to.front ? depth(f.from) : 0, r = V.rest(f.to), q = Math.pow(to.front ? .055 : .20, 1 - s); v = V.dive(r, f.p2, q, zp);
        if (b) { b.style.transformOrigin = `${f.p2[0]}px ${f.p2[1]}px`; b.style.transform = e < 1 ? `scale(${(1 / q).toFixed(4)})` : ''; b.style.opacity = e < 1 ? clamp((e - .02) * 5, 0, 1) : ''; } if (e >= 1) { V.f = null; if (b) b.style.transformOrigin = ''; }
      }
    }
    if (!V.f) { const r = V.rest(V.at), w = V.view(r), dx = Math.sin(V.t * .31) * .10, dy = Math.sin(V.t * .23 + 1) * .035; w.X += dx; w.Y += dy; w.px += dx * r.k; w.py -= dy * r.k; v = w; }      // at rest the wall does not move at all, only what stands in front of it
  };
  return V;
}
