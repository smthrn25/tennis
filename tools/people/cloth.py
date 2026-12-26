# Clothes that hang like cloth: a piece of clothing is laid on the body (arms down, as people stand), falls, and comes to rest (Blender's cloth).
# The big folds go into the mesh, the small ones into a picture of normals and hollows of its own.
#   python3 tools/people/cloth.py body.glb out.glb top_tee [bot_shorts …]        (body.glb: from body.py, before packing; env LOOK=dir: pictures to look at)
import sys, json, struct, io, os, math, numpy as np, bpy
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter as G
src, out, PARTS = sys.argv[1], sys.argv[2], sys.argv[3:]; LOOK = os.environ.get('LOOK'); SZ = int(os.environ.get('SZ', 1024))
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); BIN = bytearray(b[28 + n:]); fem = 'bot_skirt' in [m['name'] for m in j['meshes']]
CT = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1'}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
def acc(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); k = NC[a['type']]; return np.frombuffer(bytes(BIN[o:o + a['count'] * k * np.dtype(CT[a['componentType']]).itemsize]), CT[a['componentType']]).reshape(a['count'], k)
def put(i, x): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); d = x.astype(CT[a['componentType']]).tobytes(); BIN[o:o + len(d)] = d
def part(k):
    m = next(m for m in j['meshes'] if m['name'] == k); p = m['primitives'][0]; a = p['attributes']; g = lambda q: acc(a[q]).astype('f8') if q in a else None
    return dict(p=p, V=g('POSITION'), N=g('NORMAL'), uv=g('TEXCOORD_0'), uv1=g('TEXCOORD_1'), J=acc(a['JOINTS_0']).astype(int), W=g('WEIGHTS_0'), F=acc(p['indices']).reshape(-1, 3).astype(int), C=g('COLOR_0'))
nrm = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
# ---- the skeleton: bind pose (no turns), and the way people stand
sk = j['skins'][0]; JN = sk['joints']; name = [j['nodes'][i]['name'] for i in JN]; IX = {k: i for i, k in enumerate(name)}; IB = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8'); par = [-1] * len(JN)
for i, q in enumerate(JN):
    for c in j['nodes'][q].get('children', []): par[JN.index(c)] = i
def mat(q, t): x, y, z, w = q; M = np.eye(4); M[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]; M[:3, 3] = t; return M
def about(p, ax, a): c, s = math.cos(a), math.sin(a); x, y, z = nrm(np.array(ax, 'f8')); R = np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]]); M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p - R @ p; return M
def under(b): return [i for i in range(len(name)) if (lambda k: any(iter_(k, b)))(i)]
def iter_(k, b):
    while k >= 0: yield k == b; k = par[k]
def pose(t):      # t: 0 level arms, 1 arms hang a little away from the body, elbows bent, legs apart
    L = [mat(j['nodes'][q].get('rotation', [0, 0, 0, 1]), j['nodes'][q].get('translation', [0, 0, 0])) for q in JN]; M = [None] * len(JN)
    for i in range(len(JN)): M[i] = L[i] if par[i] < 0 else M[par[i]] @ L[i]
    M = np.array(M)
    def turn(b, ax, deg): K = about(M[IX[b]][:3, 3].copy(), ax, math.radians(deg * t)); [M.__setitem__(i, K @ M[i]) for i in under(IX[b])]
    for s, g in (('l', 1), ('r', -1)):
        turn('clavicle_' + s, (0, 0, 1), -6 * g); turn('upperarm_' + s, (0, 0, 1), -56 * g); turn('upperarm_' + s, (1, 0, 0), -18); turn('lowerarm_' + s, (1, 0, 0), -52); turn('thigh_' + s, (0, 0, 1), 7 * g); turn('thigh_' + s, (1, 0, 0), -14); turn('calf_' + s, (1, 0, 0), 22)
    turn('spine_02', (1, 0, 0), 5); return M
