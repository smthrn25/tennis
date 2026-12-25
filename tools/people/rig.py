# The game's skeleton on a Rocketbox body: new proportions (longer legs), and a rest pose with level arms, straight fingers and feet that point ahead.
import numpy as np
from mesh import norm
F5 = ['thumb', 'index', 'middle', 'ring', 'pinky']
NAMES = {'Pelvis': 'pelvis', 'Spine': 'spine_01', 'Spine1': 'spine_02', 'Spine2': 'spine_03', 'Neck': 'neck_01', 'Head': 'head', 'LEye': 'eye_l', 'REye': 'eye_r'}
PAR = {'Root': None, 'pelvis': 'Root', 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'head': 'neck_01', 'eye_l': 'head', 'eye_r': 'head', 'tail_1': 'head', 'tail_2': 'tail_1'}
for S, s in (('L', 'l'), ('R', 'r')):
    for a, b, p in (('Clavicle', 'clavicle', 'spine_03'), ('UpperArm', 'upperarm', 'clavicle'), ('Forearm', 'lowerarm', 'upperarm'), ('Hand', 'hand', 'lowerarm')): NAMES[f'{S} {a}'] = f'{b}_{s}'; PAR[f'{b}_{s}'] = p if p == 'spine_03' else f'{p}_{s}'
    for i, f in enumerate(F5):
        for j, k in enumerate(('', '1', '2')): NAMES[f'{S} Finger{i}{k}'] = f'{f}_0{j + 1}_{s}'; PAR[f'{f}_0{j + 1}_{s}'] = f'{f}_0{j}_{s}' if j else f'hand_{s}'
    for a, b, p in (('Thigh', 'thigh', 'pelvis'), ('Calf', 'calf', 'thigh'), ('Foot', 'foot', 'calf'), ('Toe0', 'ball', 'foot')): NAMES[f'{S} {a}'] = f'{b}_{s}'; PAR[f'{b}_{s}'] = p if p == 'pelvis' else f'{p}_{s}'
BONES = list(PAR); IX = {b: i for i, b in enumerate(BONES)}
def rot(ax, a):
    x, y, z = norm(np.array(ax, float)); c, s = np.cos(a), np.sin(a); C = 1 - c; return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def frame(d, f): d = norm(d); f = norm(f - d * (f @ d)); return np.stack([d, f, np.cross(d, f)], 1)
