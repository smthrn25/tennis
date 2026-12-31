// Practice: a step-by-step lesson for new players and eight drills with stars. A coach across the net feeds the balls;
// nothing here touches the match rules - the game asks this module what to do at the few places that differ.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const SHOT = { drive: '上旋', flat: '平擊', slice: '切球', lob: '高吊', drop: '小球' };
const HOW = { drive: '按住蓄力，直接放開', flat: '按住 → 上滑 → 放開', slice: '按住 → 下滑 → 放開', lob: '按住 → 上滑到底 → 放開', drop: '按住 → 下滑到底 → 放開' };
export const COACH = { id: 'coach', name: '教練', en: 'COACH', rank: 0, lv: 0.95, weak: '', temper: 0, show: 0, stam: 1, home: 'hard', d: { whiff: -1, shank: -1, err: -1.3, q: -0.4, float: -0.06, drop: -0.2 },
  look: { shirt: '#d7f23c', shorts: '#1b2742', skin: '#b67c55', hair: '#d9d9d9', head: 'cap', fig: 'm', hs: 'beard', bot: 'shorts', top: 'polo', pat: 'chest', trim: '#1b2742', build: 'std', wrist: 'none' },
  s: { name: '教練', rush: 0, svv: 0, spin: 0.9, serveAdd: -0.2, agg: 0.1, cons: 0.05, errK: 0.4, mix: { flat: 0, slice: 0, drop: 0, lob: 0 }, wide: 0, tween: 0 }, lines: {} };

// targets are in court metres on the far side (x across, z from the net); r = full marks, 2r = part marks
const T = (x, z, r = 1.5) => ({ x, z, r });
export const DRILLS = [
  { id: 'time', name: '時機', sub: '球到身邊那一刻放開', n: 10, stars: [10, 18, 25], tip: '球圈合攏時放開。完美 3 分、好球 2 分、勉強 1 分', feed: 'easy', score: r => r.in ? { perfect: 3, good: 2, poor: 1 }[r.cls] || 0 : 0 },
  { id: 'aim', name: '瞄準', sub: '打進地上的目標圈', n: 10, stars: [8, 16, 24], tip: '放開時搖桿左右推＝瞄左右，往前推＝打深', feed: 'easy', tgt: i => [T(-2.7, 9), T(2.7, 9), T(-2.9, 6.6), T(2.9, 6.6), T(0, 10)][i % 5], score: r => r.near },
  { id: 'spin', name: '球種', sub: '依指示打出五種球', n: 10, stars: [10, 17, 25], tip: '按住後滑動選球種', feed: 'easy', want: i => ['drive', 'flat', 'slice', 'lob', 'drop'][(i * 3 + (i > 4 ? 1 : 0)) % 5], score: r => r.typ === r.want ? (r.in ? 3 : 1) : 0 },
  { id: 'run', name: '跑動', sub: '左右奔跑救球', n: 12, stars: [10, 17, 24], tip: '球一離拍就跑。打回界內 1 分，完美再 +1，打到空檔再 +1', feed: 'wide', score: r => r.in ? 1 + (r.cls === 'perfect' ? 1 : 0) + (Math.abs(r.x) > 2.2 ? 1 : 0) : 0 },
  { id: 'vol', name: '截擊', sub: '站在網前，不等落地', n: 10, stars: [9, 16, 24], tip: '網前輕點就好。打進目標圈 3 分', feed: 'vol', pos: 3.2, tgt: i => [T(-3, 6.5, 1.7), T(3, 6.5, 1.7)][Math.floor(Math.random() * 2)], score: r => r.air ? Math.max(r.in ? 1 : 0, r.near) : 0 },
  { id: 'smash', name: '殺球', sub: '把高吊打爆', n: 8, stars: [7, 13, 20], tip: '早點跑到球下面。蓄滿再放＝跳殺', feed: 'lob', pos: 4.6, score: r => !r.in ? 0 : r.typ === 'smash' ? (r.jump ? 3 : 2) : 1 },
  { id: 'serve', name: '發球', sub: '發進指定的角落', n: 10, stars: [8, 15, 22], tip: '綠區放開最準；按住時搖桿左右＝外角或中線', serve: true, tgt: i => i, score: r => r.in ? Math.max(1, r.near) : 0 },
  { id: 'rally', name: '長拍', sub: '和教練對打，三條命', n: 999, lives: 3, stars: [12, 28, 50], tip: '穩穩打回去，累計拍數', rally: true, feed: 'easy', score: r => r.in ? 1 : 0 }
];
const STEN = { time: 'fh', aim: 'target', spin: 'slice', run: 'run', vol: 'volley', smash: 'smash', serve: 'toss', rally: 'duel' };      // the picture sprayed next to each (css: .s-…)
// the lesson: each step waits until the player has done it
const STEPS = [
  { t: '移動', d: '左手推搖桿，跑一跑', move: 2.2 },
  { t: '擊球', d: '按住右邊的球 → 球彈起來到你身邊時放開', feed: 'easy', need: 2, ok: r => r.hit },
  { t: '抓準時機', d: '看時機圈：合攏的瞬間放開，打出一次「好球」以上', feed: 'easy', need: 1, ok: r => r.cls === 'perfect' || r.cls === 'good' },
  { t: '瞄準', d: '放開的同時搖桿往左或右推，打進目標圈附近', feed: 'easy', need: 2, tgt: i => i % 2 ? T(2.6, 8, 2.1) : T(-2.6, 8, 2.1), ok: r => r.near > 0 },
  { t: '平擊', d: HOW.flat + '：球又快又平', feed: 'easy', need: 1, ok: r => r.typ === 'flat' },
  { t: '切球', d: HOW.slice + '：彈很低，拖慢節奏', feed: 'easy', need: 1, ok: r => r.typ === 'slice' },
  { t: '高吊', d: HOW.lob + '：越過網前的對手', feed: 'easy', need: 1, ok: r => r.typ === 'lob' },
  { t: '小球', d: HOW.drop + '：讓底線的對手跑到死', feed: 'easy', need: 1, ok: r => r.typ === 'drop' },
  { t: '截擊', d: '站到網前，球沒落地就打', feed: 'vol', pos: 3.2, need: 1, ok: r => r.air && r.hit },
  { t: '大招', d: window.CAT_ED ? '氣勢條過半就能用：球飛過來時，按一下紅色的「大招」' : '氣勢過半，守護獸會亮：球飛過來時，按下去', feed: 'easy', need: 1, mom: true, ok: r => r.sup },
  { t: '發球', d: '按住拋球 → 指針到綠區放開', serve: true, need: 2, ok: r => r.in }
];

