# A guardian that can move: takes the sculpture (lion.py), works out its ridges, which bone carries which place, and the threads of light that follow its hair.
#   python3 tools/guard/alive.py lion <lion.npz> models/b-lion.bin [threads] [triangles]
# File: 1024 bytes of JSON, then: points (3 x int16, 1/10000 m), normals (3 x int8), ridge (uint8), bones (4 x uint8), their weights (4 x uint8), triangles (uint16),
#   threads: first point (3 x int16), steps (int8, 1/1000 m), slope (3 x int8, as in threads.py), nearest point of the body for every point of a thread (uint16)
import sys, json, os, importlib, numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
name, src, out = sys.argv[1:4]; NT = int(sys.argv[4]) if len(sys.argv) > 4 else 6000; TRI = int(sys.argv[5]) if len(sys.argv) > 5 else 15000; M = 10; rs = np.random.default_rng(5)
mod = importlib.import_module(name); BONES = mod.BONES; ID = {b[0]: i for i, b in enumerate(BONES)}; HD = np.array([b[2] for b in BONES], 'f8'); PA = [ID.get(b[1], -1) for b in BONES]
q = np.load(src); parts = [k[:-1] for k in q if k.endswith('V') and k != 'V']
def ring(T, n): E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); return E, np.bincount(E[:, 0], minlength=n) + 1e-9
def around(a, E, c): return np.stack([np.bincount(E[:, 0], a[E[:, 1], i], len(c)) for i in range(a.shape[1])], 1) / c[:, None]
def normals(W, T): c = np.cross(W[T[:, 1]] - W[T[:, 0]], W[T[:, 2]] - W[T[:, 0]]); N = np.zeros_like(W); [np.add.at(N, T[:, i], c) for i in range(3)]; return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)
def seg(P, a, b): d = b - a; t = np.clip(((P - a) @ d) / (d @ d + 1e-9), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
def weights(P, part, E, c):
    W = np.zeros((len(P), len(BONES))); end = mod.ENDS
    for b, (nm, pa, h) in enumerate(BONES):
        use = mod.SKIN[part].get(nm.rstrip('LR') if nm[-1] in 'LR' else nm)
        if not use: continue
        kids = [HD[i] for i in range(len(BONES)) if PA[i] == b and BONES[i][0] in end.get(nm, [BONES[i][0]])]; e = kids[0] if kids and nm not in end.get('+', {}) else HD[b] + end.get('+', {}).get(nm, (0, 0, .05)); d = seg(P, HD[b], np.array(e)) / use; w = 1 / (d ** 4 + 1e-4)
        if nm[-1] in 'LR': s = -1 if nm[-1] == 'L' else 1; w *= np.clip((P[:, 0] * s + .03) / .08, 0, 1)
        W[:, b] = w
    W /= W.sum(1)[:, None]
    for _ in range(mod.SOFT.get(part, 12)): W = .5 * W + .5 * around(W, E, c)
    return W
PV, PN, PR, PW, PT, HI, n0 = [], [], [], [], [], [], 0
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
def new(v, f): m = bpy.data.meshes.new('m'); m.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('m', m); bpy.context.scene.collection.objects.link(o); return o
size = {p: len(q[p + 'I']) for p in parts}
for p in parts:
    W, T = q[p + 'V'].astype('f8'), q[p + 'I']; E, c = ring(T, len(W))
    if p != 'face': W = .5 * W + .5 * around(W, E, c)
    N = normals(W, T); r = np.zeros(len(W)); Q = W.copy(); done = 0
    for it, w in ((3, .8), (10, 1.), (30, .9)):
        while done < it: Q = .5 * Q + .5 * around(Q, E, c); done += 1
        d = ((W - Q) * N).sum(1); r += w * np.clip(d / (np.std(d) + 1e-9), -2.5, 2.5)
    r = np.clip(r / 3.4, -1, 1); K = weights(W, p, E, c); T0 = T
    if hasattr(mod, 'fix'): W, N, K, T = mod.fix(p, W, N, K, T, ID)
    HI.append((p, W, N, r, K, T0))
    o = new(W, T); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, TRI * mod.SHARE[p] / len(T)); bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v = np.zeros(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', v); v = v.reshape(-1, 3); f = np.zeros(len(e.loop_triangles) * 3, 'i4'); e.loop_triangles.foreach_get('vertices', f); f = f.reshape(-1, 3)
    j = cKDTree(W).query(v)[1]; PV.append(v); PN.append(N[j]); PR.append(r[j]); PW.append(K[j]); PT.append(f + n0); n0 += len(v); print(p, len(T), '->', len(f), 'triangles')
if hasattr(mod, 'extra'):      # teeth, the dark of the mouth
    for v, f, bone, lit in mod.extra():
        o = new(np.array(v), np.array(f)); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, mod.EXTRA / len(f)); bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v = np.array([x.co[:] for x in e.vertices]); f = np.array([x.vertices[:] for x in e.loop_triangles])
        PV.append(v); PN.append(normals(v, f)); PR.append(np.full(len(v), lit)); w = np.zeros((len(v), len(BONES))); w[:, ID[bone]] = 1; PW.append(w); PT.append(f + n0); n0 += len(v)
