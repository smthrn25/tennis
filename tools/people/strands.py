# Real hair for a face: thousands of single strands that follow the hair of the photograph (python heads.py <out> <id> --hair leaves <id>_hair.npz).
#   python3 -I tools/people/strands.py <id>_hair.npz models/hair/<id>.bin [strands]
# File: a line of JSON, then for every strand: its first point (int16 x 3, 1/12000, from the middle of the head), the steps from point to point (int8 x 3, times ds), its normal at the points 0 3 6 (an octahedron, int8 x 2),
# the light there (uint8), pressed by a band and by a cap at the points 0 2 4 6 (int8 x 3 each, 1/4000), weights of tail_1, tail_2 and chest at 0 3 6 (uint8 x 3; what is missing belongs to the head)
import sys, json, os, numpy as np
from scipy.ndimage import gaussian_filter as G, map_coordinates
from scipy.spatial import cKDTree
src, out = sys.argv[1:3]; NS = int(sys.argv[3]) if len(sys.argv) > 3 else 4600; M = 7; rs = np.random.default_rng(11); hid = os.path.basename(src)[:3]; fem = hid[0] == 'f'
q = np.load(src); V, N, F, uv, mask, lum, rel, eye, mid, tail = (q[k].astype('f8') if k != 'F' else q[k] for k in ('V', 'N', 'F', 'uv', 'mask', 'lum', 'rel', 'eye', 'mid', 'tail')); W = q['W']
nrm = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12); pic = lambda im, u, o=1: map_coordinates(im, [u[:, 1] * im.shape[0] - .5, u[:, 0] * im.shape[1] - .5], order=o, mode='nearest')
# many points all over the hair, with the way of the strands there
A = V[F]; e1, e2 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]; fn = np.cross(e1, e2); area = np.linalg.norm(fn, axis=1) / 2; mf = pic(mask, uv[F].mean(1)); p = area * (mf > .02); t = rs.choice(len(F), 70000, p=p / p.sum()); b = rs.random((len(t), 2)); s = b.sum(1) > 1; b[s] = 1 - b[s]; bc = np.stack([1 - b.sum(1), b[:, 0], b[:, 1]], 1)
at = lambda a: (a[F[t]] * bc[..., None]).sum(1); P, Q, U = at(V), nrm(at(N)), at(uv); BW, CW, Wt = at(q['band'].astype('f8')), at(q['cap'].astype('f8')), at(W); mk, rl = pic(mask, U), pic(G(rel, 1.), U)
gy, gx = G(lum, 1.4, order=(1, 0)), G(lum, 1.4, order=(0, 1)); Jxx, Jyy, Jxy = (G(a, 7) for a in (gx * gx, gy * gy, gx * gy)); th = .5 * np.arctan2(2 * Jxy, Jxx - Jyy) + np.pi / 2; coh = np.hypot(Jxx - Jyy, 2 * Jxy) / (Jxx + Jyy + 1e-9)
yx = [np.clip((U[:, 1] * 2048).astype(int), 0, 2047), np.clip((U[:, 0] * 2048).astype(int), 0, 2047)]; a, c = th[yx[0], yx[1]], coh[yx[0], yx[1]]; d1, d2 = uv[F[:, 1]] - uv[F[:, 0]], uv[F[:, 2]] - uv[F[:, 0]]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]; Pu, Pv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det
D = nrm(Pu[t] * np.cos(a)[:, None] + Pv[t] * np.sin(a)[:, None]); tree = cKDTree(P); _, nb = tree.query(P, k=48); T = np.einsum('ni,nj->nij', D, D) * (c * mk)[:, None, None]
tied = len(tail) > 0; crown = np.array([0, mid[1] + .13, mid[2] - .03]); tw = Wt[:, -4:].sum(1) * 0
import importlib.util; sp = importlib.util.spec_from_file_location('rig', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rig.py')); rig = importlib.util.module_from_spec(sp); sys.path.append(os.path.dirname(os.path.abspath(__file__))); sp.loader.exec_module(rig); IX = rig.IX
wt = np.stack([Wt[:, IX['tail_1']], Wt[:, IX['tail_2']], Wt[:, IX['spine_03']]], 1); onT = wt[:, 0] + wt[:, 1]
fl = P - crown
if tied: k = tail[0]; fl = np.where((onT > .3)[:, None], np.array([[0, -1., 0]]), k - P)
fl = fl - (fl * Q).sum(1)[:, None] * Q; fl = nrm(fl); T = T[nb].mean(1) + (.10 if not tied else .16) * np.einsum('ni,nj->nij', fl, fl); val, vec = np.linalg.eigh(T); D = vec[:, :, 2]; D = nrm(D - (D * Q).sum(1)[:, None] * Q); D *= np.where((D * fl).sum(1) >= 0, 1, -1)[:, None]; D = nrm(D[nb].mean(1)); Q2 = nrm(Q[nb].mean(1))
# how long, how loose: longer on the crown, short at the neck and round the ears
h = (P[:, 1] - mid[1]); topk = np.clip((h - .015) / .07, 0, 1); front = np.clip((P[:, 2] - mid[2]) / .06, 0, 1); edge = np.clip((G(mask, 9)[np.clip((U[:, 1] * 1024).astype(int), 0, 1023), np.clip((U[:, 0] * 1024).astype(int), 0, 1023)] - .5) * 2, 0, 1)
long_ = wt[:, 2].max() > .1; LEN = np.where(onT > .3, .11, .085) if tied else np.full(len(P), .10) if long_ else .016 + .034 * topk; LIFT = np.where(onT > .3, .007, .0026) if tied else np.full(len(P), .005) if long_ else .0022 + .0085 * topk * (.55 + .45 * front)
cand = np.where(mk > .62)[0]; cand = rs.permutation(cand); r0 = .0021; cell = {}; roots = []
for i in cand:
    k = tuple((P[i] / r0).astype(int))
    if k in cell: continue
    cell[k] = 1; roots.append(i)
    if len(roots) >= NS: break
roots = np.array(roots); nc = 230; cc = roots[rs.choice(len(roots), min(nc, len(roots)), replace=False)]; _, cl = cKDTree(P[cc]).query(P[roots]); cL, cA, cl_len = rs.random(nc) ** 1.6, rs.normal(0, .26, nc), rs.uniform(.75, 1.25, nc)
B = np.zeros((len(roots), M), np.dtype([('p', '<i2', 3), ('n', 'i1', 3), ('l', 'u1'), ('b', 'i1', 3), ('c', 'i1', 3), ('w', 'u1', 4)])); n = 0; step = .0035; S = []
for r, i in enumerate(roots):
    L = LEN[i] * cl_len[cl[r]] * rs.uniform(.7, 1.15); m = max(3, int(L / step)); x, j, dl = P[i].copy(), i, D[i]; an = cA[cl[r]] * (0 if tied else 1) + rs.normal(0, .07); pts = [(x, j)]; over = rs.uniform(.001, .008) * (1 if not tied else .4); out_ = 0
    for a in range(m):
        d = D[j] if D[j] @ dl > -.2 else dl; d = nrm(.6 * d + .4 * dl); s_ = np.cross(Q2[j], d); d2_ = d * np.cos(an) + s_ * np.sin(an); x = x + d2_ * step; g, j2 = tree.query(x)
        if g > .004: out_ += step
        if mk[j2] < .3: out_ += step
        if out_ > over: break
        if g <= .004: off = (x - P[j2]) @ Q2[j2]; x = x - Q2[j2] * off * .8; j = j2
        dl = d; pts.append((x.copy(), j))
    if len(pts) < 3: continue
    X = np.array([a for a, _ in pts]); J = np.array([a for _, a in pts]); u = np.linspace(0, len(X) - 1, M); f = lambda a: np.stack([np.interp(u, np.arange(len(a)), a[:, k]) for k in range(a.shape[1])], 1); X, qn = f(X), nrm(f(Q2[J])); w = np.linspace(0, 1, M); hl = LIFT[i] * (.35 + 1.0 * cL[cl[r]] + .55 * rs.random() ** 2); fly = rs.random() < (.035 if not tied else .02)
    X = X + qn * ((-.0008 if not tied else .0006) + hl * (1 - (1 - w) ** 1.7))[:, None] + (qn * .5 + rs.normal(0, .6, 3)) * (.007 if fly else .0011) * (w ** 1.6)[:, None]; S.append((X, qn, J[np.clip(np.round(u).astype(int), 0, len(J) - 1)], cl[r], r))
tip = np.zeros((nc, 3)); cn = np.zeros(nc)
for X, _, _, k, _ in S: tip[k] += X[-1]; cn[k] += 1
tip /= np.maximum(cn, 1)[:, None]; w = np.linspace(0, 1, M) ** 1.7
for X, qn, J, k, r in S:      # the ends of a lock lie together
    X = X + (tip[k] - X[-1]) * (w * (.42 if not tied else .16) * min(1, .012 / (np.linalg.norm(tip[k] - X[-1]) + 1e-6)))[:, None]; o = B[n]; rim = lambda z: np.exp(-((X[:, 1] - eye[1] - q['rims'][z][0] - q['rims'][z][1] * (X[:, 2] - eye[2])) / .024) ** 4); lift = ((X - P[J]) * qn).sum(1)
    o['p'] = np.round((X - mid) * 12000); o['n'] = np.round(qn * 127); o['l'] = np.clip(np.round(rl[J] * rs.uniform(.82, 1.2) * 110), 8, 255); bd = BW[J] - qn * (np.maximum(lift, 0) * rim(1))[:, None]; o['b'] = np.clip(np.round(bd * 4000), -127, 127); o['c'] = np.clip(np.round((CW[J] - qn * (np.maximum(lift, 0) * rim(0))[:, None]) * 4000), -127, 127)
    we = np.concatenate([1 - wt[J].sum(1, keepdims=True), wt[J]], 1); o['w'] = np.round(np.clip(we, 0, 1) * 255); n += 1
B = B[:n]; B = B[rs.permutation(n)]; p = B['p'].astype('f8') / 12000; ds = max(float(np.abs(np.diff(p, axis=1)).max()) / 126, 1 / 12000); at = p[:, 0].copy(); D_ = np.zeros((n, M - 1, 3), 'i1')
for k in range(1, M): D_[:, k - 1] = np.clip(np.round((p[:, k] - at) / ds), -127, 127); at += D_[:, k - 1] * ds      # (no error adds up)
q3, q4 = [0, 3, 6], [0, 2, 4, 6]; nn = B['n'][:, q3].astype('f8'); nn /= np.abs(nn).sum(-1, keepdims=True) + 1e-9; ox = nn[..., :2].copy(); neg = nn[..., 2] < 0; ox[neg] = (1 - np.abs(nn[..., 1::-1])[neg]) * np.where(ox[neg] >= 0, 1, -1); ox = np.round(ox * 127).astype('i1')
H = json.dumps(dict(n=n, m=M, ds=round(ds, 8), mid=[round(float(x), 5) for x in mid], eye=[round(float(x), 5) for x in eye], skin=int(wt.max() > .02))).encode(); H += b' ' * (159 - len(H)) + b'\n'; os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
open(out, 'wb').write(H + b''.join(x.tobytes() for x in [B['p'][:, 0], D_, ox, B['l'][:, q3], B['b'][:, q4], B['c'][:, q4]] + ([B['w'][:, q3][..., 1:]] if wt.max() > .02 else []))); print(hid, n, 'strands', os.path.getsize(out) // 1024, 'KB', 'step %.2f mm' % (ds * 1e3))
