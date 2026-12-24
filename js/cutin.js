// The cut-in of a super shot: two white lines shoot across the picture and open into a band of the court, with the face of whoever hits it. The faces are
// taken once, at the start of a match while nothing can be seen, from the figures of the match: same hair, same clothes,
// same light. (People only; the cats have no such thing.)
import * as THREE from 'three';
import { outE, FACE, BIG, Y, HOT, grain } from './bold.js?v=107';

const PW = 1000, PH = 360, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, es = t => { t = cl(t); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// what a picture is like: size, lens, how far the camera goes round (rad), where the face is in it (m, to the side and up), which way the head and the eyes are turned
const STRIP = { w: PW, h: PH, fov: 8.7, a: 0.50, side: 0.115, up: 0.066, low: 0.07, turn: 0.20, nod: 0.05, tilt: 0.03, gz: [0.26, 0.02], rim: 6, key: 2.5, fill: 0.7, sky: 0.55 };
export const BUST = { w: 512, h: 512, fov: 17.5, a: 0.42, side: 0, up: 0.022, low: 0.02, turn: 0.10, nod: 0.03, tilt: -0.03, gz: [0.27, 0.0], rim: 5, key: 2.9, fill: 1.0, sky: 0.8 };      // (tools/shots.js: the portraits in img/rivals.webp)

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
      keep(G.hemi, 'intensity'); G.hemi.intensity *= O.sky; keep(G.sun.shadow, 'intensity'); G.sun.shadow.intensity = 0.5; copy(G.hero.rim.value); G.hero.rim.value.set(tone); keep(G.hero.rimK, 'value'); G.hero.rimK.value = 1.1;
      if (P.fx && P.fx.uGz) { copy(P.fx.uGz.value); P.fx.uGz.value.set(O.gz[0] * fw, O.gz[1]); }      // (the eyes on the camera)
      // alone, on nothing, with a fierce look
      const lit = o => { let l = false; o.traverse(q => { if (q.isLight) l = true; }); return l; }; for (const o of scene.children) if (o !== P.g && o.visible && !lit(o)) { keep(o, 'visible'); o.visible = false; } keep(P.g, 'visible'); P.g.visible = true; if (P.racket) { keep(P.racket, 'visible'); P.racket.visible = false; }
      for (const m of Q.morph) { const d = m.morphTargetDictionary, f = m.morphTargetInfluences, o = f.slice(); undo.push(() => o.forEach((v, j) => { f[j] = v; })); for (const e in d) f[d[e]] = mood[e] || 0; if (m.material.name === 'mouth') { copy(m.material.color); m.material.color.setScalar(0.88); } }      // (the light of a studio does not get far into a mouth)
      keep(scene, 'background'); scene.background = null; const ca = r.getClearAlpha(), cc = r.getClearColor(new THREE.Color()); undo.push(() => r.setClearColor(cc, ca)); r.setClearColor(0x000000, 0); for (const e of ['zoom', 'flash', 'lines', 'vig', 'al']) { keep(u[e], 'value'); u[e].value = 0; }
      const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const x = cv.getContext('2d', { willReadFrequently: true }), get = () => { x.clearRect(0, 0, PW, PH); x.drawImage(dom, 0, 0, PW, PH); return x.getImageData(0, 0, PW, PH); };
      post.focus(0, 0); post.render(scene, cam); const A = get(), p = A.data; u.al.value = 1; post.pass(post.comp, null); const m = get().data; for (let j = 0; j < p.length; j += 4) p[j + 3] = m[j];
      x.putImageData(A, 0, 0); pic = document.createElement('canvas'); pic.width = PW; pic.height = PH; pic.getContext('2d').drawImage(cv, 0, 0);      // (a second one that stays with the graphics chip: it is drawn every frame)
      const px = v => w(v).project(cam).x; pic.fx = px(at.clone().addScaledVector(across, O.side * k)) * 0.5 + 0.5; pic.lk = Math.sign(px(h.clone().add(look)) - px(h.clone()));      // (where the face is in it, and which way it looks)
    } finally { while (undo.length) undo.pop()(); hb.updateMatrixWorld(true); } return pic;
  }
  // o: { me, big (right across the middle; the match all but stands still), tone, word, sub }
  play(i, o) { const q = this.on; if (q && q.done) q.done(); this.on = Object.assign({ i, t: 0, T: o.big ? 0.72 : 0.95, sd: (Math.random() * 60) | 0 }, o); }
  // how fast the match runs meanwhile
  get pace() { const q = this.on; if (!q || !q.big) return 1; const u = q.t / q.T; return u < 0.76 ? 0.02 : 0.02 + 0.98 * es((u - 0.76) / 0.24); }
  tick(dt) { const q = this.on; if (q && (q.t += dt) > q.T) this.stop(); }
  // T: the tone of the court (js/tones.js)
  draw(c, W, H, T) {
    const q = this.on; if (!q) return; const t = q.t, e = cl((t - (q.T - 0.17)) / 0.17), v = e * e, big = q.big, d = q.me ? 1 : -1, bh = Math.round(Math.min(H * (big ? 0.50 : 0.27), W * (big ? 0.5 : 0.28))), cy = Math.round(H * (big ? 0.47 : 0.40)), pic = this.pic[q.i], n = big ? 5 : 4;
    const run = outE(t / 0.15), open = outE((t - 0.05) / 0.16) * (1 - v), h = Math.max(n, bh * open), a = 0, b = W * run, base = q.me ? T.i : T.o, tone = q.me ? Y : HOT, fw = Math.round(bh * 1.55), X = x => d > 0 ? x : W - x;      // (an opponent's comes from the other side)
    const box = (x0, x1, y, hh) => c.fillRect(Math.min(X(x0), X(x1)), y, Math.abs(x1 - x0), hh);
    c.save(); c.textBaseline = 'middle'; if (big) { c.fillStyle = `rgba(4,8,30,${0.5 * run * (1 - v)})`; c.fillRect(0, 0, W, H); }
    c.fillStyle = '#fff'; box(a, b, cy - h / 2 - n, n); box(a, b, cy + h / 2, n); if (h <= n) { c.restore(); return; }
    c.beginPath(); c.rect(Math.min(X(a), X(b)), cy - h / 2, b - a, h); c.clip(); c.fillStyle = base; box(0, W, cy - h / 2, h); grain(c, 0, cy - h / 2, W, h);
    // the court rushes past underneath: its lines, straight across
    { const s = W * 0.52, o = (t * W * 1.15) % s; c.fillStyle = 'rgba(255,255,255,.30)'; for (let x = W + s - o; x > -s; x -= s) { box(x, x + 5, cy - bh, bh * 2); box(x + s * 0.16, x + s * 0.16 + 3, cy - bh, bh * 2); } box(0, W, cy + bh * 0.27, 3); }
    // the face stands in a block of its own
    const f1 = W * (big ? 0.93 : 0.95) + (1 - outE((t - 0.04) / 0.22)) * W * 0.5, f0 = f1 - fw; c.fillStyle = tone; box(f0, f1, cy - bh / 2, bh); grain(c, Math.min(X(f0), X(f1)), cy - bh / 2, fw, bh); c.fillStyle = '#fff'; box(f0 - n, f0, cy - bh / 2, bh); box(f1, f1 + n, cy - bh / 2, bh);
    if (pic) { const s = bh / PH * 1.02, w = PW * s, fl = pic.lk > 0 ? -1 : 1, m = (X(f0) + X(f1)) / 2, z = 1 + t * 0.05; c.save(); c.beginPath(); c.rect(Math.min(X(f0), X(f1)), cy - bh / 2, fw, bh); c.clip(); c.translate(m, cy); c.scale(fl * d * z, z); c.drawImage(pic, -pic.fx * w, -bh * 0.51, w, bh * 1.02); c.restore(); }      // (it looks at the words)
    { const f = 1 - t / 0.12; if (f > 0) { c.fillStyle = `rgba(255,255,255,${0.8 * f * f})`; c.fillRect(0, 0, W, H); } }
    // the words
    const room = f0 - W * 0.07 - 24, o = outE((t - 0.06) / 0.18), f2k = 0.30; let fs = Math.round(Math.min(bh * (big ? 0.44 : 0.46), W * 0.092)); c.font = `900 ${fs}px ${BIG}`; const mw = c.measureText(q.word).width, lim = (W * (big ? 0.93 : 0.95) - fw) - W * 0.07 - 24; if (mw > lim) { fs = Math.floor(fs * lim / mw); c.font = `900 ${fs}px ${BIG}`; } void room;
    const x = X(W * 0.07 - W * 0.10 * (1 - o)), y = cy - fs * 0.20, k = 1 + 0.35 * (1 - o); c.globalAlpha = cl((t - 0.05) / 0.05); c.textAlign = d > 0 ? 'left' : 'right'; c.translate(x, y); c.scale(k, k); c.fillStyle = '#fff'; c.fillText(q.word, 0, 0);
    const f2 = Math.round(Math.max(11, fs * f2k)); c.font = `900 ${f2}px ${FACE}`; const w2 = Math.min(lim, c.measureText(q.sub).width + f2 * 1.5), y2 = fs * 0.5 + f2 * 0.55, x2 = d > 0 ? 0 : -w2; c.fillStyle = tone; c.fillRect(x2, y2, w2, f2 * 1.75); c.fillStyle = q.me ? T.nv : '#fff'; c.textAlign = 'center'; c.fillText(q.sub, x2 + w2 / 2, y2 + f2 * 0.92, w2 - f2 * 0.8);
    c.restore();
  }
}
