// Career: a season of twelve weeks on three surfaces, a ranking to climb, skills to train, rivals who remember you.
// All state lives on this phone (store key "career"). The game passes in what it needs through `G`.
import { RIVALS, rivalById, WEAK } from './rivals.js?v=117';
import { SIGNS, TRAITS, tree } from './signs.js?v=117';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---- tournaments ---- */
export const TIERS = [
  { id: 0, name: '社區公開賽', rank: 999, rounds: 2, pts: [4, 30, 80], coin: 60, lo: 0.0, hi: 0.3, xp: 40, len: 'tb7' },
  { id: 1, name: '挑戰賽', rank: 230, rounds: 3, pts: [8, 35, 90, 220], coin: 110, lo: 0.12, hi: 0.52, xp: 60, len: 'tb10' },
  { id: 2, name: '巡迴賽 500', rank: 120, rounds: 3, pts: [10, 70, 210, 500], coin: 200, lo: 0.35, hi: 0.85, xp: 85, len: 'fast4' },
  { id: 3, name: '大師賽 1000', rank: 50, rounds: 3, pts: [20, 180, 450, 1000], coin: 340, lo: 0.6, hi: 1.25, xp: 120, len: 'fast4' },
  { id: 4, name: '大滿貫', rank: 100, rounds: 4, pts: [20, 180, 480, 1100, 2000], coin: 600, lo: 0.42, hi: 1.25, xp: 150, len: 'fast4' }
];
const SLAMS = { 3: { name: '港灣大滿貫', surf: 'hard', night: false }, 6: { name: '赤丘大滿貫', surf: 'clay', night: false }, 9: { name: '花園大滿貫', surf: 'grass', night: false }, 12: { name: '星夜大滿貫', surf: 'hard', night: true } };
const PLACES = ['白堤', '松嶺', '藍灣', '石橋', '風谷', '金穗', '霧港', '橡木', '南岬', '雪原', '楓丘', '琥珀', '月湖', '燈塔', '晨光', '綠洲'];
const SURF_NAME = { hard: '硬地', clay: '紅土', grass: '草地' };
const FILL = ['K. Marlow', 'R. Asani', 'T. Vellard', 'D. Okoro', 'M. Haldane', 'J. Sorvin', 'L. Brandt', 'E. Castell', 'S. Ivarsen', 'P. Duvall', 'A. Kemper', 'H. Moreau', 'N. Takeda', 'V. Rusk', 'C. Ibarra', 'O. Lindqvist', 'F. Quayle', 'B. Sandor', 'Y. Amari', 'G. Pell'];
const ROUND = n => n === 1 ? '決賽' : n === 2 ? '四強' : n === 3 ? '八強' : '首輪';
export const SKILLS = [
  ['power', '力量', '擊球球速 +1.1%／級'], ['serve', '發球', '發球球速、綠區變寬'], ['speed', '腳步', '跑速 +1.2%／級'],
  ['touch', '手感', '時機更寬、落點更準'], ['spirit', '鬥志', '氣勢累積更快']
];

/* ---- goals: three per match, a bonus each ---- */
const GOALS = [
  { id: 'perf', n: [3, 6, 9], t: n => `打出 ${n} 次「完美」擊球`, v: x => x.stats.perfect },
  { id: 'ace', n: [1, 2, 3], t: n => `發出 ${n} 個 ACE`, v: x => x.stats.aces },
  { id: 'net', n: [1, 2, 4], t: n => `在網前贏 ${n} 分`, v: x => x.ob.net },
  { id: 'win', n: [3, 5, 8], t: n => `打出 ${n} 個致勝球`, v: x => x.ob.win },
  { id: 'weak', n: [1, 2, 4], t: n => `抓對手弱點得 ${n} 分`, v: x => x.ob.weak, rival: true },
  { id: 'fool', n: [1, 1, 2], t: n => `騙到對手並贏 ${n} 分`, v: x => x.ob.fool, min: 1 },
  { id: 'long', n: [1, 2, 3], t: n => `贏下 ${n} 個 8 拍以上的長拍`, v: x => x.ob.long },
  { id: 'streak', n: [3, 4, 5], t: n => `連拿 ${n} 分`, v: x => x.ob.best },
  { id: 'smash', n: [1, 1, 2], t: n => `殺球得 ${n} 分`, v: x => x.ob.smash },
  { id: 'drop', n: [1, 1, 2], t: n => `小球得 ${n} 分`, v: x => x.ob.drop },
  { id: 'nodf', n: [0, 0, 0], t: () => '整場沒有雙發失誤', v: x => x.st.df === 0 ? 0 : -1 },
  { id: 'fast', n: [130, 150, 165], t: n => `發球超過 ${n} km/h`, v: x => x.stats.fastest }
];
const goalById = Object.fromEntries(GOALS.map(g => [g.id, g]));

