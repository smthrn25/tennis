# Builds models/man.glb and models/woman.glb (before packing): arms, legs and neck, shirts, shorts, skirt, socks, shoes, wristband, sleeve - all on one skeleton.
# usage: PEOPLE_NPZ=... PEOPLE_TGA=... python body.py m|f out.glb
import sys, io
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
import mesh as M, src, rig
from mesh import norm
from glb import Glb
SX, OUT = sys.argv[1], sys.argv[2]; REF = M.lin(np.array([205, 160, 138]) / 255)      # the skin tone the pictures are brought to
MA16, MA01, SM01, SM04, SF01, SF02, FA08 = 'Male_Adult_16', 'Male_Adult_01', 'Sports_Male_01', 'Sports_Male_04', 'Sports_Female_01', 'Sports_Female_02', 'Female_Adult_08'
# pieces of the avatars' pictures: name -> (avatar, picture, islands of the left side, islands of the right side (mirrored) or None, scale)
SKIN = {'m': {'arms': (SM01, 'body', [1], [0], .9), 'legs': (SM01, 'body', [4], [3], .9), 'neck': (SM01, 'head', 1.585, None, .37), 'tank': (SM04, 'body', [10], [9], .6)},
        'f': {'arms': (SF02, 'body', [4], [3], .72), 'hands': (SF02, 'body', [1], [0], .9), 'legs': (SF01, 'body', [5], [4], .9), 'neck': (SF02, 'head', 1.49, None, .33), 'tank': (SF02, 'body', [11, 14, 21, 22, 23, 24], None, .6)}}[SX]
CLOTH = {'m': {'tee': (MA16, 'body', [2], None, .5), 'tee_l': (MA16, 'body', [7], [8], .5), 'tank_': (SM04, 'body', [2], None, .5), 'polo': (MA01, 'body', [2], None, .5), 'polo_l': (MA01, 'body', [10], [9], .5), 'collar': (MA01, 'body', [11], None, .34), 'hems': (MA01, 'body', [14], [17], .3)},
         'f': {'tee': (FA08, 'body', [2], None, .5), 'tank_f': (SF02, 'body', [6], None, .55), 'tank_b': (SF02, 'body', [7, 17], None, .55)}}[SX]
CLOTH['shorts'] = (SM04, 'body', [7], [8], .5); SHOE = {'shoe': (SM04, 'body', [4], [3], 1.0), 'sole': (SM04, 'body', [12], [11], 1.0)}
ISL = {}; HI = {}
def main_(a):      # skin of head and neck, without loose hair
    if a.n not in HI: L = src.islands(a, a.m('head')); HI[a.n] = L == np.bincount(L[L >= 0]).argmax()
    return HI[a.n]
level = lambda a: a.V[a.F][..., 1] + .42 * (a.V[a.F][..., 2] - .01)
low = lambda a, L: main_(a) & (level(a).max(1) < L)      # (the neck below a line that is lower in front)
def isl(av):
    if av not in ISL: a = src.get(av); ISL[av] = src.islands(a, a.m('body'))
    return ISL[av]
class Pieces(M.Atlas):
    def __init__(s, w, h, table, pad=5):
        super().__init__(w, h, pad); s.table = table; x = y = row = 0; q = []
        for k, (av, kind, L, R_, sc) in table.items():
            a = src.get(av); f = low(a, L) if kind == 'head' else np.isin(isl(av), L)
            if k == 'legs': f &= a.C[:, 1] < (.80 if SX == 'f' else .72)      # (above that they are covered)
            s.add(k, av, kind, a.uv[f].reshape(-1, 2), sc, (0, 0)); q.append((s.size(k)[1], k))
        rnd = np.random.default_rng(1); order = sorted(q, reverse=True)
        for tr in range(400):      # (free space as overlapping rectangles, lowest place first; other orders until everything fits)
            free = [(0, 0, w, h)]; at = {}
            for hh, k in order:
                W, Hh = s.size(k); fit = [r for r in free if r[2] >= W and r[3] >= Hh]
                if not fit: break
                x, y = min((r[1], r[0]) for r in fit)[::-1]; at[k] = (x, y); n = []
                for r in free:
                    if x >= r[0] + r[2] or x + W <= r[0] or y >= r[1] + r[3] or y + Hh <= r[1]: n.append(r); continue
                    n += [q_ for q_ in ((r[0], r[1], x - r[0], r[3]), (x + W, r[1], r[0] + r[2] - x - W, r[3]), (r[0], r[1], r[2], y - r[1]), (r[0], y + Hh, r[2], r[1] + r[3] - y - Hh)) if q_[2] > 4 and q_[3] > 4]
                free = [r for i_, r in enumerate(n) if not any(j_ != i_ and o[0] <= r[0] and o[1] <= r[1] and o[0] + o[2] >= r[0] + r[2] and o[1] + o[3] >= r[1] + r[3] and (o != r or j_ < i_) for j_, o in enumerate(n))]
            if len(at) == len(q): break
            order = [q[i_] for i_ in rnd.permutation(len(q))]
        assert len(at) == len(q), ('the pieces do not fit', {k: s.size(k) for k in s.items})
        for k in at: s.items[k]['at'] = at[k]
        print('pieces', {k: (s.items[k]['at'], s.size(k)) for k in s.items})
