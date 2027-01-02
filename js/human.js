// The people of the game (human edition): bodies, clothes and faces from photographs of real people.
// models/man.glb, models/woman.glb hold a body with everything it can wear, models/heads/*.glb one face each (tools/people, from Microsoft Rocketbox, MIT licence).
// The cat edition keeps the older figures of js/hero.js.
import { spareDrop } from './spare.js?v=140';
import * as THREE from 'three';
import * as H from './hero.js?v=140';
const CAT = !!window.CAT_ED, { noiseTex, microTex, V_HEAD, F_HEAD, F_FN, FOLD, WRAP, LIGHTS, CLOTH_VTX } = H.BITS;
export const { heroLight, printIcon, trimOf, swingTail, shareSkeleton, restAttr: _ra, browAttr } = H;
export function heroFx() { const f = H.heroFx(); if (!CAT) { f.uHm = { value: new Float32Array(24).fill(9) }; f.uSt = { value: 0 }; } return f; }      // (uHm: how low the shirt hangs, all round)

/* ---- faces. hs: the hair style it stands for in looks made before there were faces (and for the phone of a friend who has an older version) ---- */
export const FACES = {
  m32: { hs: 'short', skin: '#e0b08c', hair: '#1c1613' }, m24: { hs: 'messy', skin: '#deb08e', hair: '#3a281e' }, m22: { hs: 'swept', skin: '#dcab88', hair: '#3a2a1e' }, m10: { hs: 'messy', skin: '#dcaf88', hair: '#1a1410' }, m21: { hs: 'beard', skin: '#dfae8c', hair: '#4a3626' }, m08: { hs: 'swept', skin: '#dcab88', hair: '#4a3222' },
  m16: { hs: 'swept', skin: '#e6b898', hair: '#a8865c' }, m11: { hs: 'buzz', skin: '#ecc0a2', hair: '#6a4630' }, m35: { hs: 'buzz', skin: '#a87850', hair: '#2a1e16' }, m12: { hs: 'buzz', skin: '#6e4832', hair: '#15100d' }, m23: { hs: 'long', skin: '#7a5238', hair: '#15100d' }, m04: { hs: 'curly', skin: '#8f6040', hair: '#17110d' },
  m09: { hs: 'pony', skin: '#dcab84', hair: '#1c1714' }, m37: { hs: 'beard', skin: '#d8a684', hair: '#241b14' }, m06: { hs: 'curly', skin: '#e2b494', hair: '#44301f' }, m07: { hs: 'short', skin: '#d6a27c', hair: '#2c1f16' }, m36: { hs: 'short', skin: '#d09c78', hair: '#1e1712' }, m05: { hs: 'short', skin: '#d9a684', hair: '#5a5048' },
  m01: { hs: 'messy', skin: '#dcae90', hair: '#32221a' }, m02: { hs: 'curly', skin: '#e0b292', hair: '#2a1e16' }, m20: { hs: 'short', skin: '#dba98a', hair: '#3a281e' },
  f22: { hs: 'pony', skin: '#dcac88', hair: '#15110f' }, f34: { hs: 'pony', skin: '#e2b496', hair: '#33221a' }, f01: { hs: 'pony', skin: '#e4b698', hair: '#a88660' }, f12: { hs: 'pony', skin: '#e2b496', hair: '#3a2118' }, f21: { hs: 'bun', skin: '#e2b292', hair: '#8f7048' }, f11: { hs: 'bun', skin: '#dcac86', hair: '#15110f' }, f31: { hs: 'bun', skin: '#9a6a48', hair: '#17110d' }, f07: { hs: 'bun', skin: '#e0b090', hair: '#3a261a' },
  f17: { hs: 'buns', skin: '#e4b698', hair: '#a08058' }, f04: { hs: 'curly', skin: '#e2b496', hair: '#b8986a' }, f13: { hs: 'short', skin: '#e2b292', hair: '#b09064' }, f14: { hs: 'swept', skin: '#dfae8e', hair: '#4a3424' }, f03: { hs: 'long', skin: '#d8a480', hair: '#15110f' }, f15: { hs: 'long', skin: '#e0b090', hair: '#6a4026' }, f08: { hs: 'long', skin: '#dcac8a', hair: '#32231a' } };
const STAND = { m: { short: 'm32', buzz: 'm35', swept: 'm22', messy: 'm24', curly: 'm06', pony: 'm09', bun: 'm09', buns: 'm09', long: 'm23', beard: 'm21' }, f: { short: 'f13', buzz: 'f13', swept: 'f14', messy: 'f14', curly: 'f04', pony: 'f22', bun: 'f21', buns: 'f17', long: 'f15', beard: 'f13' } };
export function faceOf(l) { const s = l.fig === 'f' ? 'f' : 'm'; return l.hd && FACES[l.hd] && l.hd[0] === s ? l.hd : STAND[s][l.hs] || (s === 'f' ? 'f22' : 'm32'); }