/* ---- messages: the coach and the rivals write when something happens ---- */
const MAIL = [
  { id: 'start', from: '教練', when: () => true, text: '歡迎入行！目前世界排名 800。先打幾站社區公開賽拿積分，排名到 230 就能打挑戰賽。' },
  { id: 'kaz1', from: 'kaz', when: c => c.w + c.l >= 1, text: '嘿，你也是新人？我叫卡茲。先說好，第一個拿大滿貫的會是我。' },
  { id: 'skill', from: '教練', when: c => c.sp > 0, text: '你升級了！到「能力」把技能點加上去，不然會浪費。' },
  { id: 'weak', from: '教練', when: c => c.l >= 1, text: '輸球沒關係。每個對手都有一個弱點，「對手」頁打過就會慢慢看出來；抓到弱點得分還有額外氣勢。' },
  { id: 'read', from: '教練', when: c => c.w + c.l >= 4, text: '對手會記住你的習慣。看到「被看穿」就換方向；反過來先養一個習慣再打反邊，他會整個人跑錯。' },
  { id: 'first', from: 'pip', when: c => c.titles.length >= 1, text: '你拿冠軍了！！店裡的點心今天算我的！' },
  { id: 'r120', from: '教練', when: c => c.bestRank <= 120, text: '排名進 120 了，可以報名巡迴賽。那裡的人不會送分給你。' },
  { id: 'greta', from: 'greta', when: c => c.bestRank <= 100, text: '第一頁：正拍七成打斜線。第二頁：第二發都發中間。……你最好改一改。' },
  { id: 'slam', from: '教練', when: c => c.bestRank <= 100, text: '你有大滿貫資格了。四大賽在第 3、6、9、12 週，每站場地都不同，記得挑對手的弱點準備。' },
  { id: 'kaz2', from: 'kaz', when: c => (c.h2h.kaz || {}).w >= 1, text: '那場不算！我鞋帶鬆了。下次我會把你的招全部背起來。' },
  { id: 'top50', from: 'rico', when: c => c.bestRank <= 50, text: '前 50？哼。我摔過的拍子都比你多。……恭喜啦。' },
  { id: 'silas', from: 'silas', when: c => c.bestRank <= 25, text: '看了你幾場比賽。這是我最後一季，希望退休前能和你在決賽打一場。' },
  { id: 'slam1', from: 'vera', when: c => c.titles.some(t => t.tier === 4), text: '一座大滿貫。很好的開局。現在，中盤開始了。' },
  { id: 'top10', from: '教練', when: c => c.bestRank <= 10, text: '世界前十。我當教練二十年，第一次。' },
  { id: 'zed', from: 'zed', when: c => c.bestRank <= 5, text: '我注意到你了。來拿啊。' },
  { id: 'no1', from: '教練', when: c => c.bestRank <= 1, text: '世界第一。我沒有東西可以教你了……除了一件事：現在，所有人都想打敗你。' }
];

// ranking from points: 0 -> 800, one open title (80) -> ~260, 300 -> ~77, 1000 -> ~16, about 6600 -> 1
export const rankOf = pts => pts <= 0 ? 800 : clamp(Math.round(Math.pow(9000 / (pts + 60), 1 / 0.75)), 1, 800);
export const xpNeed = lv => 100 + 45 * (lv - 1);