SK, CL, SH = Pieces(1024, 1344, SKIN), Pieces(1024, 1024, CLOTH), Pieces(512, 288, SHOE, 4)
R = rig.Rig(src.get(SF01 if SX == 'f' else SM01), .944 if SX == 'f' else .965); RM = R if SX == 'm' else rig.Rig(src.get(SM01), .965)
def piece(at, keys, lv=1, R=R, keep=None):      # the faces of these pieces, on the game's skeleton, with their place in the new picture
    out = []
    for k in keys:
        av, kind, L, R_, sc = at.table[k]; a = src.get(av)
        for li, mir in ((L, 0), (R_, 1)):
            if li is None: continue
            f = low(a, li) if kind == 'head' else np.isin(isl(av), li); f = f & keep(a) if keep else f; m = M.from_av(a, f); m['uv'] = at.uv(k, m['uv'], bool(mir)); out.append(m)
    m = M.join(out) if len(out) > 1 else out[0]; m['P'] = M.places(m['V']); m['W'] = R.weights(m['W'])
    for _ in range(lv): m = M.subdivide(m)
    m['V'], m['N'] = R.move(m['V'], m['W'], m['N']); m['T'] = R.rest(m['V'], m['W']); return m
def offset(m, d): n = M.smooth_normals(m); o = dict(m); o['V'] = m['V'] + n * (d if np.isscalar(d) else d[:, None]); return o
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
P = {}
arms = piece(SK, ['arms', 'hands'] if SX == 'f' else ['arms']); legs = piece(SK, ['legs']); tee = piece(CL, ['tee'] + (['tee_l'] if SX == 'm' else []), 2); hem = np.abs(tee['T'][:, 0]).max(); THEM = tee['V'][:, 1].min(); print('sleeve ends at', round(hem, 3), 'shirt hem', round(tee['V'][:, 1].min(), 3), 'shoulder top', round(tee['T'][:, 1].max(), 3))
if SX == 'f':
    from scipy.spatial import cKDTree; import trimesh
    # her sleeves go with the arm that is in them, and lie close to it
    w_ = sm(.145, .185, np.abs(tee['T'][:, 0])) * sm(1.20, 1.26, tee['V'][:, 1]); k = np.where(w_ > 0)[0]; q, d, f = trimesh.proximity.closest_point(trimesh.Trimesh(arms['V'], arms['F'], process=False), tee['V'][k]); bc = trimesh.triangles.points_to_barycentric(arms['V'][arms['F'][f]], q).clip(0, 1); bc /= bc.sum(1, keepdims=True); on = (w_[k] * sm(.045, .020, d))[:, None]
    tee['W'][k] = tee['W'][k] * (1 - on) + (arms['W'][arms['F'][f]] * bc[..., None]).sum(1) * on; lim = .0075 + .03 * (1 - w_[k]); tee['V'][k] = q + (tee['V'][k] - q) * np.minimum(1, lim / np.maximum(d, 1e-6))[:, None]; tee['T'] = R.rest(tee['V'], tee['W'])
    # the back of this shirt is open where long hair hung over it: a piece of cloth closes it, up to the foot of the neck
    F, P_, V = tee['F'], tee['P'], tee['V']; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); _, inv, c = np.unique(np.sort(P_[E], 1), axis=0, return_inverse=True, return_counts=True); b = E[c[inv.reshape(-1)] == 1]; b = np.unique(b[(V[b][..., 1].min(1) > 1.40) & (V[b][..., 2].max(1) < -.095)]); side = b[(V[b][:, 0] > .02)]; side = side[np.argsort(V[side][:, 1] - V[side][:, 0] * .02)]; _, u = np.unique(P_[side], return_index=True); side = side[np.sort(u)]
    side = [i for i in side if V[i][0] > .030]; lo_ = V[side][:, 1].min(); wd = max(V[i][0] for i in side if V[i][1] < lo_ + .005); side = [i for i in side if V[i][1] > lo_ + .005 or V[i][0] > wd - 1e-4]; mir = [int(np.argmin(np.linalg.norm(V[b] - V[i] * [-1, 1, 1], axis=1))) for i in side]; mir = [b[j] for j in mir]; ys_ = np.linspace(V[side][:, 1].min() - .006, V[side][:, 1].max(), 9); NU = 12; at = lambda A, idx: np.stack([np.interp(ys_, V[idx][:, 1], A[idx][:, c_]) for c_ in range(A.shape[1])], 1)
    l_, r_ = [{q_: at(tee[q_], idx) for q_ in ('V', 'N', 'W')} for idx in (mir, side)]; t = np.linspace(0, 1, NU + 1)[None, :, None]; mix = lambda q_: (l_[q_][:, None] * (1 - t) + r_[q_][:, None] * t).reshape(-1, l_[q_].shape[1]); X = mix('V'); u_ = np.tile(np.linspace(-1, 1, NU + 1), 9); v_ = np.repeat(np.linspace(0, 1, 9), NU + 1); X[:, 0] += .006 * np.sign(u_) * (np.abs(u_) > .99); X[:, 2] -= .0045 * (1 - u_ ** 2) - .0012 * np.maximum(np.abs(u_) > .99, v_ < .01); X[:, 1] -= .0055 * (1 - u_ ** 2) * v_ + .009 * (v_ < .01)
    i, k = np.meshgrid(np.arange(8), np.arange(NU), indexing='ij'); p = (i * (NU + 1) + k).reshape(-1); f_ = np.concatenate([np.stack([p, p + 1, p + NU + 1], 1), np.stack([p + 1, p + NU + 2, p + NU + 1], 1)]); n_ = norm(mix('N')); g_ = np.cross(X[f_[:, 1]] - X[f_[:, 0]], X[f_[:, 2]] - X[f_[:, 0]]).mean(0); f_ = f_ if g_ @ n_.mean(0) > 0 else f_[:, ::-1]; pt = dict(V=X, N=n_, W=mix('W'), F=f_, uv=np.full((len(X), 2), .9985), P=M.places(X), K={}); pt['T'] = R.rest(X, pt['W']); tee = M.join([tee, pt]); print('back of the shirt closed', len(side), 'points at each side, up to', X[:, 1].max().round(3))
