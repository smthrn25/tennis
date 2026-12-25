#!/usr/bin/env python3
"""The pictures of tools/fx/sim.py on one sheet:  python3 tools/fx/bake.py <folder with burst.npz, ground.npz, wisp.npz, fire.npz> img/puffs.webp      (needs numpy, scipy, Pillow)
16 x 8 cells of 128 points, two rows for each book of 32 pictures. Dust and mist: green how much covers, red the light from above, blue the light from the right.
Fire: green how much burns, red how hot, blue the soot. Every picture fills its cell: how the thing grows is given back as numbers (GROW in js/vfx.js)."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
src, out = sys.argv[1:3]; C, PAD = 128, 5; S = np.zeros((8 * C, 16 * C, 3), np.float32)
def grown(e):      # e: how far it reaches in each picture; a curve just above that: r(k) = a + (1 - a) (1 - (1 - k)^p), k = time; -> radii, a, p
    k = (np.arange(32) / 31) ** 1.35; best = None; m = np.maximum.accumulate(e); R = m[-1]
    for p in np.arange(1.0, 9.0, 0.25):
        g = 1 - (1 - k) ** p
        for a in np.arange(0.08, 0.7, 0.02):
            r = a + (1 - a) * g; f = (m / R / r).max()
            if f > 1.02: continue
            c = float((r - m / R).sum()); best = min(best, (c, p, a)) if best else (c, p, a)
    c, p, a = best; return R * (a + (1 - a) * (1 - (1 - k) ** p)), a, p
def fill(v, w, rest=0.85):      # where nothing is the light is guessed from what is near, softly: a hard edge there would show through in the green of the finished file
    a, b = np.zeros_like(w), np.zeros_like(w)
    for r, c in ((0, 1.0), (1.5, 0.3), (4, 0.08), (9, 0.02), (20, 0.006)): a += c * (G(v * w, r) if r else v * w); b += c * (G(w, r) if r else w)
    return (a + rest * 2e-4) / (b + 2e-4)
def cut(a, x0, y0, w, h): return np.asarray(Image.fromarray(a).transform((C - 2 * PAD, C - 2 * PAD), Image.EXTENT, (x0, y0, x0 + w, y0 + h), Image.BICUBIC)) if w < (C - 2 * PAD) * 1.2 else np.asarray(Image.fromarray(a).resize((C - 2 * PAD, C - 2 * PAD), Image.LANCZOS, box=(x0, y0, x0 + w, y0 + h)))
for b, name in enumerate(('burst', 'ground', 'wisp', 'fire')):
    P = np.flip(np.load(f'{src}/{name}.npz')['P'].astype(np.float32).transpose(0, 2, 1, 3), 1); n, N = P.shape[:2]; X = np.arange(N)      # (now: picture, down, right, what)
    D = P[..., 0] if name != 'fire' else np.maximum(P[..., 0], P[..., 2] * 0.5); lev = 0.03; floor = N - 1 - 0.12 * N; c = (N - 1) / 2; yc = {'ground': floor, 'fire': N - 1 - 0.20 * N}.get(name, c)
    def reach(d):
        y, x = np.where(d > lev)
        if not len(x): return 0
        if name == 'ground': return max(np.abs(x - c).max(), (floor - y).max())
        if name == 'fire': return max(np.abs(x - c).max() / 0.62, (yc - y).max() / 1.65, (y - yc).max() / 0.35)
        return np.sqrt((x - c) ** 2 + (y - yc) ** 2).max() * 0.94
    r, a, p = grown(np.array([reach(d) for d in D]) + 1.5); print(name, 'start %.2f power %.2f' % (a, p), 'size at the end %.2f of the box' % (2 * r[-1] / N))
    for i in range(n):
        R = float(r[i]); box = (c - R, floor + 1 - R, 2 * R, R) if name == 'ground' else (c - 0.62 * R, yc - 1.65 * R, 1.24 * R, 2 * R) if name == 'fire' else (c - R, yc - R, 2 * R, 2 * R); q = P[i]
        if name == 'fire': ch = [np.clip(fill(q[..., 1] / 1.4, np.clip(q[..., 0], 0, 1), 0.0), 0, 1), np.clip(q[..., 0] / 0.9, 0, 1), np.clip(q[..., 2] / 0.45, 0, 1)]
        else: ch = [fill(q[..., 1], q[..., 0]), q[..., 0], fill(q[..., 2], q[..., 0])]
        yy, xx = (b * 2 + i // 16) * C + PAD, (i % 16) * C + PAD; e = np.minimum(np.arange(C - 2 * PAD), np.arange(C - 2 * PAD)[::-1]) / 5; e = np.clip(e, 0, 1); m = e[None] * (e[:, None] if name != 'ground' else np.clip(np.arange(C - 2 * PAD) / 5, 0, 1)[:, None])
        for k in range(3): v = cut(ch[k].astype(np.float32), *box); S[yy:yy + C - 2 * PAD, xx:xx + C - 2 * PAD, k] = v * (m if k == 1 or (name == 'fire' and k == 2) else 1)
    if name != 'fire':      # the light goes on over the edge of a cell
        for y in range(2):
            for x in range(16):
                q = S[(b * 2 + y) * C:(b * 2 + y + 1) * C, x * C:(x + 1) * C]
                for k in (0, 2): q[..., k] = np.pad(q[PAD:-PAD, PAD:-PAD, k], PAD, mode='edge')
Image.fromarray((np.clip(S, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out, quality=88, method=6)
import os; print(out, os.path.getsize(out) // 1024, 'KB')
