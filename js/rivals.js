// The opponents: sixteen invented players, each with a look, a way of playing, a temper and one weakness to find,
// plus the part of the AI that learns a player's habits during a match. No real player's name, face or logo.

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// what each weakness means on court (k is used by weakOf below)
export const WEAK = {
  bh:    { name: '反拍', tip: '多打他的反拍邊' },
  high:  { name: '高球', tip: '用上旋把球彈到他肩膀以上' },
  low:   { name: '低球', tip: '切球壓低，讓他彎腰撈球' },
  net:   { name: '網前', tip: '用小球把他騙到網前' },
  run:   { name: '跑動', tip: '左右調動，讓他一直跑' },
  long:  { name: '體力', tip: '多打幾拍，拍數越多他越不穩' },
  pace:  { name: '快球', tip: '蓄力平擊，直接打穿他' },
  slow:  { name: '慢球', tip: '放慢節奏，他會急著進攻而失誤' },
  nerve: { name: '關鍵分', tip: '撐到局末點，他會手軟' }
};

// s = style numbers (same meaning as the quick-match styles), d = small changes to the level's numbers,
// temper 0 calm .. 1 explosive, show = likes trick shots and taunts, stam = stamina (1 = never tires)
export const RIVALS = [
  { id: 'pip', name: '皮普', en: 'PIP HARLOW', rank: 212, lv: 0.05, home: 'hard', weak: 'bh', temper: 0.2, show: 0.3, stam: 0.5,
    look: { sg: 10, shirt: '#ff6fa8', shorts: '#f3f3f1', skin: '#f6d7b8', hair: '#a33b20', head: 'none', fig: 'f', hs: 'buns', bot: 'skirt', top: 'tee', pat: 'dots', trim: '#ffffff', build: 'slim', wrist: 'band' },
    s: { under: 0.1, name: '快樂球友', rush: 0.1, svv: 0, spin: 0.9, serveAdd: -0.05, agg: 0.25, cons: 0, errK: 1.1, mix: { flat: 0.1, slice: 0.12, drop: 0.05, lob: 0.12 } },
    bio: '球場隔壁點心店的店員，下班就來打球。輸了也笑嘻嘻。', lines: { hi: '輸的請吃點心喔！', win: '嘿嘿，今天手感好好！', lose: '好玩！下次再來！', up: '耶！', down: '哎呀～', read: '我猜這邊！' } },
  { id: 'bo', name: '阿寶', en: 'BO TANNER', rank: 176, lv: 0.14, home: 'hard', weak: 'run', temper: 0.4, show: 0.2, stam: 0.3, d: { speed: -0.5, serve: 0.08 },
    look: { sg: 1, shirt: '#f0a020', shorts: '#1b2742', skin: '#b67c55', hair: '#1a1410', head: 'band', fig: 'm', hs: 'beard', bot: 'shorts', top: 'tank', pat: 'chest', trim: '#1d1d1d', build: 'strong', wrist: 'band' },
    s: { name: '大力士', rush: 0.05, svv: 0, spin: 0.5, serveAdd: 0.08, agg: 0.85, cons: -0.04, errK: 1.2, mix: { flat: 0.6, slice: 0.03, drop: 0.01, lob: 0.02 } },
    bio: '舉重隊轉行。一拍能把球打扁，但不喜歡跑步。', lines: { hi: '站好，球很重。', win: '這就是力量。', lose: '呼……太會跑了你。', up: '轟！', down: '腿好痠……', read: '別跑了吧！' } },
  { id: 'mei', name: '小梅', en: 'MEI ARLEN', rank: 148, lv: 0.24, home: 'clay', weak: 'pace', temper: 0.1, show: 0.1, stam: 0.95, d: { speed: 0.3 },
    look: { sg: 3, shirt: '#2e9c5a', shorts: '#f3f3f1', skin: '#f1c9a5', hair: '#1a1410', head: 'cap', fig: 'f', hs: 'pony', bot: 'skirt', top: 'polo', pat: 'side', trim: '#ffd23a', build: 'slim', wrist: 'band' },
    s: { name: '磨球高手', rush: 0.02, svv: 0, spin: 1.25, serveAdd: -0.05, agg: 0.15, cons: 0.07, errK: 0.75, mix: { flat: 0.01, slice: 0.12, drop: 0.02, lob: 0.12 } },
    bio: '什麼球都救得回來，最長紀錄一分打了 91 拍。', lines: { hi: '我不急，慢慢來。', win: '再多打一球就好。', lose: '你的球太快了……', up: '還有一球。', down: '沒關係。', read: '等你很久了。' } },
  { id: 'rico', name: '里可', en: 'RICO VANE', rank: 118, lv: 0.32, home: 'hard', weak: 'slow', temper: 0.95, show: 0.7, stam: 0.7,
    look: { sg: 0, shirt: '#d63f37', shorts: '#1d1d1d', skin: '#d9a07a', hair: '#c9a35b', head: 'none', fig: 'm', hs: 'swept', bot: 'shorts', top: 'tank', pat: 'bolt', trim: '#ffd23a', build: 'std', wrist: 'sleeve' },
    s: { under: 0.06, name: '火爆浪子', rush: 0.25, svv: 0.1, spin: 0.8, serveAdd: 0.05, agg: 0.75, cons: -0.02, errK: 1.1, mix: { flat: 0.35, slice: 0.05, drop: 0.06, lob: 0.03 }, tween: 0.8 },
    bio: '球拍贊助商最怕的男人。上一季摔壞 34 支。', lines: { hi: '你最好認真一點！', win: '看到沒！看到沒！', lose: '這拍子有問題！', up: '來啊！', down: '吼！！', read: '同一招想騙我？' } },
  { id: 'ines', name: '伊內絲', en: 'INES CORVAL', rank: 92, lv: 0.42, home: 'clay', weak: 'low', temper: 0.3, show: 0.3, stam: 0.8,
    look: { sg: 11, shirt: '#8a4fd6', shorts: '#1b2742', skin: '#d9a07a', hair: '#4a3020', head: 'band', fig: 'f', hs: 'long', bot: 'skirt', top: 'tank', pat: 'sash', trim: '#ffffff', build: 'std', wrist: 'band' },
    s: { name: '上旋重砲', rush: 0.06, svv: 0, spin: 1.35, serveAdd: 0.02, agg: 0.6, cons: 0.03, errK: 0.95, mix: { flat: 0.04, slice: 0.03, drop: 0.05, lob: 0.04 } },
    bio: '紅土上長大，球落地後會往你臉上跳。', lines: { hi: '小心，我的球會咬人。', win: '紅土教我的。', lose: '你把球壓得太低了。', up: '漂亮。', down: '嘖。', read: '我看到了。' } },
  { id: 'otto', name: '奧托', en: 'OTTO KRANZ', rank: 74, lv: 0.5, home: 'grass', weak: 'low', temper: 0.25, show: 0.1, stam: 0.5, d: { serve: 0.1, speed: -0.25 },
    look: { sg: 9, shirt: '#f2f2f2', shorts: '#2f6fd8', skin: '#f6d7b8', hair: '#f0d9a0', head: 'cap', fig: 'm', hs: 'buzz', bot: 'shorts', top: 'polo', pat: 'chest', trim: '#2f6fd8', build: 'strong', wrist: 'band' },
    s: { name: '發球機器', rush: 0.2, svv: 0.35, spin: 0.55, serveAdd: 0.14, agg: 0.7, cons: -0.04, errK: 1.1, mix: { flat: 0.45, slice: 0.08, drop: 0.03, lob: 0.02 }, big: true },
    bio: '身高兩米。他說網球其實只有發球，其他都是附贈。', lines: { hi: '接得到再說。', win: '謝謝，下一位。', lose: '你怎麼接到的？', up: '如計畫。', down: '不在計畫內。', read: '計算完畢。' } },
  { id: 'suki', name: '蘇琪', en: 'SUKI LORNE', rank: 58, lv: 0.53, home: 'grass', weak: 'high', temper: 0.35, show: 0.95, stam: 0.7,
    look: { sg: 2, shirt: '#18b0b8', shorts: '#f3f3f1', skin: '#f1c9a5', hair: '#e86aa8', head: 'none', fig: 'f', hs: 'bun', bot: 'skirt', top: 'tee', pat: 'star', trim: '#ff5fb0', build: 'slim', wrist: 'sleeve' },
    s: { under: 0.16, name: '花式魔術師', rush: 0.35, svv: 0.15, spin: 0.8, serveAdd: 0, agg: 0.4, cons: 0.02, errK: 1, mix: { flat: 0.06, slice: 0.3, drop: 0.11, lob: 0.1 }, tween: 1 },
    bio: '直播主。寧可輸一分，也要打出能上精華的球。', lines: { hi: '鏡頭有在拍嗎？開始囉！', win: '記得按讚！', lose: '這段我要剪掉。', up: '精華 +1！', down: '欸這段不算！', read: '劇本我看過了～' } },
  { id: 'dario', name: '達里歐', en: 'DARIO FENN', rank: 41, lv: 0.6, home: 'grass', weak: 'high', temper: 0.3, show: 0.4, stam: 0.75, d: { speed: 0.25 },
    look: { sg: 8, shirt: '#1f2a5a', shorts: '#f3f3f1', skin: '#8f5e3e', hair: '#1a1410', head: 'bandana', fig: 'm', hs: 'curly', bot: 'shorts', top: 'tee', pat: 'pin', trim: '#35c8f0', build: 'slim', wrist: 'band' },
    s: { name: '網前獵人', rush: 0.75, svv: 0.75, spin: 0.7, serveAdd: 0.04, agg: 0.45, cons: 0.03, errK: 0.95, mix: { flat: 0.12, slice: 0.35, drop: 0.08, lob: 0.03 } },
    bio: '發完球就往前衝。站在底線會讓他焦慮。', lines: { hi: '網前見。', win: '速度就是答案。', lose: '你那顆高吊……漂亮。', up: '收下！', down: '再衝一次。', read: '穿不過去的。' } },
  { id: 'greta', name: '葛蕾塔', en: 'GRETA HOLM', rank: 29, lv: 0.76, home: 'hard', weak: 'run', temper: 0.05, show: 0, stam: 0.85,
    look: { sg: 5, shirt: '#1d1d1d', shorts: '#1d1d1d', skin: '#f6d7b8', hair: '#d9d9d9', head: 'band', fig: 'f', hs: 'bun', bot: 'skirt', top: 'tank', pat: 'plain', trim: '#ffffff', build: 'std', wrist: 'band' },
    s: { name: '冰山', rush: 0.12, svv: 0.05, spin: 0.8, serveAdd: 0.04, agg: 0.62, cons: 0.06, errK: 0.85, mix: { flat: 0.3, slice: 0.06, drop: 0.04, lob: 0.03 } },
    bio: '沒有人看過她笑。據說她把每個對手的習慣寫成一本筆記。', lines: { hi: '……', win: '預料之中。', lose: '筆記要重寫了。', up: '嗯。', down: '……', read: '第三頁，寫過了。' } },
  { id: 'kaz', name: '卡茲', en: 'KAZ MIRREN', rank: 21, lv: 0.82, home: 'hard', weak: 'nerve', temper: 0.6, show: 0.6, stam: 0.8, d: { speed: 0.2 },
    look: { sg: 6, shirt: '#c7f03a', shorts: '#1d1d1d', skin: '#f1c9a5', hair: '#3f7fe0', head: 'none', fig: 'm', hs: 'messy', bot: 'shorts', top: 'tee', pat: 'camo', trim: '#1d1d1d', build: 'slim', wrist: 'sleeve' },
    s: { under: 0.08, name: '天才少年', rush: 0.3, svv: 0.15, spin: 1, serveAdd: 0.05, agg: 0.7, cons: 0.03, errK: 0.95, mix: { flat: 0.25, slice: 0.12, drop: 0.06, lob: 0.05 }, tween: 0.8 },
    bio: '十七歲，和你同一年出道。你們會一直遇到。', lines: { hi: '又是你！這次我會贏。', win: '我就說吧，我比較快。', lose: '下次！下次一定！', up: '哈！', down: '等等，怎麼會……', read: '你的招我都背起來了！' } },
  { id: 'nadia', name: '娜迪亞', en: 'NADIA ROSK', rank: 14, lv: 0.86, home: 'clay', weak: 'net', temper: 0.5, show: 0.1, stam: 1, d: { speed: 0.35 },
    look: { sg: 7, shirt: '#7a1f2e', shorts: '#7a1f2e', skin: '#d9a07a', hair: '#1a1410', head: 'cap', fig: 'f', hs: 'pony', bot: 'skirt', top: 'polo', pat: 'split', trim: '#ffd23a', build: 'std', wrist: 'band' },
    s: { name: '紅土女王', rush: 0.02, svv: 0, spin: 1.3, serveAdd: 0.02, agg: 0.5, cons: 0.07, errK: 0.78, mix: { flat: 0.05, slice: 0.1, drop: 0.06, lob: 0.06 } },
    bio: '紅土 41 連勝。底線是她的城牆，網前是她的惡夢。', lines: { hi: '歡迎來到我的地盤。', win: '回去練體力吧。', lose: '你敢放小球……好膽量。', up: '再來。', down: '哼。', read: '太慢了。' } },
  { id: 'silas', name: '賽拉斯', en: 'SILAS GREY', rank: 9, lv: 0.93, home: 'grass', weak: 'pace', temper: 0.1, show: 0.5, stam: 0.65,
    look: { sg: 10, shirt: '#f4f4ef', shorts: '#f4f4ef', skin: '#e6bf9c', hair: '#4a3324', head: 'bandana', bh: '1', build: 'slim', fig: 'm', hs: 'messy', bot: 'shorts', top: 'polo', pat: 'plain', leg: '1' },
    s: { name: '傳奇單反', rush: 0.4, svv: 0.3, spin: 0.95, serveAdd: 0.09, agg: 0.58, cons: 0.06, errK: 0.85, mix: { flat: 0.14, slice: 0.24, drop: 0.05, lob: 0.03 }, leg: true, tween: 0.7 },
    bio: '拿過一切的老將，回來打最後一季。', lines: { hi: '好好享受這場球。', win: '你讓我想起年輕的自己。', lose: '時代，交給你了。', up: '不錯。', down: '有意思。', read: '這球我二十年前打過。' } },
  { id: 'juno', name: '朱諾', en: 'JUNO ADEBA', rank: 6, lv: 1.0, home: 'hard', weak: 'slow', temper: 0.45, show: 0.4, stam: 0.8, d: { speed: 0.15, serve: 0.03 },
    look: { sg: 0, shirt: '#ff6fa8', shorts: '#1d1d1d', skin: '#5f3b26', hair: '#1a1410', head: 'band', fig: 'f', hs: 'curly', bot: 'skirt', top: 'tank', pat: 'fade', trim: '#ffd23a', build: 'strong', wrist: 'band' },
    s: { name: '重砲手', rush: 0.2, svv: 0.1, spin: 0.75, serveAdd: 0.1, agg: 0.95, cons: 0, errK: 1, mix: { flat: 0.5, slice: 0.03, drop: 0.03, lob: 0.02 }, big: true },
    bio: '女子最快發球紀錄保持人。她不救球，她打到你救不了。', lines: { hi: '三拍以內結束。', win: '太快了嗎？抱歉。', lose: '你把我的節奏吃掉了。', up: '砰。', down: '煩欸！', read: '我早就站在這了。' } },
  { id: 'leon', name: '里昂', en: 'LEON STRAUD', rank: 4, lv: 1.06, home: 'clay', weak: 'low', temper: 0.75, show: 0.3, stam: 1, d: { speed: 0.3 },
    look: { sg: 1, shirt: '#2f6fd8', shorts: '#f3f3f1', skin: '#b67c55', hair: '#1a1410', head: 'band', fig: 'm', hs: 'pony', bot: 'shorts', top: 'tank', pat: 'sash', trim: '#ff6a3a', build: 'strong', wrist: 'band' },
    s: { name: '永不放棄', rush: 0.12, svv: 0.05, spin: 1.35, serveAdd: 0.03, agg: 0.7, cons: 0.06, errK: 0.82, mix: { flat: 0.08, slice: 0.08, drop: 0.07, lob: 0.05 } },
    bio: '落後 0-5 對他來說只是熱身結束。', lines: { hi: '每一球，都要你用命來換。', win: '結束了才算結束。', lose: '……你比我更想贏。', up: '來啊！！', down: '還沒完！', read: '別想！' } },
  { id: 'vera', name: '薇拉', en: 'VERA QUILL', rank: 2, lv: 1.13, home: 'grass', weak: 'high', temper: 0.15, show: 0.3, stam: 0.9, d: { speed: 0.2 },
    look: { sg: 3, shirt: '#f2f2f2', shorts: '#f3f3f1', skin: '#8f5e3e', hair: '#1a1410', head: 'none', fig: 'f', hs: 'long', bot: 'skirt', top: 'tank', pat: 'fade', trim: '#d7f23c', build: 'std', wrist: 'band' },
    s: { under: 0.05, name: '棋手', rush: 0.35, svv: 0.2, spin: 0.95, serveAdd: 0.06, agg: 0.55, cons: 0.07, errK: 0.8, mix: { flat: 0.18, slice: 0.22, drop: 0.07, lob: 0.06 }, wide: 0.75 },
    bio: '退役西洋棋手。她在第一拍就想好了第五拍。', lines: { hi: '你先走。', win: '將軍。', lose: '我漏算了一步。', up: '四步之前就決定了。', down: '有趣的走法。', read: '你只有這一步可走。' } },
  { id: 'zed', name: '澤德', en: 'ZED ARKWRIGHT', rank: 1, lv: 1.22, home: 'hard', weak: 'nerve', temper: 0.3, show: 0.6, stam: 0.95, d: { speed: 0.25, serve: 0.03 },
    look: { sg: 4, shirt: '#1d1d1d', shorts: '#1d1d1d', skin: '#f1c9a5', hair: '#1a1410', head: 'none', fig: 'm', hs: 'swept', bot: 'shorts', top: 'polo', pat: 'chev', trim: '#ffd23a', build: 'std', wrist: 'sleeve' },
    s: { name: '王者', rush: 0.3, svv: 0.2, spin: 1.05, serveAdd: 0.09, agg: 0.72, cons: 0.08, errK: 0.78, mix: { flat: 0.22, slice: 0.14, drop: 0.06, lob: 0.04 }, tween: 0.8 },
    bio: '連續 160 週世界第一。沒有弱點——至少他自己這麼說。', lines: { hi: '你走到這裡，已經很了不起了。', win: '王座不會讓人。', lose: '……終於有人來了。', up: '就這樣？', down: '運氣。', read: '你在想什麼，我知道。' } }
];
/* what they wear as people (the cats keep the bright ones above): the cloth of real tennis, one colour each and never a loud one; hd: whose face it is (js/human.js), with its own skin and hair */
export const WEAR = {
  pip:   { hd: 'f17', skin: '#e8c0a4', hair: '#7c3419', shirt: '#a8566a', shorts: '#efece6', pat: 'chest', trim: '#f0e4da' },
  bo:    { hd: 'm37', skin: '#c08a62', hair: '#1c1511', shirt: '#a0692f', shorts: '#1c2433', pat: 'chest', trim: '#1c1e24' },
  mei:   { hd: 'f22', skin: '#e2b490', hair: '#15110f', shirt: '#2b6348', shorts: '#eceae4', pat: 'side', trim: '#dcc68a' },
  rico:  { hd: 'm16', skin: '#dba884', hair: '#a8865c', shirt: '#962b26', shorts: '#1b1c20', pat: 'side', trim: '#dab070' },
  ines:  { hd: 'f08', skin: '#d8a27c', hair: '#32231a', shirt: '#4a3e6e', shorts: '#1c2433', pat: 'chest', trim: '#e4e0ec' },
  otto:  { hd: 'm11', skin: '#ecc0a2', hair: '#a8875a', shirt: '#eceae6', shorts: '#2a4f8c', pat: 'chest', trim: '#2a4f8c' },
  suki:  { hd: 'f11', skin: '#e4b896', hair: '#5a3422', shirt: '#20666e', shorts: '#eceae4', pat: 'side', trim: '#e9d9c4' },
  dario: { hd: 'm23', skin: '#7a5238', hair: '#15100d', shirt: '#1d2a4e', shorts: '#eceae4', pat: 'pin', trim: '#6c9fc4' },
  greta: { hd: 'f21', skin: '#ecc4aa', hair: '#b8a684', shirt: '#1b1c20', shorts: '#1b1c20', trim: '#e8e6e0' },
  kaz:   { hd: 'm10', skin: '#dcaf88', hair: '#1a1410', shirt: '#57643f', shorts: '#20241a', pat: 'side', trim: '#20241a' },
  nadia: { hd: 'f34', skin: '#cf9a74', hair: '#2a1b14', shirt: '#651e2c', shorts: '#651e2c', pat: 'split', trim: '#cda25a' },
  silas: { hd: 'm05', skin: '#d9a684', hair: '#8e8880', shirt: '#f0eee8', shorts: '#f0eee8', trim: '#2a4f8c' },
  juno:  { hd: 'f31', skin: '#7a5036', hair: '#17110d', shirt: '#ad5346', shorts: '#1b1c20', pat: 'fade', trim: '#e6d0a2' },
  leon:  { hd: 'm09', skin: '#c08e68', hair: '#1c1714', shirt: '#2c5894', shorts: '#eceae4', pat: 'chest', trim: '#e9dcc4' },
  vera:  { hd: 'f03', skin: '#d0986f', hair: '#15110f', shirt: '#eceae6', shorts: '#eceae6', pat: 'fade', trim: '#94a65c' },
  zed:   { hd: 'm36', skin: '#deb08c', hair: '#1a1410', shirt: '#17181c', shorts: '#17181c', pat: 'chev', trim: '#b8934a' },
  coach: { hd: 'm21', skin: '#d6a27c', hair: '#4a3626', shirt: '#25405e', shorts: '#1c2433', trim: '#e4e6ea' }
};
/* how each of them moves. rdy: ready hands [right, up, forward, crouch, racket tilt right, up]; sway: rocking while they
   wait [m, speed]; tb: take-back; fh / bh: where the racket ends; sv: pinpoint or platform serve stance, svc: extra knee
   bend; bnc: ball bounces before the serve [seconds each, how many]; cel: favourite celebration */
