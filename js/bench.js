// Measures the phone itself (v135). Nobody but the phone can tell what a picture costs there: a desktop has other limits, and a browser on an iPhone gives no clock for its graphics
// chip. So the picture of a match is drawn a few times in a row without showing it, once with everything and then each time without one part; the difference is what that part costs.
// It runs when the data report is opened (after the matches, when the phone is as warm as it gets), and what comes out is part of the report. Milliseconds everywhere.
import * as THREE from 'three';

const now = () => performance.now(), nap = ms => new Promise(ok => setTimeout(ok, ms)), px = new Uint8Array(4), r1 = v => Math.round(v * 10) / 10;
const sync = gl => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);      // (waits until everything asked for has been drawn)

// A fixed heap of sums for the graphics chip: how fast is it at this moment? Taken when the game has just been opened and again for the report; slower then: the phone is hot and holds it back.
let job = null;
export function pace(renderer) {
  const gl = renderer.getContext();
  if (!job) {
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform float k; varying vec2 vU; void main() { vec4 a = vec4(vU, vU.yx * k); for (int i = 0; i < 96; i++) a = fract(a * vec4(1.13, 1.27, 1.31, 1.07) + a.yzwx * 0.71 + 0.013); gl_FragColor = a; }' });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); job = { m, sc, cam: new THREE.Camera(), rt: new THREE.WebGLRenderTarget(1024, 512, { depthBuffer: false }) };
  }
  const old = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(job.rt); let best = 1e9;
  for (let i = 0; i < 6; i++) { const t = now(); for (let n = 0; n < 3; n++) { job.m.uniforms.k.value = 1 + i + n * 0.1; renderer.render(job.sc, job.cam); } sync(gl); if (i) best = Math.min(best, (now() - t) / 3); }
  renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = sh; return Math.round(best * 100) / 100;
}

// how many pictures the browser asks for when there is next to nothing to draw (30 a second: low-power mode) and with something
async function beat(ms, draw) { const d = []; let l = 0; const t0 = now(); while (now() - t0 < ms) { const t = await new Promise(requestAnimationFrame); if (draw) draw(); if (l) d.push(t - l); l = t; } d.sort((a, b) => a - b); return [r1(d.reduce((a, b) => a + b, 0) / Math.max(1, d.length)), r1(d[d.length >> 1] || 0), r1(d[d.length - 1] || 0), d.filter(x => x > 30).length]; }      // (mean, middle, longest, how many took two beats or more)

// X: { renderer, stop(): has the page been left?, draw(): one whole picture, parts: [[name, off(), on()], ...], live: [[name, what is done for every picture], ...], after() }
// The chip runs slower when it has little to do, and its speed drifts while it is asked. So it is kept busy from the start, and every part is asked for right after the whole picture, twice:
// with, without, with, without. Only neighbours are compared.
const mid = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : 0; };
export async function measure(X) {
  const gl = X.renderer.getContext(), out = { ms: {}, cpu: 0, live: {} };
  out.idle = (await beat(420))[1]; out.pace = pace(X.renderer);
  const burst = n => { X.draw(); sync(gl); const t = now(); for (let i = 0; i < n; i++) X.draw(); const c = now() - t; sync(gl); return [(now() - t) / n, c / n]; };
  let w = 0; for (const t = now(); now() - t < 500;) w = burst(3)[0]; const t00 = now(), n = Math.max(1, Math.min(12, Math.round(95 / w))); out.n = n;
  const all = [], cpu = [], dif = {};
  for (const [k, off, on] of X.parts) { if (now() - t00 > (w > 60 ? 6000 : 13000)) break; const d = []; for (let i = 0; i < (w > 60 ? 1 : 2); i++) {
    await nap(0); if (X.stop()) return null; const a = burst(n); all.push(a[0]); cpu.push(a[1]); let b = null; try { off(); b = burst(n); } catch (e) { b = null; } finally { on(); } if (b) d.push(a[0] - b[0]); } if (d.length) dif[k] = d; }
  out.pace2 = pace(X.renderer); const a = mid(all); out.ms.all = r1(a); let sp = 0, m = 0; for (const k in dif) { out.ms[k] = r1(a - mid(dif[k])); if (dif[k].length > 1) { sp += Math.abs(dif[k][0] - dif[k][1]); m++; } } out.swing = r1(m ? sp / m / 2 : 0); out.cpu = r1(mid(cpu)); out.run = [r1(mid(all.slice(0, 6))), r1(mid(all.slice(-6)))];
  out.slow = {}; for (const [k, each] of X.live) { if (X.stop()) return null; await nap(30); await beat(250, each); const b = await beat(1100, each); out.live[k] = b[0]; out.slow[k] = [b[2], b[3]]; } await nap(60); if (X.after) X.after();
  return out;
}
// in words, for the report
const NM = { mirror: '地板倒影', shadow: '影子', fans: '觀眾', seats: '座椅與看台', arena: '球場建築', hair: '頭髮', people: '兩位球員', floor: '地面', sky: '天空與遠景', bloom: '光暈', ms2: '抗鋸齒 4→2', ms0: '抗鋸齒關掉', d1: '解析度 2→1', plain: '光線與材質', none: '整個場景（人、球場、觀眾）' };
export function words(b, boot) {
  if (!b || !b.ms || !b.ms.all) return ''; const a = b.ms.all, L = Object.keys(b.ms).filter(k => k !== 'all' && k !== 'full').map(k => [k, r1(a - b.ms[k])]).sort((x, y) => y[1] - x[1]);
  return `手機自己量的（${b.at || ''}）：一張比賽畫面 ${a} 毫秒（60 格要低於 16.6）、送出指令 ${b.cpu}、誤差約 ${b.swing}${b.run ? `、量的時候從 ${b.run[0]} 變成 ${b.run[1]}` : ''}\n  各部分要花：${L.map(x => `${NM[x[0]] || x[0]} ${x[1]}`).join('、')}${b.ms.full != null ? `\n  遠處的人用簡化模型，省 ${r1(b.ms.full - a)}` : ''}\n  真的播放：${Object.keys(b.live).filter(k => !/^bd/.test(k)).map(k => `${{ all: '照常', one: '只有畫面', js: '加上遊戲程式、一個接一個（舊）', ah: '加上遊戲程式、同時做（新）' }[k] || k} ${Math.round(1000 / b.live[k])} 格`).join('、')}；閒著 ${Math.round(1000 / b.idle)} 格${b.idle > 28 ? '（省電模式或系統限速）' : ''}${b.slow && b.slow.bd3 ? `\n  換看板的數字（慢掉的張數、最久一張）：不換 ${b.slow.ah[1]}、${b.slow.ah[0]} 毫秒；以前的送法 ${b.slow.bd0[1] + b.slow.bd2[1]}、${Math.max(b.slow.bd0[0], b.slow.bd2[0])}；現在的送法 ${b.slow.bd1[1] + b.slow.bd3[1]}、${Math.max(b.slow.bd1[0], b.slow.bd3[0])}` : ''}\n  繪圖晶片速度：剛打開 ${boot || '-'}、現在 ${b.pace}，忙起來 ${b.pace2}（毫秒，越大越慢${boot && b.pace2 > boot * 1.25 ? '，手機正在降速' : ''}）`;
}
