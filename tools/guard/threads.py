# The guardians as light: thousands of fine threads that follow the hair, the folds and the feathers of the statue (tools/guard/make.py leaves <sign>.npz beside its GLB).
#   python3 -I tools/guard/threads.py g-lion.npz models/t-lion.bin lion [threads]
# The way of the threads is the way in which the surface bends least: along a lock of hair, not across it. File: a line of JSON, then for every thread M points of x y z (int16, 1/20000) and normal, ridge (int8 x 4)
import sys, json, os, numpy as np
from scipy.spatial import cKDTree
src, out, sign = sys.argv[1:4]; NT = int(sys.argv[4]) if len(sys.argv) > 4 else 4200; M = 16; rs = np.random.default_rng(5)
# where the hair grows from and how far a thread may leave the statue at its end; face: (centre, radius) of where threads are short and lie close; eyes: two lights
CFG = dict(lion=dict(root=(.005, .66, .16), fall=.35, long=(.10, .30), face=((.005, .63, .24), .165), wisp=.21, eyes=((-.087, .692), (.096, .692))))
C = CFG.get(sign, dict(root=(0, .5, .1), fall=.25, long=(.08, .24), face=None, wisp=.08))
q = np.load(src); W, N, T, r = q['V'].astype('f8'), q['N'].astype('f8'), q['I'], q['r'].astype('f8'); n = len(W)
E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); cnt = np.bincount(E[:, 0], minlength=n) + 1e-9
def around(a): s = a.shape; a = a.reshape(n, -1); return (np.stack([np.bincount(E[:, 0], a[E[:, 1], i], n) for i in range(a.shape[1])], 1) / cnt[:, None]).reshape(s)
def smooth(a, k): 
    for _ in range(k): a = .5 * a + .5 * around(a)
    return a
D = np.zeros((n, 3, 3))
for k, w in ((3, .6), (10, 1.)):      # how the surface bends, seen near and a little wider
    P = smooth(W, k); c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); Q = np.zeros_like(P); [np.add.at(Q, T[:, i], c) for i in range(3)]; Q /= np.linalg.norm(Q, axis=1)[:, None] + 1e-12
    e = P[E[:, 1]] - P[E[:, 0]]; l2 = (e * e).sum(1) + 1e-14; kn = ((Q[E[:, 1]] - Q[E[:, 0]]) * e).sum(1) / l2; t = e - (e * Q[E[:, 0]]).sum(1)[:, None] * Q[E[:, 0]]; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12
    A = np.stack([np.bincount(E[:, 0], kn * t[:, i] * t[:, j], n) for i in range(3) for j in range(3)], 1).reshape(n, 3, 3) / cnt[:, None, None]; val, vec = np.linalg.eigh(A); al = np.abs(np.einsum('nij,ni->nj', vec, Q)); o = np.argsort(al, 1)      # the last one is the normal
    a, b = o[:, 0], o[:, 1]; I_ = np.arange(n); k1, k2 = 3 * val[I_, a] - val[I_, b], 3 * val[I_, b] - val[I_, a]; low = np.where(np.abs(k1) < np.abs(k2), a, b); d = vec[I_, :, low]; an = np.abs(np.abs(k1) - np.abs(k2)); an = np.minimum(an / np.percentile(an, 85), 1.5); D += w * an[:, None, None] * np.einsum('ni,nj->nij', d, d)
