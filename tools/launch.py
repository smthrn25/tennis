# launch.py <in> <out>: the pictures of tools/launch.js with 168 colours, so that they are quick to load (the few warm colours get their own share)
import glob, os, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); rs = np.random.RandomState(1)
def pal(x, n):
    return Image.fromarray(x[rs.randint(0, len(x), 40000)].astype('uint8').reshape(200, 200, 3)).quantize(colors=n, method=Image.MEDIANCUT, kmeans=2).getpalette()[:n * 3]
for f in sorted(glob.glob(src + '/[0-9]*.png')):
    im = Image.open(f).convert('RGB'); a = np.asarray(im).reshape(-1, 3).astype(int); w = (a[:, 0] > a[:, 2] * 0.75) | (a.min(1) > 150)
    P = pal(a[w], 72) + pal(a[~w], 96); pi = Image.new('P', (1, 1)); pi.putpalette(P + [0] * (768 - len(P)))
    im.quantize(palette=pi, dither=Image.Dither.FLOYDSTEINBERG).save(out + '/' + os.path.basename(f), optimize=True)
