// A picture that has gone to the graphics chip used to stay in memory a second time, unpacked: about 180 MB of them in a match, and an iPhone that runs out of memory throws the whole game
// away (v140). Once every texture that uses it has been sent, the picture is closed and only its file is kept (packed, a few hundred KB). If the chip ever loses what it had, or a texture
// that was thrown out comes back, the picture is unpacked again.
const file = new WeakMap(), make = typeof createImageBitmap === 'function' ? createImageBitmap.bind(globalThis) : null, all = new Map();      // (all: source -> its textures)
export const SPARE = { on: !!make, closed: 0, back: 0, bytes: 0 };
// from now on it is known which file a picture came from
export function spareStart() { if (make) globalThis.createImageBitmap = (b, ...a) => make(b, ...a).then(i => { if (b instanceof Blob) file.set(i, [b, a]); return i; }); }
const again = e => { const t = e.target; if (!t.userData.gone) unpack(t.source); };
// every picture of a model that has been loaded
export function spare(root) {
  if (!SPARE.on || !root) return; root.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k]; if (!t || !t.isTexture || !file.has(t.source.data)) continue; let s = all.get(t.source); if (!s) all.set(t.source, s = new Set()); if (!s.has(t)) { s.add(t); t.addEventListener('dispose', again); } } });
}
// now and then, when nothing is going on
export function spareTidy(r) {
  if (!SPARE.on || r.getContext().isContextLost()) return; const P = r.properties;
  for (const [s, T] of all) { const i = s.data, f = file.get(i); if (!f) continue; let sent = true; for (const t of T) { const q = P.has(t) ? P.get(t) : null; if (!q || !q.__webglTexture || q.__version !== t.version) { sent = false; break; } } if (!sent) continue;
    const w = i.width, h = i.height; s.data = { width: w, height: h, complete: false, file: f }; i.close(); SPARE.closed++; SPARE.bytes += w * h * 4; }      // (complete: three.js leaves a picture alone that is not there yet)
}
async function unpack(s) {
  const d = s.data; if (!d || !d.file || d.busy) return; d.busy = true;
  try { const i = await make(d.file[0], ...d.file[1]), T = all.get(s); file.set(i, d.file); s.data = i; SPARE.back++; SPARE.bytes -= i.width * i.height * 4; if (T) for (const t of T) t.needsUpdate = true; } catch (e) { d.busy = false; console.warn('picture', e); }
}
export function spareBack() { for (const s of all.keys()) unpack(s); }
// these will not be needed any more
export function spareDrop(t) { t.userData.gone = true; const s = all.get(t.source); if (s) { s.delete(t); if (!s.size) all.delete(t.source); } t.dispose(); }
