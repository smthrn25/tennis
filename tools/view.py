#!/usr/bin/env python3
"""What stands behind the clay and the grass arena (js/bowl.js, townStrip): old pines on a bank, and the trees round a club, cut out of photographs from Poly Haven (CC0):
circus_maximus_1 and charolettenbrunn_park, the 'Tonemapped JPG' of each (8192 x 4096).
  python3 -I tools/view.py clay  circus_maximus_1.jpg      img/town-clay       [width]
  python3 -I tools/view.py grass charolettenbrunn_park.jpg img/town-grass      [width]
writes <out>-day.webp and <out>-night.webp: 130 degrees wide, from 2 below the horizon up to 26 (clay) or 32 (grass); colour already multiplied by how much stands there, the air's own glow added."""
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, map_coordinates, distance_transform_edt
Image.MAX_IMAGE_PIXELS = None
kind, src, out = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 2560
# middle: which part of the photograph lies in the middle (of 1); scale: degrees of the photograph for one degree here; lift: raises the horizon a little
CF = dict(clay=dict(mid=.7475, scale=1.246, hi=26, sky=(.50, .33), lift=0.), grass=dict(mid=.856, scale=1.66, hi=32, sky=(.66, .44), lift=0.))[kind]
SPAN, LO, HI = 130., -2., CF['hi']; H = round(W * (HI - LO) / SPAN); ph = np.asarray(Image.open(src).convert('RGB'), 'f') / 255; h, w = ph.shape[:2]
ph = np.dstack([gf(ph[..., i], (max(.3, CF['scale'] * w / 360 * SPAN / W * .42),) * 2, mode=('nearest', 'wrap')) for i in range(3)])
az = (np.arange(W) + .5) / W * SPAN - SPAN / 2; el = HI - (np.arange(H) + .5) / H * (HI - LO); X = (CF['mid'] + az * CF['scale'] / 360) * w; Y = (.5 - (el * CF['scale'] - CF['lift']) / 180) * h
g = [a.ravel() for a in np.meshgrid(Y, X, indexing='ij')]; c = np.dstack([map_coordinates(ph[..., i], g, order=1, mode='grid-wrap').reshape(H, W) for i in range(3)]); y, x = np.mgrid[0:H, 0:W].astype('f'); x /= W; y = HI - y / H * (HI - LO)
lum = c @ np.array([.3, .59, .11], 'f'); hi, lo = CF['sky']; al = np.clip((hi - lum) / (hi - lo), 0, 1); sat = c[..., 0] - c[..., 2]; al = np.maximum(al, np.clip((sat - .10) / .08, 0, 1)); al = np.maximum(al, np.clip((c[..., 1] - c[..., 2] - .06) / .06, 0, 1))
# below the line where the ground or a house begins nothing of the sky can be seen
P = dict(clay=[(0, 4.4), (.12, 5.2), (.5, 5.), (.6, 4.6), (.64, 3.6), (.74, 2.4), (.80, 2.), (.82, 7.), (1, 7.)], grass=[(0, 4), (.2, 1), (.32, 1.4), (.45, 3.4), (.53, 5.8), (.55, 7.4), (.61, 7.4), (.66, 6.8), (.735, 6.8), (.75, 7.8), (.77, 7.6), (.80, 6.6), (1, 6.)])[kind]
line = np.interp(x[0], *zip(*P)); al = np.where(y < line, 1, al); al = al * al * (3 - 2 * al); top = dict(clay=[(0, 13), (.03, 17), (.21, 18), (.24, 24), (.6, 24), (.62, 20), (.74, 18), (.75, 13), (1, 13)], grass=[(0, 40), (1, 40)])[kind]; al = np.where(y > np.interp(x[0], *zip(*top)), 0, al)
q = distance_transform_edt(al < .97, return_distances=False, return_indices=True); near = c[q[0], q[1]]      # (a leaf with sky behind it takes the colour of the next one that is all leaf)
lin = lambda q: np.where(q > .04045, ((q + .055) / 1.055) ** 2.4, q / 12.92); srgb = lambda q: np.where(q > .0031308, 1.055 * np.maximum(q, 1e-7) ** (1 / 2.4) - .055, q * 12.92); hx = lambda s: lin(np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]))
near = lin(near); A = al[..., None]; up = np.maximum(y, 0)[..., None]
def save(q, name):
    q = np.clip(srgb(np.maximum(q, 0)), 0, 1); Image.fromarray((np.dstack([q, np.clip(al, 0, 1)]) * 255 + .5).astype('uint8')).save(name, quality=80, method=6, exact=True); print(name, (W, H), os.path.getsize(name) // 1024, 'KB')
# day: the photographs were taken under clouds; here the sun shines on the leaves from behind whoever looks
relief = np.clip((lum - gf(lum, 9)) * 5 + .5, 0, 1)[..., None]; d = near ** .86 * dict(clay=np.array([1.75, 1.62, 1.15]), grass=np.array([1.55, 1.55, 1.0]))[kind] * (.72 + .75 * relief); air = hx('#c4ddec'); d = np.maximum(d * 1.12 - .012, 0) * .95 + air * .045; save(d * A, out + '-day.webp')
# night: what the stadium throws at the trees, lamps under them, the glow of a town behind
n = near * np.array([.055, .085, .14]) + .0035 * np.array([.5, .9, 1.7]); warm, cool = hx('#ffb868'), hx('#dfe9ff'); spill = near * cool * dict(clay=.62, grass=.36)[kind] * np.exp(-np.maximum(up - 6, 0) / 7); n = n + spill; rn = np.random.default_rng(7)
def lamp(px, py, sx, sy, k, col=warm): global n; f = np.exp(-(((x - px) * SPAN / sx) ** 2 + ((y - py) / sy) ** 2)); n = n + near * col * (k * f)[..., None]
glows = []
if kind == 'clay':
    for px, py in ((.115, 6), (.15, 6.4), (.20, 6.5), (.295, 7), (.375, 7), (.44, 7.4), (.515, 7), (.57, 6.6), (.625, 6.2), (.675, 5.6), (.705, 5.6)): lamp(px, py + 5, 3.2, 8., 3.4 * rn.uniform(.7, 1.2)); glows.append((px + .004, py - .6, 1.3))
    for px in (.83, .87, .91, .95, .99): lamp(px, 6, 3.6, 5, 1.5)
    for px in (.545, .60): lamp(px, 7.5, 4, 3, 1.8)
else:
    for px, py in ((.03, 7), (.10, 8), (.175, 6), (.27, 4), (.33, 5), (.42, 5), (.53, 8), (.62, 9), (.70, 10), (.86, 10), (.95, 11)): lamp(px, py + 4, 4.2, 8., 2.3 * rn.uniform(.6, 1.2)); glows.append((px, py - 1.6, 1.0))
    for px, py in ((.572, 8.), (.586, 7.6), (.722, 7.), (.735, 6.6), (.752, 7.4), (.762, 7.4), (.79, 6.6), (.455, 5.2), (.533, 5.6)): glows.append((px, py, .62)); lamp(px, py, 2.6, 2.2, 5.)
haze = (hx('#f0a868') * .030 * np.exp(-up / 2.6) + hx('#5f86c4') * .034 * np.exp(-up / 9)); n = n * A ** 1.8 + haze * (1 - .75 * A)
for px, py, k in glows: r2 = ((x - px) * SPAN) ** 2 + (y - py) ** 2; n = n + (warm * k)[None, None] * (.9 * np.exp(-r2 / .012) + .05 * np.exp(-r2 / .5) + .012 * np.exp(-r2 / 5))[..., None]
save(n, out + '-night.webp')
