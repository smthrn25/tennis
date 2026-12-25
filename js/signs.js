// The twelve signs: when they begin, which of the four elements they belong to, the guardian (models/g-*.glb, made by tools/guard/) and the figure their stars make in the sky.
// The birthday is asked once, only to find the sign; it stays on this phone and is never sent. What the other phone gets is the number of the sign.
export const ELS = [      // the order is the one of the floor shader (js/stage.js)
  { id: 'fire', n: '火', c: ['#3a0500', '#ff4a08', '#ffd070'], ui: '#ff9a4a', map: '#ffb060', l: '#ff7a2a', does: '球更快' },
  { id: 'earth', n: '土', c: ['#1e0f02', '#c8862a', '#ffe9a8'], ui: '#e8bc6a', map: '#f0c070', l: '#e8aa48', does: '球更重' },
  { id: 'wind', n: '風', c: ['#04201a', '#2fc79a', '#e4fff2'], ui: '#8fe8c8', map: '#8af0c8', l: '#58e8b8', does: '球會轉彎' },
  { id: 'water', n: '水', c: ['#00142e', '#1684e8', '#c8f4ff'], ui: '#7cc4f5', map: '#5ab4ff', l: '#3aa8ff', does: '球彈得很低' }
];
const S = (id, n, el, g, gn, m, d, fig) => ({ id, n, el, g, gn, m, d, fig });
export const SIGNS = [      // name, element, guardian, its name, first day (month, day), figure
  S('aries', '牡羊座', 0, 'ram', '公羊', 3, 21, 'Ari'), S('taurus', '金牛座', 1, 'bull', '公牛', 4, 20, 'Tau'), S('gemini', '雙子座', 2, 'twins', '雙子', 5, 21, 'Gem'), S('cancer', '巨蟹座', 3, 'crab', '巨蟹', 6, 22, 'Cnc'),
  S('leo', '獅子座', 0, 'lion', '獅子', 7, 23, 'Leo'), S('virgo', '處女座', 1, 'goddess', '女神', 8, 23, 'Vir'), S('libra', '天秤座', 2, 'libra', '天秤', 9, 23, 'Lib'), S('scorpio', '天蠍座', 3, 'scorpion', '天蠍', 10, 24, 'Sco'),
  S('sagittarius', '射手座', 0, 'archer', '人馬', 11, 22, 'Sgr'), S('capricorn', '摩羯座', 1, 'goat', '海山羊', 12, 22, 'Cap'), S('aquarius', '水瓶座', 2, 'water', '持水人', 1, 20, 'Aqr'), S('pisces', '雙魚座', 3, 'fishes', '雙魚', 2, 19, 'Psc')
];
// What each sign adds to the super shot of its element (n: its name, t: what it does), in the order of SIGNS. sp: speed, g: how it dives, soft: how weak the answer gets, flip: it turns the other way over the net,
// side: it slides sideways off the bounce (m/s), fk: how much it speeds on after the bounce, low / high: the most and the least it comes up (m/s), sd: how far it bends, kick: how it jumps aside,
// line: beside the side line, deep: on the base line (m from it)
export const SUPS = [
  { n: '衝角', t: '十二星座裡最快', sp: 0.34, g: 4 }, { n: '重蹄', t: '回球會特別軟', soft: 1.22 }, { n: '雙面', t: '過網後反方向彎', flip: 1, sd: 25, kick: 0.12, sp: 0.22 }, { n: '橫行', t: '落地後往旁邊滑', side: 1.7 },
  { n: '獅吼', t: '落地後衝得更遠', fk: 0.14 }, { n: '壓線', t: '總是落在邊線旁', line: 1.65 }, { n: '長弧', t: '彎得最大', sd: 21.5 }, { n: '毒刺', t: '彈得最低', low: 1.75 },
  { n: '穿心', t: '總是落在底線前', deep: 0.5 }, { n: '登高', t: '落地後彈得很高', high: 8.5 }, { n: '亂流', t: '落地後往外跳', kick: 0.13 }, { n: '暗流', t: '落地後不會變慢', fk: 0.12 }
];
// and a small thing it is good at in every rally (the numbers are where they are used: index.html, search for trait())
export const TRAITS = [
  { n: '搶攻', t: '前四拍球速快一點' }, { n: '耐戰', t: '長回合球速快一點' }, { n: '靈活', t: '起步和轉向更快' }, { n: '硬殼', t: '跑動中擊球更穩' }, { n: '王者', t: '氣勢累積更快' }, { n: '細心', t: '擊球時機更寬' },
  { n: '平穩', t: '失分時氣勢少掉一點' }, { n: '反擊', t: '回快球時球速更快' }, { n: '遠射', t: '發球更快' }, { n: '逆境', t: '落後時擊球更穩' }, { n: '奇招', t: '切球和小球更準' }, { n: '順流', t: '截擊更快更準' }
];
// what the Greeks told about the figure (Hyginus and others tell some of them in more than one way)
export const MYTHS = ['載著孩子飛越大海的金羊', '宙斯化身的公牛，背走了歐羅巴', '卡斯托與波呂克斯，死後也不分開', '為了九頭蛇，咬住海克力士的腳', '尼米亞的獅子，刀槍不入', '正義女神，最後一個離開人間', '正義女神的天秤', '擊倒獵人俄里翁的毒蠍', '拉滿弓的半人馬', '潘跳進河裡，下半身變成了魚', '伽倪墨得斯，為眾神斟酒', '兩條魚，帶著愛神逃離提豐'];
// how two signs stand to each other: only where they lie on the circle of the sky, no fortune telling. n: the word, t: the line
export function bond(a, b) {
  const q = Math.abs(a - b), d = Math.min(q, 12 - q), A = SIGNS[a].el, B = SIGNS[b].el;
  return [{ n: '同星座', t: '兩個人，同一片星空' }, { n: '相鄰', t: '在天上是鄰居' }, { n: '互補', t: A === 0 || B === 0 ? '風讓火更旺' : '水滋養土' }, { n: '相隔一季', t: '太陽要走三個月' }, { n: '同元素', t: `都屬於${ELS[A].n}` }, { n: '遙望', t: '中間隔著大半片天空' }, { n: '相對', t: '一個升起，另一個落下' }][d];
}
// the sign of a day (the borders move by a day from year to year and from book to book, so it can be changed by hand)
export function signOf(m, d) { let k = 9; for (let i = 0; i < 12; i++) { const s = SIGNS[(i + 10) % 12]; if (m > s.m || (m === s.m && d >= s.d)) k = (i + 10) % 12; } return k; }
export const elOf = i => ELS[SIGNS[i] ? SIGNS[i].el : 3];
export const MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// stars as x, y (-1..1, as seen from the ground), brightness; then which are joined. From d3-celestial (BSD-3-Clause, Copyright (c) 2015, Olaf Frohn; the licence: tools/guard/d3-celestial-LICENSE.txt), worked out by tools/guard/sky.py
const FIG = {
  Ari: [[-1.0,0.642,0.38,0.494,-0.002,0.76,0.953,-0.407,0.61,1.0,-0.642,0.31], [0,1,1,2,2,3]],
  Tau: [[-1.0,0.446,0.53,-0.081,0.09,1,0.025,0.049,0.43,0.155,0.033,0.37,0.109,0.15,0.34,0.028,0.251,0.4,-0.784,0.913,0.85,0.44,-0.156,0.43,0.96,-0.313,0.35,0.409,-0.558,0.31,1.0,-0.356,0.38,0.835,-0.913,0.25], [0,1,1,2,2,3,3,4,3,7,4,5,5,6,7,8,8,9,8,10,10,11]],
  Gem: [[1.0,0.041,0.45,0.814,0.028,0.55,0.332,0.259,0.51,-0.257,0.752,0.25,-0.745,0.938,0.86,-1.0,0.575,0.96,-0.801,0.448,0.27,-0.471,-0.046,0.4,-0.112,-0.189,0.28,0.505,-0.586,0.78,0.337,-0.938,0.44,-0.44,-0.577,0.39], [0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,7,11,8,9,9,10]],
  Cnc: [[-0.53,-0.727,0.25,-0.182,-0.089,0.3,-0.148,0.247,0.25,-0.223,1.0,0.28,0.53,-1.0,0.4], [0,1,1,2,1,4,2,3]],
  Leo: [[0.677,-0.479,0.91,0.682,-0.155,0.41,0.476,0.045,0.76,-0.375,0.11,0.63,-1.0,-0.253,0.73,-0.398,-0.234,0.45,0.522,0.285,0.42,0.883,0.479,0.31,1.0,0.336,0.53], [0,1,0,5,1,2,2,3,2,6,3,4,4,5,6,7,7,8]],
  Vir: [[1.0,0.302,0.28,0.94,0.083,0.38,0.601,-0.025,0.31,0.363,-0.058,0.59,0.063,-0.23,0.25,-0.097,-0.471,1,-0.645,-0.258,0.27,-0.96,-0.253,0.32,0.145,0.471,0.56,0.215,0.147,0.43,-0.197,-0.022,0.43,-0.486,0.07,0.25,-1.0,0.09,0.35], [0,1,1,2,2,3,3,4,3,9,4,5,4,10,5,6,6,7,8,9,10,11,11,12]],
  Lib: [[0.207,-0.556,0.46,0.539,0.331,0.58,-0.069,1.0,0.62,-0.507,0.462,0.31,-0.509,-0.836,0.38,-0.539,-1.0,0.37], [0,1,1,2,1,3,2,3,3,4,4,5]],
  Sco: [[0.953,0.435,0.55,0.961,0.742,0.69,0.884,1.0,0.63,0.525,0.512,0.55,0.364,0.447,0.99,0.236,0.3,0.57,-0.027,-0.208,0.69,-0.054,-0.523,0.52,-0.094,-0.89,0.38,-0.365,-0.978,0.45,-0.761,-1.0,0.8,-0.961,-0.779,0.53,-0.888,-0.672,0.67,-0.758,-0.489,0.85], [0,1,1,2,1,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13]],
  Sgr: [[0.616,-0.478,0.5,0.537,-0.3,0.81,0.611,0.012,0.59,0.527,0.325,0.57,0.784,0.612,0.32,-0.271,-1.0,0.3,-0.298,-0.719,0.3,-0.013,0.038,0.62,0.247,0.231,0.48,-0.712,-0.855,0.26,-0.828,-0.391,0.25,-0.838,0.242,0.25,-0.544,0.365,0.25,-0.366,0.4,0.25,-0.212,0.353,0.25,0.101,0.282,0.75,0.838,-0.055,0.53,-0.078,0.189,0.45,-0.044,0.597,0.34,-0.126,0.646,0.55,-0.257,0.789,0.25,-0.326,0.865,0.3,-0.332,1.0,0.25,0.067,0.64,0.4,0.122,0.526,0.25], [0,1,1,2,1,7,1,16,2,3,2,8,2,16,3,4,3,8,5,6,6,7,7,8,7,17,8,15,9,10,10,11,11,12,12,13,13,14,14,15,15,17,15,18,15,24,18,19,18,23,19,20,20,21,21,22,23,24]],
  Cap: [[1.0,0.651,0.39,0.911,0.442,0.51,0.721,0.17,0.25,0.33,-0.501,0.25,0.209,-0.651,0.26,-0.523,-0.246,0.34,-1.0,0.31,0.56,-0.84,0.269,0.36,-0.444,0.268,0.25,-0.087,0.238,0.27], [0,1,0,9,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9]],
  Aqr: [[1.0,-0.009,0.34,0.937,0.02,0.25,0.467,0.2,0.55,0.079,0.443,0.54,-0.101,0.395,0.32,-0.182,0.457,0.37,-0.256,0.453,0.28,-0.447,0.113,0.35,-0.735,0.032,0.25,-0.62,-0.521,0.36,0.065,-0.168,0.25,-0.048,0.107,0.25,-0.142,0.521,0.25,-0.774,-0.482,0.3,-1.0,-0.394,0.25], [0,1,1,2,2,3,2,10,3,4,3,11,4,5,5,6,5,12,6,7,7,8,8,9,8,13,8,14]],
  Psc: [[-0.42,0.379,0.25,-0.393,0.638,0.25,-0.475,0.509,0.25,-0.401,0.217,0.25,-0.62,-0.022,0.38,-0.787,-0.285,0.25,-1.0,-0.567,0.33,-0.896,-0.549,0.25,-0.75,-0.449,0.25,-0.622,-0.424,0.25,-0.44,-0.366,0.25,-0.324,-0.354,0.25,-0.173,-0.369,0.25,0.351,-0.396,0.28,0.567,-0.445,0.25,0.702,-0.408,0.25,0.794,-0.449,0.25,0.838,-0.544,0.36,0.726,-0.638,0.25,0.55,-0.615,0.25,0.498,-0.54,0.25,1.0,-0.515,0.25], [0,1,0,2,0,3,1,2,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15,14,20,15,16,16,17,17,18,17,21,18,19,19,20]]
};
export const figure = i => { const [p, l] = FIG[(SIGNS[i] || SIGNS[3]).fig]; return { p, l }; };
// The figure as the map of the five skills (career): ten of its stars, two for each. Small figures get stars between the big ones, the big ones keep the brightest that lie far enough apart.
// -> p: [x, y, brightness] of every star (from the middle of a box of W x H, y down; those from `real` on are only places on the lines), l: pairs that are joined, big: which stars are the ten, sk: their skill 0..4, near: for the others the one they shine with
export function tree(i, W = 420, H = 160) {
  const { p, l } = figure(i), P = [], L = []; for (let k = 0; k < p.length; k += 3) P.push([p[k], -p[k + 1], p[k + 2]]); for (let k = 0; k < l.length; k += 2) L.push([l[k], l[k + 1]]);
  const box = () => { const X = P.map(q => q[0]), Y = P.map(q => q[1]), x0 = Math.min(...X), y0 = Math.min(...Y); return [x0, y0, Math.max(...X) - x0, Math.max(...Y) - y0]; }, real = P.length;
  // turned (the sky turns too) the way it fills the page best
  let best = 0, br = 0; const Q = P.map(q => q.slice()), turn = r => P.forEach((q, k) => { q[0] = Q[k][0] * Math.cos(r) - Q[k][1] * Math.sin(r); q[1] = Q[k][0] * Math.sin(r) + Q[k][1] * Math.cos(r); });
  for (let r = -90; r < 90; r += 3) { turn(r / 57.3); const b = box(), v = Math.min(W / b[2], H / b[3]) * (1 - Math.abs(r) / 700); if (v > best) { best = v; br = r / 57.3; } } turn(br);
  const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), cut = L.map(() => 0);
  for (let n = 0; n < Math.max(8, 10 - real); n++) { let b = 0; L.forEach((e, k) => { if (d(...e) / (cut[k] + 1) > d(...L[b]) / (cut[b] + 1)) b = k; }); cut[b]++; }
  L.slice().forEach(([a, b], k) => { let q = a; for (let j = 1; j <= cut[k]; j++) { const t = j / (cut[k] + 1); P.push([P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t, 0]); L.push([q, P.length - 1]); q = P.length - 1; } if (cut[k]) { L.push([q, b]); L[k] = null; } });
  const big = [P.reduce((m, q, k) => q[2] > P[m][2] ? k : m, 0)];
  while (big.length < 10) { let b = -1, v = -1; for (let k = 0; k < P.length; k++) if (!big.includes(k)) { const w = Math.min(...big.map(j => d(j, k))) * (k < real ? 1.15 + 0.3 * P[k][2] : 0.85); if (w > v) { v = w; b = k; } } big.push(b); }
  big.sort((a, b) => P[a][0] - P[b][0]); const [x0, y0, w, h] = box(), z = Math.min(W / w, H / h);
  return { p: P.map(q => [(q[0] - x0 - w / 2) * z, (q[1] - y0 - h / 2) * z, q[2]]), l: L.filter(Boolean), big, real, sk: big.map((_, k) => k % 5), near: P.map((_, k) => big.reduce((m, j, x) => d(j, k) < d(big[m], k) ? x : m, 0)) };
}
// the figure drawn into a canvas: centre x, y, half its size r
export function drawFigure(g, i, x, y, r, o = {}) {
  const { p, l } = figure(i), X = k => x + p[k * 3] * r, Y = k => y - p[k * 3 + 1] * r, k = o.k === undefined ? 1 : o.k, n = p.length / 3, m = l.length / 2, w = o.w || r * 0.012, a0 = g.globalAlpha;
  g.lineWidth = w; g.lineCap = 'round'; if (o.col) g.strokeStyle = g.fillStyle = o.col; g.globalAlpha = a0 * (o.line === undefined ? 0.6 : o.line);
  for (let i = 0; i < m; i++) { const t = Math.max(0, Math.min(1, k * (m + 1.5) - i)); if (t <= 0) continue; const a = l[i * 2], b = l[i * 2 + 1], dx = X(b) - X(a), dy = Y(b) - Y(a), d = Math.hypot(dx, dy) || 1, e = Math.min(0.3, r * 0.045 / d); g.beginPath(); g.moveTo(X(a) + dx * e, Y(a) + dy * e); g.lineTo(X(a) + dx * (e + (1 - 2 * e) * t), Y(a) + dy * (e + (1 - 2 * e) * t)); g.stroke(); }
  g.globalAlpha = a0; for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, k * (n + 1) - i)); if (t <= 0) continue; const s = (o.star || r * 0.028) * (0.55 + p[i * 3 + 2]) * t; g.beginPath(); g.arc(X(i), Y(i), s, 0, 7); g.fill(); }
}