V, N, R, K, T = (np.concatenate(a) for a in (PV, PN, PR, PW, PT)); print('points', len(V), 'triangles', len(T)); assert len(V) < 65535
bi = np.argsort(-K, 1)[:, :4]; bw = np.take_along_axis(K, bi, 1); bw /= bw.sum(1)[:, None]; bw8 = np.round(bw * 255); bw8[:, 0] += 255 - bw8.sum(1)
# ---- the threads
S = []; near = cKDTree(V)
for p, W, Nn, r, Kk, T0 in HI:
    n = len(W); cf = mod.HAIR[p]; E, c = ring(T0, n); tree = cKDTree(W); D = np.zeros((n, 3, 3)); smooth = lambda a, k: a if not k else smooth(.5 * a + .5 * around(a, E, c), k - 1)
    base = mod.flow(p, W, Nn, Kk, ID); base -= (base * Nn).sum(1)[:, None] * Nn; base /= np.linalg.norm(base, axis=1)[:, None] + 1e-9
    if cf['curl']:      # along the way in which the surface bends least
        for k, w in ((3, .6), (10, 1.)):
            P = smooth(W, k); Q = normals(P, T0); e = P[E[:, 1]] - P[E[:, 0]]; l2 = (e * e).sum(1) + 1e-14; kn = ((Q[E[:, 1]] - Q[E[:, 0]]) * e).sum(1) / l2; t = e - (e * Q[E[:, 0]]).sum(1)[:, None] * Q[E[:, 0]]; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12
            A = np.stack([np.bincount(E[:, 0], kn * t[:, i] * t[:, j], n) for i in range(3) for j in range(3)], 1).reshape(n, 3, 3) / c[:, None, None]; val, vec = np.linalg.eigh(A); al = np.abs(np.einsum('nij,ni->nj', vec, Q)); o = np.argsort(al, 1); a, b = o[:, 0], o[:, 1]; I_ = np.arange(n); k1, k2 = 3 * val[I_, a] - val[I_, b], 3 * val[I_, b] - val[I_, a]; low = np.where(np.abs(k1) < np.abs(k2), a, b); d = vec[I_, :, low]; an = np.abs(np.abs(k1) - np.abs(k2)); an = np.minimum(an / np.percentile(an, 90), 1); D += w * an[:, None, None] * np.einsum('ni,nj->nij', d, d)
        D = smooth(D.reshape(n, 9), 7).reshape(n, 3, 3) * cf['curl']
    D += .25 * np.einsum('ni,nj->nij', base, base); val, vec = np.linalg.eigh(D); F = vec[:, :, 2]; F -= (F * Nn).sum(1)[:, None] * Nn; F /= np.linalg.norm(F, axis=1)[:, None] + 1e-9; F *= np.where((F * base).sum(1) >= 0, 1, -1)[:, None]
    w = (.12 + np.clip(r * .5 + .5, 0, 1) ** 2.0) * mod.thick(p, W, Kk, ID) + 1e-9; order = np.argsort(rs.random(n) ** (1 / w))[::-1]; cell = {}; h = cf['gap']; step = .014; got = 0; key = lambda x: tuple((x / h).astype(int))
    for i in order[:n * 9 // 10]:
        if got >= NT * cf['share']: break
        if w[i] < 1e-6 or cell.get(key(W[i]), 0): continue
        L = rs.uniform(*cf['long']) * mod.length(p, W[i], ID); path = [(W[i], Nn[i], r[i])]
        for sg in (-1, 1):
            x, j, dl = W[i].copy(), i, F[i] * sg; seg_ = []
            for a in range(int(L * (.3 if sg < 0 else .7) / step)):
                d = F[j] if F[j] @ dl > 0 else -F[j]; d = .65 * d + .35 * dl; d /= np.linalg.norm(d) + 1e-9; x = x + d * step; j2 = tree.query(x)[1]
                if Nn[j2] @ Nn[j] < .1 or (cf.get('bar') and cf['bar'](W[j2])): break
                x = .35 * x + .65 * W[j2]; dl, j = d, j2; seg_.append((x.copy(), Nn[j], r[j]))
            path = seg_[::-1] + path if sg < 0 else path + seg_
        if len(path) < 4: continue
        P, Q, R_ = (np.array([a[k] for a in path]) for k in range(3))
        for x in P[::2]: cell[key(x)] = 1
        t = np.linspace(0, 1, len(P)); P = P + Q * (rs.uniform(.001, .008) + cf['lift'] * t ** 2.2 * rs.random())[:, None]
        if rs.random() < cf['wisp'][0]:      # some leave the body at the end and go on into the air
            d = P[-1] - P[-3]; d /= np.linalg.norm(d) + 1e-9; x = P[-1]; g = rs.normal(0, 1, 3) * .25; e = []
            for a in range(int(rs.uniform(.35, 1) * cf['wisp'][1] / .018)): d = d + g * .06 + np.array(cf.get('blow', (0, .02, -.04))) + Q[-1] * .02; d /= np.linalg.norm(d); x = x + d * .018; e.append(x)
            P = np.vstack([P, e]); Q = np.vstack([Q] + [Q[-1:]] * len(e)); R_ = np.concatenate([R_, np.linspace(R_[-1], .8, len(e))])
        c_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); u = np.linspace(0, c_[-1], M); f3 = lambda a: np.stack([np.interp(u, c_, a[:, i]) for i in range(3)], 1); S.append((f3(P), f3(Q), np.interp(u, c_, R_))); got += 1
    print(p, got, 'threads')