export const MOVES = {
  pip:   { rdy: [0.02, 0.06, 0, -0.01, 0, 0.1], sway: [0.07, 5], tb: 'short', fh: 'punch', bh: 'level', sv: 'plat', bnc: [0.75, 1], cel: 0 },
  bo:    { rdy: [0.04, -0.14, 0, 0.03, 0.3, -0.3], sway: [0.02, 1.6], tb: 'long', fh: 'over', bh: 'level', sv: 'plat', svc: 0.02, bnc: [0.8, 2], cel: 1 },
  mei:   { rdy: [0, 0.02, 0, 0.05], sway: [0.1, 7.5], tb: 'loop', fh: 'over', bh: 'high', sv: 'pin', bnc: [0.42, 4], cel: 0, cr: 0.02 },
  rico:  { rdy: [0.06, -0.06, 0.02, 0.02, 0.35], sway: [0.06, 6], tb: 'long', fh: 'low', bh: 'level', sv: 'pin', svc: 0.05, bnc: [0.4, 2], cel: 0 },
  ines:  { rdy: [0, 0, 0, 0.06], sway: [0.09, 5.5], tb: 'loop', fh: 'lasso', bh: 'high', sv: 'plat', svc: 0.05, bnc: [0.55, 3], cel: 1, cr: 0.03 },
  otto:  { rdy: [0.02, 0.1, 0, -0.02], sway: [0.015, 1.4], tb: 'short', fh: 'punch', bh: 'level', sv: 'plat', svc: 0.07, bnc: [0.85, 2], cel: 1 },
  suki:  { rdy: [0.1, 0.02, 0, 0, 0.5, 0.2], sway: [0.13, 4.2], tb: 'loop', fh: 'low', bh: 'high', sv: 'pin', bnc: [0.36, 5], cel: 2 },
  dario: { rdy: [0, 0.12, 0.06, 0.05, 0, 0.3], sway: [0.08, 8], tb: 'short', fh: 'punch', bh: 'level', sv: 'pin', svc: 0.03, bnc: [0.6, 1], cel: 0 },
  greta: { rdy: [0, 0, 0, 0.02], sway: [0, 1], tb: 'low', fh: 'over', bh: 'high', sv: 'plat', bnc: [0.7, 3], cel: 0 },
  kaz:   { rdy: [0.05, -0.04, 0, 0.03, 0.4], sway: [0.12, 7], tb: 'long', fh: 'lasso', bh: 'level', sv: 'pin', svc: 0.06, bnc: [0.34, 3], cel: 1 },
  nadia: { rdy: [0, -0.05, 0, 0.07], sway: [0.1, 6.2], tb: 'low', fh: 'lasso', bh: 'high', sv: 'plat', bnc: [0.5, 4], cel: 1, cr: 0.03 },
  silas: { rdy: [0.02, 0.03, 0.02, 0.01], sway: [0.04, 3], tb: 'loop', fh: 'over', bh: 'high', sv: 'plat', svc: 0.03, bnc: [0.62, 3], cel: 0 },
  juno:  { rdy: [0.03, 0.04, 0, 0.02, 0.2], sway: [0.05, 4], tb: 'long', fh: 'over', bh: 'high', sv: 'pin', svc: 0.06, bnc: [0.55, 2], cel: 2 },
  leon:  { rdy: [0, -0.08, 0, 0.08], sway: [0.12, 7], tb: 'loop', fh: 'lasso', bh: 'high', sv: 'pin', svc: 0.04, bnc: [0.45, 4], cel: 1, cr: 0.03 },
  vera:  { rdy: [0, 0.05, 0.03, 0.01, 0, 0.2], sway: [0.03, 2.4], tb: 'low', fh: 'over', bh: 'level', sv: 'pin', bnc: [0.7, 2], cel: 2 },
  zed:   { rdy: [0.01, 0.02, 0.02, 0.04], sway: [0.06, 5.2], tb: 'loop', fh: 'low', bh: 'high', sv: 'plat', svc: 0.06, bnc: [0.5, 3], cel: 2 }
};
// the look on their faces while nothing happens: smile 0..1.2, frown 0..1, effort (clenched teeth) 0..1, lid: how far the eyes are half shut
export const FACES = {
  pip: { smile: 1.05 }, bo: { frown: 0.45 }, mei: { smile: 0.5 }, rico: { frown: 1, effort: 0.45 }, ines: { smile: 0.4, frown: 0.2 }, otto: { frown: 0.1, lid: 0.16 }, suki: { smile: 1.2 }, dario: { smile: 0.62 },
  greta: { frown: 0.3, lid: 0.12 }, kaz: { smile: 0.8, frown: 0.3 }, nadia: { frown: 0.6, lid: 0.08 }, silas: { smile: 0.45, lid: 0.1 }, juno: { frown: 0.4, lid: 0.2 }, leon: { frown: 0.95 }, vera: { smile: 0.36, lid: 0.22 }, zed: { smile: 0.3, frown: 0.42, lid: 0.14 }, coach: { smile: 0.75 }
};
export const rivalById = Object.fromEntries(RIVALS.map(r => [r.id, r]));