f = np.abs(arms['T'][:, 0]) - (hem - (.045 if SX == 'f' else .10)); P['skin_arms'] = M.cut(arms, f); up = M.cut(arms, -f)
inner = lambda a: np.isin(isl(SM04), [15, 16]); a = src.get(SM04); q = M.from_av(a, inner(a)); q['uv'] = np.full_like(q['uv'], .9985); q['W'] = RM.weights(q['W'])
for _ in range(2): q = M.subdivide(q)
q['V'], q['N'] = RM.move(q['V'], q['W'], q['N']); q['T'] = q['V'].copy(); shorts = M.join([piece(CL, ['shorts'], 2, RM), q]); shorts['P'] = M.places(shorts['V']); shoes = piece(SH, ['shoe', 'sole'], 1, RM)
if SX == 'f':      # her shorts are made on her own hips and thighs, smooth and a little wider towards the edge; the shoes were made on him
    def relax(m, n, fix):      # smoother and smoother, the edges only along themselves
        P_ = m['P']; k = P_.max() + 1; Q = np.zeros((k, 3)); Q[P_] = m['V']; fx = np.zeros(k, bool); fx[P_] = fix; F = P_[m['F']]; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.unique(np.concatenate([E, E[:, ::-1]]), axis=0); both = fx[E[:, 0]] & fx[E[:, 1]]; E = E[both | ~fx[E[:, 0]]]
        for _ in range(n): S_ = np.zeros((k, 3)); c = np.zeros(k); np.add.at(S_, E[:, 0], Q[E[:, 1]]); np.add.at(c, E[:, 0], 1); y_ = Q[:, 1].copy(); Q = np.where(c[:, None] > 0, Q * .45 + .55 * S_ / np.maximum(c, 1)[:, None], Q); Q[fx, 1] = y_[fx]
        return dict(m, V=Q[P_])
    lo_, hi_ = .772, 1.016; q = M.subdivide(legs); q = M.cut(q, q['V'][:, 1] - lo_); q = M.cut(q, hi_ - q['V'][:, 1]); q['P'] = M.places(q['V']); y = q['V'][:, 1]; q = relax(q, 26, (y < lo_ + 1e-4) | (y > hi_ - 1e-4)); y = q['V'][:, 1]; q = offset(q, .0055 + .0145 * sm(.955, lo_ + .01, y)); V = q['V']; V[:, 1] = np.where(y < lo_ + 1e-4, lo_, V[:, 1]); below = V[:, 1] < .872; sg = np.sign(q['T'][:, 0]); V[:, 0] = np.where(below, sg * np.maximum(np.abs(V[:, 0]) * np.where(sg * V[:, 0] < 0, 0, 1), .0012), V[:, 0]); q = relax(dict(q, V=V), 3, (y < lo_ + 1e-4) | (y > hi_ - 1e-4)); q['N'] = M.smooth_normals(q); q['uv'] = np.full_like(q['uv'], .9985); q['K'] = {}; shorts = M.rim(q, q['V'][:, 1] < lo_ + .0015, -q['N'] * .0045 + [0, .002, 0], np.array([[0, -1., 0]]) + np.zeros_like(q['V'])); shorts['P'] = M.places(shorts['V']); shorts['K'] = {}
    a_, b_ = RM.H['foot_l'], R.H['foot_l']; V = shoes['V']; g_ = np.sign(V[:, 0]); shoes['V'] = np.stack([g_ * ((np.abs(V[:, 0]) - a_[0]) * .92 + b_[0]), V[:, 1] * .95, (V[:, 2] - a_[2]) * .93 + b_[2]], 1)
