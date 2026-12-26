# Builds one file per face: skin and scalp, eyes, mouth, lashes, loose hair; six expressions; the picture brought to one skin tone, with a mask of the hair so that both can be dyed.
# usage: PEOPLE_NPZ=... PEOPLE_TGA=... python heads.py <out folder> id [id ...]
import sys, io, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, label
from scipy.spatial import cKDTree
import mesh as M, src, rig
from mesh import norm
from glb import Glb
# id: avatar, options. beard: the beard is dyed with the hair; tail: where a ponytail is tied (y, z in the original) and how long; long: hair that reaches the shoulders
HEADS = {
  'm01': ('Male_Adult_01', {}), 'm02': ('Male_Adult_02', {}), 'm04': ('Male_Adult_04', dict(beard=1)), 'm05': ('Male_Adult_05', {}), 'm06': ('Male_Adult_06', {}), 'm07': ('Male_Adult_07', {}), 'm08': ('Male_Adult_08', {}),
  'm09': ('Male_Adult_09', dict(tail=(1.60, -0.105, .13))), 'm10': ('Male_Adult_10', {}), 'm11': ('Male_Adult_11', {}), 'm12': ('Male_Adult_12', {}), 'm16': ('Male_Adult_16', {}), 'm20': ('Male_Adult_20', {}),
  'm21': ('Sports_Male_01', dict(beard=1)), 'm22': ('Sports_Male_02', {}), 'm23': ('Sports_Male_03', dict(long=1)), 'm24': ('Sports_Male_04', {}), 'm32': ('Business_Male_02', {}), 'm35': ('Business_Male_05', {}), 'm36': ('Business_Male_06', {}), 'm37': ('Police_Male_07', dict(beard=1)),
  'f01': ('Female_Adult_01', dict(tail=(1.655, -0.135, .22))), 'f03': ('Female_Adult_03', dict(long=1)), 'f04': ('Female_Adult_04', dict(line=1)), 'f07': ('Female_Adult_07', {}), 'f08': ('Female_Adult_08', dict(long=1)), 'f11': ('Female_Adult_11', {}), 'f12': ('Female_Adult_12', dict(tail=(1.62, -0.13, .2))),
  'f13': ('Female_Adult_13', {}), 'f14': ('Female_Adult_14', {}), 'f15': ('Female_Adult_15', dict(long=1)), 'f17': ('Female_Adult_17', {}), 'f21': ('Sports_Female_01', {}), 'f22': ('Sports_Female_02', dict(tail=(1.555, -0.125, .2))),
  'f31': ('Business_Female_01', {}), 'f34': ('Business_Female_04', dict(tail=(1.665, -0.13, .22))) }
LONG = {n for h, (n, o) in HEADS.items() if o.get('long')}; WOMEN = {n for h, (n, o) in HEADS.items() if h[0] == 'f'}
REF = M.lin(np.array([205, 160, 138]) / 255); LUM = np.array([.2126, .7152, .0722]); OUT = sys.argv[1]; SZ = 1024
MIX = {'blink': dict(EyeBlinkLeft=1, EyeBlinkRight=1), 'smile': dict(MouthSmileLeft=.7, MouthSmileRight=.7, CheekSquintLeft=.45, CheekSquintRight=.45, EyeSquintLeft=.2, EyeSquintRight=.2),
  'frown': dict(BrowDownLeft=.9, BrowDownRight=.9, MouthFrownLeft=.35, MouthFrownRight=.35, NoseSneerLeft=.15, NoseSneerRight=.15, EyeSquintLeft=.2, EyeSquintRight=.2),
  'effort': dict(BrowDownLeft=.7, BrowDownRight=.7, EyeSquintLeft=.6, EyeSquintRight=.6, CheekSquintLeft=.6, CheekSquintRight=.6, NoseSneerLeft=.45, NoseSneerRight=.45, MouthStretchLeft=.45, MouthStretchRight=.45, MouthUpperUpLeft=.35, MouthUpperUpRight=.35, MouthLowerDownLeft=.4, MouthLowerDownRight=.4, JawOpen=.05),
  'shout': dict(JawOpen=.72, MouthStretchLeft=.25, MouthStretchRight=.25, MouthUpperUpLeft=.35, MouthUpperUpRight=.35, MouthLowerDownLeft=.2, MouthLowerDownRight=.2, EyeSquintLeft=.3, EyeSquintRight=.3, CheekSquintLeft=.35, CheekSquintRight=.35, BrowDownLeft=.25, BrowDownRight=.25),
  'grin': dict(JawOpen=.16, MouthSmileLeft=.35, MouthSmileRight=.35, MouthUpperUpLeft=.5, MouthUpperUpRight=.5, MouthLowerDownLeft=.25, MouthLowerDownRight=.25, CheekSquintLeft=.3, CheekSquintRight=.3)}
