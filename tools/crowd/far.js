// The people of the upper tiers as pictures: 32 of them, sitting (first row) and on their feet (second row), out of the same figures that sit further down (js/fans.js).
//   node tools/crowd/far.js http://localhost:8765 /tmp/crowd.png [folder with three-0.187.0/package] && python3 -I tools/crowd/far.py /tmp/crowd.png img/crowd.webp
const { chromium } = require('playwright'), fs = require('fs'), [, , base, out, disk] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 500, height: 300 } });
  await c.addInitScript(() => { for (const [k, v] of Object.entries({ gfx: 'low', cine: '0', skipDraw: 100000 })) localStorage.setItem('tennisduel_' + k, JSON.stringify(v)); });
  if (disk) await c.route('https://cdn.jsdelivr.net/**', r => { const m = r.request().url().split('three@0.187.0/')[1]; m ? r.fulfill({ body: fs.readFileSync(`${disk}/three-0.187.0/package/${m}`), contentType: 'application/javascript' }) : r.abort(); });
  const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  const d = await p.evaluate(async () => {
    const THREE = await import('three'), q = '?' + document.querySelector('script[type=module]').textContent.match(/fans\.js\?(v=\d+)/)[1], F = await import(new URL('js/fans.js' + q, location.href)), S = await import(new URL('js/stage.js' + q, location.href)); await F.loadFans('./models/crowd.bin');
    const W = 4096, H = 4096, R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.setClearColor(0, 0); R.autoClear = false; R.toneMapping = THREE.NoToneMapping;
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, CL = ['#d3d6da', '#c4c8ce', '#8f96a0', '#262b34', '#1a1f28', '#2c3f59', '#525c6a', '#a5967e', '#7e342f', '#2b5686', '#d9d4c8', '#5f5042', '#38475a', '#98a5b5', '#1c2737', '#6f2a2e'];
    const sc = new THREE.Scene(), key = new THREE.DirectionalLight('#ffffff', 2.6), rim = new THREE.DirectionalLight('#dfe9ff', 1.7), hem = new THREE.HemisphereLight('#dfe8f8', '#20252e', 0.75); key.position.set(0.5, 1.5, 1.4); rim.position.set(-0.7, 1.3, -1.0); sc.add(key, rim, hem); S.U.uShot.value = 1; S.U.uDark.value = 0; S.U.uHouse.value = 1;
    const cam = new THREE.OrthographicCamera(-0.5, 0.5, 1, -1, 0.1, 20); cam.position.set(0, 1 - 0.55, 8); cam.lookAt(0, 1, 0); F.fansU.uSee.value.set(0, 1, 60); F.fansU.uSee2.value.set(0, 1, 60); R.setScissorTest(true);
    const sit = ['sit', 'sit2', 'lean', 'cross', 'fold', 'clap1', 'clap2', 'sip'], up = ['cheer', 'pump', 'ola', 'clap4', 'cheer', 'up', 'pump', 'cheer'];
    for (let i = 0; i < 32; i++) for (const st of [0, 1]) {
      s = 400 + i * 97; const f = F.createFans({ seats: [[0, 0, 0, 0, 0, i % 8 === 7 && i > 8 ? 4 : i % 8, new THREE.Color(CL[(i * 5 + (i >> 3)) % 16]).multiplyScalar(0.9)]], cloth: CL, night: true, rnd }); const M = f.P.M; M[3] = (rnd() - 0.5) * 0.5; const k = f.K[(st ? up : sit)[(i * 3 + (i >> 3)) % 8]]; M[12] = M[16] = k.id; M[13] = M[17] = -k.len * (st ? 0.42 : rnd()); M[14] = M[18] = 1; F.fansU.uNow.value = 0; f.dirty(); sc.add(f.group); cam.updateMatrixWorld(true); f.update(0.016, cam, 0.0001);
      const w = W / 16, h = H / 4, x = (i % 16) * w, y = ((i >> 4) * 2 + st) * h; R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.render(sc, cam); sc.remove(f.group); f.dispose(); }
    return R.domElement.toDataURL('image/png'); });
  fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); await b.close(); console.log('ok');
})().catch(e => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
