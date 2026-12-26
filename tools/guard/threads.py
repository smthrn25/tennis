# The guardians as light: thousands of fine threads that follow the hair, the folds and the feathers of the statue (tools/guard/make.py leaves <sign>.npz beside its GLB).
#   python3 -I tools/guard/threads.py g-lion.npz models/t-lion.bin lion [threads]
# The way of the threads is the way in which the surface bends least: along a lock of hair, not across it. What one knows somebody by (a face, a claw, a horn) stays a clear shape of light: hardly any threads there.
# File: 512 bytes of JSON, then for all threads: first point (3 x int16, 1/20000), the steps to the next ones (int8 x 3, 1/2500), slope of the surface (x y of the normal, side of z in the ridge's sign bit: int8 x 3)
import sys, json, os, numpy as np
from scipy.spatial import cKDTree
src, out, sign = sys.argv[1:4]; M = 12; rs = np.random.default_rng(5)
# root: where the hair grows from; fall: how much it hangs; long: how long a thread is; wisp: how far some leave the statue at their end
# solid: (centre, radii, how much, on both sides) of what stays a clear shape; body: how bright the rest of the statue is under the threads; eyes: two lights, how wide and high
CFG = dict(
  lion=dict(root=(.005, .66, .16), fall=.35, long=(.10, .30), wisp=.21, body=.26, solid=[((.005, .625, .24), (.175, .235, .30), 1, 0)], eyes=((-.087, .692), (.096, .692), .021, .0095)),
  ram=dict(root=(0, .62, .1), fall=.30, long=(.05, .14), wisp=.10, body=.34, solid=[((0, .60, .24), (.15, .30, .40), 1, 0), ((.34, .73, .05), (.27, .30, .5), .8, 1)], eyes=((-.105, .659), (.105, .659), .017, .012)),
  bull=dict(root=(0, .66, .2), fall=.5, long=(.10, .26), wisp=.14, body=.30, solid=[((0, .64, .2), (.215, .31, .4), 1, 0), ((.29, .86, 0), (.16, .20, .4), .9, 1)], eyes=((-.135, .674), (.128, .674), .016, .010)),
  twins=dict(root=(0, .72, 0), fall=.35, long=(.05, .16), wisp=.10, body=.40, solid=[((.29, .585, .1), (.15, .19, .3), 1, 1), ((.24, .93, 0), (.09, .09, .2), 1, 1)]),
  crab=dict(root=(0, .40, .1), fall=.1, long=(.06, .18), wisp=.11, body=.48, solid=[((0, .38, .1), (.28, .15, .3), .8, 0), ((.52, .72, 0), (.18, .28, .3), 1, 1)], eyes=((-.077, .536), (.0745, .536), .016, .016)),
  goddess=dict(root=(0, .66, 0), fall=.05, long=(.10, .30), wisp=.18, body=.34, solid=[((0, .55, .1), (.13, .42, .35), 1, 0)]),
  libra=dict(root=(0, .6, 0), fall=.1, long=(.06, .20), wisp=.16, body=.62, solid=[((0, .77, 0), (.13, .13, .3), 1, 0), ((.42, .38, 0), (.19, .14, .3), .8, 1)]),
  scorpion=dict(root=(0, .30, .2), fall=.0, long=(.06, .18), wisp=.12, body=.46, solid=[((-.03, .22, .3), (.17, .16, .5), 1, 0), ((.45, .45, .2), (.16, .28, .6), .9, 1)], eyes=((-.064, .275), (-.0136, .275), .012, .012)),
  archer=dict(root=(-.06, .55, .05), fall=.35, long=(.06, .20), wisp=.16, body=.40, solid=[((-.10, .66, .05), (.16, .22, .3), 1, 0), ((.20, .72, .05), (.18, .32, .3), 1, 0)]),
  goat=dict(root=(-.25, .70, .05), fall=.35, long=(.07, .22), wisp=.15, body=.36, solid=[((-.38, .70, .05), (.20, .20, .35), 1, 0), ((-.18, .95, 0), (.22, .14, .3), .9, 0)], eyes=((-.32, .739), (-.32, .739), .014, .010)),
  water=dict(root=(-.10, .95, 0), fall=.8, long=(.12, .36), wisp=.16, body=.34, solid=[((-.15, .74, .1), (.17, .26, .3), 1, 0), ((0, .92, .05), (.12, .12, .3), 1, 0)]),
  fishes=dict(root=(0, .5, 0), fall=.0, long=(.07, .24), wisp=.17, body=.42, solid=[((-.05, .845, .0), (.14, .12, .3), 1, 0), ((.05, .155, .0), (.14, .12, .3), 1, 0)], eyes=((-.051, .846), (.051, .154), .015, .015)))
