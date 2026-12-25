# Mesh tools on plain arrays. A mesh is a dict: V (n,3), N (n,3), uv (n,2), W (n,bones), F (m,3), P (n) = which points are the same place, K {shape: (n,3)}, and any other per-vertex arrays.
import numpy as np
from scipy.ndimage import gaussian_filter
PER = ('V', 'N', 'uv', 'W', 'P', 'uv2', 'ao', 'T')
def norm(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
def from_av(a, sel, shapes=False):      # the chosen faces of an avatar, corners joined where place, picture and normal agree
    F = a.F[sel]; c = F.reshape(-1); uv = a.uv[sel].reshape(-1, 2); N = a.N[sel].reshape(-1, 3)
    key = np.concatenate([c[:, None], np.round(uv * 8192).astype(np.int64), np.round(N * 6).astype(np.int64)], 1); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    m = dict(V=a.V[c[i]].astype(float), uv=uv[i], W=a.W[c[i]].astype(float), F=inv.reshape(-1, 3)); n = np.zeros((len(i), 3)); np.add.at(n, inv, N); m['N'] = norm(n)
    m['P'] = places(m['V']); m['K'] = {k: d[c[i]].astype(float) for k, d in a.K.items()} if shapes else {}
    return m
def places(V): return np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
def join(ms):
    o = {}; off = 0; Fs = []; Pf = 0; Ps = []
    for m in ms: Fs.append(m['F'] + off); off += len(m['V']); Ps.append(m['P'] + Pf); Pf += m['P'].max() + 1
    o['F'] = np.concatenate(Fs); o['P'] = np.concatenate(Ps)
    for k in PER:
        if k != 'P' and all(k in m for m in ms): o[k] = np.concatenate([m[k] for m in ms])
    ks = {k for m in ms for k in m.get('K', {})}; o['K'] = {k: np.concatenate([m['K'].get(k, np.zeros_like(m['V'])) if 'K' in m else np.zeros_like(m['V']) for m in ms]) for k in ks}
    return o
def pick(m, keep):      # only these faces
    F = m['F'][keep]; u, inv = np.unique(F, return_inverse=True); o = {k: (m[k][u] if k in PER else m[k]) for k in m if k not in ('F', 'K')}; o['F'] = inv.reshape(-1, 3); o['K'] = {k: d[u] for k, d in m.get('K', {}).items()}; return o
def smooth_normals(m, by='P', hard=None):
    F, V = m['F'], m['V']; fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); g = m[by]; n = np.zeros((g.max() + 1, 3))
    for j in range(3): np.add.at(n, g[F[:, j]], fn)
    return norm(n)[g]
def subdivide(m, flat=None):      # every triangle in four, on a surface that is curved the way its normals say (PN triangles); borders of a garment stay where they are
    F, V, N, P = m['F'], m['V'], m['N'], m['P']; n = len(V); E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); S = np.sort(E, 1); u, inv = np.unique(S, axis=0, return_inverse=True); inv = inv.reshape(-1); a, b = u[:, 0], u[:, 1]
    d = V[b] - V[a]; w1 = (d * N[a]).sum(1, keepdims=True); w2 = -(d * N[b]).sum(1, keepdims=True); off = -(w1 * N[a] + w2 * N[b]) / 8      # the midpoint of the curved edge
    agree = (N[a] * N[b]).sum(1); off[agree < 0.0] = 0
    # the same edge seen from both sides of a seam must go to the same place
    pe = np.sort(np.stack([P[a], P[b]], 1), 1); _, pi = np.unique(pe, axis=0, return_inverse=True); pi = pi.reshape(-1); s = np.zeros((pi.max() + 1, 3)); c = np.zeros(pi.max() + 1); np.add.at(s, pi, off); np.add.at(c, pi, 1); off = (s / c[:, None])[pi]
    o = {}; o['V'] = np.concatenate([V, (V[a] + V[b]) / 2 + off]); sn = N[a] + N[b]; v = 2 * (d * sn).sum(1, keepdims=True) / ((d * d).sum(1, keepdims=True) + 1e-12); o['N'] = np.concatenate([N, norm(sn - v * d)])
    for k in ('uv', 'W', 'uv2', 'ao', 'T'):
        if k in m: o[k] = np.concatenate([m[k], (m[k][a] + m[k][b]) / 2])
    o['K'] = {k: np.concatenate([q, (q[a] + q[b]) / 2]) for k, q in m.get('K', {}).items()}; o['P'] = np.concatenate([P, P.max() + 1 + pi])
    e = inv.reshape(3, -1) + n; A, B, C = F.T; o['F'] = np.concatenate([np.stack([A, e[0], e[2]], 1), np.stack([e[0], B, e[1]], 1), np.stack([e[2], e[1], C], 1), np.stack([e[0], e[1], e[2]], 1)]); return o