/* ---- strength: a level 0..1.25 on the scale easy (0) - normal (0.5) - hard (1), and a little beyond ---- */
const TOP = { speed: 6.9, react: 0.10, q: 0.93, err: 1.6, serve: 0.87, drop: 0.12, posErr: 0.08, judge: 0.97, whiff: 0.002, shank: 0.01, float: 0.06, lobSmash: 0.85, jump: 0.8, tween: 0.6 };
export function levelD(DIFF, lv, d) {
  lv = clamp(lv, -0.15, 1.35);
  const [A, B, t] = lv < 0.5 ? [DIFF.easy, DIFF.normal, lv / 0.5] : lv < 1 ? [DIFF.normal, DIFF.hard, (lv - 0.5) / 0.5] : [DIFF.hard, TOP, (lv - 1) / 0.35];
  const o = { name: '' };
  for (const k in TOP) o[k] = lerp(A[k] ?? DIFF.normal[k], B[k] ?? DIFF.normal[k], t);
  o.aimless = clamp(0.95 - lv * 2.2, 0, 1); o.dive = clamp(0.12 + lv * 0.45, 0.1, 0.65); o.learn = clamp(0.15 + lv * 0.75, 0.1, 1);
  if (d) for (const k in d) o[k] += d[k];
  o.whiff = Math.max(0.002, o.whiff); o.speed = clamp(o.speed, 3.4, 7.1); o.serve = clamp(o.serve, 0.3, 0.92);
  return o;
}

