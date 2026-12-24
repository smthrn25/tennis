// The pictures an iPhone shows while the home-screen app is being opened: the loading screen at 0 %, one per screen size and way round.
//   node tools/launch.js http://localhost:8765 /tmp/launch && python3 tools/launch.py /tmp/launch launch
// (run it again whenever the look of #boot changes; needs Playwright)
const { chromium } = require('playwright'), fs = require('fs'), [, , base, out] = process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch();
  // width, height, what the camera takes away (points): the title keeps clear of it, so the picture has to know
  for (const [a, z, cam] of [[393, 852, 59], [390, 844, 47], [402, 874, 62], [430, 932, 59], [440, 956, 62], [420, 912, 68]]) for (const [w, h] of [[a, z], [z, a]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3 }), p = await c.newPage(), cdp = await c.newCDPSession(p);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: h > w ? { top: cam, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 21, left: cam, right: cam } });
    await p.route(/three|\/js\/|models\/|peerjs|audio|plaster|villa|arena/, () => {});      // nothing arrives: it stays at 0 %
    await p.goto(base + '/index.html?boot=1', { waitUntil: 'commit' }); await p.waitForSelector('#boot .pic'); await p.evaluate(() => Promise.all(['cover', 'cover-tall', 'ball'].map(n => { const i = new Image(); i.src = `img/${n}.webp?v=` + document.head.innerHTML.match(/cover\.webp\?v=(\d+)/)[1]; return i.decode(); }).concat(document.fonts.load('900 60px DuelT', '網球對決TENNIS')))); await p.waitForTimeout(200);
    await p.addStyleTag({ content: '#boot .tip{visibility:hidden}' }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.getAnimations().forEach(x => { x.pause(); x.currentTime = 0; }); }); await p.waitForTimeout(60);
    await p.evaluate(() => { const q = s => document.querySelector('#boot ' + s), d = q('.shd'); q('.go').style.transform = 'none'; q('.bar u').style.transform = 'scaleX(.02)'; d.style.transform = `translate3d(${innerWidth + 8 - d.getAttribute('width')}px,0,0)`; });
    await p.screenshot({ path: `${out}/${w}x${h}.png` }); await c.close();
  }
  await b.close();
})();
