// Stylised players: picks the parts of models/hero_*.glb that a look asks for and gives them painted-looking materials.
// (Models: tools/hero, from Quaternius' CC0 "Universal Base Characters".)
import * as THREE from 'three';

export const HERO_OPTS = {
  hs: { short: '旁分', buzz: '平頭', swept: '刺蝟', messy: '凌亂', curly: '捲髮', pony: '馬尾', bun: '包頭', buns: '雙包頭', long: '長髮', beard: '平頭＋鬍子' },
  top: { tee: 'T 恤', polo: 'Polo', tank: '無袖' },
  pat: { plain: '素色', side: '側條', chest: '胸線', sash: '斜帶', chev: '箭頭', fade: '漸層', pin: '細條', bolt: '閃電', dots: '圓點', split: '雙色', camo: '迷彩', star: '星空' },
  wrist: { band: '護腕', sleeve: '護臂', none: '無' }
};
// shared by every character: the rim light follows the venue (set by the game)
export const heroLight = { rim: { value: new THREE.Color('#9fc4ff') }, rimK: { value: 0.5 } };

const RIM_HEAD = 'uniform vec3 uRimC;\nuniform float uRimK;\n';
const RIM = `#include <emissivemap_fragment>
{ float fr = 1.0 - saturate(dot(normal, normalize(vViewPosition))); float up = 0.35 + 0.65 * saturate(normal.y * 0.8 + 0.45);
  totalEmissiveRadiance += uRimC * (uRimK * fr * fr * fr * up) * (0.35 + diffuseColor.rgb); }`;
