# Puts the pictures made by tools/shots.js on two sheets, 6 across, in the order of their file names: gear.webp (320 x 200 each) and rivals.webp and faces.webp (256 x 256, 176 x 176).
#   python3 tools/shots.py <folder with the pictures> img      (needs Pillow and numpy)
import sys, glob, os
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; N = 6; os.makedirs(out, exist_ok=True)
def sheet(F, W, H, name):
    if not F: return
    rows = -(-len(F) // N); S = Image.new('RGBA', (W * N, H * rows))
    for i, f in enumerate(F):
        a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255
        if '_fx_' in f:      # light on black: what is bright covers, what is dark is not there; the tail fades out before the edge
            m = a[..., :3].max(-1, keepdims=True); e = np.minimum(np.arange(a.shape[1]) / 220, 1)[None, :, None]
            a = np.concatenate([np.clip(a[..., :3] / np.maximum(m, 1e-3) * np.minimum(1, m * 1.15 + .25), 0, 1), np.clip(m * 1.25, 0, 1) * e], -1)
        p = a.copy(); p[..., :3] *= p[..., 3:]; q = np.stack([np.asarray(Image.fromarray(p[..., c]).resize((W, H), Image.LANCZOS)) for c in range(4)], -1).clip(0, 1); q[..., :3] /= np.maximum(q[..., 3:], 1e-3)
        S.paste(Image.fromarray((q.clip(0, 1) * 255 + .5).astype(np.uint8), 'RGBA'), ((i % N) * W, (i // N) * H))
    S.save(out + '/' + name, quality=84, alpha_quality=88, method=6); print(name, len(F), 'pictures,', rows, 'rows,', os.path.getsize(out + '/' + name) // 1024, 'KB')
F = sorted(glob.glob(src + '/*.png')); sheet([f for f in F if '_riv_' not in f and '_fac_' not in f], 320, 200, 'gear.webp'); sheet([f for f in F if '_riv_' in f], 256, 256, 'rivals.webp'); sheet([f for f in F if '_fac_' in f], 176, 176, 'faces.webp')