def top4(W):      # the four strongest bones of every point, in bytes that add up to 255
    J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255); q[:, 0] += 255 - q.sum(1); J = np.where(q > 0, J, 0); return J.astype(np.uint8), (q / 255).astype(np.float32), q.astype(np.uint8)
def occlusion(m, solid, rays=96, far=0.35, seed=1, lift=0.004):      # how open the sky is over each point, with everything in `solid` in the way
    import trimesh
    V = np.concatenate([s['V'] for s in solid]); off = np.cumsum([0] + [len(s['V']) for s in solid[:-1]]); F = np.concatenate([s['F'] + o for s, o in zip(solid, off)]); t = trimesh.Trimesh(V, F, process=False); from trimesh.ray.ray_pyembree import RayMeshIntersector; R = RayMeshIntersector(t)
    r = np.random.default_rng(seed); u, i = np.unique(m['P'], return_index=True); O, N = m['V'][i], smooth_normals(m)[i]; k = np.arange(rays) + 0.5; ph = np.arccos(1 - k / rays); th = np.pi * (1 + 5 ** 0.5) * k; D = np.stack([np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph)], 1)
    a = np.where(np.abs(N[:, :1]) > 0.8, [[0., 1., 0.]], [[1., 0., 0.]]); T = norm(np.cross(N, a)); B = np.cross(N, T); out = np.zeros(len(i)); tot = 0
    for d in D:
        q = T * d[0] + B * d[1] + N * d[2]; loc, ir, _ = R.intersects_location(O + N * lift, q, multiple_hits=False); h = np.ones(len(i)); dist = np.linalg.norm(loc - (O + N * lift)[ir], axis=1); h[ir] = np.minimum(1, (dist / far) ** 0.7); out += h * d[2]; tot += d[2]
    return (out / tot)[np.searchsorted(u, m['P'])]
# ---- pictures ----
def green_up(n):      # normal maps come in two kinds; a real surface has no curl, so the wrong kind gives itself away
    T = n[..., :3].astype(float) / 255 * 2 - 1; z = np.clip(T[..., 2], .2, 1); p = gaussian_filter(-T[..., 0] / z, 2); q = gaussian_filter(T[..., 1] / z, 2); py = np.gradient(p, axis=0); qx = np.gradient(q, axis=1); return np.abs(py - qx).mean() <= np.abs(py + qx).mean()
def lin(c): c = np.clip(np.asarray(c, float), 0, 1); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(np.asarray(c, float), 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def raster(uv, F, vals, size):      # paint per-vertex values into a picture along the uv layout; returns (values, covered)
    w, h = size; out = np.zeros((h, w, vals.shape[1])); cov = np.zeros((h, w), bool); q = uv * [w, h] - 0.5
    for f in F:
        a, b, c = q[f]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w - 1), min(y1, h - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; e = 1e-3; k = (u >= -e) & (v >= -e) & (u + v <= 1 + e)
        if k.any(): yy, xx = Y[k], X[k]; out[yy, xx] = (1 - u[k] - v[k])[:, None] * vals[f[0]] + u[k][:, None] * vals[f[1]] + v[k][:, None] * vals[f[2]]; cov[yy, xx] = True
    return out, cov
def bleed(img, cov, n=12):      # let the colours at the edge of a piece run on into the gaps
    from scipy.ndimage import distance_transform_edt
    d, (iy, ix) = distance_transform_edt(~cov, return_indices=True); o = img[iy, ix]; return o
def cut(m, f):      # keep the side where f > 0; triangles across the line are cut along it
    F = m['F']; s = f > 0; n = s[F].sum(1); full = F[n == 3]; E = {}; add = []; out = [full]
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in E: E[k] = len(f) + len(add); add.append((k[0], k[1], f[k[0]] / (f[k[0]] - f[k[1]])))
        return E[k]
    T = []
    for t in F[(n == 1) | (n == 2)]:
        while s[t[0]] == s[t[1]] or (s[t].sum() == 1 and not s[t[0]]) or (s[t].sum() == 2 and s[t[0]]): t = np.roll(t, -1)      # the odd one first
        a, b, c = t; p, q = mid(a, b), mid(a, c)
        if s[a]: T.append((a, p, q))
        else: T += [(p, b, c), (p, c, q)]
    if T: out.append(np.array(T))
    if add:
        i, j, k = np.array([x[0] for x in add]), np.array([x[1] for x in add]), np.array([x[2] for x in add])[:, None]; o = {q: np.concatenate([m[q], m[q][i] * (1 - k) + m[q][j] * k]) for q in PER if q in m and q != 'P'}; o['N'] = norm(o['N']); o['K'] = {q: np.concatenate([d, d[i] * (1 - k) + d[j] * k]) for q, d in m.get('K', {}).items()}
        pe = np.sort(np.stack([m['P'][i], m['P'][j]], 1), 1); pi = np.unique(pe, axis=0, return_inverse=True)[1].reshape(-1); o['P'] = np.concatenate([m['P'], m['P'].max() + 1 + pi])
    else: o = dict(m)
    o['F'] = np.concatenate(out); return pick(o, np.ones(len(o['F']), bool))
def rim(m, sel, dv, dn=None):      # a narrow strip along the open edges whose points are in `sel`, going to V + dv: closes the edge of a sleeve or a sock
    F = m['F']; P = m['P']; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); pe = np.sort(P[E], 1); u, inv, c = np.unique(pe, axis=0, return_inverse=True, return_counts=True); b = E[c[inv.reshape(-1)] == 1]; b = b[sel[b].all(1)]
    v, k = np.unique(b, return_inverse=True); k = k.reshape(-1, 2); n = len(m['V']); o = {q: np.concatenate([m[q], m[q][v], m[q][v]]) for q in PER if q in m and q != 'P'}; o['V'][n + len(v):] += dv[v]; rn = norm(m['N'][v] * 0.2 + (dn[v] if dn is not None else 0)); o['N'][n:] = np.concatenate([rn, rn]); o['P'] = np.concatenate([P, P[v], P.max() + 1 + np.unique(P[v], return_inverse=True)[1].reshape(-1)]); o['K'] = {}
    a, d = k[:, 0] + n, k[:, 1] + n; q = len(v); o['F'] = np.concatenate([F, np.stack([d, a, a + q], 1), np.stack([d, a + q, d + q], 1)]); return o