P, Q, Rr = (np.array([a[k] for a in S]) for k in range(3)); Q /= np.linalg.norm(Q, axis=2)[..., None] + 1e-9; o = rs.permutation(len(P)); P, Q, Rr = P[o], Q[o], Rr[o]; n = len(P); ix = near.query(P.reshape(-1, 3))[1].astype('<u2')
p0 = np.clip(np.round(P[:, 0] * 10000), -32767, 32767).astype('<i2'); at = p0 / 10000.; st = np.zeros((n, M - 1, 3), 'i1')
for k in range(1, M): st[:, k - 1] = np.clip(np.round((P[:, k] - at) * 1000), -127, 127); at = at + st[:, k - 1] / 1000.
nr = np.zeros((n, M, 3), 'i1'); nr[..., 0] = np.round(Q[..., 0] * 127); nr[..., 1] = np.round(Q[..., 1] * 127); nr[..., 2] = np.round((np.clip(Rr, -1, 1) * .5 + .5) * 126 + 1) * np.where(Q[..., 2] < 0, -1, 1)
H = json.dumps(dict(v=len(V), t=len(T), n=n, m=M, bones=[[b[0], PA[i], *[round(x, 3) for x in b[2]]] for i, b in enumerate(BONES)], **mod.INFO), separators=(',', ':')).encode(); assert len(H) <= 2048; H += b' ' * (2048 - len(H))
pad = lambda b: b + b'\0' * (-len(b) % 4)
open(out, 'wb').write(H + pad(np.round(V * 10000).astype('<i2').tobytes()) + pad(np.round(N * 127).astype('i1').tobytes()) + pad(np.round((np.clip(R, -1, 1) * .5 + .5) * 255).astype('u1').tobytes()) + bi.astype('u1').tobytes() + bw8.astype('u1').tobytes() + pad(T.astype('<u2').tobytes()) + pad(p0.tobytes()) + pad(st.tobytes()) + pad(nr.tobytes()) + pad(ix.tobytes()))
np.savez_compressed(out.replace('.bin', '.npz') if len(sys.argv) > 6 else sys.argv[2][:-4] + '-skin.npz', V=V, N=N, I=T, r=R, bi=bi, bw=bw, P=P); print(n, 'threads', os.path.getsize(out) // 1024, 'KB', 'longest step', np.abs(st).max())
