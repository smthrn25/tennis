"""python3 -I tools/crowd/far.py in.png img/crowd.webp : a quarter of the size; the colours run on a little past the edge, so that no dark line shows round anybody."""
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA'), float) / 255; h, w = a.shape[:2]; al = a[..., 3]; c = np.where(al[..., None] > .02, a[..., :3] / np.maximum(al[..., None], .02), 0) if False else a[..., :3]
al = al.reshape(h // 2, 2, w // 2, 2); c = c.reshape(h // 2, 2, w // 2, 2, 3); A = al.mean((1, 3)); C = (c * al[..., None]).sum((1, 3)) / np.maximum(al.sum((1, 3)), 1e-4)[..., None]
A = np.asarray(Image.fromarray((A * 255).astype('uint8')).resize((w // 2, h // 4), Image.LANCZOS)); P = C * (A.repeat(2, 0)[..., None] > 0); g = np.dstack([gf(C[..., i] * (al.mean((1, 3)) > .5), 3) for i in range(3)]) / np.maximum(gf((al.mean((1, 3)) > .5).astype(float), 3), 1e-3)[..., None]; m = al.mean((1, 3))[..., None]; C = np.where(m > .6, C, np.clip(g, 0, 1))
im = Image.merge('RGBA', [Image.fromarray((np.clip(C[..., i], 0, 1) * 255).astype('uint8')).resize((w // 2, h // 4), Image.LANCZOS) for i in range(3)] + [Image.fromarray(A)]); im.save(sys.argv[2], quality=84, method=6, exact=True); print(im.size, os.path.getsize(sys.argv[2]))
