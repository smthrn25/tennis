#!/usr/bin/env python3
"""Pictures for the house of the menus (js/villa.js):
  python3 -I tools/villa_tex.py plaster <clay_plaster_nor_gl.jpg> <painted_plaster_wall_diff.jpg> img/plaster.webp   trowelled plaster: r g = slope, b = tone (both from Poly Haven, CC0)
  python3 -I tools/villa_tex.py css img/plaster.webp img/plast.webp                                                    the same for the style sheet
  python3 -I tools/villa_tex.py gobo img/gobo-                                                                        what stands between the sun and the walls: fence, olive (own work)
  python3 -I tools/villa_tex.py palm <picture by tools/blender/villa.py gobo> img/gobo-palm.webp                      the same: a palm
  python3 -I tools/villa_tex.py light <workdir>/lm.npy img/villa-lm.webp                                              the light map written by tools/blender/villa.py"""
import sys, math, random, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
def plaster(nor, dif, out, s=1024, size=768):
    n = np.asarray(Image.open(nor).convert('RGB').resize((s, s), Image.LANCZOS), float) / 255 * 2 - 1; a = np.asarray(Image.open(dif).convert('L').resize((s, s), Image.LANCZOS), float)
    big = np.asarray(Image.fromarray(np.tile(a, (3, 3)).astype('uint8')).filter(ImageFilter.GaussianBlur(170)), float)[s:2 * s, s:2 * s]; v = a - big; v = np.clip(.5 + .5 * v / (3.2 * v.std()), 0, 1); n[..., :2] -= n[..., :2].mean((0, 1))
    Image.fromarray((np.dstack([np.clip(n[..., 0] * 1.1 + .5, 0, 1), np.clip(n[..., 1] * 1.1 + .5, 0, 1), v]) * 255 + .5).astype('uint8')).resize((size, size), Image.LANCZOS).save(out, quality=84, method=6)
def gobo(out, n=512, ss=4):
    N = n * ss; rnd = random.Random(5); L = []
    # the fence around a court: diamonds, tileable
    im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); m = 8; c = N / m; w = int(N * .0052)
    for i in range(-m, 2 * m + 1): d.line([(i * c, 0), (i * c + N, N)], fill=255, width=w); d.line([(i * c, 0), (i * c - N, N)], fill=255, width=w)
    for i in range(m + 1):
        for j in range(m * 2 + 1): x, y = i * c + (c / 2 if j % 2 else 0), j * c / 2; r = w * .9; d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    L.append(im.resize((n, n), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.9)))
    # olive: thin twigs with narrow leaves, denser towards one corner
    im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im)
    for i in range(34):
        x, y = N * rnd.uniform(-.05, 1.0) ** 1, N * rnd.uniform(-.1, .85) ** 1; a = rnd.uniform(.2, 1.3); keep = (1 - x / N) * .55 + (1 - y / N) * .65
        if keep < .42: continue
        le = N * rnd.uniform(.16, .30); px, py = x, y
        for k in range(26):
            a += rnd.uniform(-.09, .10); qx, qy = px + math.cos(a) * le / 26, py + math.sin(a) * le / 26; d.line([(px, py), (qx, qy)], fill=255, width=max(2, int(N * .003)))
            for s in (-1, 1):
                b = a + s * rnd.uniform(.5, 1.0); q = N * rnd.uniform(.030, .050); w = q * .15; ex, ey = qx + math.cos(b) * q, qy + math.sin(b) * q; mx, my = (qx + ex) / 2, (qy + ey) / 2; d.polygon([(qx, qy), (mx - math.sin(b) * w, my + math.cos(b) * w), (ex, ey), (mx + math.sin(b) * w, my - math.cos(b) * w)], fill=255)
            px, py = qx, qy
    L.append(im.resize((n, n), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.9)))
    for im, k in zip(L, ('fence', 'olive')): im.save(out + k + '.webp', quality=80, method=6)
def palm(src, out): a = Image.open(src).convert('L').filter(ImageFilter.GaussianBlur(3.4)).resize((512, 512), Image.LANCZOS); d = ImageDraw.Draw(a); d.rectangle([0, 0, 511, 511], outline=0, width=2); a.convert('RGB').save(out, quality=80, method=6)
def css(src, out, n=320):      # the same plaster as a grey tile for the pages that have no wall behind them (background-blend-mode: hard-light)
    a = np.asarray(Image.open(src).convert('RGB').resize((n, n), Image.LANCZOS), float) / 255; nx, ny, t = a[..., 0] - .5, a[..., 1] - .5, a[..., 2] - .5; v = -nx * .42 * 1.0 + ny * .52 * 1.0; v -= v.mean(); v = .5 + v * .30 + (t - t.mean()) * .03; Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype('uint8')).convert('RGB').save(out, quality=72, method=6)
LMK = 1.4      # (the same number in js/villa.js)
def light(src, out):
    a = np.load(src)[::-1]; q = np.stack([np.roll(np.roll(a, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)]); med = np.median(q, 0); L = lambda v: v.mean(-1, keepdims=True); a = np.where(np.abs(L(a) - L(med)) > .12 * L(med) + .004, med, a); a = np.clip(a / LMK, 0, 1);      # (single bright or dark grains go)
    a = np.where(a > .0031308, 1.055 * a ** (1 / 2.4) - .055, a * 12.92); Image.fromarray((a * 255 + .5).astype('uint8')).save(out, quality=90, method=6)
{'plaster': plaster, 'gobo': gobo, 'palm': palm, 'css': css, 'light': light}[sys.argv[1]](*sys.argv[2:]); print(*[(f, os.path.getsize(f)) for f in ([sys.argv[-1]] if sys.argv[1] != 'gobo' else [sys.argv[-1] + k + '.webp' for k in ('fence', 'olive')])])
