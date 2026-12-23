// Collection: rackets, shoes, ball trails, shirt prints, titles and achievements. Looks only - nothing here changes how a
// match plays. Bought with coins (earned by playing) or unlocked by doing something; no real money anywhere.

// frame / second colour / strings / grip; m = metal look
export const RACKETS = {
  std:   { name: '標準', how: 0, sub: '配合球衣顏色' },
  black: { name: '夜影', cost: 200, frame: '#15181d', frame2: '#2c333d', str: '#5b6470', grip: '#15181d' },
  volt:  { p: 7, name: '電光', cost: 300, frame: '#d7f23c', frame2: '#15181d', str: '#f7ffd0', grip: '#15181d' },
  coral: { p: 8, name: '珊瑚', cost: 300, frame: '#ff6f61', frame2: '#fff1e6', str: '#ffd6cf', grip: '#fff1e6' },
  ice:   { p: 1, name: '冰晶', cost: 450, frame: '#a8e6ff', frame2: '#ffffff', str: '#d8f4ff', grip: '#e8f8ff', m: 0.4 },
  wood:  { p: 2, name: '古董木拍', cost: 500, frame: '#a8713c', frame2: '#6d431f', str: '#f3e6c8', grip: '#4a2c17' },
  neon:  { p: 3, name: '霓虹', cost: 650, frame: '#ff2fa0', frame2: '#21e6ff', str: '#21e6ff', grip: '#1a1030', glow: 0.6 },
  lava:  { p: 4, name: '熔岩', cost: 800, frame: '#2a0d08', frame2: '#ff5a1f', str: '#ff8a2a', grip: '#2a0d08', glow: 0.7 },
  galaxy:{ p: 5, name: '銀河', cost: 1000, frame: '#3a2a8a', frame2: '#b56bff', str: '#c8b8ff', grip: '#1a1240', m: 0.6, glow: 0.25 },
  gold:  { p: 6, name: '黃金', ach: 'slam', frame: '#e7b93a', frame2: '#fff0b8', str: '#fff4cf', grip: '#ffffff', m: 0.9 }
};
export const SHOES = {
  std:  { name: '標準白', how: 0 },
  black:{ name: '黑武士', cost: 150, a: '#1b1d22', c: '#ffffff' }, red: { name: '烈焰紅', cost: 150, a: '#e0382e', c: '#ffffff' },
  blue: { name: '海軍藍', cost: 150, a: '#24459c', c: '#35c8f0' }, volt: { name: '螢光', cost: 250, a: '#d7f23c', c: '#1b1d22' },
  pink: { name: '泡泡糖', cost: 250, a: '#ff8ac2', c: '#21e6ff' }, sun: { name: '落日', cost: 300, a: '#ff8a3a', c: '#7a4fe0' },
  gold: { name: '黃金', ach: 'title5', a: '#e7b93a', c: '#fff4cf' }
};
// ball trail: streak colour + particles (g = gravity, up = drift, n = per second)
export const TRAILS = {
  std:   { name: '標準', how: 0 },
  frost: { name: '冰霜', cost: 250, col: '#8fdcff', p: ['#dff6ff', '#8fdcff'], n: 60, g: -1.5, sp: 0.5 },
  fire:  { name: '火焰', cost: 400, col: '#ff7a1f', p: ['#ffd23a', '#ff7a1f', '#ff3a1a'], n: 110, g: 2.5, sp: 0.6 },
  sakura:{ name: '櫻花', cost: 400, col: '#ff9ccb', p: ['#ffc4de', '#ff8ac2'], n: 45, g: -1.0, sp: 0.9, life: 0.9 },
  volt:  { name: '電流', cost: 550, col: '#3ff0ff', p: ['#ffffff', '#3ff0ff'], n: 90, g: 0, sp: 2.4, life: 0.18 },
  toxic: { name: '毒霧', cost: 550, col: '#7dff3a', p: ['#7dff3a', '#2fbf4a'], n: 70, g: 0.8, sp: 0.7, life: 0.7 },
  rainbow:{ name: '彩虹', cost: 900, col: 'rainbow', p: ['rainbow'], n: 90, g: -0.5, sp: 0.5 },
  star:  { name: '星塵', ach: 'rank1', col: '#ffe38a', p: ['#fff6d0', '#ffd257', '#b56bff'], n: 100, g: -0.6, sp: 0.8, life: 0.9 }
};
for (const k in TRAILS) TRAILS[k].id = k;
export const PRINTS = { wave: { name: '海浪', cost: 200 }, check: { name: '棋盤', cost: 200 }, tiger: { name: '虎紋', cost: 350 }, flame: { name: '烈火', cost: 350 }, circuit: { name: '電路', cost: 500 }, crown: { name: '王冠', ach: 'title1' } };
export const TITLES = { none: { name: '無', how: 0 } };

