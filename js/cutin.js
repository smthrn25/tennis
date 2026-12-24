// The cut-in of a super shot: a wall slides across the picture, with the face of whoever hits it in an open arch. The faces are
// taken once, at the start of a match while nothing can be seen, from the figures of the match: same hair, same clothes,
// same light. (People only; the cats have no such thing.)
import * as THREE from 'three';
import { outE, FACE, BIG, HOT, INK, PAPER, SHADE, grain, block, letters, spell } from './bold.js?v=109';
const GOLD = '#f0ae2a';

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
  // A wall slides in from the side of whoever strikes, in the full sun; in it an open arch with the face in front of the sky, next to it the words in plaster.
  draw(c, W, H) {
    const q = this.on; if (!q) return; const t = q.t, e = cl((t - (q.T - 0.18)) / 0.18), v = e * e, big = q.big, d = q.me ? 1 : -1, bh = Math.round(Math.min(H * (big ? 0.56 : 0.30), W * (big ? 0.5 : 0.28))), cy = Math.round(H * (big ? 0.47 : 0.41)), y0 = cy - bh / 2, pic = this.pic[q.i], inn = outE(t / 0.18), off = d * W * (v - (1 - inn)) * 1.12, base = q.me ? GOLD : HOT, dp = Math.round(bh * 0.055);
    c.save(); if (big) { c.fillStyle = `rgba(28,14,52,${0.5 * inn * (1 - v)})`; c.fillRect(0, 0, W, H); } c.translate(off, 0); const L = -W * 0.12, WW = W * 1.24;
    c.fillStyle = SHADE; c.fillRect(L + dp, y0 + bh, WW, dp); c.fillStyle = base; c.fillRect(L, y0, WW, bh); grain(c, L, y0, WW, bh);
    { const p = outE((t - 0.04) / 0.34), x = d > 0 ? L + WW * p : L; c.fillStyle = 'rgba(60,18,70,.34)'; if (p < 1) c.fillRect(x, y0, WW * (1 - p), bh); }      // (the shade gives way to the sun)
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(L, y0, WW, 2); c.fillStyle = 'rgba(40,14,50,.28)'; c.fillRect(L, y0 + bh - 2, WW, 2);
    // the arch: the sky, the face, the shadow its edge throws into it, the side of the opening that lies in the sun
    const aw = Math.round(bh * 1.02), ah = Math.round(bh * 0.93), ax = Math.round(d > 0 ? W * (big ? 0.93 : 0.95) - aw : W * (big ? 0.07 : 0.05)), ay = y0 + bh - ah, path = (o = 0) => { const r = aw / 2; c.moveTo(ax + o, ay + ah + 2 + o); c.lineTo(ax + o, ay + r + o); c.arc(ax + r + o, ay + r + o, r, Math.PI, 0); c.lineTo(ax + aw + o, ay + ah + 2 + o); c.closePath(); };
    c.save(); c.beginPath(); path(); c.clip(); { const g = c.createLinearGradient(0, ay, 0, ay + ah); g.addColorStop(0, '#3f93dc'); g.addColorStop(1, '#cfe8f4'); c.fillStyle = g; c.fillRect(ax, ay, aw, ah + 2); }
    if (pic) { const s = bh / PH * 1.02, w = PW * s, fl = pic.lk > 0 ? -1 : 1, z = 1.02 + t * 0.06; c.save(); c.translate(ax + aw / 2 + d * (1 - outE((t - 0.06) / 0.26)) * aw * 0.5, cy + bh * 0.02); c.scale(fl * d * z, z); c.drawImage(pic, -pic.fx * w, -bh * 0.51, w, bh * 1.02); c.restore(); }      // (it looks at the words)
    c.fillStyle = 'rgba(28,14,52,.40)'; c.beginPath(); c.rect(ax - 4, ay - 4, aw + 8, ah + 10); path(Math.round(bh * 0.05)); c.fill('evenodd'); c.restore();
    c.lineWidth = Math.max(3, bh * 0.028); c.strokeStyle = PAPER; c.beginPath(); path(); c.stroke();
    // the words
    const lim = W * (big ? 0.86 : 0.90) - aw - W * 0.05 - 24; let fs = Math.round(Math.min(bh * (big ? 0.58 : 0.52), W * (big ? 0.138 : 0.105))); c.font = `900 ${fs}px ${BIG}`; const mw = c.measureText(q.word).width; if (mw > lim) { fs = Math.floor(fs * lim / mw); c.font = `900 ${fs}px ${BIG}`; } if (q._f !== fs) { q._f = fs; q._L = spell(c, q.word); }
    const x0 = d > 0 ? W * 0.065 : W * 0.935 - q._L.w, n = q._L.length, y = cy - fs * 0.16; letters(c, q._L, x0 + q._L.w / 2, y, fs, { side: INK, d: fs * 0.13, at: i => outE((t - 0.05 - (d > 0 ? i : n - 1 - i) * 0.022) / 0.2), edge: outE((t - 0.10) / 0.3) });
    const f2 = Math.round(Math.max(11, fs * 0.27)), k = outE((t - 0.14) / 0.18); c.font = `900 ${f2}px ${FACE}`; const w2 = Math.min(lim, c.measureText(q.sub).width + f2 * 1.6), h2 = Math.round(f2 * 1.7), y2 = y + fs * 0.60 + fs * 0.13, x2 = d > 0 ? x0 : W * 0.935 - w2, o = 3.5 * k; if (k > 0.02) { c.globalAlpha = Math.min(1, k * 1.5); block(c, x2 - o * 0.4, y2 - o * 0.4, w2, h2, PAPER, o); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.sub, x2 + w2 / 2 - o * 0.4, y2 + h2 / 2 - o * 0.4 + f2 * 0.05, w2 - f2 * 0.8); }
    c.restore(); { const f = 1 - t / 0.12; if (f > 0) { c.fillStyle = `rgba(255,248,232,${0.6 * f * f})`; c.fillRect(0, 0, W, H); } }
  }
}