/* ---- materials ---- */
const REF = new THREE.Color().setRGB(205 / 255, 160 / 255, 138 / 255, THREE.SRGBColorSpace);      // the skin tone the pictures are painted in
// how a chosen skin colour looks on real skin: its brightness, with the warmth skin has at that brightness
function toneOf(hex) { const c = new THREE.Color(hex), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, k = Math.min(1, Math.max(0, (Math.sqrt(l) - 0.2) / 0.62)), t = new THREE.Color().setRGB(0.150 + 0.560 * k ** 1.25, 0.066 + 0.415 * k ** 1.35, 0.038 + 0.310 * k ** 1.45); return t.lerp(c, 0.35); }
// a soft light from beside the camera, as on television: at night the lamps are high above and a face would lie in its own shade
export const faceLight = { value: 1.15 }; H.heroLight.face = faceLight;
// the shadow map is far too coarse for a face: shadows stop at the foot of the neck
const LBEG = THREE.ShaderChunk.lights_fragment_begin.replace(/\? (getShadow\( directionalShadowMap[^;]*?\)) : 1\.0;/, '? mix(1.0, $1, gShF) : 1.0;');
// which way the strands run on the screen: towards the knot of tied hair, or away from the crown (the slope between the body at rest and what is seen turns the direction with the head)
const STRAND = `vec3 strand(vec3 n) { vec3 fl = uFlow.w > 0.5 ? uFlow.xyz - vR : vR - uFlow.xyz, dx = dFdx(vR), dy = dFdy(vR), px = -dFdx(vViewPosition), py = -dFdy(vViewPosition); float a = dot(dx, dx), b = dot(dx, dy), c = dot(dy, dy), d = max(a * c - b * b, 1e-16), e = dot(fl, dx), f = dot(fl, dy); vec3 t = px * (c * e - b * f) / d + py * (a * f - b * e) / d; t -= n * dot(t, n); return t / max(length(t), 1e-6); }
vec3 hairLit(vec3 n, vec3 L, vec3 V, vec3 T, vec3 col, float rel, float open, float top) { vec3 h = normalize(L + V); float k = dot(normalize(T + n * (0.10 - 0.16 * (rel - 1.0))), h), q = dot(normalize(T + n * (-0.16 - 0.22 * (rel - 1.0))), h), nl = smoothstep(-0.25, 0.75, dot(n, L)); return (vec3(0.026) * top * pow(sqrt(max(0.0, 1.0 - k * k)), 110.0) + col * 0.55 * pow(sqrt(max(0.0, 1.0 - q * q)), 26.0)) * nl * open * clamp(0.35 + 0.75 * rel, 0.3, 1.8); }`;
// single strands, finer than the picture: whatever lies on one ray from the crown (or from the knot) is one strand
const FINE = `{ vec3 q = normalize(vR - uFlow.xyz); vec2 s = uFlow.w > 0.5 ? q.xy / (1.10 + q.z) : q.xz / (1.10 - q.y); float f = (texture2D(tN, s * 3.1).r - 0.5) * 1.1 + (texture2D(tN, s * 7.7 + 0.37).r - 0.5) * 0.9; gRel *= clamp(1.0 + f * 1.25, 0.25, 2.2); }`;
const N_RG = `vec4 nT = texture2D(normalMap, vNormalMapUv); { vec2 q = (nT.rg * 2.0 - 1.0) * normalScale; normal = normalize(tbn * vec3(q, sqrt(max(0.04, 1.0 - dot(q, q))))); }`;
const AO = `float gAO = vColor.r; vec3 aoC = pow(vec3(max(gAO, 0.02)), vec3(0.62, 0.86, 0.96));`;
// skin: the picture's own blood and freckles in the chosen tone, two-layered shine by the picture of the shine, light that goes a little way through
const SK_COL = (hair, tank) => `
  gFade = 1.0 - smoothstep(0.0012, 0.006, fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z)); ${tank ? AO.replace('vColor.r', 'vColor.g') : AO} float gHair = 0.0, gRel = 1.0;
  { vec3 tx = diffuseColor.rgb; ${hair ? `gHair = saturate((1.0 - diffuseColor.a) * 2.0); diffuseColor.a = 1.0; gShF = 1.0 - smoothstep(uNk + 0.008, uNk + 0.070, vR.y + 0.42 * vR.z);` : ''}
    vec3 sk = tx * uTone; float n = texture2D(tN, ruv(5.0)).r - 0.5; sk *= 1.0 + n * 0.08;
    gSweat = uSweat * smoothstep(0.30, 0.62, texture2D(tN, ruv(3.1) + 0.3).r + uSweat * 0.35);
    ${hair ? `gRel = dot(tx, vec3(0.2126, 0.7152, 0.0722)) / uHairL; if (gHair > 0.05) ${FINE} vec3 hr = uHair * mix(vec3(clamp(pow(gRel, uHairP), 0.16, 2.6)), clamp(tx / uHairM, 0.1, 2.6), 0.25); hr *= 1.0 - 0.58 * uSt; sk = mix(sk, hr, gHair);` : ''}
    diffuseColor.rgb = sk * aoC; }`;
const SK_ROU = hair => `#include <roughnessmap_fragment>
  { float sp = texture2D(normalMap, vNormalMapUv).b; roughnessFactor = mix(0.66, 0.40, smoothstep(0.05, 0.55, sp)); roughnessFactor = mix(roughnessFactor, 0.26, gSweat * 0.8); ${hair ? 'roughnessFactor = mix(roughnessFactor, 0.62, gHair);' : ''} gSpec = mix(0.45, 1.0, smoothstep(0.02, 0.4, sp)) * gAO;${hair ? ' gSpec *= mix(1.0, clamp(gRel * 0.5 - 0.1, 0.05, 0.9) * (1.0 - uSt), gHair);' : ''} }`;
const SK_NRM = `${N_RG}
  if (gFade > 0.01) { vec2 m = texture2D(tM, ruv(21.0)).rg * 2.0 - 1.0; normal = microN(normal, m, 0.13 * gFade * (1.0 - gHair)); float bead = texture2D(tN, ruv(9.0)).a; if (gSweat > 0.02) normal = bumpH(normal, bead * 0.0010 * gFade * smoothstep(0.35, 0.8, gSweat)); }`;
const SK_LIT = (hair, back = 0.35) => `
  { vec3 kL = vec3(-0.34, 0.40, 0.85); float q = saturate((dot(normal, kL) + ${back.toFixed(2)}) / (1.0 + ${back.toFixed(2)})); reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI * vec3(1.0, 0.95, 0.89) * (uBeau * q * q * gAO); }${hair ? '\n  vec3 hT = gHair > 0.05 ? strand(normal) : vec3(0.0, 1.0, 0.0);' : ''}
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 L = directionalLights[i].direction, V = normalize(vViewPosition); float nl = dot(normal, L); vec3 w = mix(vec3(0.26, 0.17, 0.13), vec3(0.30), gHair);
    reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI * directionalLights[i].color * (saturate((nl + w) / (1.0 + w)) / (1.0 + w * 0.6) - saturate(nl)) * step(-0.6, nl) * 0.7 * gAO;
    ${hair ? `{ float ear = smoothstep(uEye.x + 0.034, uEye.x + 0.044, abs(vR.x)) * smoothstep(0.045, 0.03, abs(vR.y - uEye.y + 0.012)) * (1.0 - gHair); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.9, 0.16, 0.07) * directionalLights[i].color * ear * pow(saturate(dot(V, -L)), 2.0) * 0.22; }
    if (gHair > 0.05) reflectedLight.directSpecular += directionalLights[i].color * gHair * hairLit(normal, L, V, hT, uHair, gRel, gAO, 1.0) * (1.0 - uSt);` : ''} }`;
