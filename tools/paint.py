# What the interface is made of (human edition, v103): the ground of a real court and the paint on it. Everything is worked out here, nothing is photographed.
#   python3 tools/paint.py ground             -> img/court.webp, clay.webp, grass.webp (the three grounds, neutral grey, tiles), img/wear.png (where paint has gone, tiles), img/shade.webp (the shadow of palm leaves)
#   python3 tools/paint.py title 網球 對決     -> img/title.webp (the name, sprayed)      (a line per word; needs fonttools + brotli, takes the letters from fonts/paint.woff2)
#   python3 tools/paint.py stencils DIR        -> img/spray.webp from the pictures tools/stencils.js took of the players (DIR: the ones chosen by eye, under the names used in stencils()), and the css for it on the screen
#   python3 tools/paint.py cover WIDE TALL ICON BALL -> img/cover.webp, cover-tall.webp, ball.webp and the icons, from the pictures of tools/blender/cover.py
import sys, os, io, glob, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'img')
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fld(h, w, s, seed, wrap=False):      # soft noise, spread evenly over 0..1 (wrap: it repeats)
    a = nd.gaussian_filter(np.random.default_rng(seed).standard_normal((h, w)), s, mode='wrap' if wrap else 'reflect'); k = np.argsort(np.argsort(a.ravel())).reshape(h, w); return k / (h * w - 1.0)
def u8(a): return (np.clip(a, 0, 1) * 255 + .5).astype('u1')

# ---- the ground ---- neutral grey, laid over the colour of the court (background-blend-mode: hard-light)
def save(v, name, q): v = v - v.mean() + .5; Image.fromarray(u8(v)).convert('RGB').save(f'{OUT}/{name}.webp', quality=q, method=6)
def bumps(n, R, L):      # grains of a few sizes, lit from the upper left
    h = sum(w * nd.gaussian_filter(R.standard_normal((n, n)), s, mode='wrap') * s for s, w in L); l = -(nd.sobel(h, 1, mode='wrap') * .7 + nd.sobel(h, 0, mode='wrap')); return l / l.std()
def court(n=512):      # hard court: sand under paint; the roller has left soft bands
    R = np.random.default_rng(7); l = bumps(n, R, ((.75, 1.), (1.3, .9), (2.4, .28))); pit = nd.gaussian_filter(np.clip((fld(n, n, 1., 8, 1) - .970) / .03, 0, 1), .6, mode='wrap'); spark = np.clip((fld(n, n, .7, 9, 1) - .986) / .014, 0, 1)
    band = nd.gaussian_filter1d(nd.gaussian_filter1d(R.standard_normal((n, n)), 26, 0, mode='wrap'), 5, 1, mode='wrap'); band /= band.std()
    save(.5 + .050 * np.tanh(l * .8) - .12 * pit + .09 * spark + .011 * band + .03 * (fld(n, n, 60, 10, 1) - .5), 'court', 58)
def clay(n=512):      # clay: brick dust, loose grains with their shadow, and the marks of the drag net
    R = np.random.default_rng(27); l = bumps(n, R, ((.7, 1.), (1.2, .5))); y = np.arange(n) / n; w = nd.gaussian_filter(R.standard_normal((n, n)), 40, mode='wrap'); w = w / w.std() * 5
    line = np.random.default_rng(28).standard_normal(n); line = nd.gaussian_filter1d(line, 1.1, mode='wrap'); line /= line.std(); yy = (np.arange(n)[:, None] + w) % n; i = yy.astype(int) % n; t = yy - np.floor(yy); drag = line[i] * (1 - t) + line[(i + 1) % n] * t
    g = np.clip((fld(n, n, 1.15, 29, 1) - .984) / .012, 0, 1); sh = np.roll(np.roll(g, 2, 0), 2, 1)
    save(.5 + .040 * np.tanh(l * .8) + .022 * drag * (.35 + .65 * fld(n, n, 30, 30, 1)) + .17 * g - .15 * sh * (1 - g) + .05 * (fld(n, n, 60, 31, 1) - .5), 'clay', 54)
