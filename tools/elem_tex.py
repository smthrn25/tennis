#!/usr/bin/env python3
"""What the elements draw on the ground (js/stage.js, ELEM): python3 tools/elem_tex.py  ->  img/elem.webp
red: cracks (0 in the middle of a crack), green: clouds, blue: the net of light under water. It repeats in both directions. Own work."""
import numpy as np, os
from PIL import Image
N = 512; R = np.random.default_rng(5); X, Y = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N)
def noise(f, r):      # smooth noise that repeats, f waves across
    g = r.random((f, f)); x, y = X * f, Y * f; i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); a = lambda p, q: g[(j + q) % f, (i + p) % f]
    return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v
def fbm(f, r, o=5): return sum(noise(f * 2 ** k, r) * .5 ** k for k in range(o)) / sum(.5 ** k for k in range(o))
def cells(n, r, wx, wy):      # distance to the border between two cells
    P = r.random((n, 2)); x, y = (X + wx) % 1, (Y + wy) % 1; d1, d2 = np.full((N, N), 9.), np.full((N, N), 9.)
    for px, py in P:
        a, b = np.abs(x - px), np.abs(y - py); d = np.sqrt(np.minimum(a, 1 - a) ** 2 + np.minimum(b, 1 - b) ** 2); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return (d2 - d1) * np.sqrt(n)
w = lambda k: ((fbm(4, R) - .5) * k, (fbm(4, R) - .5) * k)
cr = np.clip(cells(30, R, *w(.16)) * .9, 0, 1); fine = np.clip(cells(150, R, *w(.10)) * 1.1, 0, 1); cr = np.clip(np.minimum(cr, .30 + fine * .9), 0, 1)
g = fbm(3, R, 7); g = (g - g.min()) / (g.max() - g.min()); net = np.maximum((1 - np.clip(cells(26, R, *w(.22)) * 1.15, 0, 1)) ** 4.5, .7 * (1 - np.clip(cells(60, R, *w(.16)) * 1.15, 0, 1)) ** 6)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'elem.webp'); Image.fromarray((np.stack([cr, g, np.clip(net, 0, 1)], -1) * 255 + .5).astype('uint8')).save(out, quality=84, method=6); print(os.path.getsize(out))
