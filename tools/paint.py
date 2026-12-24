# The pictures of the cover, made ready for the phone (human edition; the pictures themselves come from tools/blender/cover.py):
#   python3 tools/paint.py cover WIDE TALL ICON [DIR]  -> img/cover.webp, cover-tall.webp and the icons (DIR: somewhere else than the project, to try it)
# The light of the lamps spreads a little, the corners fall off; on the icon the way of the ball is drawn as a constellation (the loading screen draws its own: starDraw in index.html).
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
def grade(im, k=1.):
    a = np.asarray(im.convert('RGB')).astype('f') / 255; h, w = a.shape[:2]; m = min(h, w); lum = a.max(2, keepdims=True); hot = a * np.clip((lum - .52) / .36, 0, 1) * (a.min(2, keepdims=True) > .34); hot[int(h * .62):] *= .25; g = 0
    for r, v in ((.02, .30), (.07, .26), (.20, .24)): g = g + v * np.asarray(Image.fromarray((np.clip(hot, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(m * r))).astype('f') / 255
    a = 1 - (1 - np.clip(a, 0, 1)) * (1 - np.clip(g * np.array([.78, .92, 1.12]) * k, 0, 1)); a = a + np.array([.006, .014, .036]) * (1 - a)      # (the night is blue, not black)
    y, x = np.mgrid[0:h, 0:w]; v = np.hypot((x / w - .5) * 1.05, (y / h - .52) * 1.05); a *= (1 - .42 * np.clip((v - .32) / .40, 0, 1) ** 1.4)[..., None]; return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1'))
PATH = [(.085, .335, .55), (.185, .185, .75), (.325, .098, .95), (.462, .152, .7), (.520, .285, .85), (.497, .452, 1.25)]      # x, y, size; the last one is on the ball
def stars(im):
    w, h = im.size; S = 2; L = Image.new('L', (w * S, h * S), 0); G = Image.new('L', (w * S, h * S), 0); d, g = ImageDraw.Draw(L), ImageDraw.Draw(G); P = [(x * w * S, y * h * S, r * w * .0125 * S) for x, y, r in PATH]
    for (x0, y0, r0), (x1, y1, r1) in zip(P, P[1:]):
        q = np.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / q, (y1 - y0) / q; a, b = r0 * 2.1, q - r1 * 2.1; d.line((x0 + ux * a, y0 + uy * a, x0 + ux * b, y0 + uy * b), fill=205, width=round(w * .0052 * S))
    for x, y, r in P: d.ellipse((x - r, y - r, x + r, y + r), fill=255); g.ellipse((x - r * 2, y - r * 2, x + r * 2, y + r * 2), fill=255)
    a = np.asarray(im).astype('f') / 255; m = lambda q: np.asarray(q.resize((w, h), Image.LANCZOS)).astype('f')[..., None] / 255; glow = m(G.filter(ImageFilter.GaussianBlur(w * S * .020))); a = 1 - (1 - a) * (1 - glow * np.array([.42, .60, 1.]) * .85); k = m(L); return Image.fromarray((np.clip(a * (1 - k) + k, 0, 1) * 255 + .5).astype('u1'))
def cover(wide, tall, icon, to=ROOT):
    os.makedirs(f'{to}/img', exist_ok=True); grade(Image.open(wide)).save(f'{to}/img/cover.webp', quality=82, method=6); grade(Image.open(tall)).save(f'{to}/img/cover-tall.webp', quality=78, method=6); im = stars(grade(Image.open(icon), .9))
    for f, z in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)): q = im.resize((z, z), Image.LANCZOS); q = q.quantize(colors=256, method=Image.MEDIANCUT, kmeans=2, dither=Image.Dither.FLOYDSTEINBERG) if z > 200 else q; q.save(f'{to}/{f}.png', optimize=True)
    print(*[(f, os.path.getsize(f'{to}/{f}') // 1024, 'KB') for f in ('img/cover.webp', 'img/cover-tall.webp', 'icon-512.png', 'icon-192.png', 'apple-touch-icon.png')])
if __name__ == '__main__' and sys.argv[1] == 'cover': cover(*sys.argv[2:6])