// achievements: n = how many are needed, v = counter; done -> coins, some also unlock an item or a title
export const ACHS = [
  ['win1', '初勝', '贏下第一場比賽', 'win', 1, 50], ['win10', '常勝軍', '累積 10 勝', 'win', 10, 100, '常勝軍'], ['win50', '百戰老將', '累積 50 勝', 'win', 50, 300, '百戰老將'],
  ['ace20', '發球機', '累積 20 個 ACE', 'ace', 20, 120, '發球機'], ['ace5', '接不到', '一場 5 個 ACE', 'aceM', 5, 120], ['love', '零封', '一盤不失局贏球', 'love', 1, 80],
  ['streak5', '人球合一', '連續 5 次完美擊球', 'perf', 5, 80], ['perf200', '甜蜜點', '累積 200 次完美', 'perfT', 200, 200, '甜蜜點'],
  ['rally20', '馬拉松', '贏下 20 拍以上的一分', 'rally', 20, 120, '馬拉松'], ['trick', '花式玩家', '用胯下球或跳殺得 5 分', 'trick', 5, 100, '花式玩家'],
  ['net30', '網前獵人', '網前得 30 分', 'net', 30, 120, '網前獵人'], ['fool10', '心理戰', '騙到對手並得 10 分', 'fool', 10, 120, '心理戰'], ['sup20', '重砲', '超級重擊致勝 20 次', 'sup', 20, 120, '重砲手'],
  ['online1', '真人對決', '完成一場連線對戰', 'onl', 1, 80], ['online10', '老對手', '連線贏 10 場', 'onlW', 10, 250, '老對手'],
  ['gt3', '雙打銅盃', '雙打闖關過第 3 關', 'gt', 3, 100], ['gt6', '雙打銀盃', '雙打闖關過第 6 關', 'gt', 6, 250, '最佳拍檔'], ['gt8', '雙打金盃', '雙打闖關全部過關', 'gt', 8, 600, '雙打之王'],
  ['star12', '勤練', '練習拿到 12 顆星', 'stars', 12, 150], ['star24', '滿分學員', '練習拿到 24 顆星', 'stars', 24, 400, '滿分學員'],
  ['scout8', '情報員', '看穿 8 位對手的弱點', 'scout', 8, 200, '情報員'], ['title1', '第一座冠軍', '生涯拿下任一冠軍', 'titles', 1, 100], ['title5', '獎盃收藏家', '生涯 5 座冠軍', 'titles', 5, 250, '收藏家'],
  ['slam', '大滿貫', '贏得一座大滿貫', 'slams', 1, 500, '大滿貫得主'], ['slam4', '全滿貫', '三種場地的大滿貫都贏過', 'slamS', 3, 1000, '全滿貫'],
  ['top100', '百大', '世界排名進前 100', 'top', 100, 100], ['top10', '世界前十', '世界排名進前 10', 'top', 10, 300, '世界前十'], ['rank1', '世界第一', '登上世界第一', 'top', 1, 1000, '世界第一']
].map(([id, name, d, v, n, coin, title]) => ({ id, name, d, v, n, coin, title }));
for (const a of ACHS) if (a.title) TITLES[a.id] = { name: a.title, ach: a.id };
const SETS = { rk: RACKETS, sho: SHOES, fx: TRAILS, pat: PRINTS, ttl: TITLES };
export const gearKeys = SETS;

