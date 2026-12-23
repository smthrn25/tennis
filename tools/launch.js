// The pictures an iPhone shows while the home-screen app is being opened: the loading screen at 0 %, one per screen size and way round.
//   node tools/launch.js http://localhost:8765 /tmp/launch && python3 tools/launch.py /tmp/launch launch
// (run it again whenever the look of #boot changes; needs Playwright)
const { chromium } = require('playwright'), fs = require('fs'), [, , base, out] = process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch();
  for (const [a, z] of [[393, 852], [390, 844], [402, 874], [430, 932], [440, 956], [420, 912]]) for (const [w, h] of [[a, z], [z, a]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3 }), p = await c.newPage();
    await p.route(/three|\/js\/|models\/|peerjs|audio/, () => {});      // nothing arrives: it stays at 0 %
    await p.goto(base + '/index.html?boot=1', { waitUntil: 'commit' }); await p.waitForSelector('#boot .pic'); await p.evaluate(() => Promise.all(['cover', 'cover-tall', 'ball'].map(n => { const i = new Image(); i.src = `img/${n}.webp`; return i.decode(); }).concat(document.fonts.load('900 60px DuelT', '網球對決TENNIS')))); await p.waitForTimeout(200);
    await p.addStyleTag({ content: '#boot .tip{visibility:hidden}' }); await p.evaluate(() => document.getAnimations().forEach(x => { x.pause(); x.currentTime = 0; }));
    await p.screenshot({ path: `${out}/${w}x${h}.png` }); await c.close();
  }
  await b.close();
})();