const RIM = k => `#include <emissivemap_fragment>
  { float fr = 1.0 - saturate(dot(normal, normalize(vViewPosition))), up = smoothstep(-0.35, 0.35, normal.y) * (0.55 + 0.45 * saturate(normal.y * 1.4)); totalEmissiveRadiance += uRimC * (uRimK * ${k} * fr * fr * fr * up * gAO) * (0.10 + 1.2 * diffuseColor.rgb); }`;
const CL_COL = (reg, map, polo) => `${reg === 'under' ? '\n  if (vR.y > 0.862) discard;' : ''}${reg === 'bot' || reg === 'skirt' ? '\n  { float a = (atan(vR.x, vR.z - 0.01) / 6.2831853 + 0.5) * 24.0; int i = int(floor(a)); if (vR.y > mix(uHm[i % 24], uHm[(i + 1) % 24], fract(a)) + 0.050) discard; }      // (what is well inside the shirt never comes through it)' : ''}
  ${AO} gFade = 1.0 - smoothstep(0.0010, 0.0045, fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z)); float gHair = 0.0;
  { ${reg === 'top' ? `float n = texture2D(tN, ruv(6.0)).r, d = min(length(vec2(vR.x * 1.1, (vR.y - uSh.y + 0.10) * 0.8)), length(vec2(abs(vR.x) - uSh.x + 0.01, (vR.y - uSh.y + 0.10) * 0.7))); gSweat = smoothstep(0.0, 0.10, (uSweat - 0.35) * 0.30 - d + (n - 0.5) * 0.12); diffuseColor.rgb *= mix(1.0, 0.70, gSweat);` : ''}
    diffuseColor.rgb *= 0.97 + 0.06 * texture2D(tN, ruv(40.0)).g; ${map ? `float cv = texture2D(normalMap, vNormalMapUv).b; { float al = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.5, 0.0, 1.0); diffuseColor.rgb *= clamp(1.0 + (cv - 0.5) * mix(1.0, 0.30, al), 0.45, 1.25); }` : ''} diffuseColor.rgb *= mix(aoC, vec3(gAO), 0.7); ${polo ? 'if (!gl_FrontFacing && abs(vR.x) < 0.055 && vR.z > 0.02 && vR.y > uSh.y - 0.20) discard; ' : ''}if (!gl_FrontFacing) diffuseColor.rgb *= ${reg === 'skirt' ? 'mix(0.30, 1.0, smoothstep(0.80, 0.88, vR.y))' : '0.30'}; }`;
const CL_NRM = (reg, map) => `${map ? N_RG.replace('normalize(tbn *', 'faceDirection * normalize(tbn * faceDirection *').replace('faceDirection * normalize', 'normalize').replace('tbn * faceDirection', 'tbn') : ''}
  { float px = fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z); ${FOLD[reg] && reg !== 'other' && reg !== 'under' ? `float kf = 1.0 - smoothstep(0.012, 0.030, px); if (kf > 0.0) { float h = fold() * 0.62; normal = bumpH(normal, h * kf); diffuseColor.rgb *= 1.0 - 0.07 * kf * (1.0 - smoothstep(0.0, 0.0015, h)) * step(0.00001, h); }` : ''}
    if (gFade > 0.01) normal = microN(normal, texture2D(tM, ruv(15.0)).ba * 2.0 - 1.0, 0.16 * gFade); }`;
// knitted things have ribs that run along them
const KN_NRM = `{ float px = fwidth(vR.x) + fwidth(vR.y) + fwidth(vR.z), k = 1.0 - smoothstep(0.0008, 0.0026, px); vec2 c = uRib.x > 0.5 ? vec2(abs(vR.x) - uKn.x, vR.z - uKn.z + 0.01) : vec2(vR.y - uHd.y, vR.z - uHd.z); float a = atan(c.x, c.y), h = 0.5 + 0.5 * sin(a * uRib.y); if (k > 0.0) { normal = bumpH(normal, h * uRib.z * k); normal = microN(normal, texture2D(tM, ruv(15.0)).ba * 2.0 - 1.0, 0.30 * k); diffuseColor.rgb *= mix(1.0, 0.86 + 0.14 * h, k); } }`;
const EY_COL = `float gAO = 1.0, gHair = 0.0; { float sd = sign(vR.x); vec3 o = vec3(vR.x - sd * uEye.x, vR.y - uEye.y, vR.z - uEye.z); o.x += o.z * uGz.x; o.y += o.z * uGz.y;      // (where on the opening of the lids it is, after the eye has turned)
    diffuseColor.rgb *= uEyeK * mix(1.0, 0.34, smoothstep(0.0005, 0.0072, o.y - 0.0008)) * mix(1.0, 0.62, smoothstep(0.0085, 0.0145, abs(o.x))) * mix(1.0, 0.80, smoothstep(-0.0025, -0.0062, o.y)); }`;
const CARD_COL = lash => `${AO} float gHair = 1.0, gRel = 1.0; { float a = diffuseColor.a, w = max(fwidth(a), 0.02); a = saturate((a - ${lash ? '0.30' : '0.42'}) / w + 0.5); if (a < 0.02) discard; diffuseColor.a = a; vec3 tx = diffuseColor.rgb; gRel = dot(tx, vec3(0.2126, 0.7152, 0.0722)) / uHairL; ${lash ? '' : FINE} ${lash ? 'diffuseColor.rgb = vec3(0.012, 0.009, 0.008);' : 'diffuseColor.rgb = uHair * mix(vec3(clamp(pow(gRel, uHairP), 0.16, 2.6)), clamp(tx / uHairM, 0.1, 2.6), 0.25) * aoC;'} }`;
const SHOE_COL = `${AO} float gHair = 0.0; { vec3 t = diffuseColor.rgb; float mx = max(t.r, max(t.g, t.b)), red = smoothstep(0.10, 0.34, (t.r - max(t.g, t.b)) / max(mx, 0.02)) * smoothstep(0.02, 0.06, mx), l = dot(t, vec3(0.2126, 0.7152, 0.0722)), wh = smoothstep(0.06, 0.30, l); vec3 c = mix(vec3(l) * vec3(1.0, 1.0, 1.05), uShoe * l * 1.18, wh); diffuseColor.rgb = mix(c, uAcc * (0.55 + mx), red) * aoC; }`;