for m in (shorts, shoes): m['T'] = R.rest(m['V'], m['W'])
sh0, sh1 = shorts['V'][:, 1].min(), shorts['V'][:, 1].max(); print('shorts', round(sh0, 3), round(sh1, 3))
P['skin_legs'] = M.cut(legs, min(sh0 + 0.12, .82) - legs['V'][:, 1]); P['skin_legs'] = M.cut(P['skin_legs'], P['skin_legs']['V'][:, 1] - 0.105)
CUTL = 1.452 if SX == 'f' else 1.532; lev = lambda V: (V[:, 1] - R.up) / R.s + .42 * (V[:, 2] / R.s - .01)      # (level() on the game's skeleton; where the necks of the faces end on her: tools/people/heads.py)
def neck_(): q = piece(SK, ['neck']); return offset(q, -.002 * sm(CUTL - .003, CUTL + .014, lev(q['V'])))      # (it goes under the neck of the face)
P['skin_neck'] = neck_(); ts = piece(SK, ['tank'])
if SX == 'm':      # two photographs meet on the shoulder: the arm runs into the shape of the shoulder
    import trimesh; t = trimesh.Trimesh(ts['V'], ts['F'], process=False); w = 1 - sm(.180, .250, np.abs(up['T'][:, 0])); k = np.where(w > 0)[0]; q, d, f = trimesh.proximity.closest_point(t, up['V'][k]); n = M.smooth_normals(ts); bc = trimesh.triangles.points_to_barycentric(t.triangles[f], q); nn = norm((n[ts['F'][f]] * bc[..., None]).sum(1)); a_ = (w[k] * sm(.030, .012, d))[:, None]; up['V'][k] += (q - nn * .0012 * a_ - up['V'][k]) * a_; up['N'][k] = norm(up['N'][k] * (1 - a_) + nn * a_)
if SX == 'f':      # skin behind the straps too: no light comes through where they meet the shoulder
    st = piece(CL, ['tank_f', 'tank_b'], 1); st = M.cut(st, st['V'][:, 1] - 1.27); st = offset(st, -.0016); st['uv'] = np.tile(M.from_av(src.get(SF02), low(src.get(SF02), 1.40))['uv'].mean(0), (len(st['V']), 1)); st['uv'] = SK.uv('neck', st['uv'])
P['skin_up'] = M.join([up, ts] + ([neck_(), st] if SX == 'f' else []))      # (her neckline is wide: the neck of the photograph as it is, not pushed under a collar)
P['top_tee'] = tee; P['top_tank'] = piece(CL, ['tank_'] if SX == 'm' else ['tank_f', 'tank_b'], 2); P['bot_shorts'] = shorts; P['shoes'] = shoes
if SX == 'm': P['top_polo'] = piece(CL, ['polo', 'polo_l', 'collar', 'hems'], 2)
# socks: the lower leg, a little thicker, with a rolled edge
lo, hi = 0.106, (0.262 if SX == 'm' else .205); q = M.cut(legs, legs['V'][:, 1] - lo); q = M.cut(q, hi - q['V'][:, 1]); q = M.subdivide(q); y = q['V'][:, 1]; q = offset(q, 0.0006 + 0.0020 * np.clip((y - lo) / 0.03, 0, 1) + 0.0010 * sm(hi - .034, hi - .028, y)); n = M.smooth_normals(q); P['socks'] = M.rim(q, q['V'][:, 1] > hi - 0.002, -n * 0.0035, np.array([[0, 1.0, 0]]) + np.zeros_like(n))
# wristband and sleeve on the racket arm (the right one, -x)
def tube(x0, x1, d, ends):
    q = M.cut(arms, -arms['T'][:, 0] - x0); q = M.cut(q, x1 + q['T'][:, 0]); q = M.subdivide(q); t = (-q['T'][:, 0] - x0) / (x1 - x0); return offset(q, d * (1 - ends * np.abs(2 * t - 1) ** 8))