def grass(n=512, S=2):      # grass: a few thousand blades, the lower ones in the dark
    R = np.random.default_rng(37); N = n * S; im = Image.new('L', (N, N), 70); d = ImageDraw.Draw(im)
    for k in range(15000):
        u = k / 15000; x, y = R.uniform(0, N, 2); a = -np.pi / 2 + R.normal(0, .55); L = R.uniform(9, 20) * S; v = np.clip(72 + 74 * u + R.normal(0, 17), 0, 255); bx = R.normal(0, .22); ex, ey = x + np.cos(a) * L, y + np.sin(a) * L; mx, my = x + np.cos(a + bx) * L * .55, y + np.sin(a + bx) * L * .55; wd = R.uniform(.8, 1.5) * S
        for ox in (0, N if x < N / 2 else -N):
            for oy in (0, N if y < N / 2 else -N): px, py = -np.sin(a) * wd, np.cos(a) * wd; q = [(x + ox - px, y + oy - py), (mx + ox - px * .8, my + oy - py * .8), (ex + ox, ey + oy), (mx + ox + px * .8, my + oy + py * .8), (x + ox + px, y + oy + py)]; d.polygon(q, fill=int(v)); d.line([q[1], q[2]], fill=int(min(255, v + 26)), width=1)
    v = np.asarray(im.resize((n, n), Image.LANCZOS)) / 255.; v = (v - v.mean()) / v.std(); save(.5 + .080 * np.tanh(v * .8) + .05 * (fld(n, n, 30, 38, 1) - .5), 'grass', 44)
def wear(n=512):
    # where paint has gone: tiny chips where the grains come through, a few larger worn places, thin scratches; more of it in some parts than in others
    R = np.random.default_rng(17); big = fld(n, n, 44, 18, 1); f = fld(n, n, .85, 19, 1); m = fld(n, n, 2.2, 20, 1); L = fld(n, n, 6, 21, 1); k = sm(big, .35, 1.)
    a = np.clip((f - (.9965 - .035 * k ** 2)) / .008, 0, 1); a = np.maximum(a, np.clip((m - (.9995 - .013 * k ** 3)) / .003, 0, 1)); a = np.maximum(a, np.clip((L * .8 + f * .2 - .972) / .016, 0, 1) * (f > .4))
    im = Image.new('L', (n * 2, n * 2)); d = ImageDraw.Draw(im)
    for _ in range(15):
        x, y, t, l = R.uniform(0, 2 * n), R.uniform(0, 2 * n), R.uniform(-.5, .5) + (np.pi / 2 if R.random() < .3 else 0), R.uniform(16, 80)
        for ox in (-2 * n, 0, 2 * n):
            for oy in (-2 * n, 0, 2 * n): d.line([x + ox, y + oy, x + ox + l * np.cos(t), y + oy + l * np.sin(t)], fill=int(R.uniform(80, 190)), width=int(R.integers(1, 3)))
    s = np.asarray(im.resize((n, n), Image.LANCZOS)) / 255. * (fld(n, n, 1.6, 22, 1) > .4); q = np.round(np.clip(np.maximum(a, s * .8), 0, 1) * 3)
    im = Image.fromarray(q.astype('u1'), 'P'); im.putpalette([255, 255, 255] * 4); im.save(f'{OUT}/wear.png', transparency=bytes([0, 85, 170, 255]), optimize=True, bits=2)