def height(n, sigma=0):      # the relief behind a normal map (green up), by solving for the surface whose slopes it holds
    T = n[..., :3].astype(float) / 255 * 2 - 1; z = np.clip(T[..., 2], .25, 1); p = -T[..., 0] / z; q = T[..., 1] / z; h, w = p.shape; fx = np.fft.fftfreq(w)[None] * 2j * np.pi; fy = np.fft.fftfreq(h)[:, None] * 2j * np.pi; d = np.abs(fx) ** 2 + np.abs(fy) ** 2; d[0, 0] = 1
    H = (np.conj(fx) * np.fft.fft2(p) + np.conj(fy) * np.fft.fft2(q)) / d; H[0, 0] = 0; return np.real(np.fft.ifft2(H))
class Atlas:      # pieces of several pictures gathered in one
    def __init__(s, w, h, pad=5): s.w, s.h, s.pad, s.items = w, h, pad, {}
    def add(s, key, av, kind, uv, scale, at, mirror=False):
        u0, v0 = uv.min(0); u1, v1 = uv.max(0); s.items[key] = dict(av=av, kind=kind, r=(u0, v0, u1, v1), sc=scale, at=at, uv=uv); return s
    def uv(s, key, uv, mirror=False):
        i = s.items[key]; u = uv.copy()
        if mirror: u[:, 0] = 1 - u[:, 0]
        n = 2048 * i['sc']; return np.stack([(i['at'][0] + s.pad + (u[:, 0] - i['r'][0]) * n) / s.w, (i['at'][1] + s.pad + (u[:, 1] - i['r'][1]) * n) / s.h], 1)
    def size(s, key): i = s.items[key]; r = i['r']; n = 2048 * i['sc']; return int(np.ceil((r[2] - r[0]) * n)) + 2 * s.pad, int(np.ceil((r[3] - r[1]) * n)) + 2 * s.pad
    def paint(s, get, fn, ch=3):      # fn(key, item, crop as float picture) -> picture of the same size
        from PIL import Image
        out = np.zeros((s.h, s.w, ch)); done = np.zeros((s.h, s.w), bool)
        for key, i in s.items.items():
            T = get(i['av'], i['kind']); n = 2048 * i['sc']; W, H = s.size(key); k = T.shape[0] / 2048 / i['sc'] * 1.0; x0 = i['r'][0] * T.shape[1] - s.pad * k; y0 = i['r'][1] * T.shape[0] - s.pad * k; box = (x0, y0, x0 + W * k, y0 + H * k)
            q = np.pad(T, ((64, 64), (64, 64), (0, 0)), mode='edge'); im = np.stack([np.asarray(Image.fromarray(q[..., c].astype(np.float32), 'F').resize((W, H), Image.LANCZOS if k > 1 else Image.BICUBIC, tuple(b + 64 for b in box))) for c in range(q.shape[2])], -1)
            r = fn(key, i, im); x, y = i['at']; out[y:y + H, x:x + W] = r[:s.h - y, :s.w - x]; assert not done[y:y + H, x:x + W].any(), ('pieces overlap', key); assert x + W <= s.w and y + H <= s.h, ('does not fit', key, x + W, y + H); done[y:y + H, x:x + W] = True
        return out, done
