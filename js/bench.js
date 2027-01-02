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
async function beat(ms, draw) { const d = []; let l = 0; const t0 = now(); while (now() - t0 < ms) { const t = await new Promise(requestAnimationFrame); if (draw) draw(); if (l) d.push(t - l); l = t; } d.sort((a, b) => a - b); return [r1(d.reduce((a, b) => a + b, 0) / Math.max(1, d.length)), r1(d[d.length >> 1] || 0)]; }

// X: { renderer, stop(): has the page been left?, draw(): one whole picture, parts: [[name, off(), on()], ...], live: [[name, off(), on()], ...] }
export async function measure(X) {
  const gl = X.renderer.getContext(), out = { ms: {}, cpu: 0, live: {} };
  out.idle = (await beat(420))[1]; out.pace = pace(X.renderer);
  const t00 = now(), burst = n => { X.draw(); sync(gl); const t = now(); for (let i = 0; i < n; i++) X.draw(); const c = now() - t; sync(gl); return [(now() - t) / n, c / n]; };
  const got = {}, cpu = [], add = (k, v) => (got[k] = got[k] || []).push(v); burst(2); const n = Math.max(1, Math.min(10, Math.round(120 / burst(2)[0]))); out.n = n;
  for (let turn = 0; turn < 2; turn++) for (const [k, off, on] of [['all'], ...(turn ? X.parts.slice().reverse() : X.parts), ['all']]) {
    if (turn && now() - t00 > 9000) break; await nap(4); if (X.stop()) return null; let a = null;      // (a very slow one is asked only once)
    try { if (off) off(); a = burst(n); } catch (e) { a = null; } finally { if (on) on(); } if (a) { add(k, a[0]); if (!off) cpu.push(a[1]); } }
  for (const k in got) out.ms[k] = r1(got[k].reduce((a, b) => a + b, 0) / got[k].length); out.cpu = r1(cpu.reduce((a, b) => a + b, 0) / cpu.length); out.swing = r1(Math.max(...got.all) - Math.min(...got.all));
  for (const [k, off, on, each] of X.live) { if (X.stop()) return null; if (off) off(); await nap(30); out.live[k] = (await beat(600, () => { X.draw(); if (each) each(); }))[0]; if (on) on(); }
  out.pace2 = pace(X.renderer); return out;
}
// in words, for the report
const NM = { mirror: '地板倒影', shadow: '影子', fans: '觀眾', seats: '座椅與看台', arena: '球場建築', hair: '頭髮', people: '兩位球員', floor: '地面', sky: '天空與遠景', bloom: '光暈', fat: '光改用另一種格式', ms2: '抗鋸齒 4→2', ms0: '抗鋸齒關掉', d16: '解析度 2→1.6', d1: '解析度 2→1', plain: '不算光線', none: '什麼都不畫' };
export function words(b, boot) {
  if (!b || !b.ms || !b.ms.all) return ''; const a = b.ms.all, L = Object.keys(b.ms).filter(k => k !== 'all').map(k => [k, r1(a - b.ms[k])]).sort((x, y) => y[1] - x[1]);
  return `手機自己量的（${b.at || ''}）：一張比賽畫面 ${a} 毫秒（60 格要低於 16.6）、送出指令 ${b.cpu}、誤差約 ${b.swing}\n  各部分要花：${L.map(x => `${NM[x[0]] || x[0]} ${x[1]}`).join('、')}\n  真的播放：${Object.keys(b.live).map(k => `${{ all: '照常', ov: '不疊文字層', ui: '不疊選單', pen: '文字層每張重畫' }[k] || k} ${Math.round(1000 / b.live[k])} 格`).join('、')}；閒著 ${Math.round(1000 / b.idle)} 格${b.idle > 28 ? '（省電模式或系統限速）' : ''}\n  繪圖晶片速度：剛打開 ${boot || '-'}、現在 ${b.pace}→${b.pace2}（毫秒，越大越慢${boot && b.pace > boot * 1.25 ? '，手機正在降速' : ''}）`;
}