export function createGear(G) {
  const { $, store } = G;
  let own = store.get('own', {}), got = store.get('ach', {}), cnt = store.get('cnt', {}), tab = 'rk', trying = null, just = '';
  const has = (k, id) => { const it = SETS[k][id]; return !!it && (it.how === 0 || !!own[k + ':' + id] || (it.ach && !!got[it.ach])); };
  const add = (k, n) => { cnt[k] = (cnt[k] || 0) + n; }, top = (k, n) => { cnt[k] = Math.max(cnt[k] || 0, n); };
  // values that come from other places are looked up, the rest are counted here
  function value(v) {
    const C = G.career().data, dr = store.get('drills', {});
    if (v === 'gt') return store.get('gtRec', {}).best || 0;
    if (v === 'stars') return Object.entries(dr).reduce((a, [k, x]) => a + (k === 'lesson' ? 0 : x.s), 0);
    if (!C && ['scout', 'titles', 'slams', 'slamS', 'top'].includes(v)) return v === 'top' ? 999 : 0;
    if (v === 'scout') return Object.values(C.scout).filter(x => x >= 3).length;
    if (v === 'titles') return C.titles.length; if (v === 'slams') return C.titles.filter(t => t.tier === 4).length; if (v === 'slamS') return new Set(C.titles.filter(t => t.tier === 4).map(t => t.surf)).size;
    if (v === 'top') return C.bestRank; return cnt[v] || 0;
  }
  const done = a => a.v === 'top' ? value('top') <= a.n : value(a.v) >= a.n;
  // hand out what has just been earned; returns the new ones
  function check() {
    const out = []; for (const a of ACHS) if (!got[a.id] && done(a)) { got[a.id] = 1; G.addCoins(a.coin); out.push(a); }
    if (out.length) { store.set('ach', got); out.forEach((a, i) => setTimeout(() => toast(`成就：${a.name}`, `+${a.coin} 金幣${a.title ? `　稱號「${a.title}」` : ''}${Object.values(SETS).some(s => s !== TITLES && Object.values(s).some(x => x.ach === a.id)) ? '　解鎖新裝備' : ''}`), 600 + i * 2600)); }
    return out;
  }
  let tT = 0;
  function toast(a, b) { if (G.busy()) { setTimeout(() => toast(a, b), 900); return; } const el = $('#toast'); el.innerHTML = '<b></b><small></small>'; el.firstChild.textContent = a; el.lastChild.textContent = b; el.classList.add('on'); G.chime(5); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('on'), 2400); }
  // after any finished match (doubles and party modes count too)
  function match(S, L, won) {
    const st = S.st[S.local], o = L.ob || {}, sets = S.score.sets, me = S.local, online = S.cfg.mode !== 'ai';
    if (won) add('win', 1); add('ace', st.ace); top('aceM', st.ace); add('perfT', L.stats ? L.stats.perfect : 0); top('perf', L.pBest || 0); top('rally', L.rBest || 0);
    if (won && !S.fmt.quick && sets.every(x => x[1 - me] === 0)) add('love', 1);
    for (const k of ['trick', 'net', 'fool', 'sup']) add(k, o[k] || 0); if (online) { add('onl', 1); if (won) add('onlW', 1); }
    store.set('cnt', cnt); let c = 0; if (!S.cfg.career) { c = Math.round((online ? 25 : 12) * (S.fmt.quick ? 0.7 : 1)) + (won ? (online ? 25 : 15) : 0); G.addCoins(c); }
    check(); return c;
  }
  const NAMES = { rk: '球拍', sho: '球鞋', fx: '球軌', pat: '圖案', ttl: '稱號', ach: '成就' };
  // a picture of the thing itself (img/gear.webp, made by tools/shots.js: 6 across, in the order of the lists above); the cats keep the small drawings
  const AT = {}; { let n = 0; for (const k of ['rk', 'sho', 'fx', 'pat']) for (const id in SETS[k]) AT[k + ':' + id] = n++; }
  const rare = it => it.ach || it.cost >= 800 ? 3 : it.cost >= 450 ? 2 : it.cost >= 250 ? 1 : 0;
  const dotOf = (k, id, it) => !G.cat && k + ':' + id in AT ? `<i class="shot" style="background-position:${AT[k + ':' + id] % 6 * 20}% ${Math.floor(AT[k + ':' + id] / 6) * 20}%"></i>` : k === 'rk' ? `<em class="gd rk" style="--a:${it.frame || '#cfd6dd'};--b:${it.str || '#fff'};--c:${it.frame2 || '#8a94a0'}"></em>` : k === 'sho' ? `<em class="gd sh" style="--a:${it.a || '#f6f6f6'};--c:${it.c || '#d63f37'}"></em>` : k === 'fx' ? `<em class="gd fx" style="--a:${it.col === 'rainbow' ? '#ff5fb0' : it.col || '#d8ef3a'};--b:${it.col === 'rainbow' ? '#3ff0ff' : (it.p || ['#fff'])[0]}"></em>` : k === 'pat' ? `<em class="gd pt" style="background-image:url(${G.printIcon(id)})"></em>` : '';
  function render() {
    $('#gCoin').textContent = G.coins(); $('#gTabs').querySelectorAll('button[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    const B = $('#gBody'); B.className = tab === 'ach' || tab === 'ttl' ? 'gl' : 'gg';
    if (tab === 'ach') {
      B.innerHTML = ACHS.map(a => { const v = value(a.v), k = got[a.id] ? 1 : a.v === 'top' ? Math.min(0.97, a.n / Math.max(1, v)) : Math.min(1, v / a.n); return `<div class="ga${got[a.id] ? ' ok' : ''}"><b>${a.name}</b><small>${a.d}</small><span><i style="width:${Math.round(k * 100)}%"></i></span><u>${got[a.id] ? '完成' : a.v === 'top' ? `目前 ${v > 800 ? '—' : v}` : `${Math.min(v, a.n)}/${a.n}`}・${a.coin}</u></div>`; }).join('');
    } else {
      const s = SETS[tab], cur = G.look()[tab] || (tab === 'ttl' ? 'none' : 'std');
      B.innerHTML = Object.entries(s).map(([id, it]) => { const h = has(tab, id), on = cur === id, t = trying && trying.k === tab && trying.id === id; return `<button class="gi${on ? ' on' : ''}${t ? ' try' : ''}${h ? '' : ' lk'}${just === tab + ':' + id ? ' got' : ''}" data-r="${rare(it)}" data-i="${id}">${dotOf(tab, id, it)}<b>${it.name}</b><small>${on ? '使用中' : h ? '已擁有' : it.ach ? `成就「${ACHS.find(a => a.id === it.ach).name}」` : `${it.cost} 金幣`}</small></button>`; }).join('');
    }
    const it = trying && SETS[trying.k][trying.id]; $('#gBuy').style.display = it && it.cost ? 'block' : 'none';
    if (it && it.cost) { const ok = G.coins() >= it.cost; $('#gBuy').textContent = ok ? `購買「${it.name}」　${it.cost} 金幣` : `還差 ${it.cost - G.coins()} 金幣（「${it.name}」${it.cost}）`; $('#gBuy').disabled = !ok; }
    G.preview(trying ? { [trying.k]: trying.id } : null, tab);
  }
  $('#gTabs').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { tab = b.dataset.t; trying = null; render(); $('#gBody').scrollTop = 0; } });
  $('#gBody').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.i, y = $('#gBody').scrollTop; if (has(tab, id)) { trying = null; G.wear(tab, id); } else trying = { k: tab, id }; render(); const B = $('#gBody'), t = B.querySelector('.try'); B.scrollTop = y; if (t) { const d = t.getBoundingClientRect().bottom - B.getBoundingClientRect().bottom; if (d > 0) B.scrollTop = y + d; } });      // (what is being tried on stays above the bar that sells it)
  $('#gBuy').addEventListener('click', () => { if (!trying) return; const it = SETS[trying.k][trying.id]; if (!it.cost || G.coins() < it.cost) return; G.addCoins(-it.cost, true); own[just = trying.k + ':' + trying.id] = 1; store.set('own', own); G.wear(trying.k, trying.id); trying = null; G.chime(8); render(); just = ''; });
  return { open() { trying = null; check(); render(); }, match, check, has, toast, title: l => (TITLES[(l || G.look()).ttl] && (l || G.look()).ttl !== 'none' ? TITLES[(l || G.look()).ttl].name : ''), get tab() { return tab; } };
}
