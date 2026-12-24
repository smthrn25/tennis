#!/usr/bin/env python3
"""The light on the arenas (js/arena.js), out of what tools/blender/arena.py has worked out:
  python3 -I tools/arena_tex.py <workdir> <hard|clay|grass> [size of the pictures]
writes img/arena-<court>-<day|night>.webp (stands, walls, arcades) and img/ground-<court>-<day|night>.webp (the ground inside the walls)."""
import sys, os
import numpy as np
from PIL import Image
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