wr = -R.X['hand_r'][0]; P['wrist_r'] = tube(wr - 0.088, wr - 0.018, 0.0062, 0.85); P['armsleeve_r'] = tube(hem - 0.13, wr - 0.012, 0.0013, 0.3)
if SX == 'f':
    un = M.cut(legs, legs['V'][:, 1] - .775); un = M.cut(un, .925 - un['V'][:, 1]); un = offset(un, 0.0028 + 0.0012 * (un['V'][:, 1] < .788)); P['bot_under'] = un
    # her skirt. Round the hips at every height: how far out they are in each direction; the cloth falls from the widest place in soft flutes
    NA, NR = 168, 16; top, bot, zc = 1.012, .688, -.022; an = np.arange(NA + 1) / NA * 2 * np.pi; ys = np.linspace(top, bot, NR); V = legs['V']; rr = np.zeros((NR, NA)); al = np.arctan2(V[:, 0], V[:, 2] - zc); rad = np.hypot(V[:, 0], V[:, 2] - zc)
    for i, y in enumerate(ys):
        near = np.abs(V[:, 1] - y) < .022
        for a in range(NA): d = np.abs((al - an[a] + np.pi) % (2 * np.pi) - np.pi); k = near & (d < .14); rr[i, a] = rad[k].max() if k.any() else np.nan
        q = rr[i]; ok = np.where(~np.isnan(q))[0]; rr[i] = np.interp(np.arange(NA), ok, q[ok], period=NA)
    hull = np.maximum.accumulate(rr, 0); hull = np.stack([gaussian_filter1d(np.maximum(q, gaussian_filter1d(q, 9, mode='wrap')), 5, mode='wrap') for q in hull]); t = (np.arange(NR) / (NR - 1))[:, None]; fall = np.clip((t - .20) / .80, 0, 1); a = an[:-1][None]; ph = .55 * np.sin(a * 3 + .7) + .4 * np.sin(a * 5 - 1.2); wave = np.sin(a * 13 + ph); amp = .0115 * (1 + .35 * np.sin(a * 2 + .4)) * fall ** 1.1
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    room = np.full((NR, NA), 9.0)
    for t_ in (tee, P['top_tank']):
        y0 = t_['V'][:, 1].min(); R_ = RayMeshIntersector(trimesh.Trimesh(t_['V'], t_['F'], process=False)); D = np.stack([np.sin(an[:-1]), 0 * an[:-1], np.cos(an[:-1])], 1)
        for i, y in enumerate(ys): loc, ir, _ = R_.intersects_location(np.array([[0, max(y, y0 + .007), zc]]) + 0 * D, D, multiple_hits=False); q = np.full(NA, np.nan); q[ir] = np.hypot(loc[:, 0], loc[:, 2] - zc); ok = np.where(~np.isnan(q))[0]; q = np.interp(np.arange(NA), ok, q[ok], period=NA); q = np.minimum(q, gaussian_filter1d(q, 5, mode='wrap')); room[i] = np.minimum(room[i], q - .0045 + max(0, y0 - y) * .8)
    r = hull + .006 + .043 * fall ** 1.15 + amp * np.sign(wave) * np.abs(wave) ** .8; r = np.minimum(r, room); r = np.concatenate([r, r[:, :1]], 1); X = np.stack([np.sin(an)[None] * r, np.repeat(ys[:, None], NA + 1, 1) - .005 * np.concatenate([wave, wave[:, :1]], 1) * fall, np.cos(an)[None] * r + zc], -1).reshape(-1, 3); W_ = NA + 1
    i, k = np.meshgrid(np.arange(NR - 1), np.arange(NA), indexing='ij'); p = (i * W_ + k).reshape(-1); F = np.concatenate([np.stack([p, p + W_, p + 1], 1), np.stack([p + 1, p + W_, p + W_ + 1], 1)]); s_ = dict(V=X, F=F, uv=np.full((len(X), 2), .9985), P=M.places(X), K={}, N=np.zeros_like(X)); s_['uv2'] = np.stack([np.tile(an / (2 * np.pi), NR), np.repeat(t[:, 0], W_)], 1); s_['N'] = M.smooth_normals(s_)
    w = np.zeros((len(X), len(rig.BONES))); dn = sm(.985, .765, X[:, 1]) * .82; lf = sm(-.055, .055, X[:, 0]); w[:, rig.IX['pelvis']] = 1 - dn; w[:, rig.IX['thigh_l']] = dn * lf; w[:, rig.IX['thigh_r']] = dn * (1 - lf); s_['W'] = w; s_['T'] = X.copy(); P['bot_skirt'] = M.rim(s_, np.arange(len(X)) >= (NR - 1) * W_, -s_['N'] * .004 + [0, .001, 0], np.array([[0, -1., 0]]) + np.zeros_like(X))
