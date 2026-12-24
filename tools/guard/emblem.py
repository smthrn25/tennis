#!/usr/bin/env python3
"""The twelve guardians as engraved signs (the button of the super shot, the page of the signs): python3 tools/guard/emblem.py <folder with the fine .npz of make.py> img/em.webp
White on nothing: what stands out and faces the light stays, hollows and edges are cut away. 4 across, 3 down, in the order of js/signs.js; used as a CSS mask, so the page gives the colour."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ni
IDS = ['ram', 'bull', 'twins', 'crab', 'lion', 'goddess', 'libra', 'scorpion', 'archer', 'goat', 'water', 'fishes']
YAW = dict(archer=-30, goat=-75, fishes=0, scorpion=0, crab=0, water=12, twins=0, goddess=0, ram=0, bull=0, lion=0, libra=0); TIP = dict(crab=24, scorpion=8)
CUT = dict(goddess=0.22, ram=0.26)      # (only the upper part)
def view(q, yaw, tip, cut, n):
    V, N, I, r = q['V'].astype('f8'), q['N'].astype('f8'), q['I'], q['r'].astype('f8'); a, b = np.radians(yaw), np.radians(tip); R = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]]) @ np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    I = I[V[I][:, :, 1].min(1) >= cut]; P, M = V @ R.T, N @ R.T; use = np.unique(I); lo, hi = P[use].min(0), P[use].max(0); s = (n * 0.94) / max(hi[0] - lo[0], hi[1] - lo[1]); c = (lo + hi) / 2; X, Y = (P[:, 0] - c[0]) * s + n / 2, n / 2 - (P[:, 1] - c[1]) * s
    rng = np.random.default_rng(3); T = I; A = np.abs((X[T[:, 1]] - X[T[:, 0]]) * (Y[T[:, 2]] - Y[T[:, 0]]) - (X[T[:, 2]] - X[T[:, 0]]) * (Y[T[:, 1]] - Y[T[:, 0]])) / 2; k = np.clip(np.ceil(A * 5), 1, 400).astype(int); id_ = np.repeat(np.arange(len(T)), k); u, v = rng.random(len(id_)), rng.random(len(id_)); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = np.stack([1 - u - v, u, v], 1); t = T[id_]
    g = lambda q: (q[t] * w).sum(1); px, py = g(X).astype(int), g(Y).astype(int); z = g(P[:, 2]) * s; ok = (px >= 0) & (py >= 0) & (px < n) & (py < n); at = py[ok] * n + px[ok]; o = np.argsort(z[ok], kind='stable'); D = np.full(n * n, -1e9); D[at[o]] = z[ok][o]; out = []
    for a in (M[:, 0], M[:, 1], M[:, 2], r): b = np.zeros(n * n); b[at[o]] = g(a)[ok][o]; out.append(b.reshape(n, n))
    return D.reshape(n, n), out
def sign(path, i, n=960, m=240):
    q = np.load(path); D, (nx, ny, nz, r) = view(q, YAW[i], TIP.get(i, 0), CUT.get(i, -9), n); on = ni.binary_closing(D > -1e8, iterations=2); D = np.where(D > -1e8, D, ni.grey_dilation(D, 5)); D = np.where(on, np.maximum(D, -1e4), -1e4)
    s = n / 960; f = lambda a, k: ni.gaussian_filter(np.where(on, a, 0), k * s) / np.maximum(ni.gaussian_filter(on.astype(float), k * s), 1e-3); r, nx, ny, nz = f(r, 3.0), f(nx, 2.0), f(ny, 2.0), f(nz, 2.0)
    d2 = ni.gaussian_filter(np.where(on, D, D[on].min() - 60 * s), 2.0 * s); hi = ni.gaussian_filter(d2, 10 * s); step = np.clip((ni.maximum_filter(d2, int(13 * s) | 1) - d2) / (26 * s), 0, 1)      # (behind an edge: cut)
    li = np.clip(0.30 * -nx + 0.62 * ny + 0.72 * nz, 0, 1); a = 0.40 + 0.62 * li + 0.95 * r - 1.05 * step + 0.012 * np.clip(d2 - hi, -20, 20) / s; a = np.clip((a - 0.56) / 0.16, 0, 1) * on; a = ni.gaussian_filter(a, 1.4 * s); return Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).resize((m, m), Image.LANCZOS)
if __name__ == '__main__':
    src, out = sys.argv[1:3]; m = 200; W = Image.new('L', (4 * m, 3 * m))
    for k, i in enumerate(IDS): W.paste(sign(f'{src}/{i}.npz', i, m=m), (k % 4 * m, k // 4 * m))
    P = Image.new('RGBA', W.size, (255, 255, 255, 0)); P.putalpha(W); P.save(out, quality=80, method=6, alpha_quality=60); print(out, P.size)