def skin(P, t, V=None, N=None): A = np.einsum('nij,njk->nik', pose(t), IB); B = np.einsum('nk,nkij->nij', P['W'] / P['W'].sum(1, keepdims=True), A[P['J']]); V = P['V'] if V is None else V; X = np.einsum('nij,nj->ni', B[:, :3, :3], V) + B[:, :3, 3]; return (X, B) if N is None else (X, B, nrm(np.einsum('nij,nj->ni', B[:, :3, :3], N)))
def weld(V): u, i = np.unique(np.round(V * 2e4).astype(int), axis=0, return_inverse=True); return i.ravel(), len(u)
def vnorm(X, F, w, n): c = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); q = np.zeros((n, 3)); [np.add.at(q, w[F[:, i]], c) for i in range(3)]; return nrm(q)[w]
def finer(P):      # every triangle in four; the old points stay where they are in the list
    F = P['F']; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, i = np.unique(E, axis=0, return_inverse=True); i = i.ravel() + len(P['V']); m = len(F); a, b_, c = i[:m], i[m:2 * m], i[2 * m:]; Q = dict(P)
    for k in ('V', 'N', 'uv', 'uv1', 'C'): Q[k] = None if P[k] is None else np.concatenate([P[k], P[k][u].mean(1)])
    D = np.zeros((len(Q['V']), len(name))); I = np.arange(len(P['V'])); [np.add.at(D, (I, P['J'][:, k]), P['W'][:, k]) for k in range(4)]; D[len(I):] = D[u].mean(1); Q['J'] = np.argsort(-D, 1)[:, :4]; Q['W'] = np.take_along_axis(D, Q['J'], 1); d = P['V'][u[:, 1]] - P['V'][u[:, 0]]; n0, n1 = P['N'][u[:, 0]], P['N'][u[:, 1]]; Q['V'][len(I):] += ((d * n1).sum(1, keepdims=True) * n1 - (d * n0).sum(1, keepdims=True) * n0) * -.125 * -1 * -1      # (round, not flat)
    Q['N'] = nrm(Q['N']); Q['F'] = np.concatenate([np.stack([F[:, 0], a, c], 1), np.stack([a, F[:, 1], b_], 1), np.stack([c, b_, F[:, 2]], 1), np.stack([a, b_, c], 1)]); return Q
def obj(nm, X, F, keys):
    m = bpy.data.meshes.new(nm); m.from_pydata(X.tolist(), [], F.tolist()); m.polygons.foreach_set('use_smooth', [True] * len(F)); o = bpy.data.objects.new(nm, m); bpy.context.collection.objects.link(o); o.shape_key_add(name='b')
    for i, K in enumerate(keys):
        s = o.shape_key_add(name=f'k{i}'); s.data.foreach_set('co', K.ravel().astype('f4')); f = 1 + (i + 1) * DT
        for g, v in ((f - DT, 0), (f, 1), (f + DT, 0 if i < len(keys) - 1 else 1)): s.value = v; s.keyframe_insert('value', frame=g)
    if o.data.shape_keys.animation_data:
        for l in o.data.shape_keys.animation_data.action.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    return o
STEPS, DT, REST = 6, 6, int(os.environ.get('REST', 34)); T = [(i + 1) / STEPS for i in range(STEPS)]
def raster(uv, F, A):      # attributes of the triangles into a picture
    im = np.zeros((SZ, SZ, A.shape[1])); cov = np.zeros((SZ, SZ), bool); P = np.stack([uv[:, 0] * SZ - .5, uv[:, 1] * SZ - .5], 1)
    for t in F:
        p = P[t]; lo = np.maximum(np.ceil(p.min(0) - .6).astype(int), 0); hi = np.minimum(np.floor(p.max(0) + .6).astype(int), SZ - 1)
        if (hi < lo).any(): continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-9: continue
        a = ((p[1, 1] - p[2, 1]) * (x - p[2, 0]) + (p[2, 0] - p[1, 0]) * (y - p[2, 1])) / d; b_ = ((p[2, 1] - p[0, 1]) * (x - p[2, 0]) + (p[0, 0] - p[2, 0]) * (y - p[2, 1])) / d; c = 1 - a - b_; k = (a > -.02) & (b_ > -.02) & (c > -.02)
        if k.any(): w = np.clip(np.stack([a, b_, c], -1)[k], 0, 1); w /= w.sum(1, keepdims=True); im[y[k], x[k]] = w @ A[t]; cov[y[k], x[k]] = True
    return im, cov