/* ---- the weakness: is this ball one the opponent hates? returns how much quality it costs (0 = no) ---- */
export function weakOf(w, c) {
  switch (w) {
    case 'bh': return c.side === 'bh' && !c.vol ? 0.15 : 0;
    case 'high': return !c.vol && c.type !== 'smash' && c.y > 0.92 ? 0.14 + 0.12 * clamp((c.y - 0.92) / 0.5, 0, 1) : 0;
    case 'low': return !c.vol && c.y < 0.5 ? 0.14 + 0.1 * clamp((0.5 - c.y) / 0.25, 0, 1) : 0;
    case 'net': return c.vol && c.net || (c.net && c.y < 0.8) ? 0.22 : 0;
    case 'run': return c.ran > 3 ? 0.12 + 0.12 * clamp((c.ran - 3) / 2.5, 0, 1) : 0;
    case 'long': return c.rally > 7 ? 0.03 * Math.min(8, c.rally - 7) : 0;
    case 'pace': return c.kmh > 82 ? 0.1 + 0.16 * clamp((c.kmh - 82) / 40, 0, 1) : 0;
    case 'slow': return c.kmh < 50 && !c.vol && c.type !== 'smash' ? 0.17 : 0;
    case 'nerve': return c.key ? 0.17 : 0;
  }
  return 0;
}