# where the prints go: seen from the front and from the back, arms level (the canvas of js/hero.js: 0.92 m wide, 0.80 to 1.58 m high, front | back, each the right way round for who looks at it)
def print_uv(m, y0, y1, o0, o1, sx=0.93):
    F = m['F']; T = m['T']; fn = np.cross(T[F[:, 1]] - T[F[:, 0]], T[F[:, 2]] - T[F[:, 0]]); nz = (M.smooth_normals(dict(m, V=T))[F][..., 2].mean(1) + 0.3 * norm(fn)[:, 2]) > 0; c = F * 2 + (~nz)[:, None]; u, inv = np.unique(c, return_inverse=True); i = u // 2; bk = u % 2
    o = {k: (m[k][i] if k in M.PER else m[k]) for k in m if k not in ('F', 'K')}; o['K'] = {}; o['F'] = inv.reshape(-1, 3); y = o0 + (o['T'][:, 1] - y0) / (y1 - y0) * (o1 - o0); o['uv2'] = np.stack([((1 - 2 * bk) * o['T'][:, 0] * sx / 0.92 + 0.5) / 2 + 0.5 * bk, 1 - (y - 0.80) / 0.78], 1); return o
def leg_uv(m, y0, y1):      # round the hips; the seams at the sides are at 0 and 0.5
    F = m['F']; V = m['V']; zc = (V[:, 2].max() + V[:, 2].min()) / 2; a = np.arctan2(V[:, 2] - zc, V[:, 0]) / (2 * np.pi); c = a[F]; wrap = (c.max(1) - c.min(1)) > 0.5; k = F * 2 + (wrap[:, None] & (c < 0)); u, inv = np.unique(k, return_inverse=True); i = u // 2; o = {k2: (m[k2][i] if k2 in M.PER else m[k2]) for k2 in m if k2 not in ('F', 'K')}; o['K'] = {}; o['F'] = inv.reshape(-1, 3)
    o['uv2'] = np.stack([a[i] + (u % 2), 1 - (0.642 + (o['V'][:, 1] - y0) / (y1 - y0) * 0.41 - 0.55) / 0.52], 1); return o
TOPS = [k for k in ('top_tee', 'top_tank', 'top_polo') if k in P]
# skin goes down into every collar, never through the cloth
def under(m, tops, gap=0.006):
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    n = M.smooth_normals(m); V = m['V'].copy()
    for t in tops:
        R_ = RayMeshIntersector(trimesh.Trimesh(t['V'], t['F'], process=False)); o = m['V'] - n * 0.03; loc, ir, _ = R_.intersects_location(o, n, multiple_hits=False); d = np.full(len(V), 9.0); d[ir] = np.linalg.norm(loc - o[ir], axis=1) - 0.03; k = d < gap; V[k] = np.where((np.linalg.norm(V[k] - m['V'][k], axis=1) < gap - d[k])[:, None], m['V'][k] - n[k] * (gap - d[k])[:, None], V[k])
    return dict(m, V=V)
def tuck(m, tops, gap=.005):      # nearer to the middle of the body than the shirt over it, fading out below the hem
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    V = m['V'].copy(); c = np.stack([np.zeros(len(V)), V[:, 1], np.full(len(V), -.02)], 1); d = V - c; r = np.linalg.norm(d, axis=1) + 1e-9; d /= r[:, None]; lim = np.full(len(V), 9.0)
    for t in tops:
        y0 = t['V'][:, 1].min(); R_ = RayMeshIntersector(trimesh.Trimesh(t['V'], t['F'], process=False)); o = c.copy(); o[:, 1] = np.maximum(o[:, 1], y0 + .006); loc, ir, _ = R_.intersects_location(o, d, multiple_hits=False); q = np.full(len(V), 9.0); q[ir] = np.linalg.norm(loc - o[ir], axis=1) - gap; lim = np.minimum(lim, np.where(q < 8, q + np.maximum(0, y0 - V[:, 1]) * .55, 9))
    k = r > lim; V[k] = c[k] + d[k] * lim[k, None]; return dict(m, V=V)
if SX == 'f': P['bot_shorts'] = tuck(P['bot_shorts'], [P['top_tee'], P['top_tank']], .004)
P['skin_neck'] = under(P['skin_neck'], [P[k] for k in TOPS])
for k in TOPS: m = P[k]; tor = np.abs(m['T'][:, 0]) < 0.19; P[k] = print_uv(m, m['V'][:, 1].min(), m['T'][tor][:, 1].max(), 0.885, 1.51, .93 if SX == 'm' else 1.12)
P['bot_shorts'] = leg_uv(P['bot_shorts'], sh0, sh1)
# light that does not get in: under the arms, in the sleeves, below the shirt. ao: with a shirt, ao2: with the sleeveless one
a = src.get(SKIN['neck'][0]); h_ = M.from_av(a, main_(a) & (level(a).min(1) > SKIN['neck'][2] + .004)); hd = dict(V=R.move(h_['V'], R.weights(h_['W'])), F=h_['F']); base = [P['skin_legs'], P['shoes'], P['bot_shorts'], hd]
def bake(names, solid, to='ao'):
    for k in names: P[k][to] = M.occlusion(P[k], solid)[:, None]