NECK = lambda y, z: y + .42 * (z - .01)      # (necks lean: what is level round a neck is lower in front)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lab(c):      # CIE Lab from sRGB 0..1
    l = M.lin(c) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.9505, 1, 1.089]; f = np.where(l > .008856, np.cbrt(l), 7.787 * l + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def shrink(a, n): return np.stack([np.asarray(Image.fromarray(a[..., c].astype(np.float32), 'F').resize((n, n), Image.LANCZOS)) for c in range(a.shape[-1])], -1)
def webp(a, q, **k): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
RIG = {}
def rigof(fem):
    if fem not in RIG: RIG[fem] = rig.Rig(src.get('Sports_Female_01' if fem else 'Sports_Male_01'), .944 if fem else .965)
    return RIG[fem]
def pieces(a):      # islands of the head picture, sorted into skin, eyes, mouth, hair (everybody has the eyes and the mouth in the same corner of the picture)
    L = src.islands(a, a.m('head')); eye = a.bone('LEye'); lip = (a.bone('MUpperLip') + a.bone('MBottomLip')) / 2; o = {'face': [], 'eyes': [], 'mouth': [], 'hair': []}; C = a.C; f = (L >= 0) & (C[:, 2] > eye[2] - .03) & (np.abs(C[:, 0]) < .05) & (C[:, 1] > lip[1] - .03) & (C[:, 1] < eye[1] + .03)
    for i in range(L.max() + 1):
        s = L == i; u = a.uv[s].reshape(-1, 2)
        if set(a.dom[s]) <= {'LEye', 'REye'}: o['eyes'].append(i)
        elif u[:, 0].max() < .205 and u[:, 1].min() > .62 and np.abs(C[s][:, 0]).max() < .04: o['mouth'].append(i)
        else: o['hair'].append(i)
    k = max(o['hair'], key=lambda i: (f & (L == i)).sum()); o['hair'].remove(k); o['face'] = [k]; low_ = 1.478 if a.n in WOMEN else 1.552; at = lambda i: a.V[a.F[L == i]].reshape(-1, 3); o['hair'] = [i for i in o['hair'] if NECK(at(i)[:, 1], at(i)[:, 2]).max() > low_ or (a.n in LONG and (L == i).sum() > 40 and (np.median(at(i)[:, 2]) < -.01 or (np.median(np.abs(at(i)[:, 0])) > .075 and a.n != 'Female_Adult_15')))]; return L, o, eye, lip, k
# what a skull is like under all that hair: the nearest surface in every direction, over all the heads of a sex
_sk = {}
def centre(eye): return np.array([0, eye[1] + .012, eye[2] - .068])
def polar(p): r = np.linalg.norm(p, axis=1) + 1e-9; return r, np.arctan2(p[:, 0], p[:, 2]), np.arcsin(np.clip(p[:, 1] / r, -1, 1))
AZ, EL = 72, 30
def skull(fem):
    if fem in _sk: return _sk[fem]
    fn = f"{src.NPZ}/skull_{'f' if fem else 'm'}.npz"
    try: _sk[fem] = np.load(fn)['r']; return _sk[fem]
    except OSError: pass
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    az = (np.arange(AZ) + .5) / AZ * 2 * np.pi - np.pi; el = np.linspace(-.35, np.pi / 2 - .01, EL); A, E = np.meshgrid(az, el, indexing='ij'); D = np.stack([np.cos(E) * np.sin(A), np.sin(E), np.cos(E) * np.cos(A)], -1).reshape(-1, 3); best = []
    for h, (n, _) in HEADS.items():
        if (h[0] == 'f') != fem: continue
        a = src.get(n); L, o, eye, lip, k0 = pieces(a); m = M.from_av(a, L == k0); c = centre(eye); t = RayMeshIntersector(trimesh.Trimesh(m['V'], m['F'], process=False)); loc, ir, _ = t.intersects_location(np.repeat(c[None], len(D), 0), D, multiple_hits=False); r = np.full(len(D), np.nan); r[ir] = np.linalg.norm(loc - c, axis=1); r[r < .05] = np.nan; best.append(r)
    q = np.nanpercentile(np.array(best), 8, axis=0).reshape(AZ, EL); q = np.where(np.isnan(q), np.nanmedian(q), q); q = np.concatenate([q] * 3); q = G(q, (1.0, .8))[AZ:2 * AZ]; q[:, -2:] = q[:, -2:].mean(0); np.savez(fn, r=q); _sk[fem] = q; return q
def press(V, eye, fem, k, how, free):      # hair pushed flat: under a cap everything above its rim, under a headband a ring
    from scipy.ndimage import map_coordinates
    p = V - centre(eye); r, az, el = polar(p); q = skull(fem); T = np.concatenate([q[-2:], q, q[:2]]); rs = map_coordinates(T, [(az + np.pi) / (2 * np.pi) * AZ - .5 + 2, np.clip((el + .35) / (np.pi / 2 - .01 + .35), 0, 1) * (EL - 1)], order=1, mode='nearest'); y = p[:, 1] - k[0] - k[1] * p[:, 2]
    if how == 'cap': w = ss(-.014, .006, y); to = np.minimum(r, rs + .003)
    else: w = np.exp(-(y / .020) ** 4); to = np.minimum(r, rs + .004 + np.minimum(.10 * np.maximum(r - rs, 0), .004))
    w = w * (el > -.3) * (1 - free); return p * ((to / r - 1) * w)[:, None]
RIM = {'cap': (.030, .15), 'band': (.041, .12)}      # height over the eyes (at the middle of the head) and slope of the rim and of the band
HL = .12      # how bright hair is in the finished pictures (the game gives it its colour)
def strands(lin, w):      # hair as relief of light and dark round 1: every strand equally clear in black and in fair hair, the broad shine of the photograph kept low
    l = lin @ LUM + 1e-4; w = w + 1e-6; av = lambda q, s: G(q * w, s) / (G(w, s) + 1e-6); m = av(l, 8); sd = np.sqrt(av((l - m) ** 2, 12)) + .10 * m + 1.4e-3; al = np.average(np.log(m), weights=w ** 4); rel = np.exp((np.log(m) - al) * .5).clip(.45, 2.0) * np.clip(1 + .34 * (l - m) / sd, .22, 2.4); c = lin / l[..., None]; c0 = np.average(lin.reshape(-1, 3), axis=0, weights=w.reshape(-1) ** 4); c0 = c0 / (c0 @ LUM); return rel[..., None] * np.clip(c0 * .65 + c * .35, 0, 3)
_ref = {}
def neck_ref(fem):      # a clean neck (no chains, no shadow of a collar), in the common tone
    if fem in _ref: return _ref[fem]
    a = src.get('Sports_Female_02' if fem else 'Sports_Male_01'); L, o, eye, lip, k0 = pieces(a); s = L == k0; m = M.from_av(a, s); top, own = (1.55, 1.455) if fem else (1.63, 1.555); pos, cov = M.raster(m['uv'], m['F'], m['V'], (SZ, SZ)); T = M.lin(shrink(a.pic('head')[..., :3].astype(float) / 255, SZ)); h = NECK(pos[..., 1], pos[..., 2]); k = cov & (h < top); c = T[k]; sk = src.skinlike(M.srgb(c)); g = REF / np.median(c[sk & (h[k] < own)], 0); _ref[fem] = (cKDTree(pos[k][sk]), (c * g)[sk]); return _ref[fem]
_rn = {}
def neck_shape(fem):
    if fem not in _rn: import trimesh; a = src.get('Sports_Female_02' if fem else 'Sports_Male_01'); L, o, eye, lip, k0 = pieces(a); m = M.from_av(a, (L == k0) & (NECK(a.C[:, 1], a.C[:, 2]) < (1.58 if fem else 1.66))); m = M.subdivide(m); _rn[fem] = (trimesh.Trimesh(m['V'], m['F'], process=False), M.smooth_normals(m))
    return _rn[fem]
def to_neck(m, fem, own):
    import trimesh; lo, hi = (1.455, 1.512) if fem else (1.535, 1.592); h = NECK(m['V'][:, 1], m['V'][:, 2]); w = (1 - ss(lo, hi, h)) * own; k = np.where(w > 0)[0]
    if len(k): t, n = neck_shape(fem); q, d, f = trimesh.proximity.closest_point(t, m['V'][k]); bc = trimesh.triangles.points_to_barycentric(t.triangles[f], q); nn = norm((n[t.faces[f]] * bc[..., None]).sum(1)); ok = (d < .03)[:, None] * w[k][:, None]; m['V'][k] += (q + nn * .0007 - m['V'][k]) * ok; m['N'][k] = norm(m['N'][k] * (1 - ok) + nn * ok)
    return m
def build(hid):
    n, opt = HEADS[hid]; fem = hid[0] == 'f'; a = src.get(n); R = rigof(fem); L, o, eye, lip, k0 = pieces(a); hb = a.bone('Head'); P = {}
    K = {k: sum(w * a.K[s] for s, w in v.items()) for k, v in MIX.items()}; a.K, keep = K, a.K
    face = M.from_av(a, np.isin(L, o['face'] + o['hair']), True); eyes = M.from_av(a, np.isin(L, o['eyes'])); mouth = M.from_av(a, np.isin(L, o['mouth']), True)
    P['face'], P['eyes'], P['mouth'] = M.subdivide(face), M.subdivide(eyes), mouth
    if a.m('opacity').any():
        s = np.where(a.m('opacity'))[0]; key = {}; k2 = []
        for i in s:      # every strand is there twice, once for each side: one is enough
            q = tuple(sorted(map(tuple, np.round(a.V[a.F[i]] * 1e4).astype(int))))
            if q not in key: key[q] = 1; k2.append(i)
        s = np.zeros(len(a.F), bool); s[k2] = True; Lo = src.islands(a, s); lash = np.zeros(len(a.F), bool)
        for i in range(Lo.max() + 1):
            q = Lo == i; V = a.V[a.F[q]].reshape(-1, 3)
            if np.ptp(V[:, 1]) < .017 and abs(V[:, 1].mean() - eye[1]) < .02 and V[:, 2].min() > eye[2] - .035 and np.abs(V[:, 0]).max() < .056: lash |= q
        if lash.any(): P['lashes'] = M.from_av(a, lash, True)
        flat = np.zeros(len(a.F), bool); import trimesh; t = trimesh.Trimesh(face['V'], face['F'], process=False)
        for i in range(Lo.max() + 1):
            q = Lo == i
            if (q & lash).any(): continue
            V = a.V[a.F[q]].mean(1); d = np.abs(trimesh.proximity.closest_point(t, V)[1])
            if np.median(d) < .0085 and np.percentile(d, 90) < .014: flat |= q
        if '--cards' not in sys.argv: s &= ~flat
        if (s & ~lash).any(): P['cards'] = M.subdivide(M.from_av(a, s & ~lash))
    a.K = keep
    # ---- the picture ----
    T = shrink(a.pic('head')[..., :3].astype(float) / 255, SZ); T = np.clip(T, 0, 1); pos, cov = M.raster(face['uv'], face['F'], face['V'], (SZ, SZ)); fi = M.from_av(a, L == k0); _, main = M.raster(fi['uv'], fi['F'], fi['V'], (SZ, SZ)); X, Y, Z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]; La = lab(G(T, (1.2, 1.2, 0)))
    front = main & (Z > eye[2] - .035) & (Y < eye[1] + .03) & (Y > lip[1] - .02); cheek = main & (Z > eye[2] - .06) & (Y < eye[1] - .012) & (Y > lip[1] + .005) & (X > .025) & (X < .06); smed = np.median(La[cheek], 0); slin = np.median(M.lin(T)[cheek], 0)
    crown = cov & ((Y > eye[1] + .098) | ((Z < hb[2] - .05) & (Y > eye[1] + .02))); hm = np.median(La[crown], 0)
    w = hm - smed; t = ((La - smed) @ w) / (w @ w); t = G(t, 1.0); q0 = ss(.34, .62, t); faceIn = (Y < eye[1] + .006) & (X < .056) & (Z > hb[2] + .02); low = Y < lip[1] - .012      # hair is what hangs together with the hair on the crown
    crown = crown & main if (crown & main).sum() > 200 else main & (t > .6) & (Y > eye[1] + .045)
    lb, nl = label(main & (t > .42) & ~faceIn & ~(low & (Z > hb[2] - .01))); ids = np.unique(lb[crown & (lb > 0)]); cnt = np.bincount(lb[crown & (lb > 0)], minlength=nl + 1); ids = [i for i in ids if cnt[i] > 60]; conn = G(np.isin(lb, ids).astype(float), 1.5); mask = q0 * ss(.05, .4, conn)
    if opt.get('line'): mask = np.maximum(mask, main * np.maximum(ss(eye[1] + .062, eye[1] + .082, Y), ss(hb[2] + .012, hb[2] - .02, Z) * ss(eye[1] - .05, eye[1] - .02, Y)))
    fill = ss(.62, .82, G((mask > .5).astype(float), 8)) * main * ~faceIn; mask = np.maximum(mask, fill); hole, _ = label(main & (mask < .5)); big = np.bincount(hole[front & (hole > 0)]).argmax(); rest = main & (hole > 0) & (hole != big) & ~faceIn & ((Y > eye[1] - .02) | (Z < hb[2])); mask = np.maximum(mask, G(rest.astype(float), .8) * main); mask = np.where(cov & ~main, 1.0, mask)      # (loose pieces are hair all over)
    bw = main * ss(.004, .010, X) * ss(.066, .056, X) * ss(eye[1] + .006, eye[1] + .012, Y) * ss(eye[1] + .044, eye[1] + .036, Y) * ss(eye[2] - .034, eye[2] - .026, Z); tb = ss(.22, .55, t) * bw; mask = np.maximum(mask, G(tb.astype(float), .8) * .85)
    if opt.get('beard'): bd = main & (Y < eye[1] - .028) & (Y > lip[1] - .085) & (Z > hb[2] + .0); lips = (X < .031) & (np.abs(Y - lip[1]) < .013) | (X < .026) & (Y > lip[1] + .019); mask = np.maximum(mask, G((ss(.25, .6, t) * bd * ~lips).astype(float), 1.0) * .8)
    if not opt.get('long'): mask = np.where(main, mask * ss(*((1.474, 1.496) if fem else (1.552, 1.574)), NECK(Y, Z)), mask)      # (the neck is skin)
    mask = np.clip(G(mask, .7), 0, 1); mask[~cov] = 0; lin = M.lin(T); sel = mask > .8; hl = np.average(lin[sel], axis=0) if sel.sum() > 500 else M.lin(M.srgb(slin) * .5)
    hs = strands(lin, mask * cov); wh = ss(.60, .96, mask)[..., None]; g = REF / slin; body = lin * (g * (1 - mask[..., None]) + mask[..., None]); body = np.exp(np.log(body + 1e-4) * (1 - wh) + np.log(hs * HL + 1e-4) * wh)
    tree, col = neck_ref(fem); Yn = NECK(Y, Z); nk = main & (Yn < (1.515 if fem else 1.596)); d, i = tree.query(pos[nk], k=4); w4 = 1 / (d + 1e-4); c4 = (col[i] * w4[..., None]).sum(1) / w4.sum(1)[:, None]; b = (1 - ss(1.468, 1.515, Yn[nk]) if fem else 1 - ss(1.548, 1.596, Yn[nk])) * ss(.055, .028, d[:, 0]) * (1 - mask[nk]); body[nk] = body[nk] * (1 - b[:, None]) + c4 * b[:, None]
    m2 = M.from_av(a, np.isin(L, o['eyes'] + o['mouth'])); _, c2 = M.raster(m2['uv'], m2['F'], m2['V'], (SZ, SZ)); body[c2] = lin[c2]; rgb = M.srgb(body); rgb = M.bleed(rgb, cov | c2); mk = M.bleed(mask, cov | c2); col4 = np.concatenate([rgb, (1 - .5 * mk)[..., None]], -1)
    N = a.pic('head', 'normal')[..., :3]; N = N if M.green_up(N) else np.stack([N[..., 0], 255 - N[..., 1], N[..., 2]], -1); N0f = N.astype('f4'); N = norm(shrink(N.astype(float) / 255 * 2 - 1, SZ)); sp = shrink(a.pic('head', 'specular')[..., :3].mean(-1, keepdims=True) / 255., SZ); nrm = np.concatenate([N[..., :2] * .5 + .5, sp], -1)
    # ---- to the game's skeleton ----
    E1 = lambda q: [round(float(x), 4) for x in R.move(np.array([q]), np.eye(len(rig.BONES))[[rig.IX['head']]])[0]]
    ex = dict(id=hid, eye=E1(eye), mouth=E1(lip), mid=E1(centre(eye)), cap=RIM['cap'], band=RIM['band'], hair=[round(float(x), 4) for x in np.average(M.lin(np.round(M.srgb(body[mask > .9]) * 255) / 255), axis=0)] if (mask > .9).sum() > 200 else [HL] * 3, tone=[round(float(x), 4) for x in slin]); T1, T2 = R.H['tail_1'], R.H['tail_2']; IX = rig.IX
    if opt.get('tail'): ty, tz, tl = opt['tail']; T1 = R.move(np.array([[0, ty, tz]]), np.eye(len(rig.BONES))[[IX['head']]])[0]; T2 = T1 + [0, -tl * .5, -.012]; ex['tail'] = [[round(float(x), 4) for x in q] for q in (T1, T2)]
    f = P['face']; iu = np.clip((f['uv'] * SZ).astype(int), 0, SZ - 1); f['y0'] = NECK(f['V'][:, 1], f['V'][:, 2]); P['face'] = M.cut(f, np.where(mask[iu[:, 1], iu[:, 0]] > .5, 1.0, f['y0'] - (1.452 if fem else 1.532)))
    f = P['face']; iu = np.clip((f['uv'] * SZ).astype(int), 0, SZ - 1); P['face'] = to_neck(f, fem, mask[iu[:, 1], iu[:, 0]] < .5)
    for k, m in P.items():
        V0 = m['V'].copy(); m['y0'] = NECK(V0[:, 1], V0[:, 2]); m['W'] = R.weights(m['W'])
        if opt.get('tail') and k in ('face', 'cards'):
            dy, dz = ty - V0[:, 1], tz - V0[:, 2]; far = np.hypot(np.hypot(V0[:, 0] * .8, np.minimum(dy, 0) * 1.0), np.maximum(-dz, 0) * 1.0); s_ = ss(.006, .045, np.hypot(np.maximum(dy, 0), np.maximum(dz, 0) * .7)) * ss(.075, .05, np.abs(V0[:, 0])) * ss(-.012, .006, dz + np.maximum(dy, 0) * .10) * ss(-.02, .0, dy); t2 = ss(tl * .35, tl * .75, dy); w = m['W']; w *= (1 - s_)[:, None]; w[:, IX['tail_1']] += s_ * (1 - t2); w[:, IX['tail_2']] += s_ * t2
        if opt.get('long') and k in ('face', 'cards'):      # hair on the shoulders goes half with the chest
            nk_ = a.bone('Neck')[1]; s_ = (ss(nk_ + .045, nk_ - .05, V0[:, 1]) * .75 if k == 'cards' else ss(nk_ + .045, nk_ - .05, V0[:, 1]) * .75 * (np.hypot(V0[:, 0], V0[:, 2] - a.bone('Neck')[2]) > .095)); w = m['W']; w *= (1 - s_)[:, None]; w[:, IX['spine_03']] += s_
        m['V'], m['N'] = R.move(V0, m['W'], m['N']); m['K'] = {q: np.where(np.linalg.norm(d, axis=1, keepdims=True) > 1.5e-4, d, 0) * R.s for q, d in m['K'].items()}
        if k in ('face', 'cards'):
            tl_ = m['W'][:, IX['tail_1']] + m['W'][:, IX['tail_2']]; tl_ = np.maximum(tl_, m['W'][:, IX['spine_03']] / .75 * .6) if opt.get('long') else tl_
            for how in ('cap', 'band'): m['K'][how] = press(V0, eye, fem, RIM[how], how, np.clip(tl_ * 1.6, 0, 1)) * R.s
    if '--hair' in sys.argv: f = P['face']; T2k = a.pic('head')[..., :3].astype('f4').mean(-1) / 255; np.savez_compressed(f'{OUT}/{hid}_hair.npz', V=f['V'], N=f['N'], F=f['F'], uv=f['uv'], W=f['W'], cap=f['K']['cap'], band=f['K']['band'], mask=mask.astype('f2'), lum=T2k.astype('f2'), rel=(body @ LUM / HL).astype('f2'), eye=np.array(ex['eye']), mid=np.array(ex['mid']), tail=np.array(ex.get('tail', [])), rims=np.array([RIM['cap'], RIM['band']]), beard=bool(opt.get('beard')))      # (for tools/people/strands.py)
    if 'cards' in P:      # strands take their light from the head as a whole, not each on its own
        c = P['cards']; ctr = R.H['head'] + [0, .085, -.012]; e = norm((c['V'] - ctr) / [.085, .11, .10]); flip = np.sign((c['N'] * e).sum(1, keepdims=True)); c['N'] = norm(c['N'] * np.where(flip == 0, 1, flip) * .45 + e * .75)
    hd = body_shape(R, fem); solid = [dict(V=P['face']['V'], F=P['face']['F'])] + ([dict(V=P['cards']['V'], F=P['cards']['F'])] if 'cards' in P else []) + [hd]
    ao = M.occlusion(P['face'], solid, 72, .16)[:, None]; y_ = P['face']['y0'][:, None]; P['face']['ao'] = np.maximum(ao, .96 * (1 - ss(*((1.455, 1.505) if fem else (1.535, 1.585)), y_))); g = Glb(); bones = R.bones(); bones = [(b, p, (T1 if b == 'tail_1' else T2 if b == 'tail_2' else h), (r, (T1 if b == 'tail_1' else T2 if b == 'tail_2' else x))) for b, p, h, (r, x) in bones]; g.skeleton(bones)
    if '--hi' in sys.argv:      # twice as fine: what the small picture has lost of the pores and brows is laid over it again
        N0 = norm(N0f / 255 * 2 - 1); nrm = np.concatenate([N0[..., :2] * .5 + .5, np.asarray(Image.fromarray(sp[..., 0].astype('f4')).resize((N0.shape[1], N0.shape[0]), Image.BICUBIC))[..., None]], -1)
        lo = lambda im: np.asarray(Image.fromarray(im.astype('f4')).resize((2048, 2048), Image.BICUBIC)); L2 = a.pic('head')[..., :3].astype('f4').mean(-1) / 255 + .02; L1 = lo(shrink(L2[..., None], SZ)[..., 0]); dt = np.clip(L2 / np.maximum(L1, .02), .6, 1.6)[..., None]; col4 = np.stack([lo(col4[..., i]) for i in range(4)], -1); col4[..., :3] = np.clip(col4[..., :3] * dt ** 1.15, 0, 1); col4 = np.clip(col4, 0, 1)
    n3 = shrink(nrm, 1280 if '--hi' in sys.argv else 768); n3[..., :2] = norm(np.concatenate([n3[..., :2] * 2 - 1, np.sqrt(np.clip(1 - ((n3[..., :2] * 2 - 1) ** 2).sum(-1, keepdims=True), .01, 1))], -1))[..., :2] * .5 + .5; cb, nb = webp(col4, 84, exact=True), webp(n3, 82); mt = g.material('head', map=g.image(cb, 'image/webp'), normal=g.image(nb, 'image/webp')); mc = None
    if 'cards' in P or 'lashes' in P:
        O = a.pic('opacity'); al = O[..., 3:] / 255.; c = O[..., :3] / 255.; q = np.concatenate([M.lin(c) * al, al], -1); n2 = 640; q = shrink(q, n2); al2 = np.clip(q[..., 3], 0, 1); rgb2 = M.srgb(strands(np.clip(q[..., :3] / np.maximum(q[..., 3:], 1e-3), 0, 1), al2 ** 2) * HL); rgb2 = M.bleed(rgb2, al2 > .25); ob = webp(np.concatenate([rgb2, al2[..., None]], -1), 84, exact=True); mc = g.material('cards', map=g.image(ob, 'image/webp'), alphaMode='MASK', doubleSided=True); s = al2 > .6; ch = M.lin(rgb2[s]).mean(0); ex['cards'] = [round(float(x), 4) for x in ch]
    for k, m in P.items(): J, W, _ = M.top4(m['W']); ao = m.get('ao', np.full((len(m['V']), 1), .7 if k == 'cards' else 1.0)); c = np.concatenate([ao, np.full_like(ao, {'face': 1, 'lashes': 0, 'cards': 1}.get(k, 0)), np.ones_like(ao), np.ones_like(ao)], 1); g.mesh(k, [dict(V=m['V'], N=m['N'], F=m['F'], uv=m['uv'], col=c, J=J, W=W, mat=mc if k in ('cards', 'lashes') else mt, morphs=m['K'] if m['K'] else None)], extras=ex if k == 'face' else None)
    g.save(f'{OUT}/{hid}.glb'); tot = sum(len(m['F']) for m in P.values()); print(hid, n, 'triangles', tot, {k: len(m['F']) for k, m in P.items()}, 'KB', len(cb) // 1024, len(nb) // 1024, len(ob) // 1024 if mc is not None else 0, 'hair', (M.srgb(hl) * 255).astype(int), 'skin', (M.srgb(slin) * 255).astype(int), 'mask %.2f' % mask[main].mean())
    if '--mask' in sys.argv: Image.fromarray((np.concatenate([rgb, np.repeat(mk[..., None], 3, 2)], 1) * 255).astype(np.uint8)).resize((1024, 512)).save(f'{OUT}/{hid}_mask.jpg')
_bs = {}
def body_shape(R, fem):      # shoulders, for the shade under the chin
    if fem not in _bs: a = src.get('Sports_Female_02' if fem else 'Sports_Male_04'); m = M.from_av(a, a.m('body') & (a.C[:, 1] > 1.1)); W = R.weights(m['W']); _bs[fem] = dict(V=R.move(m['V'], W), F=m['F'])
    return _bs[fem]
for h in [x for x in sys.argv[2:] if not x.startswith('--')]: build(h)