/* ---- the learning part: remembers where this player hits from each part of the court, how they serve, which wing
   breaks down and whether they come to the net. Older shots count less, so a change of habit is noticed. ----
   zones: 0 left, 1 middle, 2 right (court x as the AI sees it) */
const Z = x => x < -1.35 ? 0 : x > 1.35 ? 2 : 1, D3 = x => x < -1.1 ? 0 : x > 1.1 ? 2 : 1;
export class Brain {
  constructor(mem) {
    const ok = mem && mem.g && mem.s;
    this.g = ok ? mem.g : {}; this.s = ok ? mem.s : {};
    this.wing = ok && mem.wing ? mem.wing : { fh: [0, 0], bh: [0, 0] };   // [shots, bad ones]
    this.net = ok && mem.net || 0; this.drop = ok && mem.drop || 0; this.reads = 0; this.fooled = 0;
  }
  static bump(t, key, d) { const a = t[key] || (t[key] = [0, 0, 0]); for (let i = 0; i < 3; i++) a[i] *= 0.88; a[d] += 1; }
  static best(t, key) {
    const a = t[key]; if (!a) return { d: 1, c: 0 };
    const n = a[0] + a[1] + a[2], d = a[0] >= a[1] && a[0] >= a[2] ? 0 : a[2] >= a[1] ? 2 : 1;
    return { d, c: n > 1.5 ? clamp((a[d] / n - 0.4) / 0.5, 0, 1) * clamp((n - 1.5) / 3, 0, 1) : 0 };
  }
  shot(fromX, toX, type) { Brain.bump(this.g, Z(fromX), D3(toX)); this.drop = this.drop * 0.93 + (type === 'drop' ? 0.07 : 0); }
  guess(fromX) { return Brain.best(this.g, Z(fromX)); }
  serve(key, toX) { Brain.bump(this.s, key, toX < 0.33 ? 0 : toX > 0.67 ? 2 : 1); }
  guessServe(key) { return Brain.best(this.s, key); }
  hitBy(side, bad) { const w = this.wing[side]; if (!w) return; w[0] = w[0] * 0.95 + 1; w[1] = w[1] * 0.95 + (bad ? 1 : 0); }
  // which wing breaks down more: 'fh', 'bh' or null when it is too close to call
  weaker() { const r = k => (this.wing[k][1] + 1) / (this.wing[k][0] + 4), f = r('fh'), b = r('bh'); return this.wing.fh[0] + this.wing.bh[0] < 8 ? null : f > b * 1.35 ? 'fh' : b > f * 1.35 ? 'bh' : null; }
  save() { const f = t => { const o = {}; for (const k in t) o[k] = t[k].map(v => +(v * 0.6).toFixed(2)); return o; }; return { g: f(this.g), s: f(this.s), wing: { fh: this.wing.fh.map(v => +(v * 0.6).toFixed(2)), bh: this.wing.bh.map(v => +(v * 0.6).toFixed(2)) }, net: +this.net.toFixed(2), drop: +this.drop.toFixed(2) }; }
}
