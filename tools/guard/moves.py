# How the four-legged guardians move. Walk and run: the fox of the glTF samples (animation by tomkranis, CC BY 4.0), its feet and its back put on this body; everything else is keyed here (own work).
#   python3 tools/guard/moves.py lion <fox.npz> models/b-lion-moves.bin        (fox.npz: joints of the fox per frame, tools/guard/fox.py)
# File: 2048 bytes of JSON (clips: name, frames, loop, speed, contact…), then per frame: root x y z (int16, 1/1000 m; 4 numbers), a quaternion for every bone against its parent (4 x int16)
import numpy as np, json, sys, os, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.interpolate import PchipInterpolator, CubicSpline
FPS = 30; rad = np.radians
def Rx(a): a = rad(a); c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): a = rad(a); c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): a = rad(a); c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def turn(pitch=0, yaw=0, roll=0): return Ry(yaw) @ Rx(pitch) @ Rz(roll)      # pitch > 0: nose down; yaw > 0: to its left (+x)
def frame(d, n): d = d / np.linalg.norm(d); x = n - d * (n @ d); x /= np.linalg.norm(x) + 1e-9; return np.stack([x, d, np.cross(x, d)], 1)
def quat(R):
    t = np.trace(R); K = np.array([[R[0, 0] - R[1, 1] - R[2, 2], 0, 0, 0], [R[0, 1] + R[1, 0], R[1, 1] - R[0, 0] - R[2, 2], 0, 0], [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], R[2, 2] - R[0, 0] - R[1, 1], 0], [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], t]]) / 3; w, v = np.linalg.eigh(K); q = v[:, 3]; return q if q[3] >= 0 else -q
class Rig:
    def __init__(s, bones): s.B = bones; s.ID = {b[0]: i for i, b in enumerate(bones)}; s.H = {b[0]: np.array(b[2], 'f8') for b in bones}; s.PA = {b[0]: b[1] for b in bones}
    # what one tells it (all in the space of the animal): hips (where), hipsR spineR chestR neckR headR tailR… (turns in the world), jaw (degrees), and for each leg: where the paw is, the turn of the bone above the paw, the turn of the paw
    def pose(s, k):
        H, W, P = s.H, {}, {}; W['root'] = np.eye(3); P['root'] = np.zeros(3); W['hips'] = k.get('hipsR', np.eye(3)); P['hips'] = np.array(k.get('hips', H['hips']), 'f8')
        def put(n, R): p = s.PA[n]; W[n] = R; P[n] = P[p] + W[p] @ (H[n] - H[p])
        for n in ('spine', 'chest', 'neck', 'head'): put(n, k.get(n + 'R', W[s.PA[n]]))
        if 'jaw' in s.ID: put('jaw', W['head'] @ Rx(k.get('jaw', 0)))
        for i, n in enumerate(('tail1', 'tail2', 'tail3', 'tail4')):
            if n in s.ID: put(n, W[s.PA[n]] @ (k['tail'][i] if 'tail' in k else np.eye(3)))
        for sd in 'LR':
            for up, lo, end, paw, par, bend in (('arm', 'fore', 'hand', 'toe', 'chest', -1), ('thigh', 'shin', 'hock', 'foot', 'hips', 1)):
                up, lo, end, paw = (x + sd for x in (up, lo, end, paw)); A = P[par] + W[par] @ (H[up] - H[par]); T, Re, Rp = k.get(paw, (H[paw], np.eye(3), np.eye(3))); T = np.array(T, 'f8') + Re @ (H[end] - H[paw]); l1, l2 = np.linalg.norm(H[lo] - H[up]), np.linalg.norm(H[end] - H[lo]); d = T - A; L = np.linalg.norm(d); m = min(L, (l1 + l2) * .995); m = max(m, abs(l1 - l2) * 1.05); d = d / L; T = A + d * m
                hint = W[par] @ np.array((0, .0, bend)) + np.array((0, 0, .35 * bend)); a = (l1 * l1 - l2 * l2 + m * m) / (2 * m); h = np.sqrt(max(0, l1 * l1 - a * a)); o = hint - d * (hint @ d); o /= np.linalg.norm(o) + 1e-9; E = A + d * a + o * h
                n = np.cross(d, o); n0d = (H[end] - H[up]) / np.linalg.norm(H[end] - H[up]); o0 = (H[lo] - H[up]) - n0d * ((H[lo] - H[up]) @ n0d); o0 /= np.linalg.norm(o0); n0 = np.cross(n0d, o0)
                W[up] = frame(E - A, n) @ frame(H[lo] - H[up], n0).T; P[up] = A; W[lo] = frame(T - E, n) @ frame(H[end] - H[lo], n0).T; P[lo] = E; W[end] = Re; P[end] = T; W[paw] = Rp; P[paw] = T + Re @ (H[paw] - H[end])
        return W, P
    def pack(s, W, P): r = P['hips'] - s.H['hips']; return r, np.array([quat((W[s.PA[b[0]]].T if b[1] else np.eye(3)) @ W[b[0]]) for b in s.B])
def key(T, *K):      # a smooth curve through (time, value…)
    x = [k[0] for k in K]; v = np.array([k[1] if hasattr(k[1], '__len__') else (k[1],) for k in K], 'f8'); f = PchipInterpolator(x, v, axis=0); r = f(np.clip(T, x[0], x[-1])); return r if v.shape[1] > 1 else float(r[0])
