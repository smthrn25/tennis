// The pictures in the menus, taken from the game's own models: every racket, shoe, ball trail and shirt print in a small studio, and a portrait of every rival (riv) and of every face one can choose (fac).
//   node tools/shots.js http://localhost:8765 /tmp/shots [folder with three-0.187.0/package] [rk,sho,fx,pat,riv,fac] && python3 tools/shots.py /tmp/shots img      (IDS=zed,vera: only these)
// (run it again whenever js/gear.js or js/rivals.js gets a new entry or js/gloss.js or the faces change; needs Playwright. The order is the order of the lists there)
const { chromium } = require('playwright'), fs = require('fs'), [, , base, out, disk, only = ''] = process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 700, height: 700 } });
  await c.addInitScript(() => { for (const [k, v] of Object.entries({ gfx: 'high', cine: '0', light: 'night', surface: 'hard', skipDraw: 100000 })) localStorage.setItem('tennisduel_' + k, JSON.stringify(v)); });
  if (disk) await c.route('https://cdn.jsdelivr.net/**', r => { const u = r.request().url(), m = u.split('three@0.187.0/')[1]; m ? r.fulfill({ body: fs.readFileSync(`${disk}/three-0.187.0/package/${m}`), contentType: 'application/javascript' }) : r.abort(); });
  const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && /THREE|shader/i.test(m.text()) && console.log(m.text().slice(0, 300))); await p.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__tennis && __tennis.REAL && __tennis.REAL.m && __tennis.REAL.f && __tennis.stg.P && __tennis.stg.P.real, null, { timeout: 60000 });
  const list = await p.evaluate(async () => {
    const THREE = await import('three'), v = document.querySelector('script[type=module]').textContent.match(/gear\.js\?v=\d+/)[0], G = await import(new URL('js/' + v, location.href)), q = '?' + v.split('?')[1], F = await import(new URL('js/fx.js' + q, location.href)), H = await import(new URL('js/human.js' + q, location.href));
    const W = 1280, HH = 800, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, HH); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
    // the studio: a dark room, a long soft light above, a strip on either side, a little light from below
    const room = new THREE.Scene(), box = (w, h, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new THREE.Color('#0a0e1c'); box(9, 3, 0, 7, 3, '#ffffff', 9); box(1.6, 9, -7, 1, 2, '#dfe8ff', 11); box(1.6, 9, 7, 0, -1, '#9fc0ff', 12); box(12, 2, 0, -6, 4, '#6f86c8', 2); box(3, 1.2, 2.5, 2.5, 8, '#ffffff', 5);
    const env = new THREE.PMREMGenerator(r).fromScene(room, 0.012).texture, st = new THREE.Scene(); st.environment = env; st.environmentIntensity = 1; const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(-2, 4, 5); st.add(key); const rim = new THREE.DirectionalLight('#a9c6ff', 3.2); rim.position.set(3, 2, -4); st.add(rim);
    const cam = new THREE.PerspectiveCamera(20, W / HH, 0.05, 50), wait = ms => new Promise(ok => setTimeout(ok, ms)), T = __tennis, stage = T.stg, g = new THREE.Group(); st.add(g);
    const shoot = () => { r.render(st, cam); return r.domElement.toDataURL('image/png'); }, plain = m => { m.envMap = null; m.needsUpdate = true; return m; };
    const dress = async l => { const old = stage.P; T.tryLook(l); for (let i = 0; i < 80 && (stage.P === old || !stage.P || !stage.P.real); i++) await wait(40); return stage.P; };
    // normals from the shape itself, the same on both sides of a seam in the texture
    const smooth = geo => { const A = geo.attributes.position, I = geo.index.array, M = new Map(), key = i => Math.round(A.getX(i) * 5e3) + '_' + Math.round(A.getY(i) * 5e3) + '_' + Math.round(A.getZ(i) * 5e3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new Float32Array(A.count * 3);
      for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(A, I[i]); b.fromBufferAttribute(A, I[i + 1]).sub(a); c.fromBufferAttribute(A, I[i + 2]).sub(a); b.cross(c); for (let k = 0; k < 3; k++) { const q = key(I[i + k]), v = M.get(q); if (v) v.add(b); else M.set(q, b.clone()); } }
      for (let i = 0; i < A.count; i++) { const v = M.get(key(i)); if (v) { a.copy(v).normalize(); N[i * 3] = a.x; N[i * 3 + 1] = a.y; N[i * 3 + 2] = a.z; } } geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); };
    // the part of a body model in the pose it was made in, as a plain mesh
    const part = (P, re, mat) => { const o = new THREE.Group(); P.g.traverse(m => { if (!m.isSkinnedMesh || !re.test(m.userData.part || '')) return; H.restAttr(m); const geo = m.geometry.clone(); geo.setAttribute('position', geo.attributes.aR.clone()); geo.boundingBox = geo.boundingSphere = null; smooth(geo); const a = mat ? mat(m) : m.material, f = m.material.name === 'shoe_c' ? 0.35 : m.material.name === 'shoe_b' ? 0.5 : 0.3, k = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: a.color, map: a.map, vertexColors: a.vertexColors, normalMap: mat ? a.normalMap : null, roughness: mat ? 0.8 : f, clearcoat: mat ? 0 : 0.5, clearcoatRoughness: 0.25, sheen: mat ? 0.6 : 0, sheenRoughness: 0.5, side: THREE.DoubleSide }));      // (the game's own cloth and leather need a living body)
      k.name = m.material.name; o.add(k); }); return o; };
    // the shoes in the game's own material, only without the light of the court
    const own = (P, re, mat) => { const o = new THREE.Group(); P.g.traverse(m => { if (!m.isSkinnedMesh || !re.test(m.userData.part || '')) return; const geo = m.geometry.clone(); geo.setAttribute('position', geo.attributes.aR.clone()); geo.boundingBox = geo.boundingSphere = null; smooth(geo); o.add(new THREE.Mesh(geo, plain(mat ? mat(m) : m.material))); }); return o; };
    const RV = T.rivals.map(x => [x.id, x]).concat([['coach', { name: '教練', look: (await import(new URL('js/drills.js' + q, location.href))).COACH.look }]]), RM = new Map(RV);
    // a portrait: the figure of the title screen in the studio of the cut-in (js/cutin.js), eyes on the camera, with the look the player is known for
    const CI = await import(new URL('js/cutin.js' + q, location.href)), RJ = await import(new URL('js/rivals.js' + q, location.href));
    const port = async id => {
      const q = RM.get(id), old = stage.P; stage.alt = { look: q.look, name: q.name }; for (let i = 0; i < 150 && (stage.P === old || !stage.P || !stage.P.real || !stage.P.hidOk); i++) await wait(40); await wait(400);
      const c = new THREE.Color(Number.isInteger(q.look.sg) ? T.ELS[T.SIGNS[q.look.sg].el].ui : '#9fc4ff');      // (the light from behind in the colour of the sign's element)
      const f = RJ.FACES[id] || {}, m = { smile: f.smile || 0, frown: f.frown || 0, effort: f.effort || 0, grin: Math.min(1, Math.max(0, ((f.smile || 0) - 0.42) / 0.5)), blink: f.lid || 0 };
      T.scene.updateMatrixWorld(true); return T.cut.shoot(stage.P, -1, '#' + c.getHexString(), T.studio, q.look.head === 'cap' ? Object.assign({}, CI.BUST, { up: 0.040, fov: 18.6 }) : CI.BUST, m).toDataURL('image/png');
    };
    const face = async id => {
      const F_ = H.FACES[id], old = stage.P; stage.alt = { look: { fig: id[0] === 'f' ? 'f' : 'm', hd: id, hs: F_.hs, skin: F_.skin, hair: F_.hair, head: 'none', shirt: '#1d2944', shorts: '#1b2742', pat: 'plain', top: 'tee', bot: 'shorts', wrist: 'none', build: 'std' }, name: '' }; for (let i = 0; i < 150 && (stage.P === old || !stage.P || !stage.P.real || stage.P.hid !== id || !stage.P.hidOk); i++) await wait(40); await wait(120);
      T.scene.updateMatrixWorld(true); return T.cut.shoot(stage.P, -1, '#a9c0e6', T.studio, Object.assign({}, CI.BUST, CI.HEAD), { smile: 0.10 }).toDataURL('image/png');
    };
    window.__snap = async (kind, id) => {
      if (kind === 'riv') return port(id); if (kind === 'fac') return face(id); stage.alt = null;
      g.clear(); r.toneMappingExposure = 1.05; cam.fov = 20; key.intensity = 2.4; st.environmentIntensity = 1; r.setClearColor(0, 0);
      if (kind === 'rk') {
        const P = await dress({ rk: id }), k = P.racket.clone(); k.visible = true; k.matrixAutoUpdate = true; k.position.set(0, -0.30, 0); k.quaternion.identity(); k.scale.set(1, 1, 1); k.traverse(o => { if (o.isMesh) { plain(o.material); o.castShadow = false; } });
        const a = new THREE.Group(); a.add(k); a.rotation.set(0.16, -0.50, -1.02, 'ZYX'); g.add(a); cam.position.set(0.045, 0.035, 1.26); cam.lookAt(0.045, 0.035, 0); cam.updateProjectionMatrix(); st.environmentIntensity = 0.85; return shoot();
      }
      if (kind === 'sho') {
        const P = await dress({ sho: id }), all = own(P, /^shoes$/), one = (sx, flip) => { const o = new THREE.Group(); for (const m of all.children) { const geo = m.geometry.clone(), A = geo.attributes.position, I = geo.index ? geo.index.array : [...Array(A.count).keys()], K = []; for (let i = 0; i < I.length; i += 3) if (A.getX(I[i]) * sx > 0) K.push(I[i], I[i + 1], I[i + 2]); geo.setIndex(K); geo.boundingBox = geo.boundingSphere = null; const q = new THREE.Mesh(geo, m.material); m.material.side = THREE.DoubleSide; o.add(q); }
          const bb = new THREE.Box3().setFromObject(o), c = new THREE.Vector3(); bb.getCenter(c); // (the box counts every point: take the used ones)
          let x = 0, z0 = 9, z1 = -9, y0 = 9, n = 0; for (const m of o.children) { const A = m.geometry.attributes.position; for (const i of m.geometry.index.array) { x += A.getX(i); n++; z0 = Math.min(z0, A.getZ(i)); z1 = Math.max(z1, A.getZ(i)); y0 = Math.min(y0, A.getY(i)); } } for (const m of o.children) m.position.set(-x / n, -y0, -(z0 + z1) / 2); return o; };
        const A = new THREE.Group(), B = new THREE.Group(); A.add(one(1)); B.add(one(-1)); A.rotation.y = 1.02; A.position.set(0.0, 0, 0.09); B.rotation.y = 1.42; B.position.set(0.045, 0, -0.10); g.add(A, B);
        cam.position.set(0, 0.36, 1.5); cam.lookAt(0.012, 0.056, 0); cam.fov = 9.5; if (id === 'gold') g.traverse(o => { if (o.isMesh && o.material.name !== 'w') { o.material.metalness = 0.8; o.material.roughness = 0.26; } }); cam.updateProjectionMatrix(); st.environmentIntensity = 0.7; return shoot();
      }
      if (kind === 'pat') {
        const COL = { wave: ['#1f6fe0', '#9fe8ff'], check: ['#1b1f2c', '#f2f5ff'], tiger: ['#f08a24', '#17181c'], flame: ['#191a22', '#ff5a1f'], circuit: ['#12224a', '#35f0d8'], crown: ['#2c1758', '#f0c24a'] }[id] || ['#2f6fd8', '#ffffff'], P = await dress({ shirt: '#ffffff', shorts: '#1d2436' }), pal = { shirt: COL[0], shorts: '#1d2436', trim: COL[1], sole: COL[1], pat: id, skin: '#caa', hair: '#222' };
        const o = own(P, /^top_tee/, m => H.heroMat(m.material, m.userData.part, pal, P.fx, {})); const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(new THREE.Vector3()); o.position.set(-c.x, -c.y, -c.z); const a = new THREE.Group(); a.add(o); a.rotation.y = -0.42; g.add(a);
        st.environmentIntensity = 0.75; cam.position.set(0, 0.14, 3.2); cam.lookAt(0, 0.0, 0); cam.fov = 14.9; cam.updateProjectionMatrix(); return shoot();
      }
      // a ball in flight, with what it leaves behind; on black: the picture is light only
      const it = G.TRAILS[id], sc = new THREE.Scene(), fx = F.createFx({ scene: sc }); sc.environment = env; const l = new THREE.DirectionalLight('#ffffff', 2.6); l.position.set(-1, 3, 4); sc.add(l); fx.P.q = 1;
      const B = new THREE.Mesh(new THREE.SphereGeometry(0.15, 48, 32), new THREE.MeshStandardMaterial({ color: '#d9f03a', roughness: 0.85, emissive: '#5a6a10', emissiveIntensity: 0.35 })), sm = new THREE.Group(); for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, h = 0.44 * Math.sin(2 * a); pts.push(new THREE.Vector3(Math.cos(a) * 0.9, Math.sin(a) * 0.9, h * 1.2).normalize().multiplyScalar(0.1515)); } if (s > 0) sm.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.0075, 8, true), new THREE.MeshStandardMaterial({ color: '#f4f8e4', roughness: 0.8 }))); } B.add(sm); B.rotation.set(0.7, 0.5, 0.3); sc.add(B);
      const ux = Math.cos(0.30), uy = Math.sin(0.30), end = [0.62, 0.20], V = 17, dt = 1 / 240, n = 120, col = new THREE.Color(it.col && it.col !== 'rainbow' ? it.col : '#ffffff');
      const rib = new THREE.PlaneGeometry(2.6, 0.30, 40, 10), rc = []; for (let i = 0; i < rib.attributes.position.count; i++) { const f = (rib.attributes.position.getX(i) + 1.3) / 2.6, y = rib.attributes.position.getY(i); rib.attributes.position.setY(i, y * (0.12 + 0.88 * f)); const h = it.col === 'rainbow' ? new THREE.Color().setHSL((f * 1.1 + 0.55) % 1, 1, 0.5) : col, k = Math.pow(f, 1.7) * (1 - (y / 0.15) ** 2) ** 1.5 * (id === 'std' ? 0.75 : 0.7); rc.push(h.r * k, h.g * k, h.b * k); } rib.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
      const R = new THREE.Mesh(rib, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); R.rotation.z = 0.30; R.position.set(end[0] - ux * 1.3, end[1] - uy * 1.3, -0.12); sc.add(R);
      for (let i = 0; i <= n; i++) { const s = (i - n) * dt * V, x = end[0] + ux * s, y = end[1] + uy * s; B.position.set(x, y, 0); if (id !== 'std') fx.fly({ x, y, z: -0.02, vx: ux * V, vy: uy * V, vz: 0, tr: id, id, rally: 0, sup: false }, dt * ({ frost: 0.62, volt: 0.75, rainbow: 0.55, toxic: 0.9, fire: 1.0, star: 1.1, sakura: 0.9 }[id] || 1)); fx.P.tick(dt); fx.P.send(); }
      cam.fov = 20; r.toneMappingExposure = 0.8; cam.position.set(-0.02, 0.02, 3.5); cam.lookAt(-0.02, 0.02, 0); cam.updateProjectionMatrix(); r.setClearColor(0, 1); r.render(sc, cam); return r.domElement.toDataURL('image/png');
    };
    return [['rk', G.RACKETS], ['sho', G.SHOES], ['fx', G.TRAILS], ['pat', G.PRINTS]].flatMap(([k, o]) => Object.keys(o).map(id => [k, id])).concat(RV.map(x => ['riv', x[0]]), Object.keys(H.FACES).map(id => ['fac', id]));
  });
  const ids = process.env.IDS ? process.env.IDS.split(',') : null; let i = 0; for (const [k, id] of list) { const f = `${out}/${String(i++).padStart(2, '0')}_${k}_${id}.png`; if (only && !only.split(',').includes(k) || ids && !ids.includes(id)) continue; const d = await p.evaluate(([k, id]) => __snap(k, id), [k, id]); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); }
  console.log(i, 'pictures'); await b.close();
})();