def shot(X, F, path, back, S=620):      # a quick look: light from the upper left, the nearest triangle wins
    X = X * ([-1, 1, -1] if back else [1, 1, 1]); c = (X.max(0) + X.min(0)) / 2; q = (X - c) * S * .92 / np.ptp(X, axis=0)[:2].max(); P = np.stack([q[:, 0] + S / 2, S / 2 - q[:, 1], q[:, 2]], 1); w = np.arange(len(X)); N = vnorm(X, F, w, len(X)); L = np.clip(N @ nrm(np.array([-.5, .6, .62])), 0, 1) * .85 + .12; Z = np.full((S, S), -1e9); im = np.zeros((S, S))
    for t in F:
        p = P[t]; d = (p[1, 1] - p[2, 1]) * (p[0, 0] - p[2, 0]) + (p[2, 0] - p[1, 0]) * (p[0, 1] - p[2, 1])
        if abs(d) < 1e-9: continue
        lo = np.maximum(np.ceil(p[:, :2].min(0)).astype(int), 0); hi = np.minimum(np.floor(p[:, :2].max(0)).astype(int), S - 1)
        if (hi < lo).any(): continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); a = ((p[1, 1] - p[2, 1]) * (x - p[2, 0]) + (p[2, 0] - p[1, 0]) * (y - p[2, 1])) / d; b_ = ((p[2, 1] - p[0, 1]) * (x - p[2, 0]) + (p[0, 0] - p[2, 0]) * (y - p[2, 1])) / d; c_ = 1 - a - b_; z = a * p[0, 2] + b_ * p[1, 2] + c_ * p[2, 2]; m = (a >= 0) & (b_ >= 0) & (c_ >= 0) & (z > Z[y, x]); Z[y[m], x[m]] = z[m]; im[y[m], x[m]] = (a * L[t[0]] + b_ * L[t[1]] + c_ * L[t[2]])[m]
    Image.fromarray((im * 255).astype('u1')).save(path)