C = CFG[sign]; NT = int(sys.argv[4]) if len(sys.argv) > 4 else 3600
def clear(p):      # how much a place belongs to what stays clear (the same sum in js/elem.js)
    p = np.atleast_2d(p); f = np.zeros(len(p))
    for c, r, k, both in C['solid']: q = p.copy(); q[:, 0] = np.abs(q[:, 0]) if both else q[:, 0]; f = np.maximum(f, k * np.clip((1.2 - np.linalg.norm((q - c) / np.array(r), axis=1)) / .4, 0, 1))
    return f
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
face = clear(W); D = smooth(D, 7) * 1. + .10 * np.einsum('ni,nj->nij', base, base); val, vec = np.linalg.eigh(D); F = vec[:, :, 2]; F -= (F * N).sum(1)[:, None] * N; F /= np.linalg.norm(F, axis=1)[:, None] + 1e-9; F *= np.where((F * base).sum(1) >= 0, 1, -1)[:, None]
tree = cKDTree(W)
w = (.10 + np.clip(r * .5 + .5, 0, 1) ** 2.2) * (1 - .985 * np.minimum(1, face * 1.3)) + 1e-6; order = np.argsort(rs.random(n) ** (1 / w))[::-1]; cell = {}; S = []; h = .0036; step = .007
def key(p, s): return tuple((p / s).astype(int))
for i in order:
    if len(S) >= NT: break
    f = face[i]; s = .0064; p = W[i]
    if cell.get(key(p, s), 0): continue
    if rs.random() < f * .97: continue
    L = rs.uniform(*C['long']); path = [(p, N[i], r[i])]
    for sg in (-1, 1):
        x, j, dl = p.copy(), i, F[i] * sg; m = int(L * (.3 if sg < 0 else .7) / step); seg = []
        for a in range(m):
            d = F[j] if F[j] @ dl > 0 else -F[j]; d = .65 * d + .35 * dl; d /= np.linalg.norm(d) + 1e-9; x = x + d * step; _, j2 = tree.query(x)
            if N[j2] @ N[j] < .1 or (face[j2] > .55 and f < .3): break      # (it does not run into the face)
            x = .35 * x + .65 * W[j2]; dl, j = d, j2; seg.append((x.copy(), N[j], r[j]))
        path = seg[::-1] + path if sg < 0 else path + seg
    if len(path) < 5: continue
    P, Q, R = (np.array([a[k] for a in path]) for k in range(3))
    for p in P[::2]: cell[key(p, s)] = 1
    t = np.linspace(0, 1, len(P)); lift = rs.uniform(.001, .006) * (1 - .6 * f) + (.016 * (1 - f)) * t ** 2.2 * rs.random(); P = P + Q * lift[:, None] if np.ndim(lift) else P + Q * lift
    out_ = np.linalg.norm((P[-1] - np.array(C['root'])) * (1, 1, .4))
    if f < .05 and rs.random() < min(.60, max(0, (out_ - .21) * 3.4)) * (1 if sign == 'lion' else .7):      # some leave the statue at the end and go on into the air
        d = P[-1] - P[-3]; d /= np.linalg.norm(d) + 1e-9; x = P[-1]; g = rs.normal(0, 1, 3) * .25; e = []; u = rs.uniform(.4, 1) * C['wisp'] / .009
        for a in range(int(u)): d = d + g * .06 + np.array((0, .055, .0)); d /= np.linalg.norm(d); x = x + d * .009; e.append(x)
        P = np.vstack([P, e]); Q = np.vstack([Q] + [Q[-1:]] * len(e)); R = np.concatenate([R, np.linspace(R[-1], .8, len(e))])
    c = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); u = np.linspace(0, c[-1], M); f3 = lambda a: np.stack([np.interp(u, c, a[:, i]) for i in range(3)], 1); S.append((f3(P), f3(Q), np.interp(u, c, R)))
P, Q, R = (np.array([a[k] for a in S]) for k in range(3)); Q /= np.linalg.norm(Q, axis=2)[..., None] + 1e-9; n = len(S)
p0 = np.clip(np.round(P[:, 0] * 20000), -32767, 32767).astype('<i2'); at = p0 / 20000.; st = np.zeros((n, M - 1, 3), 'i1')
for k in range(1, M): st[:, k - 1] = np.clip(np.round((P[:, k] - at) * 2500), -127, 127); at = at + st[:, k - 1] / 2500.      # (each step from where the last one really ended)
nr = np.zeros((n, M, 3), 'i1'); nr[..., 0] = np.round(Q[..., 0] * 127); nr[..., 1] = np.round(Q[..., 1] * 127); nr[..., 2] = np.round((np.clip(R, -1, 1) * .5 + .5) * 126 + 1) * np.where(Q[..., 2] < 0, -1, 1)
H = json.dumps(dict(n=n, m=M, body=C['body'], solid=[[*c, *r_, k, b_] for c, r_, k, b_ in C['solid']], eyes=[*C['eyes'][0], *C['eyes'][1], *C['eyes'][2:]] if 'eyes' in C else None), separators=(',', ':')).encode(); H += b' ' * (512 - len(H)); open(out, 'wb').write(H + p0.tobytes() + st.tobytes() + nr.tobytes()); print(sign, n, 'threads', os.path.getsize(out) // 1024, 'KB', 'step', np.abs(st).max())
