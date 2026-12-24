#!/usr/bin/env python3
"""The light on the stadiums (js/arena.js), out of what tools/blender/stadium.py has worked out:
  python3 -I tools/arena_tex.py <workdir> <hard|clay|grass> [size of the pictures]
writes img/arena-<court>-<day|night>.webp (stands, roofs, walls) and img/ground-<court>-<day|night>.webp (the ground inside the walls).
  python3 -I tools/arena_tex.py plaster <clay_plaster_nor_gl.jpg> <painted_plaster_wall_diff.jpg> img/plaster.webp
the fine grain of walls and concrete: r g = slope, b = tone (both from Poly Haven, CC0)."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
def plaster(nor, dif, out, s=1024, size=768):
    n = np.asarray(Image.open(nor).convert('RGB').resize((s, s), Image.LANCZOS), float) / 255 * 2 - 1; a = np.asarray(Image.open(dif).convert('L').resize((s, s), Image.LANCZOS), float)
    big = np.asarray(Image.fromarray(np.tile(a, (3, 3)).astype('uint8')).filter(ImageFilter.GaussianBlur(170)), float)[s:2 * s, s:2 * s]; v = a - big; v = np.clip(.5 + .5 * v / (3.2 * v.std()), 0, 1); n[..., :2] -= n[..., :2].mean((0, 1))
    Image.fromarray((np.dstack([np.clip(n[..., 0] * 1.1 + .5, 0, 1), np.clip(n[..., 1] * 1.1 + .5, 0, 1), v]) * 255 + .5).astype('uint8')).resize((size, size), Image.LANCZOS).save(out, quality=84, method=6)
if sys.argv[1] == 'plaster': plaster(*sys.argv[2:5]); sys.exit()
LMK = 2.2      # (the same number in js/stage.js)
work, surf = sys.argv[1:3]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 0
def fill(a):      # what is empty takes the colour of its neighbours, so that nothing dark bleeds in
    a = a.copy(); m = a.sum(-1) > .004
    for _ in range(24):
        if m.all(): break
        s = np.zeros_like(a); n = np.zeros(m.shape)
        for i, j in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(m, (i, j), (0, 1)); s += np.roll(a, (i, j), (0, 1)) * r[..., None]; n += r
        k = ~m & (n > 0); a[k] = s[k] / n[k][:, None]; m |= k
    a[~m] = a[m].mean(0); return a
def save(a, f, q):
    a = np.clip(a / LMK, 0, 1); a = np.where(a > .0031308, 1.055 * a ** (1 / 2.4) - .055, a * 12.92); im = Image.fromarray((a * 255 + .5).astype('uint8'))
    if size and 'arena' in f: im = im.resize((size, size), Image.LANCZOS)
    im.save(f, quality=q, method=6); print(f, os.path.getsize(f))
for t in ('day', 'night'):
    save(fill(np.load('%s/%s.npy' % (work, t))[::-1]), 'img/arena-%s-%s.webp' % (surf, t), 86)
    save(np.load('%s/ground-%s.npy' % (work, t))[::-1], 'img/ground-%s-%s.webp' % (surf, t), 88)
