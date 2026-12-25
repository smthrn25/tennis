# The avatars as arrays, and their faces sorted into skin, garments, shoes (by the colour of the picture under each face, and by place).
import os, glob
import numpy as np
from PIL import Image
NPZ, TGA = os.environ['PEOPLE_NPZ'], os.environ['PEOPLE_TGA']
_c = {}
class Av:
    def __init__(s, n):
        z = np.load(f'{NPZ}/{n}.npz'); s.n = n; s.V = z['V']; s.F = z['F']; s.uv = z['uv'].copy(); s.uv[..., 1] = 1 - s.uv[..., 1]; s.N = z['N']; s.mat = z['mat']; s.mats = [str(m) for m in z['mats']]
        s.bones = [str(b)[6:] for b in z['bones']]; s.H = z['H']; s.par = z['par']; s.W = z['W']; s.K = {k[2:]: z[k] for k in z.files if k.startswith('K_')}
        s.C = s.V[s.F].mean(1); s.dom = np.array(s.bones)[s.W[s.F].sum(1).argmax(1)]
    def bone(s, n): return s.H[s.bones.index(n)]
    def m(s, kind): return np.isin(s.mat, [i for i, m in enumerate(s.mats) if kind in m])
    def pic(s, kind, what='color'):
        p = glob.glob(f'{TGA}/{s.n}__*_{kind}_{what}.tga'); k = p[0]
        if k not in _c: _c[k] = np.asarray(Image.open(k))
        return _c[k]
    def tint(s, kind):      # the colour under each face (0..1), mean of a few points
        T = s.pic(kind); h, w = T.shape[:2]; out = np.zeros((len(s.F), 3))
        for b in ([.34, .33, .33], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]):
            q = np.einsum('i,nij->nj', b, s.uv); x = np.clip((q[:, 0] % 1) * w, 0, w - 1).astype(int); y = np.clip((q[:, 1] % 1) * h, 0, h - 1).astype(int); out += T[y, x, :3] / 255 / 4
        return out
def skinlike(c):      # warm and not too dark or grey
    r, g, b = c.T; return (r > 0.38) & (r > g * 1.12) & (g > b * 1.02) & (r - b > 0.12)
def get(n):
    if n not in _c: _c[n] = Av(n)
    return _c[n]
# labels: arm, leg, top, bot, sock, shoe, '' (head and hair are separate materials)
def labels(n):
    a = get(n); L = np.array([''] * len(a.F), dtype='U6'); B = a.m('body'); c = a.tint('body'); sk = skinlike(c); y = a.C[:, 1]; x = np.abs(a.C[:, 0]); d = a.dom
    armb = np.array([any(k in q for k in ('UpperArm', 'Forearm', 'Hand', 'Finger', 'Clavicle')) for q in d]); legb = np.array([any(k in q for k in ('Thigh', 'Calf', 'Foot', 'Toe')) for q in d]); lum = c.mean(1)
    if n == 'Male_Adult_09': L[B & (y > 0.86) & ~sk] = 'top'; L[B & sk & (x > 0.2) & (y > 0.86)] = 'arm'; L[B & (L == 'top') & (y < 0.96) & (c[:, 2] > c[:, 0] * 1.18) & (lum > 0.25)] = ''
    elif n == 'Male_Adult_01': L[B & (y > 0.90)] = 'top'; L[B & sk & (x > 0.3)] = 'arm'
    elif n == 'Sports_Male_04':
        L[B & (y > 0.93)] = 'top'; L[B & sk & (x > 0.13) & (y > 0.9)] = 'arm'; L[B & (y > 0.5) & (y < 1.02) & ~sk & (c.min(1) > 0.45)] = 'bot'; L[B & sk & (y < 0.8)] = 'leg'; L[B & (y < 0.25) & ~sk] = 'sock'
    elif n == 'Sports_Male_01': L[B & sk & (y < 0.80)] = 'leg'; L[B & (y < 0.12)] = 'foot'; L[B & (y > 0.86) & sk] = 'arm'
    elif n == 'Sports_Female_02': L[B & (y > 0.93) & ~sk] = 'top'; L[B & sk & (y > 0.9)] = 'arm'
    elif n == 'Female_Adult_08': L[B & (y > 0.93) & ~sk] = 'top'; L[B & sk & (x > 0.2) & (y > 0.9)] = 'arm'
    elif n == 'Sports_Female_01': L[B & (y < 1.02)] = 'leg'; L[B & (y < 0.12)] = 'foot'; L[B & (y >= 1.02)] = 'arm'
    return L
def islands(a, sel):      # connected pieces of the picture: faces that share an edge both in space and on the picture
    idx = np.where(sel)[0]; key = {}; par = list(range(len(idx)))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    Q = np.round(a.uv[idx] * 8192).astype(int)
    for k, fi in enumerate(idx):
        F = a.F[fi]
        for j in range(3):
            p, q = (F[j], *Q[k, j]), (F[(j + 1) % 3], *Q[k, (j + 1) % 3]); e = (p, q) if p < q else (q, p)
            if e in key: par[f(k)] = f(key[e])
            else: key[e] = k
    r = np.array([f(i) for i in range(len(idx))]); L = np.full(len(a.F), -1); u = {v: i for i, v in enumerate(sorted(set(r), key=lambda v: -(r == v).sum()))}
    L[idx] = [u[v] for v in r]; return L