bake(['skin_arms', 'skin_neck', 'top_tee', 'bot_shorts', 'skin_legs', 'shoes', 'socks'], base + [P['top_tee'], P['skin_arms'], P['socks']]); bake(['top_tank', 'skin_up'], base + [P['top_tank'], P['skin_arms'], P['skin_up']]); bake(['wrist_r', 'armsleeve_r'], [P['skin_arms']]); bake(['skin_arms', 'skin_neck', 'bot_shorts'], base + [P['top_tank'], P['skin_arms'], P['skin_up']], 'ao2')
if 1:
    for k in ('skin_neck', 'skin_up'):
        e = .96 * sm(CUTL - .055, CUTL, lev(P[k]['V']))[:, None] * (np.abs(P[k]['V'][:, :1]) < .12)
        for to in ('ao', 'ao2'):
            if to in P[k]: P[k][to] = np.maximum(P[k][to], e)
if SX == 'm': bake(['top_polo'], base + [P['top_polo'], P['skin_arms']])
else:
    bake(['bot_skirt', 'bot_under'], [P['skin_legs'], P['bot_under'], P['bot_skirt']]); bake(['bot_shorts'], [P['skin_legs'], P['bot_shorts']]); y = P['bot_shorts']['V'][:, 1:2]; P['bot_shorts']['ao2'] = P['bot_shorts']['ao'] = np.maximum(P['bot_shorts']['ao'], .35) * (1 - .55 * sm(THEM - .010, THEM + .006, y)); y = P['bot_skirt']['V'][:, 1:2]; P['bot_skirt']['ao'] = np.maximum(P['bot_skirt']['ao'], .30) * (1 - .55 * sm(THEM - .010, THEM + .006, y))
# ---- pictures ----
TX = {}
def tex(av, kind):
    if (av, kind) not in TX:
        a = src.get(av); c = a.pic(kind)[..., :3].astype(float) / 255; n = a.pic(kind, 'normal')[..., :3]; n = n if M.green_up(n) else np.stack([n[..., 0], 255 - n[..., 1], n[..., 2]], -1); s = a.pic(kind, 'specular')[..., :3].astype(float).mean(-1, keepdims=True) / 255
        if s.shape[:2] != c.shape[:2]: s = np.asarray(Image.fromarray((s[..., 0] * 255).astype(np.uint8)).resize(c.shape[1::-1], Image.LANCZOS))[..., None] / 255
        if n.shape[:2] != c.shape[:2]: n = np.asarray(Image.fromarray(n.astype(np.uint8)).resize(c.shape[1::-1], Image.LANCZOS))
        TX[av, kind] = np.concatenate([c, n.astype(float) / 255 * 2 - 1, s], -1)
    return TX[av, kind]
def webp(a, q, **k): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(b, 'WEBP', quality=q, method=6, **k); return b.getvalue()
def pack_n(r, spec): n = norm(r[..., 3:6]); return np.concatenate([n[..., :2] * 0.5 + 0.5, spec], -1)
def tone(key, i, r):
    l = M.lin(r[..., :3]); s = src.skinlike(r[..., :3].reshape(-1, 3)).reshape(r.shape[:2])
    if SX == 'f' and key in ('arms', 'tank', 'legs'):      # straps in the photograph become skin
        from scipy.ndimage import distance_transform_edt, binary_opening, binary_dilation, gaussian_filter as G
        bad = binary_dilation(binary_opening(~s, iterations=2), iterations=5)
        if bad.any() and not bad.all(): _, (iy, ix) = distance_transform_edt(bad, return_indices=True); q = r[iy, ix]; w = G(bad.astype(float), 2)[..., None].clip(0, 1); q = np.stack([G(q[..., c], 6) for c in range(q.shape[-1])], -1); r = np.where(bad[..., None], q, r); l = M.lin(r[..., :3]); s = s | bad
    if key == 'neck': a = src.get(SKIN['neck'][0]); q = M.from_av(a, low(a, 1.455 if SX == 'f' else 1.555)); u = SK.uv('neck', q['uv']) * [SK.w, SK.h] - i['at']; s = s & M.raster(u / [r.shape[1], r.shape[0]], q['F'], q['V'], (r.shape[1], r.shape[0]))[1]      # (the same measure as for the necks of the faces)
    m = np.median(l[s], 0) if s.sum() > 100 else l.reshape(-1, 3).mean(0); return np.concatenate([M.srgb(l / m * REF), r[..., 3:]], -1)
