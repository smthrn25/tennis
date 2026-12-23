// The cut-in of a super shot: a slanted strip shoots across the picture with the face of whoever hits it. The faces are
// taken once, at the start of a match while nothing can be seen, from the figures of the match: same hair, same clothes,
// same light. (People only; the cats have no such thing.)
import * as THREE from 'three';
import { outE, FACE } from './bold.js';

const PW = 1000, PH = 360, SK = 0.2126, TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, es = t => { t = cl(t); return t * t * (3 - 2 * t); }, rnd = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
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
  draw(c, W, H) {
    const q = this.on; if (!q) return; const t = q.t, u = outE(t / 0.17), e = cl((t - (q.T - 0.16)) / 0.16), v = e * e, big = q.big, d = q.me ? 1 : -1, h = Math.round(Math.min(H * (big ? 0.46 : 0.25), W * (big ? 0.5 : 0.28))), cy = big ? H * 0.47 : h * 0.5 + H * 0.05, L = W * 0.5 + h * 0.4 + 30, pic = this.pic[q.i];
    c.save(); c.textBaseline = 'middle'; c.lineJoin = 'miter'; c.miterLimit = 2;
    if (big) { c.fillStyle = `rgba(2,4,12,${0.62 * u * (1 - v)})`; c.fillRect(0, 0, W, H); }
    c.translate(W / 2, cy); c.rotate((big ? -0.045 : -0.022) * d); c.scale(d, 1);      // (from here on everything runs from left to right; an opponent's is the other way round)
    const x0 = -L + 2 * L * v, x1 = -L + 2 * L * u, hh = h * (0.25 + 0.75 * u) * (1 - 0.55 * v), k = SK * hh;
    const strip = (a, b, y, n) => { c.beginPath(); c.moveTo(a - y * SK, y); c.lineTo(b - y * SK, y); c.lineTo(b - (y + n) * SK, y + n); c.lineTo(a - (y + n) * SK, y + n); c.closePath(); };
    // the edges run ahead of the strip
    c.fillStyle = q.tone; strip(Math.max(-L, x0 - W * 0.1), Math.min(L, x1 + W * 0.22), -hh / 2 - 7, 4); c.fill(); strip(Math.max(-L, x0 - W * 0.2), Math.min(L, x1 + W * 0.1), hh / 2 + 3, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; strip(-L + (x1 + L) * 0.3, x1, -hh / 2 - 12, 1.5); c.fill(); strip(x0, x0 + (x1 - x0) * 0.62, hh / 2 + 10.5, 1.5); c.fill();
    c.save(); strip(x0, x1, -hh / 2, hh); c.clip();
    { const g = c.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, '#050816'); g.addColorStop(0.42, '#0b1128'); g.addColorStop(0.70, q.dark); g.addColorStop(1, q.tone); c.fillStyle = g; c.fillRect(-L, -hh, L * 2, hh * 2); }
    // light rushing past
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const s = i + q.sd, w = L * (0.12 + 0.5 * rnd(s + 7)), x = L * 1.3 - ((rnd(s) + t * (1.5 + 2.2 * rnd(s + 3))) % 1) * (L * 2.6 + w), y = (rnd(s + 11) - 0.5) * hh, n = 0.8 + 3.4 * rnd(s + 5) ** 3; c.globalAlpha = 0.10 + 0.34 * rnd(s + 9); c.fillStyle = i % 3 ? q.tone : '#ffffff'; strip(x, x + w, y, n); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // the face
    if (pic) { const s = hh / PH * 1.02, w = PW * s, fl = pic.lk > 0 ? -1 : 1, x = L * 0.50 - (fl < 0 ? 1 - pic.fx : pic.fx) * w + W * 0.34 * (1 - outE((t - 0.03) / 0.26)) - t * W * 0.035 + v * W * 0.2; c.save(); c.translate(x + w / 2, 0); c.scale(fl, 1); c.drawImage(pic, -w / 2, -hh * 0.51, w, hh * 1.02); c.restore(); }      // (it looks at the words)
    { const g = c.createLinearGradient(0, -hh / 2, 0, hh / 2); g.addColorStop(0, 'rgba(3,5,14,.5)'); g.addColorStop(0.22, 'rgba(3,5,14,0)'); g.addColorStop(0.74, 'rgba(3,5,14,0)'); g.addColorStop(1, 'rgba(3,5,14,.62)'); c.fillStyle = g; c.fillRect(-L, -hh, L * 2, hh * 2); }
    { const f = 1 - t / 0.13; if (f > 0) { c.fillStyle = `rgba(255,255,255,${0.9 * f * f})`; c.fillRect(-L, -hh, L * 2, hh * 2); } const s = (t - 0.2) / 0.34; if (s > 0 && s < 1) { const x = -L + 2 * L * es(s), w = hh * 0.5, g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; strip(x - w, x + w, -hh / 2, hh); c.fill(); c.globalCompositeOperation = 'source-over'; } }
    c.restore();
    // the words
    const o = outE((t - 0.05) / 0.2), fs = Math.round(Math.min(h * (big ? 0.40 : 0.42), W * 0.088)), kx = (1 + 0.5 * (1 - o)); c.globalAlpha = cl((t - 0.05) / 0.06) * (1 - v); c.translate(-W * (big ? 0.40 : 0.42) * 1 - W * 0.22 * (1 - o) + t * W * 0.02 + v * W * 0.3, 0); c.scale(d, 1); c.textAlign = d > 0 ? 'left' : 'right'; c.scale(kx, kx);
    c.font = `italic 900 ${fs}px ${FACE}`; c.strokeStyle = 'rgba(3,5,14,.9)'; c.lineWidth = fs * 0.2; const y = -fs * 0.12; c.strokeText(q.word, 0, y); { const g = c.createLinearGradient(0, y - fs * 0.5, 0, y + fs * 0.5); g.addColorStop(0, '#fff'); g.addColorStop(0.48, '#e8edf8'); g.addColorStop(0.54, q.tone); g.addColorStop(1, '#fff'); c.fillStyle = g; } c.fillText(q.word, 0, y);
    const f2 = Math.round(Math.max(11, fs * 0.27)); c.font = `italic 800 ${f2}px ${FACE}`; const w2 = c.measureText(q.sub).width + f2 * 1.5, y2 = y + fs * 0.5 + f2 * 1.05, x2 = d > 0 ? 0 : -w2; c.fillStyle = q.tone; c.beginPath(); c.moveTo(x2 + f2 * 0.3, y2 - f2 * 0.8); c.lineTo(x2 + w2 + f2 * 0.3, y2 - f2 * 0.8); c.lineTo(x2 + w2 - f2 * 0.05, y2 + f2 * 0.8); c.lineTo(x2 - f2 * 0.05, y2 + f2 * 0.8); c.fill(); c.fillStyle = '#060a18'; c.textAlign = 'center'; c.fillText(q.sub, x2 + w2 / 2 + f2 * 0.1, y2 + f2 * 0.04);
    c.restore();
  }
}
