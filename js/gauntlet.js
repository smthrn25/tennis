// Doubles gauntlet: two people on two phones against eight ever stronger pairs of named players.
// Three hearts; a lost match costs one and the stage is played again. A cup after stages 3, 6 and 8 fills the hearts up
// and is a checkpoint. Both phones keep the run, so either of them can open the next room.
import { rivalById, WEAK } from './rivals.js?v=112';

export const STAGES = [
  { who: ['pip', 'bo'], name: '點心特攻隊', lv: 0.0, surface: 'hard', format: 'tb7' },
  { who: ['rico', 'mei'], name: '快火慢燉', lv: 0.16, surface: 'clay', format: 'tb7' },
  { who: ['ines', 'otto'], name: '上旋與大砲', lv: 0.32, surface: 'hard', format: 'tb7', cup: 'bronze' },
  { who: ['suki', 'dario'], name: '網前馬戲團', lv: 0.46, surface: 'grass', format: 'tb10' },
  { who: ['greta', 'kaz'], name: '冰與電', lv: 0.62, surface: 'hard', format: 'tb10' },
  { who: ['nadia', 'silas'], name: '紅土與草地', lv: 0.78, surface: 'clay', format: 'tb10', cup: 'silver' },
  { who: ['juno', 'leon'], name: '重砲與鐵人', lv: 0.95, surface: 'grass', format: 'tb10' },
  { who: ['vera', 'zed'], name: '王座', lv: 1.1, surface: 'hard', format: 'fast4', cup: 'gold' }
];
export const CUPS = { bronze: '銅盃', silver: '銀盃', gold: '金盃' };
const HEARTS = 3, checkpoint = st => (st >= 6 ? 6 : st >= 3 ? 3 : 0), clampSt = n => Math.max(0, Math.min(STAGES.length - 1, n | 0));
export const pairOf = st => STAGES[clampSt(st)].who.map(id => rivalById[id]);
export const pairName = st => pairOf(st).map(r => r.name).join('＆');

export function createGauntlet({ store }) {
  const run = who => { const r = store.get('gtRun', {})[who]; return r ? { st: clampSt(r.st), lives: Math.max(1, Math.min(HEARTS, r.lives | 0)) } : { st: 0, lives: HEARTS }; };
  const save = (who, r) => { const a = store.get('gtRun', {}); a[who] = r; store.set('gtRun', a); };
  const rec = () => Object.assign({ best: 0, clears: 0, by: {} }, store.get('gtRec', {}));
  // after a match: what happens to the run, and the words for the result page
  function after(who, won, g) {
    const st = clampSt(g.st), S0 = STAGES[st], R = rec(), o = { st, won, cup: null, over: false, all: false }; let n;
    if (won) {
      o.cup = S0.cup || null; o.all = st === STAGES.length - 1; o.isNew = st + 1 > R.best; R.best = Math.max(R.best, st + 1); R.by[who] = Math.max(R.by[who] || 0, st + 1); if (o.all) R.clears++;
      store.set('gtRec', R); n = o.all ? { st: 0, lives: HEARTS } : { st: st + 1, lives: S0.cup ? HEARTS : g.lives };
    } else if (g.lives > 1) n = { st, lives: g.lives - 1 };
    else { o.over = true; n = { st: checkpoint(st), lives: HEARTS }; }
    save(who, n); o.next = n;
    o.title = o.all ? '全部過關！' : won ? `第 ${st + 1} 關過關！` : o.over ? '闖關結束' : `第 ${st + 1} 關沒過`;
    o.line = o.cup ? `拿到雙打${CUPS[o.cup]}${o.all ? '' : '，愛心補滿'}` : won ? '' : o.over ? (n.st ? `從第 ${n.st + 1} 關再出發` : '從第 1 關再出發') : `還有 ${n.lives} 顆心，再打一次`;
    o.again = o.all ? '從頭再闖一次' : won ? `下一關：${STAGES[n.st].name}` : o.over ? `從第 ${n.st + 1} 關開始` : '再打一次';
    const p = pairOf(st)[Math.random() < 0.5 ? 0 : 1]; o.quote = `${p.name}：「${won ? p.lines.lose : p.lines.win}」`;
    return o;
  }
  const hearts = n => `<span class="gth">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  // the road: eight stops, cups at three of them, and the pair waiting at the current one
  function map(el, r, o = {}) {
    const s = STAGES[r.st], ps = pairOf(r.st), done = o.done ?? r.st;
    el.innerHTML = `<div class="gtr">${STAGES.map((q, i) => `<b class="${i < done ? 'ok' : i === r.st && !o.done ? 'cur' : ''}${q.cup ? ' cup ' + q.cup : ''}">${i + 1}</b>`).join('')}</div>`
      + (o.brief ? '' : `<div class="gtp"><div><small>第 ${r.st + 1} 關 · ${{ hard: '硬地', clay: '紅土', grass: '草地' }[s.surface]} · ${{ tb7: '搶七', tb10: '搶十', fast4: '短盤' }[s.format]}</small><strong>${s.name}</strong></div>${hearts(r.lives)}</div>`
      + `<div class="gtw">${ps.map(p => `<p><b>${p.name}</b>${p.s.name}<small>${WEAK[p.weak].tip}</small></p>`).join('')}</div>`);
  }
  return { run, save, rec, after, map };
}