def level_seams(A, to, own):      # the picture `own` takes the colours of its neighbours where they meet, and keeps its own further in
    from scipy.spatial import cKDTree
    q = piece(SK, [own], 0); pos, cov = M.raster(q['uv'], q['F'], q['V'], (SK.w, SK.h)); L_ = M.lin(A[..., :3]); B, D = [], []; at = lambda uv, c: np.array([(lambda y, x: L_[max(0, y - 5):y + 6, max(0, x - 5):x + 6][c[max(0, y - 5):y + 6, max(0, x - 5):x + 6]].reshape(-1, 3).mean(0) if c[max(0, y - 5):y + 6, max(0, x - 5):x + 6].any() else np.full(3, np.nan))(int(v * SK.h), int(u * SK.w)) for u, v in uv])
    for k in to:
        n = piece(SK, [k], 0); d, j = cKDTree(n['V']).query(q['V']); e = np.where(d < 4e-4)[0]
        if len(e): cn = M.raster(n['uv'], n['F'], n['V'], (SK.w, SK.h))[1]; x = np.log(at(n['uv'][j[e]], cn) / at(q['uv'][e], cov)); ok = ~np.isnan(x).any(1); B.append(q['V'][e][ok]); D.append(x[ok])
    B, D = np.concatenate(B), np.concatenate(D); X = pos[cov]; d, j = cKDTree(B).query(X, k=min(12, len(B))); w = np.exp(-(d / .012) ** 2) + 1e-9; c = (D[j] * w[..., None]).sum(1) / w.sum(1)[:, None] * (1 - sm(.004, .055, d[:, :1])); o = A.copy(); o[..., :3][cov] = M.srgb(L_[cov] * np.exp(c)); print('seams of', own, len(B), 'points, up to', np.abs(D).max(0).round(2)); return o, cov
A, done = SK.paint(tex, tone, 7)
if SX == 'f': A, cv = level_seams(A, ['neck', 'arms'], 'tank'); done &= ~(np.isin(np.arange(SK.w), np.arange(SK.items['tank']['at'][0], SK.items['tank']['at'][0] + SK.size('tank')[0]))[None] & np.isin(np.arange(SK.h), np.arange(SK.items['tank']['at'][1], SK.items['tank']['at'][1] + SK.size('tank')[1]))[:, None]) | cv
A = M.bleed(A, done); col = webp(A[..., :3], 88); nrm = webp(pack_n(A, A[..., 6:7]), 90)
def relief(key, i, r): n = np.clip((r[..., 3:6] * 0.5 + 0.5) * 255, 0, 255); h = M.height(n); c = h - M.gaussian_filter(h, 14); return np.concatenate([r[..., :6], np.clip(0.5 + c / (5 * c.std() + 1e-6), 0, 1)[..., None]], -1)
A, done = CL.paint(tex, relief, 7); A[~done] = [0, 0, 0, 0, 0, 1, .5]; A[-8:, -8:] = [0, 0, 0, 0, 0, 1, .5]; cnr = webp(pack_n(A, A[..., 6:7]), 90)
A, done = SH.paint(tex, lambda k, i, r: r, 7); A = M.bleed(A, done); scol = webp(A[..., :3], 92); snr = webp(pack_n(A, A[..., 6:7]), 92)
# ---- write ----
P['skin'] = M.join([dict(P[k], ao=np.concatenate([P[k]['ao'], P[k].get('ao2', P[k]['ao'])], 1)) for k in ('skin_arms', 'skin_legs', 'skin_neck')]); P['skin']['ao'], P['skin']['ao2'] = P['skin']['ao'][:, :1], P['skin']['ao'][:, 1:]
for k in ('skin_arms', 'skin_legs', 'skin_neck'): del P[k]
g = Glb(); g.skeleton(R.bones()); mt = {'skin': g.material('skin', map=g.image(col, 'image/webp'), normal=g.image(nrm, 'image/webp')), 'cloth': g.material('cloth', normal=g.image(cnr, 'image/webp')), 'shoe': g.material('shoe', map=g.image(scol, 'image/webp'), normal=g.image(snr, 'image/webp')), 'knit': g.material('knit')}
tot = 0
for k, m in P.items():
    J, W, _ = M.top4(m['W']); w = 'skin' if k.startswith('skin') else 'shoe' if k == 'shoes' else 'knit' if k in ('socks', 'wrist_r', 'armsleeve_r') else 'cloth'; c = np.repeat(m['ao'], 4, 1); c[:, 1] = m.get('ao2', m['ao'])[:, 0]; c[:, 2:] = 1; tot += len(m['F'])
    g.mesh(k, [dict(V=m['V'], N=m['N'], F=m['F'], uv=m['uv'], uv2=m.get('uv2'), col=c, J=J, W=W, mat=mt[w])]); print(f"{k:12s} {len(m['V']):6d} points {len(m['F']):6d} triangles  ao {m['ao'].min():.2f}-{m['ao'].max():.2f}")
g.save(OUT); print('triangles', tot, 'pictures KB', [len(x) // 1024 for x in (col, nrm, cnr, scol, snr)])
