# The pictures of the cover, made small for the phone (human edition; the pictures themselves come from tools/blender/cover.py):
#   python3 tools/paint.py cover WIDE TALL ICON BALL -> img/cover.webp, cover-tall.webp, ball.webp and the icons
import sys, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'img')
def round_(im):      # (cut to the ball itself: only the ends of the hairs stick out of the circle it is shown in)
    a = np.asarray(im)[..., 3] > 235; ys, xs = np.where(a); cx, cy = (np.percentile(xs, .2) + np.percentile(xs, 99.8)) / 2, (np.percentile(ys, .2) + np.percentile(ys, 99.8)) / 2; r = (a.sum() / np.pi) ** .5 * .992
    return im.crop([round(v) for v in (cx - r, cy - r, cx + r, cy + r)]).resize((360, 360), Image.LANCZOS)
def cover(wide, tall, icon, ball):
    Image.open(wide).convert('RGB').save(f'{OUT}/cover.webp', quality=84, method=6); Image.open(tall).convert('RGB').save(f'{OUT}/cover-tall.webp', quality=80, method=6); round_(Image.open(ball).convert('RGBA')).save(f'{OUT}/ball.webp', quality=88, method=6)
    im = Image.open(icon).convert('RGB')
    for f, z in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)): q = im.resize((z, z), Image.LANCZOS); q = q.quantize(colors=256, method=Image.MEDIANCUT, kmeans=2, dither=Image.Dither.FLOYDSTEINBERG) if z > 200 else q; q.save(f'{OUT}/../{f}.png', optimize=True)
    print(*[(f, os.path.getsize(f'{OUT}/{f}') // 1024, 'KB') for f in ('cover.webp', 'cover-tall.webp', 'ball.webp', '../icon-512.png', '../icon-192.png', '../apple-touch-icon.png')])
if __name__ == '__main__' and sys.argv[1] == 'cover': cover(*sys.argv[2:6])