export function createDrills(G) {
  const { $, store } = G;
  let D = null;                                                            // the running drill
  const ring = new THREE.Group(); ring.visible = false; G.scene.add(ring);
  const mk = (a, b, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.018; ring.add(m); return m; };
  const r1 = mk(0, 1, '#ffb400', 0.6), r2 = mk(0.92, 1, '#fff2b0', 1), r3 = mk(1.92, 2, '#ffb400', 0.85); void r2; void r3;
  // a soft column of light so the target can be seen over the net
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } },
    vertexShader: 'varying float h; void main(){ h = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float h; uniform float k; void main(){ gl_FragColor = vec4(vec3(1.0, 0.72, 0.15) * k * pow(1.0 - h, 2.0) * 0.55, 1.0); }' })); beam.position.y = 1.3; ring.add(beam);
  const best = id => (store.get('drills', {})[id] || { b: 0, s: 0 });
  const starsOf = (d, v) => d.stars.filter(x => v >= x).length;
  const starHtml = n => `<span class="st3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

  function start(id) {
    const d = id === 'lesson' ? { id, name: '新手教學', lesson: true } : DRILLS.find(x => x.id === id); if (!d) return;
    D = { d, i: 0, sc: 0, lives: d.lives || 0, streak: 0, step: 0, got: 0, wait: 1.6, live: false, done: false, r: null, mv: 0, hits: 0 };
    G.begin({ mode: 'ai', diff: 'normal', style: 'all', rival: COACH, lv: 0.95, drill: d.id, format: 'one', surface: G.settings.surface, party: 'none', wind: 0, names: [G.settings.name, '教練'] }, cur().serve ? 0 : 1);
    if (cur().pos) place(); $('#drl').classList.add('on'); hud(d.lesson ? '' : d.tip); setTarget();
  }
  const cur = () => D.d.lesson ? STEPS[D.step] : D.d;
  function place() { const S = G.S(), p = S.players[0], h = home(p); p.x = h.x; p.z = h.z; p.px = p.x; p.pz = p.z; }
  // where the game walks the players to between balls
  function home(p) { const c = cur(); if (p.i === 1) return { x: 0, z: p.s * (c.feed === 'vol' ? 8.5 : 11.6) }; if (c.serve) return null; return { x: 0, z: p.s * (c.pos || 11.9) }; }
  function hud(msg) {
    if (!D) return; const c = cur(), el = $('#drl');
    if (D.d.lesson) el.innerHTML = `<b>${D.step + 1}/${STEPS.length} ${c.t}${c.need > 1 ? `　${D.got}/${c.need}` : ''}</b><span>${c.d}</span>`;
    else { const w = c.want && !D.done ? c.want(D.i) : null; el.innerHTML = `<b>${c.name}　<em>${D.sc}</em> 分${starHtml(starsOf(c, D.sc))}</b><span>${w ? `打一顆 <em>${SHOT[w]}</em>：${HOW[w]}` : msg || (D.lives ? `剩 ${D.lives} 條命` : `第 ${Math.min(D.i + 1, c.n)}/${c.n} 球`)}</span>`; }
  }
  function target() { const c = cur(); if (!c.tgt) return null; if (c.serve) { const b = G.serveBox(), wide = D.i % 4 < 2; return { x: b.tx * (wide ? 3.2 : 0.9), z: 5.2, r: 1.0 }; } return D.t || (D.t = c.tgt(D.i)); }
  function setTarget() { D.t = null; const t = target(); ring.visible = !!t; if (t) { ring.position.set(t.x, 0, t.z); ring.scale.set(t.r, 1, t.r); } }

  function feed() {
    const S = G.S(), c = cur(), co = S.players[1], me = S.players[0]; let bx = co.x + 0.5, by = 1.0, bz = co.z - 0.5, tx = 0, tz = -8, t = 1.15, w = 0.4, clear = 0.7;
    const lv = Math.min(1, D.i / 10);
    if (c.feed === 'easy') { tx = rnd(-1.7, 1.7) * (0.6 + lv * 0.6); tz = -rnd(7.6, 8.8); t = 1.25 - lv * 0.15; }
    if (c.feed === 'wide') { D.side = -(D.side || 1); tx = D.side * rnd(2.7, 3.5); tz = -rnd(7.5, 8.8); t = 1.3 - lv * 0.2; }
    if (c.feed === 'vol') { const s = rnd(-1.5, 1.5); bx = co.x; by = 1.2; bz = co.z - 0.4; tx = me.x + s; tz = -rnd(7, 8.4); t = 0.98 - lv * 0.12; w = 0.1; clear = 0.45; }
    if (c.feed === 'lob') { tx = rnd(-1.8, 1.8); tz = -rnd(5.4, 7); t = 2.15; w = 0; clear = 2; }
    const v = G.aimed(bx, by, bz, tx, tz, t, w, clear); v.typ = c.feed === 'lob' ? 'lob' : 'drive'; v.lob = c.feed === 'lob' ? 1 : 0;
    G.feed(v); D.live = true; D.r = null; D.sup = false; co.sw = { kind: 'fh', t: 0, tc: 0, hit: true, th: 0, amp: c.feed === 'lob' ? 0.8 : 0.6, ai: true, type: 'drive' };
  }
  function tick(dt) {
    if (!D || D.done) return; const S = G.S(), c = cur(); if (!S) return;
    if (c.mom) S.mom = [1, 0.2];
    if (c.move) { const p = S.players[0]; D.mv += Math.hypot(p.mvx || 0, p.mvz || 0) > 1.5 ? dt : 0; S.aiServeDelay = 9; if (D.mv > c.move) pass(); return; }
    if (S.phase === 'serveReady' && !c.serve) { S.aiServeDelay = 9; D.wait -= dt; if (D.wait <= 0) { D.wait = 0.5; feed(); } }
    if (ring.visible) { const k = 0.5 + 0.5 * Math.sin(S.time * 5); r1.material.opacity = 0.4 + 0.3 * k; beam.material.uniforms.k.value = 0.7 + 0.5 * k; }
  }
  // the player's ball has come down (or the point ended some other way): score it once
  function landed(x, z, inn) {
    if (!D || D.done || !D.live && !cur().serve) return; const S = G.S(), L = G.L(), b = S.ball; if (D.r) return;
    const t = target(), dist = t ? Math.hypot(x - t.x, Math.abs(z) - t.z) : 99;
    result({ hit: true, in: inn, x, z, near: inn && t ? (dist <= t.r ? 3 : dist <= t.r * 2 ? 1 : 0) : 0, cls: L.drCls || '', typ: b.typ, air: !!L.drAir, jump: !!L.drJump, sup: b.heavy > 0.3, want: cur().want && cur().want(D.i) });
    D.fin = !cur().rally || !inn; return D.fin;
  }
  function result(r) {
    if (D.done) return; const c = cur(), S = G.S(), me = S.players[0]; D.r = r;
    if (D.d.lesson) { if (c.ok(r)) { D.got++; G.pop(me, '很好！', '', '#7fffb0'); G.chime(2 + D.got); if (D.got >= c.need) { D.adv = true; } } else G.pop(me, r.hit ? '再試一次' : '再來一顆', '', '#ffd23a'); hud(); return; }
    const pt = c.score(r); D.sc += pt; if (pt) { D.streak++; G.chime(Math.min(9, 1 + D.streak)); } else D.streak = 0;
    if (!c.rally || !pt) G.pop(me, pt ? `+${pt}` : r.hit ? (r.in ? '+0' : r.net ? '掛網' : '出界') : '漏接', '', pt >= 3 ? '#ffe14a' : pt ? '#7fffb0' : '#ff8a6b');
    if (c.rally && !pt) D.lives--; hud();
  }
  // end of a ball, called in place of the normal scoring; returns how long to wait before the next one
  function ended(reason) {
    if (!D || D.done) return 9; const c = cur();
    if (!D.r || (c.rally && D.r.in)) result({ hit: G.S().ball.lh === 0, in: false, net: reason === 'net', cls: '', typ: '', near: 0 });
    D.live = false; D.i++; D.wait = 0.35;
    if (D.adv) { D.adv = false; pass(); } else if (!D.d.lesson && (c.lives ? D.lives <= 0 : D.i >= c.n)) { D.done = true; setTimeout(finish, 900); }
    if (D && !D.done) { hud(); }
    return 0.75;
  }
  // rally drill: every good ball of the player counts and the coach plays on
  function again() { if (D) D.r = null; }
  function pass() {
    D.step++; D.got = 0; D.mv = 0; D.i = 0; G.crowd(0.5);
    if (D.step >= STEPS.length) { D.done = true; D.step = STEPS.length - 1; setTimeout(finish, 700); return; }
    D.wait = 1.4; G.pop(G.S().players[0], '過關！', '', '#d7f23c'); hud(); setTarget(); if (cur().serve !== STEPS[D.step - 1].serve) D.sv = true;
  }
  function prep() {                                                         // before every new ball
    if (!D) return; const S = G.S(), c = cur(); S.server = c.serve ? 0 : 1; S.serveNum = 1; D.r = null; S.score.pts = [c.serve ? D.i % 2 : 0, 0]; setTarget(); hud();
  }
  function finish() {
    if (!D) return; const d = D.d, all = store.get('drills', {}), old = all[d.id] || { b: 0, s: 0 }; let s, coin = 0, xp = 0;
    if (d.lesson) { s = 3; if (!old.s) { coin = 150; xp = 60; } all.lesson = { b: 1, s: 3 }; }
    else { s = starsOf(d, D.sc); const more = Math.max(0, s - old.s); coin = more * 50 + Math.min(20, D.sc); xp = more * 25 + 5; all[d.id] = { b: Math.max(old.b, D.sc), s: Math.max(old.s, s) }; }
    store.set('drills', all); G.reward(coin, xp);
    $('#deTitle').textContent = d.name; $('#deStars').innerHTML = starHtml(s); $('#deScore').textContent = d.lesson ? '完成！' : `${D.sc} 分`;
    $('#deInfo').textContent = d.lesson ? '基本功都會了。去生涯模式打第一站吧。' : `${D.sc > old.b && old.b ? '新紀錄！　' : ''}最佳 ${Math.max(old.b, D.sc)} 分　${s < 3 ? `下一顆星：${d.stars[s]} 分` : '滿星！'}`;
    $('#deCoin').textContent = coin ? `+${coin} 金幣${xp && G.hasCareer() ? `　生涯 +${xp} XP` : ''}` : ''; $('#deAgain').textContent = d.lesson ? '再學一次' : '再來一次'; $('#deAgain').dataset.id = d.id;
    stop(); G.show('scDrEnd'); if (s === 3) G.crowd(1.2);
  }
  function stop() { D = null; ring.visible = false; $('#drl').classList.remove('on'); }
  function renderList() {
    const le = best('lesson'), n = DRILLS.reduce((a, d) => a + best(d.id).s, 0);
    $('#drList').innerHTML = `<button class="dr les stn s-split" data-d="lesson"><b>新手教學</b><small>11 步學會所有操作，約 3 分鐘${le.s ? '　已完成' : '　完成送 150 金幣'}</small></button>` + DRILLS.map(d => { const b = best(d.id); return `<button class="dr stn s-${STEN[d.id]}" data-d="${d.id}"><b>${d.name}</b>${starHtml(b.s)}<small>${d.sub}</small><i>${b.b ? `最佳 ${b.b}` : ''}</i></button>`; }).join('');
    $('#drSum').textContent = `${n}/${DRILLS.length * 3} 顆星`;
  }
  $('#drList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { G.click(); start(b.dataset.d); } });
  $('#deAgain').addEventListener('click', e => start(e.target.dataset.id));
  $('#deBack').addEventListener('click', () => G.show('scDrill'));
  return { start, stop, tick, home, landed, ended, again, prep, renderList, get on() { return !!D; }, get rally() { return !!D && !!cur().rally; }, get isServe() { return !!D && !!cur().serve; }, get state() { return D; }, lessonDone: () => !!best('lesson').s };
}