base = W - np.array(C['root']); base /= np.linalg.norm(base, axis=1)[:, None] + 1e-9; base += np.array((0, -C['fall'], 0)); base -= (base * N).sum(1)[:, None] * N; base /= np.linalg.norm(base, axis=1)[:, None] + 1e-9
fc = C['face']; face = np.zeros(n) if not fc else np.clip(1.4 - np.linalg.norm((W - fc[0]) / fc[1], axis=1) * 1.0, 0, 1); D = smooth(D, 7) * (1 - .8 * face)[:, None, None] + (.10 + .9 * face)[:, None, None] * np.einsum('ni,nj->nij', base, base); val, vec = np.linalg.eigh(D); F = vec[:, :, 2]; F -= (F * N).sum(1)[:, None] * N; F /= np.linalg.norm(F, axis=1)[:, None] + 1e-9; F *= np.where((F * base).sum(1) >= 0, 1, -1)[:, None]
tree = cKDTree(W)
w = (.10 + np.clip(r * .5 + .5, 0, 1) ** 2.2) * (1 + 1.2 * face); order = np.argsort(rs.random(n) ** (1 / w))[::-1]; cell = {}; S = []; h = .0036; step = .007
def key(p, s): return tuple((p / s).astype(int))
for i in order:
    if len(S) >= NT: break
    f = face[i]; s = .0064 - .0022 * f; p = W[i]
    if cell.get(key(p, s), 0): continue
    if any(((p[0] - a) / .024) ** 2 + ((p[1] - b) / .011) ** 2 < 1 and p[2] > 0 for a, b in C.get('eyes', ())): continue
    L = rs.uniform(*C['long']) * (1 - .72 * f); dimr = lambda j: r[j] * (1 - .35 * face[j]) - .38 * face[j]; path = [(p, N[i], dimr(i))]
    for sg in (-1, 1):
        x, j, dl = p.copy(), i, F[i] * sg; m = int(L * (.3 if sg < 0 else .7) / step); seg = []
        for a in range(m):
            d = F[j] if F[j] @ dl > 0 else -F[j]; d = .65 * d + .35 * dl; d /= np.linalg.norm(d) + 1e-9; x = x + d * step; _, j2 = tree.query(x)
            if N[j2] @ N[j] < .1: break
            x = .35 * x + .65 * W[j2]; dl, j = d, j2; seg.append((x.copy(), N[j], dimr(j)))
        path = seg[::-1] + path if sg < 0 else path + seg
    if len(path) < 5: continue
    P, Q, R = (np.array([a[k] for a in path]) for k in range(3))
    for p in P[::2]: cell[key(p, s)] = 1
    t = np.linspace(0, 1, len(P)); lift = rs.uniform(.001, .006) * (1 - .6 * f) + (.016 * (1 - f)) * t ** 2.2 * rs.random(); P = P + Q * lift[:, None] if np.ndim(lift) else P + Q * lift
    out_ = np.linalg.norm((P[-1] - np.array(C['root'])) * (1, 1, .4))
    if f < .05 and rs.random() < min(.60, max(0, (out_ - .21) * 3.4)):      # some leave the statue at the end and go on into the air
        d = P[-1] - P[-3]; d /= np.linalg.norm(d) + 1e-9; x = P[-1]; g = rs.normal(0, 1, 3) * .25; e = []; u = rs.uniform(.4, 1) * C['wisp'] / .009
        for a in range(int(u)): d = d + g * .06 + np.array((0, .055, .0)); d /= np.linalg.norm(d); x = x + d * .009; e.append(x)
        P = np.vstack([P, e]); Q = np.vstack([Q] + [Q[-1:]] * len(e)); R = np.concatenate([R, np.linspace(R[-1], .8, len(e))])
    c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); u = np.linspace(0, c[-1], M); f3 = lambda a: np.stack([np.interp(u, c, a[:, i]) for i in range(3)], 1); S.append((f3(P), f3(Q), np.interp(u, c, R)))
P, Q, R = (np.array([a[k] for a in S]) for k in range(3)); Q /= np.linalg.norm(Q, axis=2)[..., None] + 1e-9; B = np.zeros((len(S), M), np.dtype([('p', '<i2', 3), ('n', 'i1', 4)])); B['p'] = np.clip(np.round(P * 20000), -32767, 32767); B['n'][..., :3] = np.round(Q * 127); B['n'][..., 3] = np.round(np.clip(R, -1, 1) * 127)
H = json.dumps(dict(n=len(S), m=M)).encode(); H += b' ' * (62 - len(H)) + b'\n'; H += b'\0' * (-len(H) % 4); pp = B['p'].tobytes(); open(out, 'wb').write(H + pp + b'\0' * (-len(pp) % 4) + B['n'].tobytes()); print(sign, len(S), 'threads', os.path.getsize(out) // 1024, 'KB')
