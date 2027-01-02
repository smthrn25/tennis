// The moment before a point that decides something: for a second the middle of the picture goes dark and the face of whoever can win it stands there,
// with a few thin words. (Never at a super shot: nothing may cover the ball.) The faces are taken once, at the start of a match while nothing can be seen, from the figures of the match: same hair, same clothes,
// same light. (People only; the cats have no such thing.)
import * as THREE from 'three';
import { outE, FACE, rule, spell } from './words.js?v=137';

const PW = 1000, PH = 360, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, es = t => { t = cl(t); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// what a picture is like: size, lens, how far the camera goes round (rad), where the face is in it (m, to the side and up), which way the head and the eyes are turned
const STRIP = { w: PW, h: PH, fov: 8.7, a: 0.50, side: 0.115, up: 0.066, low: 0.07, turn: 0.20, nod: 0.05, tilt: 0.03, gz: [0.26, 0.02], rim: 6, key: 2.5, fill: 0.7, sky: 0.55 };
export const BUST = { w: 512, h: 512, fov: 17.5, a: 0.42, side: 0, up: 0.022, low: 0.02, turn: 0.10, nod: 0.03, tilt: -0.03, gz: [0.27, 0.0], rim: 5, key: 2.9, fill: 1.0, sky: 0.8 };      // (tools/shots.js: the portraits in img/rivals.webp)

export const HEAD = { w: 352, h: 352, fov: 11.5, up: 0.060, low: 0.0 };      // (the small portraits of the faces one can choose)

export class CutIn {
  constructor() { this.pic = []; this.on = null; this.mood = { m: { effort: 0.85, frown: 0.15 }, f: { effort: 0.75, frown: 0.1 } }; }
  clear() { this.pic = []; this.stop(); }
  stop() { const q = this.on; this.on = null; if (q && q.done) q.done(); }
  // P: the figure (it stands in the scene), fw: the way it looks (z), tone: the colour of its edge light, G: { scene, post, hero (the skin's own edge light), sun, fill, back, hemi }
  // Only what is there is moved about and put back afterwards: a new light would mean new shaders for everything.
  take(i, P, fw, tone, G) { const c = this.shoot(P, fw, tone, G, STRIP, this.mood[P && P.fem ? 'f' : 'm']); if (c) this.pic[i] = c; }
  shoot(P, fw, tone, G, O, mood) {
    const Q = P && P.real; let pic = null; if (!Q || !G.post.ok) return pic; const PW = O.w, PH = O.h, { scene, post } = G, r = post.r, dom = r.domElement, hb = Q.bones.head, inv = scene.matrixWorld.clone().invert(), loc = o => inv.clone().multiply(o.matrixWorld);      // (loc: in the scene, whose x is mirrored)
    const undo = [], keep = (o, k) => { const v = o[k]; undo.push(() => { o[k] = v; }); }, copy = o => { const v = o.clone(); undo.push(() => o.copy(v)); }, u = post.comp.uniforms;
    try {
      // the head: chin a little down, turned towards the camera
      const mesh = Q.morph.find(m => m.isSkinnedMesh), sk = mesh && mesh.skeleton, n = sk ? sk.bones.indexOf(hb) : -1, look = V(-O.turn, hb.children.some(c => c.type === 'Group') ? 0.07 - O.nod : -O.nod, fw).normalize(); let k = 1;
      if (n >= 0) {
        const D = loc(hb).multiply(sk.boneInverses[n]), sc = V(), ax = v => v.clone().transformDirection(D), basis = (f, up) => { const x = up.clone().cross(f).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, f.clone().cross(x), f)); }; D.decompose(V(), new THREE.Quaternion(), sc); k = sc.y;
        const q0 = basis(ax(V(0, 0, 1)), ax(V(0, 1, 0))), q1 = basis(look, V(O.tilt, 1, 0)), up = loc(hb.parent), turn = new THREE.Matrix4().makeRotationFromQuaternion(q1.multiply(q0.invert())); copy(hb.quaternion); up.clone().invert().multiply(turn).multiply(up).multiply(new THREE.Matrix4().compose(V(), hb.quaternion, V(1, 1, 1))).decompose(V(), hb.quaternion, V()); hb.updateMatrixWorld(true);      // (by matrices: the figure itself is mirrored too)
      }
      const h = V().setFromMatrixPosition(loc(hb)), a = O.a, dir = V(-Math.sin(a), 0, fw * Math.cos(a)), across = V(0, 1, 0).cross(dir), w = v => { v.x = -v.x; return v; }, at = h.clone().add(V(0, O.up * k, 0)).addScaledVector(dir, 0.03 * k).addScaledVector(across, -O.side * k);
      const cam = new THREE.PerspectiveCamera(O.fov, PW / PH, 0.05, 40); cam.position.copy(w(at.clone().addScaledVector(dir, 1.5 * k).add(V(0, -O.low * k, 0)))); cam.lookAt(w(at.clone())); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // a studio: the key from the front, high on one side; the colour of the player from behind
      const lamp = (l, d, c, v) => { copy(l.position); copy(l.color); keep(l, 'intensity'); l.position.copy(h).addScaledVector(d.normalize(), 14); l.color.set(c); l.intensity = v; if (l.target) { copy(l.target.position); l.target.position.copy(h); if (!l.target.parent) { undo.push(() => l.target.updateMatrixWorld()); l.target.updateMatrixWorld(); } } };
      lamp(G.sun, dir.clone().addScaledVector(across, 0.75).add(V(0, 0.62, 0)), '#fff0df', O.key); lamp(G.fill, dir.clone().addScaledVector(across, -0.9).add(V(0, -0.1, 0)), '#8fb4ff', O.fill); lamp(G.back, dir.clone().multiplyScalar(-1).addScaledVector(across, -0.72).add(V(0, 0.35, 0)), tone, O.rim);
      keep(G.hemi, 'intensity'); G.hemi.intensity *= O.sky; keep(G.sun.shadow, 'intensity'); G.sun.shadow.intensity = 0.5; copy(G.hero.rim.value); G.hero.rim.value.set(tone); keep(G.hero.rimK, 'value'); G.hero.rimK.value = 1.1; if (G.hero.face) { keep(G.hero.face, 'value'); G.hero.face.value = 0.3; }
      if (P.fx && P.fx.uGz) { copy(P.fx.uGz.value); P.fx.uGz.value.set(O.gz[0] * fw, O.gz[1]); }      // (the eyes on the camera)
      // alone, on nothing, with a fierce look
      const lit = o => { let l = false; o.traverse(q => { if (q.isLight) l = true; }); return l; }; for (const o of scene.children) if (o !== P.g && o.visible && !lit(o)) { keep(o, 'visible'); o.visible = false; } keep(P.g, 'visible'); P.g.visible = true; if (P.racket) { keep(P.racket, 'visible'); P.racket.visible = false; }
      for (const m of Q.morph) { const d = m.morphTargetDictionary, f = m.morphTargetInfluences, o = f.slice(); undo.push(() => o.forEach((v, j) => { f[j] = v; })); for (const e in d) f[d[e]] = mood[e] || 0; if (m.material.name === 'mouth') { copy(m.material.color); m.material.color.setScalar(0.88); } }      // (the light of a studio does not get far into a mouth)
      keep(scene, 'background'); scene.background = null; const ca = r.getClearAlpha(), cc = r.getClearColor(new THREE.Color()); undo.push(() => r.setClearColor(cc, ca)); r.setClearColor(0x000000, 0); for (const e of ['zoom', 'flash', 'lines', 'vig', 'al']) { keep(u[e], 'value'); u[e].value = 0; }
      const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const x = cv.getContext('2d', { willReadFrequently: true }), get = () => { x.clearRect(0, 0, PW, PH); x.drawImage(dom, 0, 0, PW, PH); return x.getImageData(0, 0, PW, PH); };
      post.focus(0, 0); undo.push(() => { post.alpha = false; }); post.alpha = true; post.render(scene, cam); const A = get(), p = A.data; u.al.value = 1; post.pass(post.comp, null); const m = get().data; for (let j = 0; j < p.length; j += 4) p[j + 3] = m[j];
      x.putImageData(A, 0, 0); pic = document.createElement('canvas'); pic.width = PW; pic.height = PH; { const y = pic.getContext('2d'); y.drawImage(cv, 0, 0); if (O === STRIP) { y.globalCompositeOperation = 'destination-out'; const g = y.createLinearGradient(0, PH * 0.62, 0, PH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(0, PH * 0.6, PW, PH * 0.4 + 1); } }      // (the shoulders melt into the dark; a second one that stays with the graphics chip: it is drawn every frame)
      const px = v => w(v).project(cam).x; pic.fx = px(at.clone().addScaledVector(across, O.side * k)) * 0.5 + 0.5; pic.lk = Math.sign(px(h.clone().add(look)) - px(h.clone()));      // (where the face is in it, and which way it looks)
    } finally { while (undo.length) undo.pop()(); hb.updateMatrixWorld(true); } return pic;
  }
  // o: { me, big (right across the middle; the match all but stands still), tone, word, sub }
  play(i, o) { const q = this.on; if (q && q.done) q.done(); this.on = Object.assign({ i, t: 0, T: o.big ? 0.72 : 0.95, sd: (Math.random() * 60) | 0 }, o); }
  // how fast the match runs meanwhile
  get pace() { const q = this.on; if (!q || !q.big) return 1; const u = q.t / q.T; return u < 0.76 ? 0.02 : 0.02 + 0.98 * es((u - 0.76) / 0.24); }
  tick(dt) { const q = this.on; if (q && (q.t += dt) > q.T) this.stop(); }
  // o.tone: the colour of the light behind them
  draw(c, W, H) {
    const q = this.on; if (!q) return; const t = q.t, inn = outE(t / 0.26), v = es((t - (q.T - 0.28)) / 0.28), k = inn * (1 - v), big = q.big, d = q.me ? 1 : -1, bh = Math.round(Math.min(H * (big ? 0.62 : 0.44), W * (big ? 0.5 : 0.34))), cy = Math.round(H * 0.47), y0 = cy - bh / 2, pic = this.pic[q.i];
    c.save(); if (big) { c.fillStyle = `rgba(3,8,20,${0.45 * k})`; c.fillRect(0, 0, W, H); }
    { const g = c.createLinearGradient(0, y0, 0, y0 + bh); for (const [a, b] of [[0, 0], [0.16, 0.78], [0.5, 0.88], [0.84, 0.78], [1, 0]]) g.addColorStop(a, `rgba(4,9,20,${b * k})`); c.fillStyle = g; c.fillRect(0, y0, W, bh); }
    const fx = W * (d > 0 ? 0.72 : 0.28) + d * (1 - inn) * W * 0.05 - d * t * W * 0.008;
    { const R = bh * 0.86, g = c.createRadialGradient(fx + d * bh * 0.16, cy, 0, fx + d * bh * 0.16, cy, R); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 * k; g.addColorStop(0, q.tone || '#7fa8ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(fx - R * 1.4, y0, R * 2.8, bh); c.globalCompositeOperation = 'source-over'; }
    if (pic) { const s = bh / PH, w = PW * s, fl = pic.lk > 0 ? -1 : 1, z = 1 + t * 0.03; c.save(); c.globalAlpha = k; c.translate(fx, cy); c.scale(fl * d * z, z); c.drawImage(pic, -pic.fx * w, -bh / 2, w, bh); c.restore(); }      // (it looks at the words)
    const x0 = d > 0 ? W * 0.13 : W * 0.87, lim = W * 0.40; let fs = Math.round(Math.min(bh * 0.34, W * 0.074)); c.font = `200 ${fs}px ${FACE}`; if (q._w !== W) { q._w = W; q._L = spell(c, q.word, fs * 0.12); if (q._L.w > lim) { q._f = Math.floor(fs * lim / q._L.w); c.font = `200 ${q._f}px ${FACE}`; q._L = spell(c, q.word, q._f * 0.12); } else q._f = fs; } fs = q._f; c.font = `200 ${fs}px ${FACE}`;
    const L = q._L, open = 1 + 0.35 * (1 - outE(t / 0.6)), y = cy - fs * 0.18; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff'; L.forEach(([g, u], i) => { c.globalAlpha = es((t - 0.04 - i * 0.03) / 0.26) * (1 - v); c.fillText(g, d > 0 ? x0 + u * open : x0 - L.w * open + u * open, y); });
    const f2 = Math.round(Math.max(12, Math.min(16, fs * 0.30))), k2 = es((t - 0.2) / 0.3) * (1 - v), w2 = 44 * k2; c.globalAlpha = k2; rule(c, d > 0 ? x0 : x0 - w2, y + fs * 0.82, w2, 0.85); c.font = `500 ${f2}px ${FACE}`; c.textAlign = d > 0 ? 'left' : 'right'; c.fillStyle = 'rgba(255,255,255,.88)'; c.fillText(q.sub, x0, y + fs * 0.82 + f2 * 1.4, lim); c.restore();
  }
}