def shade(w=768, h=512):
    # a few palm leaves high above the ground: soft, softer the further out
    R = np.random.default_rng(5); S = 2; im = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(im)
    def leaf(x, y, a, L, bend, n=26):
        px, py = x * S, y * S; st = L * S / n
        for i in range(n):
            t = i / n; a += bend / n; nx, ny = px + np.cos(a) * st, py + np.sin(a) * st; d.line([px, py, nx, ny], fill=255, width=int(max(2, (1 - t) * 6 * S))); ln = L * S * .40 * np.sin(np.pi * min(1, .10 + t * .92)) ** .7
            for s in (-1, 1):
                b = a + s * (1.0 - .45 * t) + R.uniform(-.09, .09); ex, ey = nx + np.cos(b) * ln, ny + np.sin(b) * ln; mx, my = nx + np.cos(b - s * .10) * ln * .5, ny + np.sin(b - s * .10) * ln * .5; wd = 3.3 * S * (1 - .4 * t); ox, oy = -np.sin(b) * wd, np.cos(b) * wd
                d.polygon([(nx - ox * .4, ny - oy * .4), (mx - ox, my - oy), (ex, ey), (mx + ox, my + oy), (nx + ox * .4, ny + oy * .4)], fill=255)
            px, py = nx, ny
    for a, L, b in ((.30, 520, .55), (1.05, 420, .45), (-.30, 430, .5)): leaf(-30, 40, a, L, b)
    for a, L, b in ((2.85, 440, -.5), (3.6, 380, -.5)): leaf(w + 20, h * .72, a, L, b)
    a = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.; k = np.abs(np.linspace(0, 1, w)[None, :] - .5) * 2; v = nd.gaussian_filter(a, 3.4) * k + nd.gaussian_filter(a, 6.5) * (1 - k)
    r = Image.new('RGBA', (w, h), (3, 8, 40, 0)); r.putalpha(Image.fromarray(u8(v * 1.1))); r.resize((w // 2, h // 2), Image.LANCZOS).save(f'{OUT}/shade.webp', quality=30, alpha_quality=60, method=6)

# ---- two cans of paint through a cut-out: black for the shape, white for the light on it. al: the shape, l: how light it is; -> how much paint, share of white ----
def spray(al, l, t=.70, t2=.62, seed=3, pad=26, mist=1.):
    al = np.pad(al, pad); l = np.pad(l, pad); h, w = al.shape; g = nd.gaussian_filter; L = np.where(al > .02, g(l * al, 1.6) / np.maximum(g(al, 1.6), 1e-3), 0); f = fld(h, w, .8, seed); m = fld(h, w, 2.2, seed + 1); c = fld(h, w, 26, seed + 2)
    ed = (f - .5) * .16 + (m - .5) * .10      # (the edge of the paint is never quite clean)
    W = sm(L + ed * .7, t, t + .05) * sm(al, .4, .6); K = sm(g(al, .8) + ed, .42, .58) * (1 - sm(L + ed * .7, t2, t2 + .05))
    hw, hk = (g(x, 9) * .55 + g(x, 22) * .45 for x in (W, K)); mw = np.clip(hw * 1.5 - f * 1.25, 0, 1) * .9 + hw * .12; mk = np.clip(hk * 1.5 - fld(h, w, .8, seed + 5) * 1.25, 0, 1) * .9 + hk * .12      # what drifts past the cut-out: a mist and single drops
    thin = 1 - .20 * sm(f, .55, .95) * (.4 + .6 * c) - .10 * c; chip = sm(fld(h, w, 1.3, seed + 7), .965, .985) * .75      # thick here, thin there, gone in places
    aw = np.maximum(W, mw * (1 - K) * mist) * thin * (1 - chip); ak = np.maximum(K, mk * (1 - W) * mist) * thin * (1 - chip * .8); a = aw + ak * (1 - aw); return np.clip(a, 0, 1), np.where(a > 0, aw / np.maximum(a, 1e-4), 0)
def ink(a, col, k=(10, 14, 34)): rgb = col[..., None] * np.array([255, 255, 250.]) + (1 - col[..., None]) * np.array(k, float); q = np.dstack([rgb, a * 255]).astype('u1'); q[q[..., 3] < 10] = 0; return Image.fromarray(q, 'RGBA')

# ---- the name of the game ----
def title(rows, px=236):
    from fontTools.ttLib import TTFont
    f = TTFont(os.path.join(HERE, '..', 'fonts', 'paint.woff2')); f.flavor = None; b = io.BytesIO(); f.save(b); S = 2; F = ImageFont.truetype(io.BytesIO(b.getvalue()), px * S); lh = int(px * 1.0); n = max(len(r) for r in rows); w, h = int(px * 1.01 * n) + 24, lh * len(rows) + 76
    im = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(im)
    for i, r in enumerate(rows):
        for j, ch in enumerate(r): bb = d.textbbox((0, 0), ch, font=F); cx = (12 + (j + .5) * px * 1.0) * S; cy = (12 + (i + .5) * lh) * S; d.text((cx - (bb[0] + bb[2]) / 2, cy - (bb[1] + bb[3]) / 2), ch, font=F, fill=255)
    a = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.; a = np.maximum(a, 0)
    # where too much paint went on it has run down
    R = np.random.default_rng(12); dr = Image.new('L', (w * S, h * S)); D = ImageDraw.Draw(dr); low = lambda x: np.where(a[:, x] > .8)[0].max(initial=0)
    for x in sorted(R.choice(np.arange(20, w - 20), 9, replace=False)):
        y = low(x)
        if y < lh * (len(rows) - 1) or min(low(x - 5), low(x + 5)) < y - 6: continue
        L = R.uniform(16, 58); r = R.uniform(2.6, 4.4); D.rounded_rectangle([(x - r) * S, (y - 10) * S, (x + r) * S, (y + L) * S], r * S, fill=255); D.ellipse([(x - r * 1.35) * S, (y + L - r * 2.4) * S, (x + r * 1.35) * S, (y + L + r * .6) * S], fill=255)
    a = np.maximum(a, np.asarray(dr.resize((w, h), Image.LANCZOS)) / 255.); fat = sm(nd.gaussian_filter(nd.grey_dilation(a, footprint=np.hypot(*np.mgrid[-7:8, -7:8]) < 7.2), 1.2), .4, .6)
    q = ink(*spray(fat, a * .97 + .02, .62, .56, 40, 22, .9)); q.save(f'{OUT}/title.webp', quality=60, alpha_quality=70, method=6); print('title', q.size, os.path.getsize(f'{OUT}/title.webp') // 1024, 'KB')

# ---- the stencils ----
def load(f, H, box=None):      # a picture straight from the graphics card: premultiplied, upside down, linear
    n = int((os.path.getsize(f) / 4) ** .5); a = np.fromfile(f, 'u1').reshape(n, n, 4)[::-1].astype(float) / 255; ys, xs = np.where(a[..., 3] > .3); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; al = a[..., 3]; l = ((a[..., :3] / np.maximum(al, 1e-3)[..., None]) @ np.array([.3, .59, .11])) ** (1 / 2.2) * (al > .02); return fit(al, l, H)
def fit(al, l, H): r = lambda x: np.asarray(Image.fromarray(u8(x)).resize((max(8, round(H * x.shape[1] / x.shape[0])), H), Image.LANCZOS)).astype(float) / 255; return r(al), r(l)
def pic(f, H, rot=0, k=1.):
    a = np.asarray(Image.open(f).convert('RGBA').rotate(rot, resample=Image.BICUBIC, expand=True)).astype(float) / 255; ys, xs = np.where(a[..., 3] > .3); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; return fit(a[..., 3], (a[..., :3] @ np.array([.3, .59, .11])) ** (1 / k) * (a[..., 3] > .02), H)
def vec(w, h, fn, k=1., S=3):      # drawn: black where the shape is, white where the light is
    A = Image.new('L', (w * S, h * S)); B = Image.new('L', (w * S, h * S)); fn(ImageDraw.Draw(A), ImageDraw.Draw(B), S); r = lambda x: np.asarray(x.resize((round(w * k), round(h * k)), Image.LANCZOS)).astype(float) / 255; al = r(A); return al, (r(B) * .95 + .02) * (al > .02)
def ballv(a, b, cx, cy, r, S):
    a.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=255); b.ellipse([(cx - r * .93) * S, (cy - r * .93) * S, (cx + r * .70) * S, (cy + r * .70) * S], fill=255); w = int(r * .16 * S)
    b.arc([(cx - r * 2.05) * S, (cy - r * 1.05) * S, (cx - r * .30) * S, (cy + r * 1.05) * S], -62, 62, fill=0, width=w); b.arc([(cx + r * .30) * S, (cy - r * 1.05) * S, (cx + r * 2.05) * S, (cy + r * 1.05) * S], 118, 242, fill=0, width=w)
def cup(a, b, S):
    p = lambda *q: [(x * S, y * S) for x, y in q]
    a.polygon(p((62, 20), (238, 20), (232, 96), (214, 150), (184, 184), (166, 196), (166, 262), (134, 262), (134, 196), (116, 184), (86, 150), (68, 96)), 255)
    for x0, x1 in ((14, 104), (196, 286)): a.arc([x0 * S, 34 * S, x1 * S, 134 * S], 0, 360, fill=255, width=15 * S)
    a.polygon(p((104, 262), (196, 262), (206, 290), (94, 290)), 255); a.rectangle([70 * S, 290 * S, 230 * S, 350 * S], fill=255); a.rectangle([58 * S, 342 * S, 242 * S, 362 * S], fill=255); a.ellipse([54 * S, 8 * S, 246 * S, 34 * S], fill=255)
    b.polygon(p((78, 34), (128, 36), (126, 150), (136, 180), (120, 172), (98, 142), (84, 96)), 255); b.polygon(p((140, 200), (149, 200), (149, 260), (140, 260)), 255); b.polygon(p((112, 266), (150, 266), (150, 286), (104, 286)), 255); b.rectangle([80 * S, 296 * S, 150 * S, 338 * S], fill=255); b.ellipse([66 * S, 13 * S, 234 * S, 28 * S], fill=255); b.arc([20 * S, 40 * S, 98 * S, 128 * S], 130, 275, fill=255, width=5 * S); b.polygon(p((206, 50), (218, 50), (212, 100), (200, 128)), 255)
def target(a, b, S):
    for r, w in ((160, 26), (98, 24)): a.ellipse([(170 - r) * S, (170 - r) * S, (170 + r) * S, (170 + r) * S], outline=255, width=w * S); b.ellipse([(170 - r) * S, (170 - r) * S, (170 + r) * S, (170 + r) * S], outline=255, width=w * S)
    ballv(a, b, 170, 170, 46, S)
def knobs(a, b, S):
    for y, k in ((60, 210), (150, 104), (240, 170)):
        for q in (a, b): q.rounded_rectangle([14 * S, (y - 9) * S, 306 * S, (y + 9) * S], 9 * S, fill=255)
        a.ellipse([(k - 40) * S, (y - 40) * S, (k + 40) * S, (y + 40) * S], fill=255); b.ellipse([(k - 40) * S, (y - 40) * S, (k + 40) * S, (y + 40) * S], fill=0); ballv(a, b, k, y, 33, S)
def duel(A, B):      # two of them, face to face
    w = A[0].shape[1] + B[0].shape[1] + A[0].shape[0] // 10; al = np.zeros((A[0].shape[0], w)); l = al.copy()
    for (p, q), x in ((A, 0), (B, w - B[0].shape[1])): al[:, x:x + p.shape[1]] = np.maximum(al[:, x:x + p.shape[1]], p); l[:, x:x + p.shape[1]] = np.maximum(l[:, x:x + p.shape[1]], q)
    return al, l
def stencils(d):
    r = lambda k, H: load(f'{d}/{k}.raw', H); g = lambda k, *a: pic(f'{d}/{k}.png', *a)
    L = [('serve', r('serve', 600)), ('duel', duel(r('bh', 330), r('fh1', 330))), ('quick', r('bh2', 360)), ('target', vec(340, 340, target, .82)), ('cup', vec(300, 366, cup, .82)), ('shirt', g('shirt', 270, 0, 1.5)), ('racket', g('racket', 330, 32, 2.0)), ('knobs', vec(320, 300, knobs, .72)), ('fh', r('fh', 300)), ('slice', r('slice', 300)), ('run', r('run', 280)), ('volley', r('volley', 300)), ('smash', r('smash', 400)), ('toss', r('toss', 400)), ('split', r('split', 280)), ('cheer', r('cheer', 400))]
    P = [(n, ink(*spray(al, l, seed=i * 11 + 3))) for i, (n, (al, l)) in enumerate(L)]; P = [(n, p.crop((5, 5, p.width - 5, p.height - 5))) for n, p in P]; W = 1500; x = y = rh = 0; pos = {}
    for n, p in sorted(P, key=lambda q: -q[1].height):
        if x + p.width > W: x = 0; y += rh; rh = 0
        pos[n] = (x, y, p.width, p.height); x += p.width; rh = max(rh, p.height)
    S = Image.new('RGBA', (W, y + rh)); [S.paste(p, pos[n][:2]) for n, p in P]; S.save(f'{OUT}/spray.webp', quality=44, alpha_quality=46, method=6); print(S.size, os.path.getsize(f'{OUT}/spray.webp') // 1024, 'KB')
    print(' '.join('.s-%s{--sx:%d;--sy:%d;--w:%d;--h:%d}' % (n, *q) for n, q in pos.items()))
def cover(wide, tall, icon, ball):
    Image.open(wide).convert('RGB').save(f'{OUT}/cover.webp', quality=81, method=6); Image.open(tall).convert('RGB').save(f'{OUT}/cover-tall.webp', quality=78, method=6); Image.open(ball).convert('RGBA').resize((360, 360), Image.LANCZOS).save(f'{OUT}/ball.webp', quality=88, method=6)
    im = Image.open(icon).convert('RGB'); w = im.width / 820; im = im.crop([round(v * w) for v in (62, 84, 758, 780)])      # (a little closer: it has to be read at 60 px)
    for f, z in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)): q = im.resize((z, z), Image.LANCZOS); q = q.quantize(colors=256, method=Image.MEDIANCUT, kmeans=2, dither=Image.Dither.FLOYDSTEINBERG) if z > 200 else q; q.save(f'{OUT}/../{f}.png', optimize=True)

if __name__ == '__main__':
    k = sys.argv[1]
    if k == 'ground': court(); clay(); grass(); wear(); shade(); print(*[(f, os.path.getsize(f'{OUT}/{f}')) for f in ('court.webp', 'clay.webp', 'grass.webp', 'wear.png', 'shade.webp')])
    if k == 'title': title(sys.argv[2:])
    if k == 'stencils': stencils(sys.argv[2])
    if k == 'cover': cover(*sys.argv[2:6])