def turn(d0, f0, d1, f1): return frame(np.array(d1, float), np.array(f1, float)) @ frame(d0, f0).T
def between(a, b): a, b = norm(a), norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-8 else rot(c, np.arctan2(s, a @ b))
class Rig:
    def __init__(r, av, hip, scale=1.01, ankle=0.080):
        r.av = av; r.s = scale; src = {NAMES[b]: av.H[i].astype(float) for i, b in enumerate(av.bones) if b in NAMES}; fy = src['foot_l'][1]; hy = src['thigh_l'][1]; r.fy = fy; r.k = (hip - scale * fy) / (scale * (hy - fy)); r.up = hip - scale * hy
        r.map = np.array([IX[NAMES[b]] if b in NAMES else IX['head'] for b in av.bones]); H = {}
        for b, p in src.items(): H[b] = r.move(p[None], np.eye(len(BONES))[[IX[b]]])[0]
        for s in 'lr': H['calf_' + s][1] = scale * fy + scale * r.k * (src['calf_' + s][1] - fy); H['thigh_' + s][1] = hip; H['foot_' + s][1] = ankle
        H['Root'] = np.zeros(3); H['tail_1'] = H['head'] + [0, 0.12, -0.09]; H['tail_2'] = H['tail_1'] + [0, -0.1, -0.02]; r.H = H; r.pose()
    def weights(r, W):      # from Rocketbox' 80 bones to the game's
        o = np.zeros((len(W), len(BONES))); np.add.at(o.T, r.map, W.T.astype(float)); return o
    def move(r, V, W, N=None):      # W in the game's bones
        leg = sum(W[:, IX[b + s]] for b in ('thigh_', 'calf_') for s in 'lr'); foot = sum(W[:, IX[b + s]] for b in ('foot_', 'ball_') for s in 'lr'); up = 1 - leg - foot; y = V[:, 1]; s = r.s; o = V * s
        o[:, 1] = up * (s * y + r.up) + leg * (s * r.fy + s * r.k * (y - r.fy)) + foot * s * y
        if N is None: return o
        n = N.copy(); n[:, 1] /= 1 + leg * (r.k - 1); return o, norm(n)
    def pose(r):      # the rest pose: rotation and place of every bone
        H = r.H; R = {b: np.eye(3) for b in BONES}; X = {b: H[b].copy() for b in BONES}; Z = np.array([0, 0, 1.0]); r.info = {}
        for s, g in (('l', 1), ('r', -1)):
            P = lambda n: H[f'{n}_{s}']; c, ua, fa, hd = P('clavicle'), P('upperarm'), P('lowerarm'), P('hand'); u, f = norm(fa - ua), norm(hd - fa); D = np.array([g, 0, 0.0])
            Rc = rot(Z, g * np.radians(12)); R['clavicle_' + s] = Rc; X['upperarm_' + s] = c + Rc @ (ua - c); R['upperarm_' + s] = turn(u, f - u * (f @ u), D, Z); X['lowerarm_' + s] = X['upperarm_' + s] + R['upperarm_' + s] @ (fa - ua)
            h = norm(P('middle_01') - hd); side = P('index_01') - P('pinky_01'); side = norm(side - h * (side @ h)); cr = norm(f * (u @ f) - u); b = np.cross(f, cr) if s == 'l' else np.cross(cr, f); sd = norm(side - f * (side @ f)); ro = np.arctan2(sd @ b, sd @ cr); r.info['ro_' + s] = np.degrees(ro)
            R['lowerarm_' + s] = turn(f, cr * np.cos(ro / 2) + b * np.sin(ro / 2), D, Z); X['hand_' + s] = X['lowerarm_' + s] + R['lowerarm_' + s] @ (hd - fa); Rh = R['hand_' + s] = turn(h, side, D, Z); pn = np.array([0, -1.0, 0])
            for q in F5: X[f'{q}_01_{s}'] = X['hand_' + s] + Rh @ (P(q + '_01') - hd)
            for q in F5[1:]:
                a, b2, c2 = (P(f'{q}_0{j}') for j in (1, 2, 3)); d1, d2 = b2 - a, c2 - b2; e = Rh @ norm(d1); e -= pn * (e @ pn); e = norm(e + D * 0.6); tip = r.tip(q, s); L = X[f'{q}_01_{s}']
                for j, d in ((1, d1), (2, d2), (3, tip - c2)): n = f'{q}_0{j}_{s}'; R[n] = between(Rh @ norm(d), e) @ Rh; X[n] = L; L = L + e * np.linalg.norm(d)
            # the thumb: at rest it is spread; the game's relaxed hand (js: THUMB_ADD 0.8, flex 0.4, 0.35, 0.3) then lands where the sculptor had it
            T = [P(f'thumb_0{j}') for j in (1, 2, 3)] + [r.tip('thumb', s)]; d = [norm(T[j + 1] - T[j]) for j in range(3)]; Rt = [Rh.copy() for _ in range(3)]; hdT = Rh @ h
            for _ in range(80):
                w = [Rt[j] @ d[j] for j in range(3)]; fl = [norm(np.cross(w[j], pn)) for j in range(3)]; ad = norm(np.cross(w[0], hdT))
                Rt[0] = rot(fl[0], -.4) @ rot(ad, -.8) @ Rh; Rt[1] = rot(fl[1], -.35) @ Rt[0]; Rt[2] = rot(fl[2], -.3) @ Rt[1]
            L = X['thumb_01_' + s]
            for j in range(3): n = f'thumb_0{j + 1}_{s}'; R[n] = Rt[j]; X[n] = L; L = L + Rt[j] @ (T[j + 1] - T[j])
            ft, bl = P('foot'), P('ball'); a = np.arctan2(bl[0] - ft[0], bl[2] - ft[2]); Rf = rot([0, 1, 0], -a + g * 0.03); R['foot_' + s] = R['ball_' + s] = Rf; X['ball_' + s] = ft + Rf @ (bl - ft); r.info['foot_' + s] = np.degrees(a)
        r.R, r.X = R, X
    def tip(r, q, s):      # the end of a finger: its farthest points
        a = r.av; b = {v: k for k, v in NAMES.items()}[f'{q}_03_{s}']; i = a.bones.index(b); V = a.V[a.W[:, i] > 0.9]; p = a.H[i]; d = np.linalg.norm(V - p, axis=1); t = V[d > d.max() - 0.004].mean(0); return r.move(t[None].astype(float), np.eye(len(BONES))[[IX[f'{q}_03_{s}']]])[0]
    def rest(r, V, W):      # points (after move) in the rest pose
        o = np.zeros_like(V)
        for b, i in IX.items():
            w = W[:, i]; k = w > 0
            if k.any(): o[k] += w[k, None] * ((V[k] - r.H[b]) @ r.R[b].T + r.X[b])
        return o
    def bones(r): return [(b, IX[PAR[b]] if PAR[b] else -1, r.H[b], (r.R[b], r.X[b])) for b in BONES]