export function createCareer(G) {
  const { $, store } = G;
  const fresh = () => ({ v: 1, yr: 1, wk: 1, res: [], lv: 1, xp: 0, sp: 0, sk: { power: 0, serve: 0, speed: 0, touch: 0, spirit: 0 }, w: 0, l: 0, titles: [], h2h: {}, mem: {}, scout: {}, met: [], ev: null, mail: [], read: 0, bestRank: 800, adj: 0, len: 'auto', lvl: 'std', strk: 0 });
  let C = store.get('career', null); if (!C || C.v !== 1) C = null;
  const save = () => store.set('career', C);
  let tab = 'week', sel = null, last = null;
  const pts = () => C.res.slice(-8).reduce((a, r) => a + r.p, 0);
  const rank = () => rankOf(pts());
  const coins = () => store.get('coins', 0), addCoins = n => { store.set('coins', coins() + n); store.set('coinsAll', store.get('coinsAll', 0) + n); };

  // rivals are pushed one place down when you pass them
  const rivalRank = r => { const me = rank(); return r.rank >= me ? r.rank + 1 : r.rank; };
  function filler(seed, lv) {
    const h = k => hash(seed * 7.3 + k), pick = (a, k) => a[Math.floor(h(k) * a.length)], f = h(1) < 0.5 ? 'f' : 'm', o = G.LOOK_OPTS;
    const st = pick(['base', 'net', 'big', 'all'], 2);
    return { id: 'q' + seed, name: pick(FILL, 3), en: '', rank: Math.round(clamp(640 * Math.pow(0.02, lv), 12, 760)), lv, home: pick(['hard', 'clay', 'grass'], 4), weak: pick(Object.keys(WEAK), 5), temper: h(6) * 0.7, show: h(7) * 0.4, stam: 0.4 + h(8) * 0.5, fill: true,
      look: { shirt: pick(o.shirt.slice(0, 12), 9), shorts: pick(o.shorts, 10), skin: pick(o.skin, 11), hair: pick(o.hair.slice(0, 7), 12), head: pick(['band', 'cap', 'none', 'bandana'], 13), fig: f, hs: f === 'f' ? pick(['pony', 'bun', 'long', 'buns'], 14) : pick(['short', 'buzz', 'swept', 'messy', 'curly', 'beard'], 14), bot: f === 'f' ? 'skirt' : 'shorts', top: pick(['tee', 'polo', 'tank'], 15), pat: pick(['side', 'chest', 'sash', 'chev', 'fade', 'pin', 'split'], 16), trim: pick(o.trim, 17), build: pick(['slim', 'std', 'strong'], 18), wrist: 'band' },
      s: Object.assign({}, G.STYLES[st]), bio: '巡迴賽選手。', lines: { hi: '請多指教。', win: '打得不錯。', lose: '你贏得漂亮。', up: '好！', down: '唉。', read: '我猜到了。' } };
  }
  const who = id => id === 'me' ? null : rivalById[id] || filler(+id.slice(1), (+id.slice(1) % 1000) / 800);

  // the choices of a week: always one open event, plus what the calendar and the ranking allow
  function weekEvents() {
    const s = C.yr * 100 + C.wk, out = [], slam = SLAMS[C.wk], surfs = ['hard', 'clay', 'grass'];
    const mk = (t, k) => { const h = hash(s * 3.1 + k * 17), surf = surfs[Math.floor(hash(s + k * 5.7) * 3)]; return { t, name: PLACES[Math.floor(h * PLACES.length)] + TIERS[t].name, surf, night: hash(s * 1.7 + k) < 0.5 }; };
    if (slam) out.push(Object.assign({ t: 4 }, slam));
    else if (C.wk % 3 === 2) out.push(mk(3, 1));
    out.push(mk(2, 2)); out.push(mk(1, 3)); out.push(mk(0, 4));
    return out;
  }
  function enter(e) {
    const T = TIERS[e.t], n = 1 << T.rounds, seed = C.yr * 1000 + C.wk * 37 + e.t;
    let pool = RIVALS.filter(r => r.lv >= T.lo && r.lv <= T.hi).sort((a, b) => hash(seed + a.rank) - hash(seed + b.rank));
    const want = Math.min(n - 1, T.id >= 3 ? n - 1 : Math.max(1, Math.round((n - 1) * 0.45)));
    pool = pool.slice(0, want).map(r => r.id);
    for (let i = 0; pool.length < n - 1; i++) { const lv = T.lo + (Math.min(T.hi, 1) - T.lo) * hash(seed * 1.3 + i) * 0.8; pool.push('q' + (Math.floor(hash(seed + i * 9.1) * 900 + 1) * 1000 + Math.round(clamp(lv, 0.02, 1.1) * 800))); }
    // seeding: the strongest are kept away from the first round
    pool.sort((a, b) => who(a).lv - who(b).lv);
    const draw = Array(n).fill(null); draw[0] = 'me'; draw[1] = pool.shift();
    const slot = []; for (let i = 2; i < n; i++) slot.push(i);
    if (n > 4) { draw[2] = pool.shift(); draw[3] = pool.shift(); slot.splice(0, 2); }
    const top = pool.pop(); draw[n - 1] = top; slot.pop();
    pool.sort((a, b) => hash(seed + who(a).rank * 2.2) - hash(seed + who(b).rank * 2.2));
    for (const i of slot) draw[i] = pool.shift();
    C.ev = { t: e.t, name: e.name, surf: e.surf, night: !!e.night, rd: 0, cur: draw, hist: [], out: false, champ: false };
    save();
  }
  const oppId = () => C.ev.cur[C.ev.cur.indexOf('me') ^ 1];
  function sim(a, b, surf) { const A = who(a), B = who(b), d = (A.lv + (A.home === surf ? 0.08 : 0)) - (B.lv + (B.home === surf ? 0.08 : 0)); return Math.random() < 1 / (1 + Math.exp(-d * 7)) ? a : b; }
  function nextWeek() { C.ev = null; C.wk++; if (C.wk > 12) { C.wk = 1; C.yr++; } save(); }

  function goalsFor(r) {
    const k = r.lv < 0.35 ? 0 : r.lv < 0.8 ? 1 : 2, a = GOALS.filter(g => g.id !== 'fool' || r.lv > 0.3).slice().sort(() => Math.random() - 0.5), out = [];
    for (const g of a) { if (out.length === 3) break; out.push({ id: g.id, n: g.n[k] }); }
    return out;
  }
  const mateLv = r => r.lv + ({ easy: -0.2, std: 0, hard: 0.15 }[C.lvl] || 0) + C.adj;

  function matchCfg(r, o) {
    const len = C.len === 'auto' ? o.len : C.len;
    const surf = o.surf, look = Object.assign({}, r.look);
    return { mode: 'ai', diff: 'normal', style: 'all', rival: r, lv: mateLv(r) + (r.home === surf ? 0.04 : 0), mem: C.mem[r.id], perk: Object.assign({ star: !G.cat && all() ? 1 : 0 }, C.sk), format: len, surface: surf, light: o.night ? 'night' : 'day', party: 'none', wind: G.windSeed(),
      names: [G.settings.name, r.name], looks: G.fixLooks(look), career: { kind: o.kind, goals: goalsFor(r), ev: o.kind === 'ev' ? { name: C.ev.name, rd: C.ev.rd } : null } };
  }
  function preview(cfg) { last = cfg; G.versus(cfg, info(cfg)); }
  function info(cfg) {
    const r = cfg.rival, h = C.h2h[r.id] || { w: 0, l: 0 }, sc = C.scout[r.id] || 0;
    return { me: { name: G.settings.name, rank: rank(), sub: `Lv.${C.lv}` }, op: { name: r.name, en: r.en, rank: r.fill ? r.rank : rivalRank(r), sub: r.s.name }, h2h: h, line: r.lines.hi,
      title: cfg.career.kind === 'ev' ? `${C.ev.name} · ${ROUND(TIERS[C.ev.t].rounds - C.ev.rd)}` : '友誼賽', sub: `${SURF_NAME[cfg.surface]} · ${cfg.light === 'night' ? '夜場' : '日場'} · ${G.FORMATS[cfg.format].name}${r.home === cfg.surface ? ` · ${r.name}的主場` : ''}`,
      weak: sc >= 3 ? `弱點：${WEAK[r.weak].name}\n${WEAK[r.weak].tip}` : `弱點：還沒看出來\n得分時抓到 ${sc}/3 次`, goals: cfg.career.goals.map(g => goalById[g.id].t(g.n)) };
  }

  /* ---- after a match ---- */
  function after(won, S, L) {
    const cf = S.cfg.career, r = S.cfg.rival, T = cf.kind === 'ev' ? TIERS[C.ev.t] : null, x = { stats: L.stats, ob: L.ob || G.newOb(), st: S.st[0] };
    const h = C.h2h[r.id] || (C.h2h[r.id] = { w: 0, l: 0 }); won ? (h.w++, C.w++, C.strk = Math.max(0, C.strk) + 1) : (h.l++, C.l++, C.strk = Math.min(0, C.strk) - 1);
    if (S.brain) C.mem[r.id] = S.brain.save();
    if (r.fill) { delete C.mem[r.id]; delete C.h2h[r.id]; } else { if (!C.met.includes(r.id)) C.met.push(r.id); C.scout[r.id] = (C.scout[r.id] || 0) + x.ob.weak; }
    C.adj = clamp(C.adj + (won ? 0.015 : -0.03), -0.15, 0.12);              // small automatic correction, shown on the career page
    const goals = cf.goals.map(g => { const d = goalById[g.id], v = d.v(x); return { t: d.t(g.n), ok: v >= g.n, v: g.id === 'nodf' ? null : `${Math.max(0, Math.min(v, g.n))}/${g.n}` }; });
    const done = goals.filter(g => g.ok).length, base = T ? T.xp : 25;
    const upset = won && !r.fill && rivalRank(r) < rank() * 0.6;
    let xp = Math.round(base * (won ? 1 : 0.45) + done * base * 0.2 + (upset ? base * 0.3 : 0)), coin = Math.round((T ? T.coin / T.rounds : 20) * (won ? 1 : 0.35) + done * 12);
    const r0 = rank(), out = { won, goals, lines: [], again: '繼續', xp0: C.xp, lv0: C.lv, line: won ? r.lines.lose : r.lines.win, op: r, upset };
    if (T) {
      const E = C.ev, me = 'me', nx = [], hist = [];
      for (let i = 0; i < E.cur.length; i += 2) { const a = E.cur[i], b = E.cur[i + 1], w = a === me || b === me ? (won ? me : a === me ? b : a) : sim(a, b, E.surf); nx.push(w); hist.push([a, b, w]); }
      E.hist.push(hist); E.cur = nx;
      if (!won) {
        E.out = true; let c = nx; while (c.length > 1) { const n2 = [], h2 = []; for (let i = 0; i < c.length; i += 2) { const w = sim(c[i], c[i + 1], E.surf); n2.push(w); h2.push([c[i], c[i + 1], w]); } E.hist.push(h2); c = n2; } E.win = c[0];
        const p = T.pts[E.rd]; C.res.push({ p, n: E.name, t: E.t, r: E.rd, wk: C.wk, yr: C.yr }); out.lines.push(`止步${ROUND(T.rounds - E.rd)}，積分 +${p}`); out.again = '回生涯';
      } else if (nx.length === 1) {
        E.champ = true; const p = T.pts[T.rounds]; coin += T.coin; xp += T.xp; C.res.push({ p, n: E.name, t: E.t, r: T.rounds, wk: C.wk, yr: C.yr }); C.titles.push({ n: E.name, tier: E.t, surf: E.surf, yr: C.yr }); out.lines.push(`冠軍！積分 +${p}`); out.champ = true; out.again = '領獎'; G.onTitle && G.onTitle(E.surf, E.t);
      } else { E.rd++; out.lines.push(`晉級${ROUND(T.rounds - E.rd)}！`); out.again = '下一輪'; }
      C.res = C.res.slice(-24);
    }
    C.xp += xp; while (C.xp >= xpNeed(C.lv)) { C.xp -= xpNeed(C.lv); C.lv++; C.sp += 2; }
    addCoins(coin); out.xp = xp; out.coin = coin; out.up = C.lv - out.lv0;
    const r1 = rank(); C.bestRank = Math.min(C.bestRank, r1); out.rank = [r0, r1];
    if (upset) out.lines.push('爆冷！擊敗排名高很多的對手');
    checkMail(); save(); return out;
  }
  function checkMail() { for (const m of MAIL) if (!C.mail.includes(m.id) && m.when(C)) { C.mail.push(m.id); if (C.mail.length - C.read > 2) break; } }

  /* ---- pages ---- */
  // (img/rivals.webp: 6 across, in the order of RIVALS, the coach last; made by tools/shots.js)
  const at = i => `--p:${i % 6 * 20}% ${Math.floor(i / 6) * 50}%`, coach = () => G.cat ? '<em class="av coach"></em>' : `<em class="av ph" style="--c1:#8fae0c;${at(RIVALS.length)}"></em>`;
  const face = r => r && !G.cat && RIVALS.includes(r) ? `<em class="av ph" style="--c1:${r.look.shirt};${at(RIVALS.indexOf(r))}"></em>` : r ? `<em class="av" style="--c1:${r.look.shirt};--c2:${r.look.trim || '#fff'};--c3:${r.look.skin};--c4:${r.look.hair}"></em>` : `<em class="av me"></em>`;
  const surfTag = s => `<u class="sf ${s}">${SURF_NAME[s]}</u>`;
  function head() {
    const need = xpNeed(C.lv), p = pts(), rk = rank();
    $('#cHead').innerHTML = `<div class="crk"><small>世界排名</small><b>${rk}</b></div><div class="cid"><b>${esc(G.settings.name)}</b><small>第 ${C.yr} 季 · 第 ${C.wk}<u>/12</u> 週 · ${C.w} 勝 ${C.l} 負</small><span class="xpb"><i style="width:${Math.round(C.xp / need * 100)}%"></i></span><small>Lv.${C.lv}　${C.xp}/${need} XP</small></div><div class="cst"><span>積分<b>${p}</b></span><span>金幣<b>${coins()}</b></span><span>冠軍<b>${C.titles.length}</b></span></div>`;
    $('#cTabs').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); const n = b.dataset.t === 'mail' ? C.mail.length - C.read : b.dataset.t === 'skill' ? C.sp : 0; b.classList.toggle('dot', n > 0); });
  }
  function render() {
    if (!C) { C = fresh(); checkMail(); save(); }
    head(); const B = $('#cBody'); B.scrollTop = 0;
    if (tab === 'week') B.innerHTML = C.ev ? evHtml() : weekHtml();
    else if (tab === 'skill') B.innerHTML = skillHtml();
    else if (tab === 'riv') B.innerHTML = rivHtml();
    else if (tab === 'mail') { B.innerHTML = mailHtml(); C.read = C.mail.length; save(); $('#cTabs [data-t=mail]').classList.remove('dot'); }
    else B.innerHTML = trophyHtml();
    G.stageLook(tab === 'riv' && sel ? rivalById[sel] : null);
  }
  function weekHtml() {
    const rk = rank();
    return `<p class="ctip">選一站參加。積分取最近 8 站。</p>` + weekEvents().map((e, i) => { const T = TIERS[e.t], ok = rk <= T.rank; return `<button class="cev t${e.t} g-${e.surf}${ok ? '' : ' lock'}" data-ev="${i}"><b>${e.name}</b><small>${surfTag(e.surf)} ${e.night ? '夜場' : '日場'} · ${T.rounds} 輪 · 冠軍 ${T.pts[T.rounds]} 分・${T.coin * 2} 金幣</small><i>${ok ? '參賽' : `需前 ${T.rank} 名`}</i></button>`; }).join('')
      + `<button class="cev rest" data-a="rest"><b>休息一週</b><small>直接到下一週，積分不變</small><i>跳過</i></button>`;
  }
  function evHtml() {
    const E = C.ev, T = TIERS[E.t], nm = id => id === 'me' ? `<b class="me">${esc(G.settings.name)}</b>` : `<b>${who(id).name}</b><small>${who(id).fill ? who(id).rank : rivalRank(who(id))}</small>`;
    const act = E.champ ? `<p class="ctip big">你是冠軍！</p><button class="btn pri" data-a="next">進入下一週</button>` : E.out ? `<p class="ctip">本屆冠軍：${E.win === 'me' ? '你' : who(E.win).name}</p><button class="btn pri" data-a="next">進入下一週</button>` : `<button class="btn pri" data-a="play">${ROUND(T.rounds - E.rd)}：對 ${who(oppId()).name}</button>`;
    let h = `<div class="evh"><b>${E.name}</b> ${surfTag(E.surf)}</div>${act}<div class="brk" style="--r:${T.rounds}">`;
    for (let k = 0; k < T.rounds; k++) {
      const rows = E.hist[k] || (k === E.hist.length && !E.out ? E.cur.reduce((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), []) : null), n = 1 << (T.rounds - k - 1);
      h += `<div class="bc"><label>${ROUND(T.rounds - k)}</label>`;
      for (let i = 0; i < n; i++) { const m = rows && rows[i]; h += `<div class="bm${m && (m[0] === 'me' || m[1] === 'me') ? ' mine' : ''}">${[0, 1].map(j => `<p class="${m && m[2] ? (m[2] === m[j] ? 'w' : 'x') : ''}">${m && m[j] ? nm(m[j]) : '—'}</p>`).join('')}</div>`; }
      h += '</div>';
    }
    h += '</div>';
    return h;
  }
  // the skills are the stars of your own sign: ten stars, two for each skill, five steps to light one; the lines shine between stars that are lit
  let pick = null, fresh1 = -1; const TOP = 10, all = () => SKILLS.every(([k]) => C.sk[k] >= TOP), stepOf = (t, j) => clamp(C.sk[SKILLS[t.sk[j]][0]] - (j >= 5 ? 5 : 0), 0, 5);
  const STAR = 60, FULL = 1000;
  function starHtml() {
    const W = 474, H = 178, t = tree(G.sign(), W - 50, H - 40), X = q => (W / 2 + q[0]).toFixed(1), Y = q => (H / 2 + q[1]).toFixed(1), lit = k => stepOf(t, t.near[k]) / 5;
    if (!pick || C.sk[pick] >= TOP && C.sp > 0) pick = (SKILLS.find(([k]) => C.sk[k] < TOP) || SKILLS[0])[0];
    const [k0, , d0] = SKILLS.find(q => q[0] === pick), on = C.sk[k0], T = TRAITS[G.sign()], go = t.big.map((k, j) => ({ k, j, n: SKILLS[t.sk[j]], v: stepOf(t, j) }));
    return `<div class="stm${all() ? ' all' : ''}"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${t.l.map(([a, b]) => `<path d="M${X(t.p[a])} ${Y(t.p[a])}L${X(t.p[b])} ${Y(t.p[b])}" style="stroke-opacity:${(0.2 + 0.7 * Math.min(lit(a), lit(b))).toFixed(2)}"/>`).join('')}${t.p.map((q, k) => k >= t.real || t.big.includes(k) ? '' : `<circle cx="${X(q)}" cy="${Y(q)}" r="1.8" fill="#fff" fill-opacity="${(0.35 + 0.65 * lit(k)).toFixed(2)}"/>`).join('')}${go.map(o => { const q = t.p[o.k], v = o.v / 5; return `<circle cx="${X(q)}" cy="${Y(q)}" r="${(9 + 17 * v).toFixed(1)}" fill="url(#stGlow)" fill-opacity="${(0.3 + 0.7 * v).toFixed(2)}"/><circle cx="${X(q)}" cy="${Y(q)}" r="${(2.8 + 2.4 * v).toFixed(1)}" fill="#fff" fill-opacity="${(0.55 + 0.45 * v).toFixed(2)}"/>${o.v && o.v < 5 ? `<circle class="rg" cx="${X(q)}" cy="${Y(q)}" r="11" pathLength="5" stroke-dasharray="${o.v} 5" transform="rotate(-90 ${X(q)} ${Y(q)})"/>` : ''}`; }).join('')}</svg>`
      + go.map(o => { const q = t.p[o.k], sel = o.n[0] === pick; return `<button class="${sel ? 'on' : ''}${sel && (on < 5 ? o.j < 5 : o.j >= 5) ? ' now' : ''}${fresh1 === o.j ? ' new' : ''}" data-st="${o.n[0]}" aria-label="${o.n[1]}" style="left:${(X(q) / W * 100).toFixed(2)}%;top:${(Y(q) / H * 100).toFixed(2)}%"></button>`; }).join('')
      + `</div><div class="sts">${SKILLS.map(([k, n]) => `<button data-st="${k}" class="${k === pick ? 'on' : ''}">${n}<i>${C.sk[k]}</i></button>`).join('')}</div><div class="stp"><small>${d0}<br>剩 ${C.sp} 點</small><button class="btn pri" data-sk="${k0}" ${C.sp > 0 && on < TOP ? '' : 'disabled'}>點亮</button></div>`
      + `<p class="ctip">${all() ? `星圖完成。你的特長「${T.n}」在生涯裡加倍。` : `贏球升級，每級 +2 點。點亮一顆星 +${STAR} 金幣；整幅完成 +${FULL}，特長「${T.n}」加倍。`}只在生涯有效。</p>`;
  }
  // one step on: a star that is full shines, and there is something for it
  function light(k) {
    C.sp--; C.sk[k]++; fresh1 = -1; if (G.cat || C.sk[k] % 5) return; fresh1 = SKILLS.findIndex(q => q[0] === k) + (C.sk[k] > 5 ? 5 : 0); addCoins(STAR); G.star(false); if (all() && !C.full) { C.full = 1; addCoins(FULL); G.star(true); }
  }
  function skillHtml() {
    return (G.cat ? `<p class="ctip">技能點：<b>${C.sp}</b>　每升一級 +2 點。能力只在生涯有效，連線與快速比賽不受影響。</p>` + SKILLS.map(([k, n, d]) => `<div class="csk"><b>${n}</b><small>${d}</small><span>${Array.from({ length: 10 }, (_, i) => `<i class="${i < C.sk[k] ? 'on' : ''}"></i>`).join('')}</span><button data-sk="${k}" ${C.sp > 0 && C.sk[k] < 10 ? '' : 'disabled'}>＋</button></div>`).join('') : starHtml())
      + `<label class="f">對手強度（另依最近勝負微調 ${C.adj >= 0 ? '+' : ''}${Math.round(C.adj * 100)}%）</label><div class="seg" data-c="lvl">${[['easy', '輕鬆'], ['std', '標準'], ['hard', '挑戰']].map(([v, t]) => `<button data-v="${v}" class="${C.lvl === v ? 'on' : ''}">${t}</button>`).join('')}</div>`
      + `<label class="f">每場長度</label><div class="seg" data-c="len">${[['auto', '依賽事'], ['tb7', '搶七'], ['tb10', '搶十'], ['fast4', '短盤'], ['one', '一盤']].map(([v, t]) => `<button data-v="${v}" class="${C.len === v ? 'on' : ''}">${t}</button>`).join('')}</div>`
      + `<button class="btn" data-a="reset">重新開始生涯</button>`;
  }
  function rivHtml() {
    const L = RIVALS.slice().sort((a, b) => a.rank - b.rank), r = sel && rivalById[sel];
    let h = '';
    if (r) {
      const o = C.h2h[r.id] || { w: 0, l: 0 }, sc = C.scout[r.id] || 0, bars = [['發球', 0.45 + r.lv * 0.4 + r.s.serveAdd * 2], ['進攻', r.s.agg], ['穩定', 0.5 + r.lv * 0.3 + r.s.cons * 3], ['跑動', 0.35 + r.lv * 0.45 + ((r.d || {}).speed || 0) * 0.4], ['體力', r.stam], ['脾氣', r.temper]];
      h += `<div class="rcard"><div class="rh"><b>${r.name}</b><small>${r.en} · 世界第 ${rivalRank(r)} · ${r.s.name} · 主場 ${surfTag(r.home)}</small></div><p>${r.bio}</p><div class="rbars">${bars.map(([n, v]) => `<span>${n}<i><u style="width:${Math.round(clamp(v, 0.05, 1) * 100)}%"></u></i></span>`).join('')}</div><p class="wk">${sc >= 3 ? `弱點：<b>${WEAK[r.weak].name}</b> — ${WEAK[r.weak].tip}` : `弱點：未知（抓到 ${sc}/3 次就會揭曉）`}</p><p>對戰：${o.w} 勝 ${o.l} 負</p>${C.met.includes(r.id) ? `<button class="btn pri" data-a="friend">約一場友誼賽</button>` : '<p class="ctip">在比賽中遇過，才能約友誼賽。</p>'}</div>`;
    }
    if (!G.cat) return h + `<div class="rgrid">${L.map(x => { const o = C.h2h[x.id], k = rivalRank(x), m = C.met.includes(x.id); return `<button class="riv${sel === x.id ? ' on' : ''}${m ? '' : ' new'}" data-r="${x.id}" data-k="${k < 4 ? k : ''}" style="--c1:${x.look.shirt}">${face(x)}<strong>${k}</strong><b>${x.name}</b><small>${x.s.name}</small><i>${o ? `${o.w}-${o.l}` : m ? '' : '未遇過'}</i></button>`; }).join('')}</div>`;
    return h + L.map(x => { const o = C.h2h[x.id]; return `<button class="riv${sel === x.id ? ' on' : ''}" data-r="${x.id}">${face(x)}<b>${x.name}</b><small>第 ${rivalRank(x)} · ${x.s.name}</small><i>${o ? `${o.w}-${o.l}` : C.met.includes(x.id) ? '' : '未遇過'}</i></button>`; }).join('');
  }
  function mailHtml() { return C.mail.slice().reverse().map(id => MAIL.find(m => m.id === id)).filter(Boolean).map((m, i) => { const r = rivalById[m.from]; return `<div class="cml${i < C.mail.length - C.read ? ' new' : ''}">${r ? face(r) : coach()}<div><b>${r ? r.name : m.from}</b><p>${m.text}</p></div></div>`; }).join(''); }
  function trophyHtml() {
    const by = TIERS.map(T => [T, C.titles.filter(t => t.tier === T.id).length]).reverse();
    return `<div class="tro">${by.map(([T, n]) => `<div class="tc t${T.id}${n ? '' : ' no'}"><i></i><b>${n}</b><small>${T.name}</small></div>`).join('')}</div><p class="ctip">最佳排名 ${C.bestRank}　目前 ${C.strk > 0 ? `${C.strk} 連勝` : C.strk < 0 ? `${-C.strk} 連敗` : '—'}</p>`
      + `<label class="f">最近戰績</label>` + (C.res.length ? C.res.slice().reverse().slice(0, 12).map(r => `<div class="rs"><b>${r.n}</b><small>第 ${r.yr} 季第 ${r.wk} 週</small><i>${r.r === TIERS[r.t].rounds ? '冠軍' : ROUND(TIERS[r.t].rounds - r.r)} +${r.p}</i></div>`).join('') : '<p class="ctip">還沒打過比賽。</p>');
  }
  $('#cTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; render(); } });
  $('#cBody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; G.click && G.click();
    if (d.ev != null) { const E = weekEvents()[+d.ev]; if (rank() > TIERS[E.t].rank) return; enter(E); render(); }
    else if (d.st) { pick = d.st; fresh1 = -1; const y = $('#cBody').scrollTop; render(); $('#cBody').scrollTop = y; }
    else if (d.sk) { if (C.sp > 0 && C.sk[d.sk] < 10) { light(d.sk); save(); const y = $('#cBody').scrollTop; render(); $('#cBody').scrollTop = y; } }
    else if (d.r) { sel = sel === d.r ? null : d.r; render(); }
    else if (d.v && b.parentNode.dataset.c) { C[b.parentNode.dataset.c] = d.v; save(); const y = $('#cBody').scrollTop; render(); $('#cBody').scrollTop = y; }
    else if (d.a === 'next') { nextWeek(); checkMail(); save(); render(); }
    else if (d.a === 'rest') { nextWeek(); render(); }
    else if (d.a === 'play') play();
    else if (d.a === 'friend') { const r = rivalById[sel]; preview(matchCfg(r, { kind: 'fr', surf: r.home, night: Math.random() < 0.5, len: 'tb10' })); }
    else if (d.a === 'reset') { G.ask('刪除目前的生涯進度，從頭開始？金幣與收藏會保留。', '刪除', () => { C = fresh(); checkMail(); save(); tab = 'week'; render(); }); }
  });
  function play() { if (!C.ev || C.ev.out || C.ev.champ) { G.show('scCareer'); return; } const T = TIERS[C.ev.t]; preview(matchCfg(who(oppId()), { kind: 'ev', surf: C.ev.surf, night: C.ev.night, len: C.ev.rd === T.rounds - 1 && T.id >= 3 ? 'one' : T.len })); }
  return {
    open(t) { if (t) tab = t; render(); }, play, after,
    menu() { const e = C && (C.ev || weekEvents().find(e => rank() <= TIERS[e.t].rank)); return C ? { next: e ? `本週 ${e.name}・${SURF_NAME[e.surf]}` : '', rank: rank(), week: `第 ${C.yr} 季・第 ${C.wk} 週`, line: C.ev && !C.ev.out && !C.ev.champ ? G.cat ? `${C.ev.name}進行中` : `下一場　對 ${who(oppId()).name}` : '打到世界第一' } : { next: '從社區公開賽開始', rank: 800, week: '第 1 季・第 1 週', line: '打到世界第一' }; },
    tile() { return C ? `世界第 ${rank()} · 第 ${C.yr} 季第 ${C.wk} 週${C.ev && !C.ev.out && !C.ev.champ ? ` · ${C.ev.name}進行中` : ''}` : '從世界第 800 名開始，打到世界第一'; },
    get data() { return C; }, coins, addCoins, train(xp) { if (!C) return 0; C.xp += xp; let u = 0; while (C.xp >= xpNeed(C.lv)) { C.xp -= xpNeed(C.lv); C.lv++; C.sp += 2; u++; } save(); return u; }, startLast() { return last; }, set(c) { C = c; save(); }
  };
}