function make(m, kind, fx, U = {}, { reg = 'other', front = 0, map = false, hair = false, tank = false, lash = false, polo = false } = {}) {
  m.metalness = 0; m.vertexColors = true; if (m.normalMap) m.normalScale.set(1, -1);      // (green is up in the pictures)
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, fx, { tN: { value: noiseTex() }, tM: { value: microTex() }, uRimC: heroLight.rim, uRimK: heroLight.rimK, uDim: heroLight.dim, uBeau: faceLight }); for (const k in U) sh.uniforms[k] = { value: U[k] };
    let f = sh.fragmentShader, v = sh.vertexShader; const F = (a, b) => { if (!f.includes(a)) console.warn('people: no ' + a); f = f.replace(a, b); }, nrm = '#include <normal_fragment_maps>', col = '#include <color_fragment>', rou = '#include <roughnessmap_fragment>', em = '#include <emissivemap_fragment>', lit = '#include <lights_fragment_end>', phy = '#include <lights_physical_fragment>';
    if (kind === 'skin') { F(col, SK_COL(hair, tank)); F(rou, SK_ROU(hair)); F(nrm, SK_NRM); F(em, RIM(hair ? 'mix(0.55, 0.9, gHair)' : '0.55')); F(lit, LIGHTS(SK_LIT(hair))); F(phy, phy + '\nmaterial.specularColor *= gSpec * 0.72; material.specularColorBlended *= gSpec * 0.72; material.specularF90 = mix(0.75, 0.10, gHair) * gAO;'); }
    else if (kind === 'eyes') { F(col, EY_COL); F(em, em); }
    else if (kind === 'mouth') { F(col, `float gAO = 1.0, gHair = 0.0; diffuseColor.rgb *= vec3(0.62, 0.56, 0.54) * smoothstep(uMth.z - 0.034, uMth.z - 0.004, vR.z);`); }
    else if (kind === 'cards') { F(col, CARD_COL(lash)); F(rou, rou + '\nroughnessFactor = 0.62; gSpec = gAO * clamp(gRel * 0.5 - 0.1, 0.05, 0.9);'); F(em, lash ? em : RIM('0.12')); if (!lash) { F(lit, LIGHTS(SK_LIT(false).replace('for (int i', 'vec3 hT = strand(normal);\n  for (int i').replace(/}\s*$/, `reflectedLight.directSpecular += directionalLights[i].color * hairLit(normal, L, V, hT, uHair, gRel, gAO, 0.15); }`))); F(nrm, 'normal *= faceDirection;'); } F(phy, phy + '\nmaterial.specularColor *= 0.45 * gSpec; material.specularColorBlended *= 0.45 * gSpec; material.specularF90 = 0.03;'); }
    else if (kind === 'cloth') { F(col, '#ifdef USE_MAP\n#endif' + CL_COL(reg, map, polo)); F(rou, rou + '\nroughnessFactor = mix(roughnessFactor, 0.52, gSweat);'); F(nrm, CL_NRM(reg, map)); F(em, RIM('0.6')); F(lit, LIGHTS(WRAP('0.22', '0.75'))); F(phy, phy + '\nmaterial.specularColor *= 0.55 * gAO; material.specularColorBlended *= 0.55 * gAO; material.specularF90 = 0.5 * gAO;'); }
    else if (kind === 'knit') { F(col, CL_COL('other', false)); F(nrm, KN_NRM); F(em, RIM('0.6')); F(lit, LIGHTS(WRAP('0.25', '0.75'))); F(phy, phy + '\nmaterial.specularColor *= 0.45 * gAO; material.specularColorBlended *= 0.45 * gAO;'); }
    else if (kind === 'shoe') { F(col, SHOE_COL); F(rou, rou + '\n{ float sp = texture2D(normalMap, vNormalMapUv).b; roughnessFactor = mix(0.74, 0.40, smoothstep(0.05, 0.6, sp)); }'); F(nrm, N_RG); F(em, RIM('0.6')); F(phy, phy + '\nmaterial.specularColor *= gAO; material.specularColorBlended *= gAO;'); }
    F('#include <opaque_fragment>', 'outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * uDim;\n#include <opaque_fragment>');
    const decl = { skin: 'uniform vec3 uTone, uHair, uHairM; uniform vec4 uFlow; uniform float uHairL, uHairP, uNk, uSt;', cards: 'uniform vec3 uHair, uHairM; uniform vec4 uFlow; uniform float uHairL, uHairP;', eyes: 'uniform vec2 uGz; uniform float uEyeK;', knit: 'uniform vec3 uRib;', shoe: 'uniform vec3 uShoe, uAcc;', cloth: reg === 'bot' || reg === 'skirt' ? 'uniform float uHm[24];' : '' }[kind] || '';
    if (kind === 'skin' && hair) f = f.replace('#include <lights_fragment_begin>', LBEG); sh.fragmentShader = decl + '\nuniform float uBeau; float gSpec = 1.0, gShF = 1.0;\n' + f.replace('#include <common>', '#include <common>\n' + F_HEAD).replace('void main() {', F_FN + ((kind === 'skin' && hair) || (kind === 'cards' && !lash) ? STRAND + '\n' : '') + (kind === 'cloth' ? FOLD[reg === 'skirt' || reg === 'under' ? 'other' : reg] + '\n' : '') + 'void main() {');
    v = V_HEAD + v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vRn = normal;'); if (kind === 'cloth' && reg !== 'other') v = v.replace('#include <skinning_vertex>', CLOTH_VTX(reg === 'under' ? 'bot' : reg));
    if (front) v = v.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 q = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${reg === 'skirt' ? `0.008 + ${front.toFixed(3)} * (1.0 - smoothstep(uHem.x - 0.06, uHem.x + 0.01, aR.y))` : front.toFixed(3)}, 0.0)); gl_Position.z = q.z / q.w * gl_Position.w; }`);
    sh.vertexShader = v;
  };
  m.customProgramCacheKey = () => ['p1', kind, reg, front, +map, +hair, +tank, +lash].join('-') + polo; return m;
}
const near86 = c => { const q = new THREE.Color(c); return H.lumOf(c) > 0.84 ? q.multiplyScalar(0.84) : q; };      // even white cloth throws back only ~85 % of the light
function hairU(pal, ex) {      // the picture is taken to the chosen colour: its lights and darks stay, softer where dark hair becomes fair
  const m = new THREE.Color().setRGB(...(ex.hair || [0.05, 0.03, 0.02])), l = 0.2126 * m.r + 0.7152 * m.g + 0.0722 * m.b, c = new THREE.Color(pal.hair), lc = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const tied = ex.tail || /pony|bun/.test((FACES[ex.id] || {}).hs || ''), mid = ex.mid || [0, 1.64, -0.03], t = ex.tail ? ex.tail[0] : [0, mid[1] + 0.02, mid[2] - 0.15];
  return { uFlow: tied ? new THREE.Vector4(t[0], t[1], t[2], 1) : new THREE.Vector4(0, mid[1] + 0.13, mid[2] - 0.03, 0), uHair: c.multiplyScalar(lc < 0.02 ? 1.15 : 1.0), uHairM: m, uHairL: Math.max(l, 0.002), uHairP: lc > l * 1.6 ? Math.max(0.55, 1 - 0.18 * Math.log2(lc / Math.max(l, 1e-3))) : 1 };
}
const FRONT = p => /skirt/.test(p) ? 0.05 : /^top_/.test(p) ? 0.022 : /^bot_/.test(p) ? 0.010 : p === 'armsleeve_r' ? 0.012 : 0;
function mat(src, part, pal, fx, ex) {
  if (part === 'strands') return strandMat(pal, fx, ex); const m = src.clone(), T = k => m[k] && (m[k].anisotropy = 4, m[k]); m.userData = { real: true }; T('map'); T('normalMap'); m.color.setScalar(1); m.alphaTest = 0; m.transparent = false; m.side = THREE.FrontSide;
  if (part === 'skin' || part === 'skin_up' || part === 'face') { const t = toneOf(pal.skin); m.name = 'skin'; m.roughness = 0.5; return make(m, 'skin', fx, Object.assign({ uTone: new THREE.Color(t.r / REF.r, t.g / REF.g, t.b / REF.b) }, part === 'face' ? Object.assign(hairU(pal, ex), { uNk: ex.nk || 1.44 }) : {}), { hair: part === 'face', tank: pal.top === 'tank' && part === 'skin' }); }
  if (part === 'eyes') { m.name = 'eyes'; m.normalMap = null; m.roughness = 0.07; return make(m, 'eyes', fx, { uEyeK: 0.78 }); }
  if (part === 'mouth') { m.name = 'mouth'; m.normalMap = null; m.roughness = 0.32; return make(m, 'mouth', fx); }
  if (part === 'cards' || part === 'lashes') { m.name = part === 'cards' ? 'hair_cards' : 'lashes'; m.side = THREE.DoubleSide; m.alphaToCoverage = true; return make(m, 'cards', fx, hairU(pal, ex), { lash: part === 'lashes' }); }
  if (/^top_/.test(part)) { m.name = 'shirt'; m.color.setScalar(0.84); m.map = H.kitTex(pal); m.map.channel = 1; m.roughness = 0.84; m.side = THREE.DoubleSide; return make(m, 'cloth', fx, {}, { reg: 'top', front: FRONT(part), map: true, polo: part === 'top_polo' }); }
  if (/^bot_/.test(part)) { const sk = part === 'bot_skirt', un = part === 'bot_under'; m.name = 'shorts'; m.roughness = 0.80; m.side = THREE.DoubleSide; if (un) m.color.copy(near86(H.mixc(pal.shorts, '#1b2335', 0.22))); else { m.color.setScalar(0.84); m.map = H.legTex(pal); m.map.channel = 1; m.map.wrapS = THREE.RepeatWrapping; } return make(m, 'cloth', fx, {}, { reg: sk ? 'skirt' : un ? 'under' : 'bot', front: FRONT(part), map: !!m.normalMap }); }
  if (part === 'shoes') { m.name = 'shoe_a'; m.roughness = 0.6; return make(m, 'shoe', fx, { uShoe: near86(pal.shoe), uAcc: new THREE.Color(pal.sole) }); }
  m.name = part === 'socks' ? 'socks' : 'band'; m.roughness = 0.92; m.color.copy(near86(part === 'socks' ? '#f4f4f0' : pal.acc)); return make(m, 'knit', fx, { uRib: part === 'socks' ? new THREE.Vector3(1, 58, 0.0011) : part === 'wrist_r' ? new THREE.Vector3(0, 46, 0.0012) : new THREE.Vector3(0, 70, 0.0003) }, { front: FRONT(part) });
}
function parts(pal) {
  const f = pal.fig === 'f', top = pal.top === 'tank' ? 'tank' : pal.top === 'polo' && !f ? 'polo' : 'tee', W = pal.wrist || 'band', s = new Set(['skin', 'shoes', 'socks', 'top_' + top]); if (top === 'tank') s.add('skin_up');
  if (f && pal.bot === 'skirt') { s.add('bot_skirt'); s.add('bot_under'); } else s.add('bot_shorts'); if (W === 'band') s.add('wrist_r'); if (W === 'sleeve') s.add('armsleeve_r'); return s;
}
const nameOf = o => (o.name || '').replace(/_\d+$/, '');
// where every point of a mesh is when the body stands at rest with level arms, in metres
function restPos(o) {
  const g = o.geometry; if (g.attributes.aR || !o.isSkinnedMesh) return; const P = g.attributes.position, a = new Float32Array(P.count * 3), v = new THREE.Vector3(); o.skeleton.update(); o.updateMatrixWorld(true);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } g.setAttribute('aR', new THREE.BufferAttribute(a, 3));
}
// how low the shirt hangs, all round (24 directions, from the back over the right side)
function hems(o, A, y0) {
  o.fill(9); for (let i = 0; i < A.count; i++) { const y = A.getY(i); if (y > y0 + 0.14 || Math.abs(A.getX(i)) > 0.26) continue; const a = (Math.atan2(A.getX(i), A.getZ(i) - 0.01) / 6.2831853 + 0.5) * 24, j = Math.round(a) % 24; o[j] = Math.min(o[j], y); }
  for (let n = 0; n < 24; n++) for (let j = 0; j < 24; j++) if (o[j] > 8) o[j] = Math.min(o[(j + 1) % 24], o[(j + 23) % 24]); for (let j = 0; j < 24; j++) if (o[j] > 8) o[j] = y0;
}
function marks(fx, meshes, rest, fem) {
  const V = n => rest[n].p, f = meshes.find(o => o.userData.part === 'face'), t = meshes.find(o => /^top_/.test(o.userData.part)); for (const [k, b] of [['uSh', 'upperarm_l'], ['uEl', 'lowerarm_l'], ['uHd', 'hand_l'], ['uHp', 'thigh_l'], ['uKn', 'calf_l']]) fx[k].value.set(Math.abs(V(b).x), V(b).y, V(b).z);
  if (f) { const e = f.userData.ex; fx.uEye.value.set(Math.abs(e.eye[0]), e.eye[1], e.eye[2]); fx.uMth.value.fromArray(e.mouth); } if (t) { const b = new THREE.Box3().setFromBufferAttribute(t.geometry.attributes.aR); fx.uHem.value.set(b.min.y, b.min.y + 0.16, 0); hems(fx.uHm.value, t.geometry.attributes.aR, b.min.y); } fx.uMale.value = fem ? 0 : 1; fx.uCr.value.set(0, V('head').y + 0.2, V('head').z);
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
export function heroTick(P, sweat, dt, kb = 1) {
  H.heroTick(P, sweat, dt, kb); const B = P.real && P.real.bones, R = P.real && P.real.R.rest; if (CAT || !B || !B.eye_l) return;
  const g = P.fx.uGz.value; _q.setFromEuler(_e.set(-g.y, g.x, 0, 'YXZ')); for (const n of ['eye_l', 'eye_r']) { const q = R[n]; B[n].quaternion.copy(q.lq).multiply(_q2.copy(q.q).invert().multiply(_q).multiply(q.q)); }
}
const _q2 = new THREE.Quaternion();

/* ---- faces are fetched when somebody needs them ---- */
/* single strands of hair (v116; models/hair/<face>.bin, tools/people/strands.py). They lie on the hair of the photograph and are only drawn when somebody stands close by */
const BUZZ = { m35: 1, m11: 1, m12: 1 };      // (a shaved head has none)
const fetchHair = id => CAT || BUZZ[id] ? Promise.resolve(null) : fetch('models/hair/' + id + '.bin?h=2').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
function strandMesh(B, o) {
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 0, 160))), n = h.n, m = h.m, c = n * m; let at = 160; const take = (T, k) => { const a = new T(B, at, n * k); at += a.byteLength; return a; }, p0 = take(Int16Array, 3), dp = take(Int8Array, (m - 1) * 3), ox = take(Int8Array, 6), l3 = take(Uint8Array, 3), b4 = take(Int8Array, 12), c4 = take(Int8Array, 12), w3 = h.skin ? take(Uint8Array, 9) : null;
  // (what is only written down at some of the points is worked out for the others)
  const p = new Float32Array(c * 3), nn = new Float32Array(c * 3), l = new Float32Array(c), b = new Float32Array(c * 3), cp = new Float32Array(c * 3), w = w3 ? new Uint8Array(c * 4) : null, t3 = new Float32Array(9), up = (A, i, j, k, q, e) => { const x = j / (m - 1) * (k - 1), a = Math.min(k - 2, Math.floor(x)), f = x - a; return A[(i * k + a) * q + e] * (1 - f) + A[(i * k + a + 1) * q + e] * f; };
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { let x = ox[(i * 3 + k) * 2] / 127, y = ox[(i * 3 + k) * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const u = x; x = (1 - Math.abs(y)) * (u < 0 ? -1 : 1); y = (1 - Math.abs(u)) * (y < 0 ? -1 : 1); } const L = Math.hypot(x, y, z) || 1; t3[k * 3] = x / L * 127; t3[k * 3 + 1] = y / L * 127; t3[k * 3 + 2] = z / L * 127; }
    for (let j = 0; j < m; j++) { const a = i * m + j; l[a] = up(l3, i, j, 3, 1, 0); for (let e = 0; e < 3; e++) { p[a * 3 + e] = j ? p[a * 3 - 3 + e] + dp[(i * (m - 1) + j - 1) * 3 + e] * h.ds : p0[i * 3 + e] / 12000; nn[a * 3 + e] = up(t3, 0, j, 3, 3, e); b[a * 3 + e] = up(b4, i, j, 4, 3, e); cp[a * 3 + e] = up(c4, i, j, 4, 3, e); if (w) w[a * 4 + 1 + e] = up(w3, i, j, 3, 3, e); } if (w) w[a * 4] = 255 - w[a * 4 + 1] - w[a * 4 + 2] - w[a * 4 + 3]; } }
  const f = o.meshes.face, SK = f.skeleton, ix = k => Math.max(0, SK.bones.findIndex(q => q.name === k)), J = [ix('head'), ix('tail_1'), ix('tail_2'), ix('spine_03')];
  const D = new THREE.Matrix4().multiplyMatrices(SK.bones[J[0]].matrixWorld, SK.boneInverses[J[0]]).multiply(f.bindMatrix).invert(), v = new THREE.Vector3(), t = new THREE.Vector3(), mid = h.mid, G = {}, y0 = o.ex.cap;
  const build = how => {      // (what is under a cap is not there; a band presses the locks flat)
    const N = new Int16Array(n * m * 2 * 3), T = new Int8Array(c * 2 * 4), P = new Float32Array(c * 2 * 3), R = new Float32Array(c * 2 * 3), S = new Float32Array(c * 2 * 4), W = new Uint8Array(c * 2 * 4), X = new Uint16Array(c * 2 * 4), I = []; let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647, q = new Float32Array(m * 3), dl = how === 'cap' ? cp : how === 'band' ? b : null;
    for (let i = 0; i < n; i++) {
      const r = rn(); for (let j = 0; j < m; j++) for (let e = 0; e < 3; e++) q[j * 3 + e] = mid[e] + p[(i * m + j) * 3 + e] + (dl ? dl[(i * m + j) * 3 + e] / 4000 : 0); if (how === 'cap' && q[1] - h.eye[1] - y0[0] - y0[1] * (q[2] - h.eye[2]) > -0.004) continue;
      for (let j = 0; j < m; j++) { const a = i * m + j, i0 = Math.max(0, j - 1) * 3, i1 = Math.min(m - 1, j + 1) * 3; t.set(q[i1] - q[i0], q[i1 + 1] - q[i0 + 1], q[i1 + 2] - q[i0 + 2]).normalize(); v.set(q[j * 3], q[j * 3 + 1], q[j * 3 + 2]).applyMatrix4(D);
        for (const e of [0, 1]) { const k = a * 2 + e; v.toArray(P, k * 3); for (let g = 0; g < 3; g++) { R[k * 3 + g] = q[j * 3 + g]; N[k * 3 + g] = nn[a * 3 + g] * 258; } T[k * 4] = t.x * 127; T[k * 4 + 1] = t.y * 127; T[k * 4 + 2] = t.z * 127; S[k * 4] = e * 2 - 1; S[k * 4 + 1] = j / (m - 1); S[k * 4 + 2] = l[a] / 110; S[k * 4 + 3] = r; for (let g = 0; g < 4; g++) { X[k * 4 + g] = J[g]; W[k * 4 + g] = w ? w[a * 4 + g] : g ? 0 : 255; } }
        if (j < m - 1) { const k = a * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.BufferAttribute(R, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('aT', new THREE.BufferAttribute(T, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(X, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(I); g.userData.shared = true; return g; };
  o.hair = how => G[how] || (G[how] = build(how)); o.hairs = G;
}
const STR = { uHt: { value: 393 } };
function strandMat(pal, fx, ex) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, side: THREE.DoubleSide }), U = hairU(pal, ex); m.name = 'hair_strands'; m.userData = { real: true, fx }; m.alphaToCoverage = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, fx, STR, { uRimC: heroLight.rim, uRimK: heroLight.rimK, uDim: heroLight.dim, uBeau: faceLight, uHair: { value: U.uHair } }); const F = (k, a, b) => { if (!sh[k].includes(a)) console.warn('hair: no ' + a); sh[k] = sh[k].replace(a, b); };
    F('vertexShader', '#include <common>', '#include <common>\nattribute vec4 aT, aS; uniform float uHt; varying vec4 vS; varying vec3 vT; varying float vA;');
    F('vertexShader', '#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvec3 hT = aT.xyz;\n#ifdef USE_SKINNING\nhT = (skinMatrix * vec4(hT, 0.0)).xyz;\n#endif');
    F('vertexShader', '#include <project_vertex>', `#include <project_vertex>\n{ vT = normalize(normalMatrix * hT); vec3 sd = cross(vT, normalize(mvPosition.xyz)); float sl = length(sd); sd /= max(sl, 0.15); float px = -mvPosition.z * 2.0 / (projectionMatrix[1][1] * uHt), w = 0.00042 * (0.7 + 0.6 * aS.w) * (1.0 - 0.75 * aS.y * aS.y), h = max(w, 0.62 * px); vA = min(1.0, w / h * 1.15); vS = aS; mvPosition.xyz += sd * aS.x * h; gl_Position = projectionMatrix * mvPosition; }`);
    F('fragmentShader', '#include <common>', `#include <common>\nuniform vec3 uHair, uRimC; uniform float uRimK, uDim, uBeau; varying vec4 vS; varying vec3 vT; varying float vA;
      vec3 lobes(vec3 T, vec3 L, vec3 V, vec3 n, float r) { vec3 h = normalize(L + V); float s1 = -0.10 + (r - 0.5) * 0.14, s2 = 0.16 + (r - 0.5) * 0.2, a = dot(normalize(T + n * s1), h), b = dot(normalize(T + n * s2), h), tl = dot(T, L); return vec3(0.045) * pow(sqrt(max(0.0, 1.0 - a * a)), 130.0) + uHair * 0.95 * pow(sqrt(max(0.0, 1.0 - b * b)), 30.0) + uHair * 0.32 * sqrt(max(0.0, 1.0 - tl * tl)); }`);
    F('fragmentShader', '#include <color_fragment>', `float occ = mix(0.30, 1.0, smoothstep(0.0, 0.55, vS.y)), rn = vS.w; if (vA < 0.999) diffuseColor.a = vA; diffuseColor.rgb = uHair * mix(1.0, 0.66, smoothstep(0.10, 0.38, dot(uHair, vec3(0.3, 0.59, 0.11)))) * clamp(vS.z, 0.25, 2.0) * (0.75 + 0.5 * rn) * occ;`);
    F('fragmentShader', '#include <normal_fragment_maps>', 'normal = normalize(vNormal); vec3 hs = normalize(cross(normalize(vT), normalize(vViewPosition))); normal = normalize(normal + hs * vS.x * 0.45);');
    F('fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ vec3 V = normalize(vViewPosition), T = normalize(vT), n0 = normalize(vNormal);
      for (int i = 0; i < NUM_DIR_LIGHTS; i++) { vec3 L = directionalLights[i].direction; reflectedLight.directSpecular += directionalLights[i].color * lobes(T, L, V, n0, rn) * smoothstep(-0.35, 0.5, dot(n0, L)) * occ; }
      vec3 kL = vec3(-0.34, 0.40, 0.85); reflectedLight.directSpecular += lobes(T, kL, V, n0, rn) * uBeau * 0.5 * smoothstep(-0.2, 0.6, dot(n0, kL)) * occ; reflectedLight.directDiffuse *= 0.55;
      float fr = 1.0 - saturate(abs(dot(n0, V))); totalEmissiveRadiance += uRimC * uRimK * fr * fr * fr * smoothstep(-0.2, 0.4, n0.y) * (0.03 + 0.7 * uHair) * occ; }`);
    F('fragmentShader', '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.25; material.specularColorBlended *= 0.25; material.specularF90 = 0.05;');
    F('fragmentShader', '#include <opaque_fragment>', 'outgoingLight *= uDim;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'strands'; return m;
}
// closer than this many pixels of head they are all there; at half of it there are none (then the photograph does it)
function strandLod(r, scene, cam) { const g = this.geometry, t = r.getRenderTarget(), ht = t ? t.height : r.domElement.height, e = this.skeleton.bones.find(b => b.name === 'head').matrixWorld.elements, d = Math.hypot(e[12] - cam.matrixWorld.elements[12], e[13] - cam.matrixWorld.elements[13], e[14] - cam.matrixWorld.elements[14]), px = 0.24 * cam.projectionMatrix.elements[5] * ht / 2 / Math.max(0.1, d), k = Math.min(1, Math.max(0, (px - 70) / 160)); STR.uHt.value = ht; const f = this.material.userData.fx; if (f && f.uSt) f.uSt.value = k; g.setDrawRange(0, Math.floor(g.index.count / 36 * k) * 36); }
const HEADS = {}; let fetchHead = null, onHead = () => {}, useN = 0;
export function headLoader(load, done) { fetchHead = load; onHead = done || onHead; }
export function wantHead(id) {      // -> the face, or null while it is on its way
  const h = HEADS[id]; if (h) return h.ready ? h : null; if (!fetchHead) return null; const o = HEADS[id] = { id, ready: false };
  o.p = Promise.all([fetchHead(id), fetchHair(id)]).then(([root, hair]) => { root.updateMatrixWorld(true); const M = {}; root.traverse(q => { if (q.isMesh) { M[nameOf(q)] = q; q.geometry.userData.shared = true; q.geometry.userData.hid = id; for (const k of ['map', 'normalMap']) if (q.material[k]) q.material[k].userData.shared = true; } }); o.root = root; o.meshes = M; for (const k in M) restPos(M[k]); o.ex = Object.assign({}, root.userData, M.face.userData, M.face.geometry.userData); o.bones = {}; root.traverse(q => { if (q.isBone) o.bones[q.name] = q; }); { const a = M.face.geometry.attributes.aR; let n = 9; for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) < 0.02 && a.getZ(i) > 0) n = Math.min(n, a.getY(i) + 0.42 * a.getZ(i)); o.ex.nk = n; } if (hair) try { strandMesh(hair, o); } catch (e) { console.warn('hair', id, e.message); } o.ready = true; onHead(id); return o; }).catch(e => { console.warn('face', id, e); delete HEADS[id]; return null; });
  return null;
}
export const headReady = id => { const h = HEADS[id]; if (h) h.use = ++useN; return h && h.ready ? h : wantHead(id); };
// Faces nobody wears any more are given back (v140): each one is about 80 MB with its hair, and they used to stay for good, so that after half a dozen opponents the phone ran out of memory.
// worn: the faces that are on somebody now; the last `more` besides stay, for whoever goes back and forth
export const headCount = () => Object.keys(HEADS).length;
export function dropHeads(worn, more = 2) {
  const L = Object.values(HEADS).filter(h => h.ready && !worn.has(h.id)).sort((a, b) => (b.use || 0) - (a.use || 0)).slice(more);
  for (const h of L) { delete HEADS[h.id]; for (const k in h.meshes) { const m = h.meshes[k]; m.geometry.dispose(); for (const q in m.material) if (m.material[q] && m.material[q].isTexture) spareDrop(m.material[q]); m.material.dispose(); } for (const k in h.hairs || {}) h.hairs[k].dispose(); } return L.length;
}
export const headSoon = id => { const h = headReady(id); return h ? Promise.resolve(h) : HEADS[id] ? HEADS[id].p : Promise.resolve(null); };
export const anyHead = fem => Object.values(HEADS).find(h => h.ready && (h.id[0] === 'f') === fem) || null;
// the points of the head that a cap or a band lies on (hair pressed flat), from the head joint
export function headPoints(h, how) {
  h.pts = h.pts || {}; if (h.pts[how]) return h.pts[how]; const o = h.meshes.face, g = o.geometry, R = g.attributes.aR, k = o.morphTargetDictionary[how], D = k != null && g.morphAttributes.position[k], hp = new THREE.Vector3(); h.bones.head.getWorldPosition(hp); const out = [], s = new THREE.Vector3(); o.getWorldScale(s);
  for (let i = 0; i < R.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(R, i); if (D) v.add(new THREE.Vector3().fromBufferAttribute(D, i).multiply(s)); v.sub(hp); if (v.y > 0.04) out.push(v); } return h.pts[how] = out;
}
// the face on a body: its meshes hang on the body's own bones
export function wearHead(h, body, bones, how) {
  const out = []; let sk = null; for (const k in h.meshes) { const o = h.meshes[k], m = o.clone(); m.userData = { part: k, ex: h.ex }; if (!sk) sk = new THREE.Skeleton(o.skeleton.bones.map(b => bones[b.name]), o.skeleton.boneInverses); m.bind(sk, o.bindMatrix); body.add(m); out.push(m); }
  if (h.hair) { const m = new THREE.SkinnedMesh(h.hair(how), new THREE.MeshStandardMaterial()); m.userData = { part: 'strands', ex: h.ex }; m.bind(sk, h.meshes.face.bindMatrix); m.onBeforeRender = strandLod; m.renderOrder = 1; body.add(m); out.push(m); }
  for (const t of ['tail_1', 'tail_2']) if (bones[t] && h.bones[t]) bones[t].position.copy(h.bones[t].position); return out;
}

export const HERO_OPTS = H.HERO_OPTS;
export const heroMarks = CAT ? H.heroMarks : marks, heroMat = CAT ? H.heroMat : mat, heroParts = CAT ? H.heroParts : parts, partName = CAT ? H.partName : nameOf, hemFollows = CAT ? H.hemFollows : () => {}, hairShells = CAT ? H.hairShells : () => [], restAttr = CAT ? H.restAttr : restPos;