// light wraps round the form with a warm (skin) or tinted (cloth) edge instead of a hard black terminator
const WRAP = (c, k, w) => `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float nl = dot(normal, directionalLights[i].direction);
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[i].color * (saturate((nl + ${w}) / (1.0 + ${w})) - saturate(nl)) * vec3(${c}) * ${k}; }
#endif`;
function painted(m, kind, hair, front = 0) {
  const uH = hair ? { value: new THREE.Color(hair) } : null;
  m.onBeforeCompile = sh => {
    sh.uniforms.uRimC = heroLight.rim; sh.uniforms.uRimK = heroLight.rimK; if (uH) sh.uniforms.uHair = uH;
    let f = (uH ? 'uniform vec3 uHair;\n' : '') + RIM_HEAD + sh.fragmentShader.replace('#include <emissivemap_fragment>', RIM)
      .replace('#include <lights_fragment_end>', kind === 'skin' ? WRAP('0.85, 0.36, 0.24', '0.34', '0.5') : WRAP('0.6, 0.6, 0.75', '0.22', '0.4'));
    if (uH) f = f.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, uHair, vColor.r);');   // scalp under the hair
    sh.fragmentShader = f;
    // cloth counts as a few cm nearer than it is, so a lifted thigh cannot show through it
    if (front) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 q = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${front.toFixed(3)}, 0.0)); gl_Position.z = q.z / q.w * gl_Position.w; }`);
  };
  m.customProgramCacheKey = () => 'hero-' + kind + (uH ? 'h' : '') + front;
  return m;
}
const css = c => '#' + new THREE.Color(c).getHexString();
const lumOf = c => { const k = new THREE.Color(c); const o = {}; k.getRGB(o, THREE.SRGBColorSpace); return 0.299 * o.r + 0.587 * o.g + 0.114 * o.b; };
const mixc = (a, b, k) => css(new THREE.Color(a).lerp(new THREE.Color(b), k));
export function trimOf(pal) { return pal.trim || (lumOf(pal.shirt) > 0.8 ? (lumOf(pal.shorts) < 0.7 ? pal.shorts : pal.sole) : '#f7f5ef'); }

export function printIcon(pat) { const t = kitTex({ shirt: '#2f6fd8', shorts: '#ffffff', trim: '#ffd23a', sole: '#fff', pat }), c = document.createElement('canvas'); c.width = 96; c.height = 96; c.getContext('2d').drawImage(t.image, 130, 170, 252, 252, 0, 0, 96, 96); t.dispose(); return c.toDataURL('image/png'); }
// ---- printed kit: the left half of the picture is the front, the right half the back (see planar() in tools/hero)
function kitTex(pal) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const A = css(pal.shirt), B = trimOf(pal), D = mixc(pal.shirt, '#000000', 0.35), Lt = mixc(pal.shirt, '#ffffff', 0.35), pat = pal.pat || 'side', half = W / 2;
  const mx = m => m / 0.92 * half, my = z => H * (1 - (z - 0.80) / 0.78);       // metres -> pixels
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = A; g.fillRect(0, 0, W, H);
  for (const bk of [0, 1]) {
    g.save(); g.beginPath(); g.rect(bk * half, 0, half, H); g.clip(); g.translate(bk * half + half / 2, 0);
    const top = my(1.5), hem = my(0.88), ch = my(1.30);
    if (pat === 'side') { for (const s of [-1, 1]) { g.fillStyle = B; g.beginPath(); g.moveTo(s * mx(0.135), hem + 20); g.quadraticCurveTo(s * mx(0.105), my(1.12), s * mx(0.20), my(1.36)); g.lineTo(s * mx(0.45), my(1.36)); g.lineTo(s * mx(0.45), hem + 20); g.fill(); g.fillStyle = D; g.beginPath(); g.moveTo(s * mx(0.150), hem + 20); g.quadraticCurveTo(s * mx(0.122), my(1.12), s * mx(0.215), my(1.36)); g.lineTo(s * mx(0.45), my(1.36)); g.lineTo(s * mx(0.45), hem + 20); g.fill(); } }
    else if (pat === 'chest') { g.fillStyle = B; g.fillRect(-half, ch - 8, W, 26); g.fillStyle = D; g.fillRect(-half, ch + 24, W, 9); }
    else if (pat === 'sash') { g.save(); g.translate(0, my(1.2)); g.rotate((bk ? 1 : -1) * 0.75); g.fillStyle = B; g.fillRect(-W, -30, 2 * W, 44); g.fillStyle = D; g.fillRect(-W, 22, 2 * W, 10); g.restore(); }
    else if (pat === 'chev') { for (let i = 0; i < 3; i++) { g.strokeStyle = i === 1 ? D : B; g.lineWidth = 17 - i * 3; g.beginPath(); const y = ch - 30 + i * 30; g.moveTo(-half, y - 130); g.lineTo(0, y + 34); g.lineTo(half, y - 130); g.stroke(); } }
    else if (pat === 'fade') { const q = g.createLinearGradient(0, my(1.42), 0, hem); q.addColorStop(0, A); q.addColorStop(0.35, A); q.addColorStop(1, B); g.fillStyle = q; g.fillRect(-half, 0, W, H); }
    else if (pat === 'pin') { g.fillStyle = B; for (let x = -half; x < half; x += 22) g.fillRect(x, 0, 3.5, H); }
    else if (pat === 'bolt') { g.fillStyle = B; g.beginPath(); [[-0.02, 1.52], [0.11, 1.52], [0.035, 1.27], [0.115, 1.27], [-0.075, 0.90], [-0.012, 1.17], [-0.09, 1.17]].forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((bk ? -1 : 1) * mx(x), my(z))); g.fill(); }
    else if (pat === 'dots') { g.fillStyle = B; for (let y = 0, r = 0; y < H; y += 26, r++) for (let x = -half + (r % 2) * 15; x < half; x += 30) { g.beginPath(); g.arc(x, y, 2 + 6 * Math.max(0, (y - my(1.4)) / (H - my(1.4))), 0, 7); g.fill(); } }
    else if (pat === 'split') { g.fillStyle = B; g.fillRect(bk ? -half : 0, 0, half, H); g.fillStyle = D; g.fillRect(-4, 0, 8, H); }
    else if (pat === 'camo') { for (const col of [D, Lt, B]) { g.fillStyle = col; for (let i = 0; i < 22; i++) { const x = (rnd() - 0.5) * half * 1.1, y = rnd() * H, s = 18 + rnd() * 34; g.beginPath(); for (let a = 0; a < 7; a++) { const an = a / 7 * 6.283, q = s * (0.55 + rnd() * 0.7); g[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * q * 1.6, y + Math.sin(an) * q * 0.7); } g.fill(); } } }
    else if (pat === 'star') { const q = g.createLinearGradient(0, my(1.5), 0, hem); q.addColorStop(0, D); q.addColorStop(1, A); g.fillStyle = q; g.fillRect(-half, 0, W, H); for (let i = 0; i < 120; i++) { g.globalAlpha = 0.35 + rnd() * 0.65; g.fillStyle = i % 5 ? '#ffffff' : B; const r = 1 + rnd() * rnd() * 5, x = (rnd() - 0.5) * half, y = rnd() * H; g.beginPath(); for (let a = 0; a < 8; a++) { const q2 = a % 2 ? r * 0.35 : r, an = a * Math.PI / 4; g.lineTo(x + Math.cos(an) * q2, y + Math.sin(an) * q2); } g.fill(); } g.globalAlpha = 1; }
    else if (pat === 'wave') { for (let i = 0; i < 5; i++) { g.fillStyle = [mixc(A, B, 0.25), D, mixc(A, B, 0.6), B, D][i]; g.beginPath(); const y0 = my(1.22) + i * 34; g.moveTo(-half, H); for (let x = -half; x <= half; x += 8) g.lineTo(x, y0 + Math.sin(x / 34 + i * 1.7) * 13 + Math.sin(x / 15 + i) * 4); g.lineTo(half, H); g.fill(); } }
    else if (pat === 'check') { g.fillStyle = B; const q = 26; for (let j = 0; j < 9; j++) for (let i = -8; i < 8; i++) if ((i + j) & 1) { const k = Math.min(1, 0.25 + j * 0.13); g.fillRect(i * q + q * (1 - k) / 2, my(1.24) + j * q + q * (1 - k) / 2, q * k, q * k); } }
    else if (pat === 'tiger') { g.fillStyle = B; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = my(1.44) + i * 32, l = mx(0.13) * (0.65 + rnd() * 0.5); g.beginPath(); g.moveTo(s * mx(0.26), y - 11); g.quadraticCurveTo(s * (mx(0.26) - l * 0.6), y - 7, s * (mx(0.26) - l * 1.5), y + 15); g.quadraticCurveTo(s * (mx(0.26) - l * 0.6), y + 9, s * mx(0.26), y + 11); g.fill(); } }
    else if (pat === 'flame') { for (const [col, h, n] of [[D, 1.24, 7], [B, 1.13, 9], ['#ffd23a', 1.02, 11]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-half, H); const w = half * 1.1 / n; for (let i = 0; i <= n; i++) { const x = -half * 0.55 + i * w; g.quadraticCurveTo(x - w * 0.15, my(h) + 46, x + w * 0.18 * (i % 2 ? 1 : -1), my(h) - 26 - rnd() * 34); g.quadraticCurveTo(x + w * 0.2, my(h) + 26, x + w * 0.5, my(h) + 62); } g.lineTo(half, H); g.fill(); } }
    else if (pat === 'circuit') { g.fillStyle = D; g.fillRect(-half, 0, W, H); g.strokeStyle = B; g.fillStyle = B; g.lineWidth = 3.5; for (let i = 0; i < 26; i++) { let x = Math.round((rnd() - 0.5) * 14) * 16, y = Math.round(rnd() * 28) * 18; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (rnd() < 0.5) x += (rnd() < 0.5 ? -1 : 1) * 32; else y += 36; g.lineTo(x, y); } g.stroke(); g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); } }
    else if (pat === 'crown') { g.fillStyle = D; g.fillRect(-half, my(1.0), W, H); g.fillStyle = B; g.fillRect(-half, my(1.0) - 6, W, 6); g.save(); g.translate(0, my(1.16)); g.scale(bk ? 1.15 : 1.35, bk ? 1.15 : 1.35); g.beginPath(); g.moveTo(-44, 28); g.lineTo(-52, -18); g.lineTo(-24, 4); g.lineTo(0, -34); g.lineTo(24, 4); g.lineTo(52, -18); g.lineTo(44, 28); g.closePath(); g.fill(); for (const [x, y] of [[-52, -24], [0, -41], [52, -24]]) { g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); } g.fillStyle = D; g.fillRect(-42, 18, 84, 4); g.restore(); }
    // seams
    g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * mx(0.185), my(1.52)); g.quadraticCurveTo(s * mx(0.165), my(1.40), s * mx(0.20), my(1.30)); g.stroke(); }
    g.beginPath(); g.moveTo(-half, my(0.925)); g.lineTo(half, my(0.925)); g.stroke();
    if (!bk) {   // the game's own crest: a ball with a crown of three dots
      const x = mx(0.075), y = my(1.355); g.fillStyle = pat === 'split' ? A : B; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = pat === 'split' ? B : A; g.lineWidth = 2.5; g.beginPath(); g.arc(x - 13, y, 11, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(x + 13, y, 11, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
    } else if (pal.name) {
      const nm = String(pal.name).replace(/^AI·/, '').split('·')[0].slice(0, 10); g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 46; g.font = `800 ${fs}px "Arial Narrow", "PingFang TC", "Noto Sans TC", sans-serif`; const w = g.measureText(nm).width; if (w > mx(0.27)) { fs *= mx(0.27) / w; g.font = `800 ${fs}px "Arial Narrow", "PingFang TC", "Noto Sans TC", sans-serif`; }
      const y = my(1.335); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = ['fade', 'side', 'plain', 'sash', 'chest'].includes(pat) ? A : D; g.strokeText(nm, 0, y); g.fillStyle = lumOf(pal.shirt) > 0.8 ? '#1d2436' : '#ffffff'; g.fillText(nm, 0, y);
    }
    g.restore();
  }
  g.globalAlpha = 0.022; for (let y = 0; y < H; y += 3) { g.fillStyle = y % 6 ? '#000' : '#fff'; g.fillRect(0, y, W, 1); } g.globalAlpha = 1;    // knit
  return own(c);
}
function legTex(pal) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), A = css(pal.shorts), B = pal.pat === 'plain' ? A : (lumOf(pal.shorts) > 0.75 ? css(lumOf(pal.shirt) > 0.75 ? pal.sole : pal.shirt) : trimOf(pal));
  g.fillStyle = A; g.fillRect(0, 0, W, H);
  if (pal.bot === 'skirt') { g.fillStyle = B; g.fillRect(0, H - 26, W, 12); }
  else { for (const x of [0, W / 2, W]) { g.fillStyle = B; g.fillRect(x - 22, 0, 44, H); g.fillStyle = A; g.fillRect(x - 17, 0, 5, H); g.fillRect(x + 12, 0, 5, H); } g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2; g.beginPath(); const y = H * (1 - (0.655 - 0.55) / 0.52); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  return own(c);
}
function own(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.userData.own = true; return t; }

// which parts of the model this look wears
const HAIR_UNDER_CAP = { short: 'buzz', buzz: 'buzz', swept: 'buzz', messy: 'buzz', curly: 'buzz', beard: 'buzz', pony: 'pony', bun: 'pony', buns: 'pony', long: 'pony' };
export function heroParts(pal) {
  const top = pal.top || 'tee', cap = pal.head === 'cap', hs = pal.hs || 'short', W = pal.wrist || 'band';
  const s = new Set(['skin', 'eyes', 'brows', 'mouth', 'socks', 'shoes', top === 'tank' ? 'top_tank' : 'top_tee', top === 'tank' ? 'top_tank_trim' : 'top_tee_trim']);
  if (top === 'polo') s.add('top_polo');
  if (pal.bot === 'skirt' && pal.fig === 'f') { s.add('bot_skirt'); s.add('bot_under'); } else s.add('bot_shorts');
  if (W === 'band') s.add('wrist_r'); if (W === 'sleeve') s.add('armsleeve_r');
  s.add('hair_' + (cap ? HAIR_UNDER_CAP[hs] || 'buzz' : hs === 'beard' ? 'buzz' : hs)); if (hs === 'beard') s.add('beard');
  return s;
}
const PARTS = /^(skin|eyes|brows|mouth|socks|shoes|beard|top_\w+|bot_\w+|wrist_[lr]|armsleeve_[lr]|hair_[a-z]+)/;
export function partName(o) { for (let q = o; q; q = q.parent) { const n = (q.name || '').replace(/_\d+$/, ''); if (q !== o && q.isBone) break; if (PARTS.test(n) && !/^(shoe_[abc]|hair_\w+_)/.test(n)) return n; } return ''; }

export function heroMat(src, part, pal) {
  const n = src.name.replace(/\.\d+$/, ''), m = src.clone(); m.name = n; m.userData = { real: true };
  const front = /skirt/.test(part) ? 0.05 : /^top_/.test(part) ? 0.03 : /^bot_/.test(part) ? 0.012 : 0, S = (col, rough, kind = 'cloth') => { m.color.set(col); m.roughness = rough; m.metalness = 0; return painted(m, kind, null, front); };
  if (n === 'skin') { m.color.set(pal.skin).multiplyScalar(1.72); m.vertexColors = true; m.roughness = 0.52; m.metalness = 0; if (m.normalScale) m.normalScale.multiplyScalar(0.85); return painted(m, 'skin', new THREE.Color(pal.hair).multiplyScalar(0.8)); }
  if (n === 'shirt') { S('#ffffff', 0.82); m.map = kitTex(pal); m.vertexColors = true; }
  else if (n === 'shorts') { S('#ffffff', 0.82); m.map = legTex(pal); m.vertexColors = true; }
  else if (n === 'trim') S(trimOf(pal), 0.8);
  else if (n === 'socks') { S('#f6f6f2', 0.9); m.vertexColors = true; }
  else if (n === 'shoe_a') { S(pal.shoe, 0.5); m.vertexColors = true; } else if (n === 'shoe_b') { S('#ffffff', 0.55); m.vertexColors = true; } else if (n === 'shoe_c') { S(pal.sole, 0.45); m.vertexColors = true; }
  else if (n === 'band') S(pal.acc, 0.95);
  else if (n.startsWith('hair') || n === 'beard') { S(new THREE.Color(pal.hair).multiplyScalar(1.35), 0.42, 'hair'); m.vertexColors = true; m.side = THREE.DoubleSide; }
  else if (n === 'brows') S(new THREE.Color(pal.hair).multiplyScalar(0.75), 0.8);
  else if (n === 'eyes') { m.color.setScalar(1.15); m.roughness = 0.12; m.metalness = 0; m.emissive = new THREE.Color('#1a1816'); m.emissiveMap = m.map; }
  else if (n === 'mouth') { m.color.set('#3a0d10'); m.roughness = 0.7; } else if (n === 'teeth') { m.color.set('#f2eee4'); m.roughness = 0.3; }
  return m;
}
// one skeleton for all the parts (SkeletonUtils.clone gives every mesh its own copy)
export function shareSkeleton(meshes) {
  const first = meshes.find(m => m.isSkinnedMesh); if (!first) return;
  const same = (a, b) => a.bones.length === b.bones.length && a.boneInverses.every((q, i) => q.equals(b.boneInverses[i]));
  for (const m of meshes) if (m.isSkinnedMesh && m !== first && same(m.skeleton, first.skeleton)) { m.skeleton.dispose(); m.skeleton = first.skeleton; }
}
// a ponytail on two bones: hangs down, lags behind the head
export function swingTail(P, dt, kb) {
  const B = P.real.bones, R = P.real.R.rest; if (!B.tail_1 || !P.real.wq.head) return;
  const T = P.pt || (P.pt = { a: 0, va: 0, b: 0, vb: 0, a2: 0, p: null, q: new THREE.Quaternion() });
  const hp = P.real.wp.head.clone().add(P.real.cont.position.clone().multiply(new THREE.Vector3(-1, 1, 1)).divideScalar(kb));
  const h = Math.min(0.033, Math.max(0.001, dt)), qh = P.real.wq.head.clone().multiply(R.head.q.clone().invert());   // head turn from the rest pose
  const v = T.p ? hp.clone().sub(T.p).divideScalar(h) : new THREE.Vector3(); T.p = hp;
  if (v.length() > 15) v.set(0, 0, 0);
  const inv = qh.clone().invert(), lv = v.applyQuaternion(inv), up = new THREE.Vector3(0, 1, 0).applyQuaternion(inv), k = (x, a) => Math.max(-a, Math.min(a, x));
  const ta = k(Math.atan2(up.z, up.y) * 0.85 + lv.z * 0.16 - lv.y * 0.10, 1.25), tb = k(-Math.atan2(up.x, up.y) * 0.8 - lv.x * 0.14, 0.9);
  T.va += ((ta - T.a) * 70 - T.va * 7) * h; T.a = k(T.a + T.va * h, 1.5); T.vb += ((tb - T.b) * 70 - T.vb * 7) * h; T.b = k(T.b + T.vb * h, 1.1); T.a2 += (T.a - T.a2) * Math.min(1, h * 9);
  const set = (n, par, a, b) => { const q = T.q.setFromEuler(new THREE.Euler(a, 0, b)), pq = R[par].q; B[n].quaternion.copy(pq.clone().invert().multiply(q).multiply(pq).multiply(R[n].lq)); };
  set('tail_1', 'head', T.a, T.b); set('tail_2', 'tail_1', T.a2 * 0.5 + (T.a2 - T.a) * 0.8, T.b * 0.4);
}
