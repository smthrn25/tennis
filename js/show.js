// Broadcast moments: the walk-on before a match (arena, opponent, you) and the winner's moment after it.
// The match underneath keeps ticking but nobody serves; a tap anywhere skips.
import * as THREE from 'three';

const ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createShow(G) {
  const { scene, $ } = G, el = $('#cine'), low = $('#cineLow'), big = $('#cineBig');
  let on = null, cup = null;
  const text = (e, a, b, c) => { e.innerHTML = '<small></small><b></b><i></i>'; e.children[0].textContent = c || ''; e.children[1].textContent = a; e.children[2].textContent = b || ''; };
  function begin(o) { stop(true); on = Object.assign({ t: 0, n: -1 }, o); document.body.classList.add('cine'); el.className = 'on'; low.className = big.className = ''; }
  function stop(quiet) {
    if (!on) return; const o = on; on = null; if (o.bye) o.bye(); document.body.classList.remove('cine'); el.className = ''; low.className = big.className = '';
    if (cup) cup.visible = false; if (G.over) G.over(); if (!quiet && o.done) o.done();
  }
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (on && on.t > 0.2) stop(); });

  // ---- before the match
  function intro(o) {      // o: title, sub, cards: [{ name, line, tag }] for player 0 (you) and 1, done
    const S = G.S(), me = S.local;
    begin({ kind: 'intro', done: o.done, shots: [
      { T: 2.3, go() { text(big, o.title, o.sub); big.className = 'on'; if (G.open) G.open(); }, cam: (w, u) => { const k = 1 - (1 - u) ** 3, a = -0.98 + k * 0.52, r = 25 - k * 2.5; w.pos.set(Math.sin(a) * r, 9.7 - k * 2.6, -Math.cos(a) * r); w.tgt.set(0, 1.2 + k * 1.3, 0); w.fov = 58 - k * 12; } },      // (in under the roofs, fast at first)
      { T: 2.5, who: 1 - me, go() { big.className = ''; card(1 - me); }, cam: face(1 - me, 1) },
      { T: 2.5, who: me, go() { card(me); }, cam: face(me, -1) }
    ] });
    function card(i) { const c = o.cards[i]; if (G.enter) G.enter(i); text(low, c.name, c.line, c.tag); low.className = 'on ' + (i === me ? 'me' : 'op'); void low.offsetWidth; const p = G.S().players[i]; p.emo = { k: 'tnt', t: -0.55, hit: false, v: i === me ? 2 : c.v || 0 }; }
  }
  // a slow dolly in front of one player, who stands on the side of the picture the name card leaves free
  function face(i, dir) {
    return (w, u) => { const p = G.S().players[i], f = -p.s, r = -p.s, d = 4.1 - ease(u) * 0.7, x = (0.5 - u * 0.35) * dir, off = 0.72;
      w.pos.set(p.x + x * r, 1.18 + u * 0.12, p.z + f * d); w.tgt.set(p.x + (x * 0.15 + off * (i === G.S().local ? 1 : 1)) * r, 1.12, p.z); w.fov = 33; };
  }

  // ---- after the match
  function outro(o) {      // o: w (winner), title, sub, tag, champ, done
    const S = G.S(), p = S.players[o.w], f = -p.s, mate = S.mates && S.mates[o.w]; p.x = 0; p.z = p.s * 4.6; p.mvx = p.mvy = 0; p.sw = null; p.chg = null; if ('vx' in p) p.vx = p.vz = 0;
    for (const q of S.players) if (q !== p) q.x = q.s * 40;
    for (const q of S.mates || []) if (q !== mate) q.x = q.s * 44;
    S.ball.act = false;
    // both winners start with their arms up, then each goes their own way
    let n = 0, m = 0; const cheer = () => { p.emo = { k: 'tnt', t: 0, hit: false, v: G.moves[n++ % G.moves.length] }; };
    begin({ kind: 'outro', done: o.done, p, tick: dt => { p.x = 0; p.z = p.s * 4.6; if (!p.emo) cheer(); if (mate) { mate.x = (o.champ ? -1.6 : -1.05) * f; mate.z = p.s * (o.champ ? 4.6 : 5);      // the cup stands between the two
      if (mate.emo && (mate.emo.t += dt) > G.emoT(mate.emo)) mate.emo = null; if (!mate.emo) mate.emo = { k: 'tnt', t: m ? 0 : -0.12, hit: false, v: G.moves[(m++ ? m : 0) % G.moves.length] }; } }, shots: [
      { T: o.champ ? 3.4 : 2.6, who: o.w, go() { n = 0; cheer(); text(low, o.title, o.sub, o.tag); low.className = 'on win'; if (G.won) G.won(o, p); }, cam: (w, u) => { const a = (-0.42 + u * 0.5) * f; w.pos.set(p.x + Math.sin(a) * 4.7, 1.05 + u * 0.25, p.z + f * Math.cos(a) * 4.7); w.tgt.set(p.x + (o.champ ? 0.3 : 0.55) * f, 1.14, p.z); w.fov = 34; } },
      { T: o.champ ? 3.6 : 1.9, who: o.w, go() {}, cam: (w, u) => { const a = (0.5 - u * 0.35) * f; w.pos.set(p.x + Math.sin(a) * (7 + u * 3), 1.7 + u * 2.6, p.z + f * Math.cos(a) * (7 + u * 3)); w.tgt.set(p.x + 0.8 * f, 1.7, p.z); w.fov = 40; } }
    ] });
    if (o.champ) { trophy(); const [mc, me] = METAL[o.metal] || METAL.gold; cup.metal.color.set(mc); cup.metal.emissive.set(me); cup.position.set(p.x - 0.8 * f, 0, p.z + f * 0.35); cup.visible = true; }
    if (o.champ || o.happy) G.party(p.x, p.z, p.s, o);
  }
  // The end screen: the winner (in doubles both) stays in the picture, in the part the numbers leave free, and cheers now and then.
  // Not a show (kind 'after'): no bars, nothing to skip, no end of its own - it goes when the next match starts or the court is left.
  function after(o) {      // o: w (winner), happy, asp: how wide the picture is
    stop(true); const S = G.S(), p = S.players[o.w], f = -p.s, mate = S.mates && S.mates[o.w], gap = mate ? 0.46 : 0, two = mate ? [p, mate] : [p], d = mate ? 4.4 : 3.05; let n = 1, m = 0, wait = 0.6, fall = 0;
    p.sw = null; p.chg = null; p.mvx = p.mvy = 0; if ('vx' in p) p.vx = p.vz = 0; if (mate) mate.emo = null;
    // the winner looks at whoever watches, now and then away to the stands
    const eye = { x: 0, y: 1.6, z: 0, calm: true }; let gt = 1.1, on2 = false; const see = dt => { if ((gt -= dt) < 0) { on2 = !on2; gt = on2 ? 2.8 + Math.random() * 2.4 : 1.1 + Math.random(); } for (const q of two) { q.eye = on2 ? eye : null; q.joy = q.eye ? 0.95 : 0.6; } };
    const put = () => { p.x = gap * f; p.z = p.s * 4.6; if (mate) { mate.x = -gap * f; mate.z = p.s * 4.75; } for (const q of [...S.players, ...(S.mates || [])]) if (!two.includes(q)) q.x = q.s * 44; S.ball.act = false; };
    put(); if (G.hold) G.hold(p);
    on = { kind: 'after', t: 0, n: -1, bye: () => { for (const q of two) { q.eye = null; q.joy = 0; } }, tick: dt => {
      put(); see(dt); if (o.happy && (fall -= dt) < 0) { fall = 1.5; if (G.flakes) G.flakes(p.z); }
      if (mate && mate.emo && (mate.emo.t += dt) > G.emoT(mate.emo)) mate.emo = null;
      if (!p.emo && !(mate && mate.emo) && (wait -= dt) < 0) { wait = 3.5 + Math.random() * 4; (mate && m++ % 2 ? mate : p).emo = { k: 'tnt', t: 0, hit: false, v: G.moves[n++ % G.moves.length] }; }
    }, shots: [{ T: 1e9, who: o.w, go() {}, cam: w => {
      const y = (mate ? 0.12 : 0.34) + 0.17 * Math.sin(on.t * 0.32), fx = Math.sin(y) * f, fz = f * Math.cos(y), sh = d * 0.268 * o.asp() * (mate ? 0.58 : 0.63), h = mate ? 1.08 : 1.19; w.pos.set(fx * d, h + 0.05, p.z + fz * d); w.tgt.set(-fz * sh, h, p.z + fx * sh); w.fov = 30; eye.x = w.pos.x; eye.y = w.pos.y; eye.z = w.pos.z; } }] };
  }
  const METAL = { gold: ['#f2c14a', '#7a4a00'], silver: ['#dfe6ee', '#3a4450'], bronze: ['#c9793a', '#4a1e00'] };
  function trophy() {
    if (cup) return; cup = new THREE.Group(); const L = (pts, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), 36), m); q.castShadow = true; cup.add(q); return q; };
    const gold = new THREE.MeshStandardMaterial({ color: '#f2c14a', metalness: 0.75, roughness: 0.22, emissive: '#7a4a00', emissiveIntensity: 0.35, side: THREE.DoubleSide }), base = new THREE.MeshStandardMaterial({ color: '#1c2440', roughness: 0.4 }), trim = new THREE.MeshStandardMaterial({ color: '#d7f23c', roughness: 0.4, emissive: '#6d7d10', emissiveIntensity: 0.5 });
    L([[0, 0], [0.27, 0], [0.27, 0.05], [0.21, 0.08], [0.21, 0.86], [0.25, 0.89], [0.25, 0.93], [0, 0.93]], base); L([[0.213, 0.44], [0.215, 0.44], [0.215, 0.5], [0.213, 0.5]], trim);
    L([[0, 0.93], [0.11, 0.93], [0.1, 0.97], [0.035, 1.0], [0.028, 1.07], [0.05, 1.1], [0.03, 1.13], [0.09, 1.19], [0.15, 1.28], [0.175, 1.4], [0.17, 1.42], [0.15, 1.4], [0.13, 1.29], [0.06, 1.2], [0, 1.18]], gold);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24, Math.PI * 1.25), gold); h.position.set(s * 0.17, 1.31, 0); h.rotation.z = s > 0 ? -1.9 : 1.9 - Math.PI * 0.25; cup.add(h); }
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), new THREE.MeshStandardMaterial({ color: '#d7f23c', roughness: 0.8, emissive: '#5a6a10', emissiveIntensity: 0.5 })); b.position.y = 1.47; cup.add(b); cup.metal = gold; scene.add(cup);
  }
  return {
    get on() { return on; }, get star() { return on && on.n >= 0 ? on.shots[on.n].who : null; },      // (star: whom the camera is on)
    get cupAt() { return on && cup && cup.visible ? cup.position : null; }, intro, outro, after, stop,
    tick(dt) {
      if (!on) return; if (!G.S()) { stop(true); return; } on.t += dt; if (on.tick) on.tick(dt);
      let t = on.t, i = 0; while (i < on.shots.length && t >= on.shots[i].T) t -= on.shots[i++].T;
      if (i >= on.shots.length) { stop(); return; }
      if (i !== on.n) { on.n = i; on.shots[i].go(); } on.u = clamp(t / on.shots[i].T, 0, 1);
    },
    cam(w) { if (on && on.n >= 0) on.shots[on.n].cam(w, on.u || 0); }
  };
}