def run(k):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); sc.frame_start, sc.frame_end = 1, 1 + STEPS * DT + REST; P = part(k); D = finer(P); top = k.startswith('top_'); w, nw = weld(D['V']); first = np.full(nw, -1); first[w[::-1]] = np.arange(len(w))[::-1]
    pos = lambda t: skin(D, t)[0][first]; F = w[D['F']]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; o = obj(k, pos(0), F, [pos(t) for t in T]); X0 = pos(0); y = X0[:, 1]
    # the seams turned in at the hems are not simulated: they go along with the cloth they lie on
    Vb, Nb = D['V'][first], D['N'][first]; ax = np.array([0, 0, np.median(Vb[:, 2])]); rad = (Vb - ax) * [1, 0, 1]
    if top:
        for sd in 'lr': a_, b_ = (-IB[IX[q + sd]][:3, 3] for q in ('upperarm_', 'lowerarm_')); u_ = nrm(b_ - a_); q = Vb - a_; h = q @ u_; ow = np.array([D['W'][i][[IX['upperarm_' + sd] == x for x in D['J'][i]]].sum() for i in first]); r_ = q - h[:, None] * u_; rad = np.where((ow > .75)[:, None], r_, rad)
    else:
        for sd in 'lr': a_, b_ = (-IB[IX[q + sd]][:3, 3] for q in ('thigh_', 'calf_')); u_ = nrm(b_ - a_); q = Vb - a_; h = q @ u_; ow = np.array([D['W'][i][[IX['thigh_' + sd] == x for x in D['J'][i]]].sum() for i in first]); rad = np.where((ow > .75)[:, None], q - h[:, None] * u_, rad)
    from scipy.spatial import cKDTree as KD; face_in = (nrm(rad) * Nb).sum(1) < -.35; near = KD(Vb[~face_in]).query(Vb)[0]; inner = face_in & (near < .012); inner = np.isin(np.arange(nw), np.unique(F[inner[F].any(1)])) & face_in; FO = F[~inner[F].any(1)]; lb = np.arange(nw)
    while True:      # (only what hangs together)
        l2 = lb.copy(); mn = lb[FO].min(1); [np.minimum.at(l2, FO[:, i], mn) for i in range(3)]; l2 = l2[l2]
        if (l2 == lb).all(): break
        lb = l2
    big = np.bincount(lb[FO[:, 0]]).argmax(); FO = FO[lb[FO[:, 0]] == big]; used = np.unique(FO); new = np.full(nw, -1); new[used] = np.arange(len(used)); FULL, pos_all = F, pos; print(k, 'lining', int(inner.sum()), 'of', nw, 'points', flush=True)
    bpy.data.objects.remove(o); pos = lambda t: pos_all(t)[used]; F = new[FO]; o = obj(k, pos(0), F, [pos(t) for t in T]); X0 = pos(0); y = X0[:, 1]
    # what holds it: the collar and the shoulders, or the waist
    vg = o.vertex_groups.new(name='pin'); E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); rim = np.unique(u[c == 1]); neck = rim[(y[rim] > np.quantile(y, .90)) & (np.abs(X0[rim, 0]) < .13)] if top else rim[y[rim] > np.quantile(y, .9)]
    from scipy.spatial import cKDTree; dn = cKDTree(X0[neck]).query(X0)[0]; pin = np.clip(1 - dn / (.022 if top else .035), 0, 1)
    if top: pin = np.maximum(pin, .10 * np.clip((y - np.quantile(y, .86)) / .03, 0, 1) * np.clip((.19 - np.abs(X0[:, 0])) / .03, 0, 1))
    if k == 'top_tank': pin = np.maximum(pin, .85 * np.clip((y - (y.max() - .16)) / .05, 0, 1))      # (straps have nothing to hang from: the shoulders hold them)
    for i in np.where(pin > .01)[0]: vg.add([int(i)], float(pin[i]), 'REPLACE')
    # the body under it: arms and neck, and the thing itself, a little smaller, for what lies under it
    for q in ['skin'] + (['bot_shorts' if not fem else 'bot_under'] if top else []) + [k + '*']:
        B = part(q.rstrip('*')); inn = q.endswith('*'); bw, bn = weld(B['V']); bf = np.full(bn, -1); bf[bw[::-1]] = np.arange(len(bw))[::-1]; BF = bw[B['F']]; BF = BF[(BF[:, 0] != BF[:, 1]) & (BF[:, 1] != BF[:, 2]) & (BF[:, 0] != BF[:, 2])]; NB = vnorm(B['V'], B['F'], bw, bn)
        if inn:
            ok = np.zeros(nw, bool); ok[used] = True; ok = ok[w[:len(B['V'])]]; BF = B['F'][ok[B['F']].all(1)]; BF = bw[BF]; NB = np.zeros((bn, 3)); cc = np.cross(B['V'][bf][BF[:, 1]] - B['V'][bf][BF[:, 0]], B['V'][bf][BF[:, 2]] - B['V'][bf][BF[:, 0]]); [np.add.at(NB, BF[:, i], cc) for i in range(3)]; NB = nrm(NB)[bw]
            V = B['V'][bf].copy(); N = NB[bf]; e = np.concatenate([BF[:, [0, 1]], BF[:, [1, 2]], BF[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); cn = np.bincount(e[:, 0], minlength=bn)[:, None] + 1e-9
            for _ in range(10): V = np.where(cn > .5, .5 * V + .5 * np.stack([np.bincount(e[:, 0], V[e[:, 1], i], bn) for i in range(3)], 1) / cn, V)
            V = V - N * (.016 if top else .020); B = dict(B, V=B['V'].copy()); B['V'] = V[bw]
        P_ = lambda t: skin(B, t)[0][bf]; c = obj('c_' + q.strip('*'), P_(0), BF, [P_(t) for t in T]); m = c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = .004; c.collision.thickness_inner = .03; c.collision.cloth_friction = 6; c.collision.use_culling = True; c.collision.damping = .6
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = int(os.environ.get('Q', 5)); s.mass = .16; s.tension_stiffness = s.compression_stiffness = 14; s.shear_stiffness = 4; s.bending_stiffness = .035; s.tension_damping = s.compression_damping = 6; s.shear_damping = 4; s.bending_damping = .3; s.air_damping = 1.6; s.vertex_group_mass = 'pin'; s.pin_stiffness = 2.5; s.use_dynamic_mesh = False
    s.shrink_min = -float(os.environ.get('EASE', {'top_tank': .010, 'top_polo': .035}.get(k, .055 if top else .05))); c = m.collision_settings; c.collision_quality = 2; c.distance_min = .003; c.use_self_collision = 'SELF' in os.environ; c.self_distance_min = .0025; c.self_friction = 5; m.point_cache.frame_start, m.point_cache.frame_end = 1, sc.frame_end; import time; t0 = time.time()
    KEEP = os.environ.get('KEEP')      # (a result from before, taken again)
    for f in range(1, 1 if KEEP else sc.frame_end + 1): sc.frame_set(f); f % 5 or print('frame', f, round(time.time() - t0, 1), flush=True)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); X = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', X); X = X.reshape(-1, 3); X = np.load(f'{KEEP}/{k}.npz')['X'] if KEEP else X; L0 = pos(1.); d = np.linalg.norm(X - L0, axis=1); print(k, len(X), 'points', round(time.time() - t0, 1), 's; moved mean %.1f mm, most %.1f mm' % (d.mean() * 1e3, d.max() * 1e3), flush=True)
    # the hems themselves (narrow strips sewn double) crumple in a simulation: there the folds from just above run on to the edge
    hem = np.setdiff1d(rim, neck); XL = pos(1.); low_ = hem[(np.abs(X0[hem, 0]) < .22) & (y[hem] < y.min() + .12)] if top else hem; dl_ = cKDTree(X0[low_]).query(X0)[0] if len(low_) else np.full(len(X0), 9.); cu = np.setdiff1d(hem, low_); cu = cu[np.abs(X0[cu, 0]) > .14]; dc = cKDTree(X0[cu]).query(X0)[0] if len(cu) else np.full(len(X0), 9.); zl, zc = (.17 if fem else .245), (.045 if fem else .07); z = np.maximum(np.clip((zl - dl_) / .07, 0, 1), np.clip((zc - dc) / .025, 0, 1)); z = z * z * (3 - 2 * z); cl_ = np.where((dl_ > zl) & (dc > zc))[0]; g_, m_ = cKDTree(X0[cl_] * [1, .06 if top else .5, 1]).query(X0 * [1, .06 if top else .5, 1], k=14); wg = 1 / (g_ + .004) ** 2; wg /= wg.sum(1, keepdims=True); dv = ((X - XL)[cl_][m_] * wg[..., None]).sum(1); X = X * (1 - z[:, None]) + (XL + dv) * z[:, None]
    if top:      # (what piled up on the crumpled hem hangs straight instead)
        n0 = vnorm(XL, F, np.arange(len(X)), len(X)); q = np.clip(dl_ / .30, 0, 1); lim = .009 + .021 * q * q; o_ = ((X - XL) * n0).sum(1); dv = -n0 * np.maximum(0, o_ - lim)[:, None] * .85; a_, b_ = np.where(dl_ < .035)[0], np.where((dl_ >= .035) & (dl_ < .07))[0]; g_, m_ = cKDTree(X0[b_]).query(X0[a_], k=16); wg = 1 / (g_ + .01) ** 2; wg /= wg.sum(1, keepdims=True); dv[a_] = (dv[b_][m_] * wg[..., None]).sum(1); X = X + dv
    if top: q = np.clip((dn - (.055 if k == 'top_polo' else .012)) / .05, 0, 1); X = XL + (X - XL) * (q * q * (3 - 2 * q))[:, None]      # (the collar stays where the neck is)
    if top and fem: aw = np.array([D['W'][i][[IX['upperarm_l'] == x or IX['upperarm_r'] == x for x in D['J'][i]]].sum() for i in first])[used]; q = np.clip((.45 - aw) / .35, 0, 1); X = XL + (X - XL) * (q * q * (3 - 2 * q))[:, None]      # (her short sleeves lie close to the arm: they stay as they were cut)
    if k in ('top_polo', 'top_tank'):      # (a collar, straps, a placket: where the cloth slid over itself it is laid flat again - what one point does its neighbours do too)
        e_ = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e_ = np.concatenate([e_, e_[:, ::-1]]); cn_ = np.bincount(e_[:, 0], minlength=len(X))[:, None] + 1e-9; dv = X - XL; l_ = np.linalg.norm(dv, axis=1, keepdims=True); dv *= np.minimum(1, .026 / (l_ + 1e-9))
        nb_ = lambda a: np.stack([np.bincount(e_[:, 0], a[e_[:, 1], i], len(X)) for i in range(a.shape[1])], 1) / cn_; d0 = dv.copy()
        for _ in range(14 if k == 'top_polo' else 60): dv = .4 * dv + .6 * nb_(dv)
        if k == 'top_tank':      # (the folds themselves stay, away from the hems; at the hems it hangs as it was cut)
            nn_ = vnorm(XL, F, np.arange(len(X)), len(X)); dn_ = (d0 * nn_).sum(1, keepdims=True); dt_ = d0 - dn_ * nn_
            for _ in range(90): dt_ = .3 * dt_ + .7 * nb_(dt_)
            for _ in range(4): dn_ = .5 * dn_ + .5 * nb_(dn_)
            q_ = np.clip((cKDTree(X0[rim]).query(X0)[0] - .025) / .06, 0, 1); q_ = (q_ * q_ * (3 - 2 * q_))[:, None]; dv = dv * np.minimum(1, q_ * 2) * (1 - q_) + (dt_ + dn_ * nn_) * q_
        if k == 'top_polo': q_ = np.clip(np.maximum(np.maximum((np.abs(X0[:, 0]) - .04) / .05, (y.max() - .20 - y) / .06), -X0[:, 2] / .03), 0, 1); dv = dv * (q_ * q_ * (3 - 2 * q_))[:, None]      # (the buttoned front stays as it was sewn)
        X = XL + dv
    n0 = vnorm(XL, F, np.arange(len(X)), len(X)); for_ = ((X - XL) * n0).sum(1); GEO = X + n0 * (np.maximum(for_, .0005) - for_)[:, None]      # (the mesh never goes nearer to the body than it was: what lies under it must not come through)
    # everything again: a turned-in seam lies as far under its cloth as before
    XA = pos_all(1.); rest_ = np.setdiff1d(np.arange(nw), used); g_, m_ = KD(XA[used]).query(XA[rest_], k=6); wg = 1 / (g_ + 1e-4) ** 2; wg /= wg.sum(1, keepdims=True); mv = ((X - XA[used])[m_] * wg[..., None]).sum(1); no = vnorm(X, F, np.arange(len(X)), len(X)); XG = np.zeros((nw, 3)); XG[used] = GEO; XG[rest_] = XA[rest_] + ((GEO - XA[used])[m_] * wg[..., None]).sum(1); XF = np.zeros((nw, 3)); XF[used] = X; q = XA[rest_] + mv; c_ = X[m_[:, 0]]; nn = no[m_[:, 0]]; dn_ = ((q - c_) * nn).sum(1); XF[rest_] = q - nn * (np.maximum(dn_ + .0025, 0))[:, None]
    if LOOK: np.savez(f'{LOOK}/{k}.npz', X=X if not KEEP else np.load(f'{KEEP}/{k}.npz')['X']); shot(XF, FULL, f'{LOOK}/{k}_a.png', 0); shot(XF, FULL, f'{LOOK}/{k}_b.png', 1)
    outer = ~inner[w[D['F']]].any(1); X, F = XF, FULL
    # back to the pose the skin was made in: the points of the game's mesh go along with the big folds …
    np_ = len(P['V']); Xd = X[w]; low = XG[w][:np_].copy(); pw, pn = weld(P['V']); _, B = skin(P, 1.); inv = np.linalg.inv(B); Vn = np.einsum('nij,nj->ni', inv[:, :3, :3], low) + inv[:, :3, 3]; bad = np.linalg.norm(Vn - P['V'], axis=1) > .07; Vn[bad] = P['V'][bad]; NL = vnorm(low, P['F'], pw, pn); put(P['p']['attributes']['POSITION'], Vn); a = j['accessors'][P['p']['attributes']['POSITION']]; a['min'], a['max'] = ([float(x) for x in f(Vn.astype('f4'), axis=0)] for f in (np.min, np.max)); Nn = nrm(np.einsum('nij,nj->ni', inv[:, :3, :3], NL)); put(P['p']['attributes']['NORMAL'], Nn)
    # … and what is finer than them becomes a picture: the normal of the cloth seen from the smooth mesh, and how deep in a fold it lies
    ND = vnorm(Xd, D['F'], w, nw); Q = finer(dict(P, N=NL, V=low)); NI = nrm(Q['N']); uv = D['uv1']; Fd = D['F']; e1, e2 = Xd[Fd[:, 1]] - Xd[Fd[:, 0]], Xd[Fd[:, 2]] - Xd[Fd[:, 0]]; d1, d2 = uv[Fd[:, 1]] - uv[Fd[:, 0]], uv[Fd[:, 2]] - uv[Fd[:, 0]]; r = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; r = np.where(np.abs(r) < 1e-12, 1e-12, r)[:, None]; tu, tv = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / r, (e2 * d1[:, :1] - e1 * d2[:, :1]) / r; Tu, Tv = np.zeros_like(Xd), np.zeros_like(Xd); ar = np.abs(r)
    for i in range(3): np.add.at(Tu, Fd[outer, i], (tu * ar)[outer]); np.add.at(Tv, Fd[outer, i], (tv * ar)[outer])
    Tu = nrm(Tu - (Tu * NI).sum(1, keepdims=True) * NI); Tv = nrm(Tv - (Tv * NI).sum(1, keepdims=True) * NI); wx = X.copy(); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); cn = np.bincount(e[:, 0], minlength=nw)[:, None] + 1e-9; NW = ND[first]; cav = np.zeros(nw)
    for it in range(24):
        wx = .5 * wx + .5 * np.stack([np.bincount(e[:, 0], wx[e[:, 1], i], nw) for i in range(3)], 1) / cn
        if it in (3, 9, 23): q = ((X - wx) * NW).sum(1); print('hollows', it, round(float(np.std(q)) * 1e3, 2), 'mm'); cav += np.clip(q / max(np.std(q), {3: .00025, 9: .0008, 23: .0018}[it]), -2.2, 2.2) * .5
    if top: cav *= np.clip((KD(X[used][rim]).query(X)[0] - .015) / .05, 0, 1)      # (at the hems the sewing makes hollows that are none)
    A = np.stack([(ND * Tu).sum(1), -(ND * Tv).sum(1), (ND * NI).sum(1), cav[w]], 1); im, cov = raster(uv, Fd[outer], A); _, ix = distance_transform_edt(~cov, return_indices=True); im = im[ix[0], ix[1]]
    if k in ('top_polo', 'top_tank'): from scipy.ndimage import median_filter as MF; im = np.stack([MF(im[..., i], 13) for i in range(4)], -1)      # (specks where the lining shows)
    im[..., :3] = nrm(np.maximum(im[..., :3], [-2, -2, .15])); pic = np.concatenate([im[..., :2] * .5 + .5, np.clip(.5 + im[..., 3:] * .17, 0, 1)], -1); f = io.BytesIO(); Image.fromarray((np.clip(pic, 0, 1) * 255).round().astype('u1')).save(f, 'WEBP', quality=88, method=6); d = f.getvalue()
    if LOOK: open(f'{LOOK}/{k}.webp', 'wb').write(d)
    while len(BIN) % 4: BIN.append(0)
    j['bufferViews'].append(dict(buffer=0, byteOffset=len(BIN), byteLength=len(d))); BIN.extend(d); j['images'].append(dict(bufferView=len(j['bufferViews']) - 1, mimeType='image/webp')); j['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(j['images']) - 1)))); j['materials'].append(dict(j['materials'][P['p']['material']], name=k, normalTexture=dict(index=len(j['textures']) - 1, texCoord=1))); P['p']['material'] = len(j['materials']) - 1; print(k, 'picture', len(d) // 1024, 'KB', flush=True)
if __name__ == '__main__':
    for k in PARTS: run(k)
    while len(BIN) % 4: BIN.append(0)
    j['buffers'][0]['byteLength'] = len(BIN); s = json.dumps(j).encode(); s += b' ' * (-len(s) % 4); open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(BIN)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(BIN), 0x004E4942) + bytes(BIN)); print(out, os.path.getsize(out) // 1024, 'KB')
