# launch.py <in> <out>: the pictures of tools/launch.js with 248 colours, so that they are quick to load (the ball gets its own share)
import glob, os, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); rs = np.random.RandomState(1)
B = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .5
def pal(x, n):
    return Image.fromarray(x[rs.randint(0, len(x), 40000)].astype('uint8').reshape(200, 200, 3)).quantize(colors=n, method=Image.MEDIANCUT, kmeans=2).getpalette()[:n * 3]
for f in sorted(glob.glob(src + '/[0-9]*.png')):
    im = Image.open(f).convert('RGB'); a = np.asarray(im).reshape(-1, 3).astype(int); y = (a[:, 1] > 135) & (a[:, 2] < a[:, 1] * 0.85) & (a[:, 0] > a[:, 2] * 1.2); w = ~y & (a[:, 0] > a[:, 2] * 0.75)      # (the little ball is all that is bright: without colours of its own it goes flat)
    P = pal(a[y], 44) + pal(a[w], 110) + pal(a[~(w | y)], 94); pi = Image.new('P', (1, 1)); pi.putpalette(P + [0] * (768 - len(P))); W, H = im.size
    # a regular pattern instead of scattered dots: smooth to look at and half the size
    q = (np.asarray(im).astype(float) + np.tile(B, (H // 4 + 1, W // 4 + 1))[:H, :W, None] * 4).clip(0, 255).astype('uint8')
    Image.fromarray(q).quantize(palette=pi, dither=Image.Dither.NONE).save(out + '/' + os.path.basename(f), optimize=True)