def tail(base=0, side=0, curl=0, wave=0, t=0, f=1.): return [Rx(base) @ Ry(side + wave * np.sin(t * 6.283 * f)), Rx(curl) @ Ry(side + wave * np.sin(t * 6.283 * f - .8)), Rx(curl) @ Ry(side + wave * np.sin(t * 6.283 * f - 1.6)), Rx(curl) @ Ry(side + wave * 1.3 * np.sin(t * 6.283 * f - 2.4))]
def fox(rig, q, clip, amp=1., y0=None, spine=1.):
    nm = [str(x) for x in q['names']]; ix = lambda s_: [i for i, n in enumerate(nm) if n.startswith('b_' + s_)][0]; P, M, P0, M0 = q[clip + 'P'], q[clip + 'M'], q['restP'], q['restM']; F = len(P) - 1; H = rig.H; out = []; Dl = lambda f, n: M[f, ix(n)] @ M0[ix(n)].T
    def half(R, k): v, a = axis(R); return rot(v, a * k)
    sf, sh = (H['armL'][1] - H['toeL'][1]) / (P0[ix('LeftUpperArm')][1] - P0[ix('LeftHand')][1]), (H['thighL'][1] - H['footL'][1]) / (P0[ix('LeftLeg01')][1] - P0[ix('LeftFoot02')][1]); mid = P[:-1, ix('Hip')].mean(0)
    for f in range(F):
        hp = P[f, ix('Hip')] - mid; k = dict(hips=H['hips'] + np.array((0, 0, 0)) + hp * sh * (1, 1.0, .8) + (0, (mid[1] - P0[ix('Hip')][1]) * sh, 0), hipsR=half(Dl(f, 'Hip'), spine), spineR=half(Dl(f, 'Spine01'), spine), chestR=half(Dl(f, 'Spine02'), spine), neckR=half(Dl(f, 'Neck'), .45), headR=half(Dl(f, 'Head'), .25)); k['tail'] = [half(Dl(f, 'Tail01'), .6), half(Dl(f, 'Tail01').T @ Dl(f, 'Tail02'), .5), half(Dl(f, 'Tail02').T @ Dl(f, 'Tail03'), .4), np.eye(3)]
        W, Q = rig.pose(k)
        for a, b in (('L', 'Left'), ('R', 'Right')):      # (its left is the side of +x there, of -x here: only the names differ, and a gait has no sides)
            for up, paw, fu, fp, s_, par in (('arm', 'toe', 'UpperArm', 'Hand', sf, 'chest'), ('thigh', 'foot', 'Leg01', 'Foot02', sh, 'hips')):
                A = Q[par] + W[par] @ (H[up + a] - H[par]); d = (P[f, ix(b + fp)] - P[f, ix(b + fu)]) - (P0[ix(b + fp)] - P0[ix(b + fu)]); T = A + (H[paw + a] - H[up + a]) + d * s_ * (0, 1, amp); T[0] = H[paw + a][0] * .82; Re = Dl(f, b + ('Hand' if up == 'arm' else 'Foot01')); Rp = Dl(f, b + ('Hand' if up == 'arm' else 'Foot02')); k[paw + a] = (T, Re, Rp)
        out.append(k)
    low = min(k[p][0][1] for k in out for p in ('toeL', 'toeR', 'footL', 'footR')); up = H['toeL'][1] - low      # nobody goes through the floor
    v = []; dt = float(q[clip + 'T']) / F
    for f in range(F):      # how fast it goes: what the paws on the floor do
        for p in ('toeL', 'toeR', 'footL', 'footR'):
            a, b = out[f][p][0], out[(f + 1) % F][p][0]
            if a[1] < low + .05 and b[1] < low + .05: v.append((a[2] - b[2]) / dt)
    for k in out:
        k['hips'] = k['hips'] + (0, up * .5, 0)
        for p in ('toeL', 'toeR', 'footL', 'footR'):
            T, Re, Rp = k[p]; T = T + (0, up, 0); on = np.clip((H['toeL'][1] + .10 - T[1]) / .10, 0, 1); k[p] = (T, Re, half(Rp, 1 - on))      # (flat on the floor)
    return out, float(np.median(v)), float(q[clip + 'T'])
def axis(R): a = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)); v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); return v / (np.linalg.norm(v) + 1e-9), np.degrees(a)
def rot(v, a): a = rad(a); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def bake(name, fx, out):
    mod = importlib.import_module(name); rig = Rig(mod.BONES); q = np.load(fx); CL, root, Q = [], [], []; n = 0
    for nm, info, frames in mod.clips(rig, q):
        CL.append(dict(n=nm, a=n, f=len(frames), **info)); n += len(frames); last = None
        for k in frames:
            r, u = rig.pack(*rig.pose(k)); u = u if last is None else u * np.where((u * last).sum(1) < 0, -1, 1)[:, None]; last = u; root.append(r); Q.append(u)
    H = json.dumps(dict(fps=FPS, bones=len(mod.BONES), clips=CL), separators=(',', ':')).encode(); assert len(H) <= 2048; H += b' ' * (2048 - len(H)); R4 = np.zeros((n, 4)); R4[:, :3] = root
    open(out, 'wb').write(H + np.round(R4 * 1000).astype('<i2').tobytes() + np.round(np.array(Q) * 32767).astype('<i2').tobytes()); print(name, n, 'frames', os.path.getsize(out) // 1024, 'KB', [(c['n'], c['f'], c.get('v')) for c in CL])
if __name__ == '__main__': bake(*sys.argv[1:4])
