# The lion that comes down on the court: its whole body, sculpted (own work); the face is the scan of tools/guard/make.py.
#   python3 tools/guard/lion.py <face g-lion.npz> <out.npz> [cells per metre]
# Metres; x right, y up, z where it looks; standing on y = 0. Joints: BONES (name, parent, head); the same list is used for skin, moves and the game.
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_a = sys.argv; sys.argv = ['x', '-', '-']
from sculpt import Clay as Clay0, curve, rot
class Clay(Clay0):      # (more room round every shape, so that what is melted onto it later finds its surface)
    def box(s, lo, hi): return super().box(np.asarray(lo) - .14, np.asarray(hi) + .14)
    def mesh(s): v, f = super().mesh(); return v, f[:, ::-1]
sys.argv = _a
BONES = [('root', '', (0, 0, 0)), ('hips', 'root', (0, 1.30, -.80)), ('spine', 'hips', (0, 1.36, -.36)), ('chest', 'spine', (0, 1.36, .10)), ('neck', 'chest', (0, 1.50, .56)), ('head', 'neck', (0, 1.74, .86)), ('jaw', 'head', (0, 1.64, 1.00)),
  ('tail1', 'hips', (0, 1.33, -1.10)), ('tail2', 'tail1', (0, 1.12, -1.38)), ('tail3', 'tail2', (0, .80, -1.55)), ('tail4', 'tail3', (0, .52, -1.74)),
  ('armL', 'chest', (-.21, 1.12, .54)), ('foreL', 'armL', (-.24, .80, .30)), ('handL', 'foreL', (-.23, .30, .42)), ('toeL', 'handL', (-.23, .09, .48)), ('armR', 'chest', (.21, 1.12, .54)), ('foreR', 'armR', (.24, .80, .30)), ('handR', 'foreR', (.23, .30, .42)), ('toeR', 'handR', (.23, .09, .48)),
  ('thighL', 'hips', (-.16, 1.18, -.84)), ('shinL', 'thighL', (-.22, .78, -.62)), ('hockL', 'shinL', (-.20, .43, -1.04)), ('footL', 'hockL', (-.20, .09, -.94)), ('thighR', 'hips', (.16, 1.18, -.84)), ('shinR', 'thighR', (.22, .78, -.62)), ('hockR', 'shinR', (.20, .43, -1.04)), ('footR', 'hockR', (.20, .09, -.94))]
def body(n):
    C = Clay((-.72, -.02, -2.15), (.72, 2.45, 1.45), n); b, r, t = C.ball, C.rod, C.tube
    # trunk: deep chest, belly drawn up, high shoulders, a line along the back
    b((0, 1.13, .26), (.30, .40, .50), .10); b((0, 1.17, -.16), (.265, .315, .50), .12); b((0, 1.20, -.55), (.225, .26, .42), .12); b((0, 1.20, -.84), (.235, .27, .34), .10); r((0, 1.49, .42), (0, 1.43, -.90), .075, .08, .12); b((0, .93, .40), (.17, .22, .26), .10)
    for s in (-1, 1):
        # shoulder blade, its two muscles
        r((s * .13, 1.52, .30), (s * .22, 1.10, .56), .085, .125, .07); b((s * .235, 1.20, .36), (.085, .25, .16), .06, R=rot(-22)); b((s * .20, 1.06, .60), (.12, .16, .13), .06); b((s * .235, .98, .33), (.085, .19, .13), .05, R=rot(20))
        # upper arm, elbow, forearm, wrist, paw
        r((s * .215, 1.06, .52), (s * .24, .80, .33), .125, .105, .06); b((s * .255, 1.00, .47), (.075, .17, .10), .03, R=rot(28)); b((s * .27, .93, .32), (.055, .15, .075), .025, R=rot(18)); b((s * .245, .84, .25), (.06, .075, .07), .04); b((s * .245, .68, .345), (.082, .17, .098), .05); r((s * .24, .76, .33), (s * .232, .32, .42), .086, .064, .04); t([(s * .29, .80, .34), (s * .285, .60, .39), (s * .255, .36, .44)], [.022, .026, .012], .03); b((s * .232, .30, .425), (.066, .07, .068), .03); r((s * .232, .30, .43), (s * .232, .12, .47), .062, .070, .03)
        paw(C, (s * .232, .0, .50), 1., s)
        # haunch: rump, big thigh, the band to the knee, calf, hock, long foot, paw
        b((s * .155, 1.24, -.86), (.13, .20, .24), .07); b((s * .195, 1.02, -.80), (.115, .30, .235), .07, R=rot(10)); b((s * .255, 1.02, -.74), (.055, .24, .10), .03, R=rot(-16)); b((s * .245, .98, -.93), (.055, .22, .085), .03, R=rot(24)); b((s * .215, .84, -.66), (.085, .15, .13), .05); r((s * .17, 1.10, -1.00), (s * .20, .70, -.86), .105, .07, .06); t([(s * .20, 1.22, -.60), (s * .245, 1.00, -.58), (s * .235, .80, -.58)], [.03, .045, .03], .05)
        r((s * .215, .78, -.65), (s * .20, .45, -1.00), .090, .050, .04); b((s * .205, .66, -.80), (.062, .13, .075), .04, R=rot(-46)); t([(s * .20, .80, -.88), (s * .20, .60, -1.00), (s * .20, .46, -1.075)], [.030, .020, .022], .03); b((s * .20, .455, -1.06), (.045, .055, .05), .02); r((s * .20, .43, -1.04), (s * .20, .12, -.96), .052, .058, .03)
        paw(C, (s * .20, .0, -.90), .92, s)
    # neck (the mane hides it) and the skull behind the face
    r((0, 1.36, .40), (0, 1.66, .84), .235, .20, .12); b((0, 1.76, .90), (.175, .185, .22), .06)
    t([(0, 1.36, -1.02), (0, 1.30, -1.18), (0, 1.12, -1.38), (0, .80, -1.55), (0, .52, -1.74), (0, .44, -1.92)], [.075, .056, .042, .036, .032, .03], .05, 8)
    return C
def paw(C, c, k, s):      # four toes, a thumb, the pad; half-drawn claws
    x, y, z = c; C.ball((x, .075, z), (.092 * k, .068, .10 * k), .03)
    for i, (dx, dz) in enumerate(((-.062, .095), (-.022, .125), (.022, .125), (.062, .095))): C.ball((x + dx * k, .052, z + dz * k), (.034 * k, .046, .056 * k), .012); C.rod((x + dx * k, .055, z + (dz + .045) * k), (x + dx * k * 1.05, .022, z + (dz + .088) * k), .013, .004, .008)
    C.ball((x - s * .075 * k, .16, z - .03), (.022, .034, .028), .015)
def mane(n):      # a great collar from the crown over the neck and shoulders to between the forelegs, in locks
    C = Clay((-.80, .45, -.45), (.80, 2.55, 1.35), n); b, r = C.ball, C.rod; rs = np.random.default_rng(11)
    b((0, 1.72, .60), (.36, .42, .32), .10); b((0, 1.46, .46), (.38, .48, .40), .14); b((0, 1.18, .66), (.27, .40, .25), .14); b((0, 1.60, .16), (.23, .19, .34), .14)
    # every lock starts somewhere on it and runs back and down; a thick strand that tapers and lifts off at its end
    D = C.D.copy(); G = [np.gradient(D, axis=i) for i in range(3)]; FC = np.array((0, 1.72, .98)); got = []; n_ = 0
    def at(M, p): i = [int(np.clip((p[a] - C.ax[a][0]) / C.h, 0, M.shape[a] - 1)) for a in range(3)]; return M[tuple(i)]
    def snap(p, off):
        for _ in range(5): g = np.array([at(g_, p) for g_ in G]); g /= np.linalg.norm(g) + 1e-6; p = p - g * (at(D, p) - off) * .9
        return p, g
    I = np.argwhere(np.abs(D) < C.h * .6); rs.shuffle(I)
    for i in I:
        p = np.array([C.ax[a][i[a]] for a in range(3)])
        if p[1] < .82 or p[2] < -.05 or any(((p - o) ** 2).sum() < .078 ** 2 for o in got): continue
        got.append(p); p, g = snap(p, 0.); front = p[2] > .72 and p[1] < 1.5; L = rs.uniform(.26, .50); m = 9; P = [p]; sw = rs.uniform(-.55, .55); lift = rs.uniform(.015, .085); up_ = max(0, (p[1] - 1.75) / .35)
        for k in range(1, m):
            t = k / m; f = np.array((p[0] * (.9 if not front else .25), -.95 + .75 * up_ * (1 - t), (-.80 - .5 * up_) if not front else .02)); f += np.cross(g, f) * sw * np.sin(t * 5.4 + sw * 3); f -= g * (f @ g); f /= np.linalg.norm(f) + 1e-6; p, g = snap(p + f * L / m, .012 + lift * t ** 2.2); P.append(p)
        w = rs.uniform(.024, .050); C.tube(P, lambda t, w=w: w * (np.sin(np.pi * min(1, .14 + t * .60)) ** .75) * (1 - t ** 2.6) + .003, .008, 3); n_ += 1
    print('locks', n_); return C
def tuft(C):      # the brush at the end of the tail
    rs = np.random.default_rng(4)
    for i in range(15): a = rs.uniform(0, 6.28); q = np.array((np.cos(a), np.sin(a), 0)) * .055; C.tube([(0, .50, -1.77), np.array((0, .45, -1.88)) + q * [1, 1, 0], np.array((0, .40 - rs.uniform(0, .03), -2.0 - rs.uniform(0, .06))) + q * .7], [.026, .036, .005], .012, 5)
# ---- what alive.py wants to know: how thick a bone is in each part, where the last bones end, where hair grows and which way
SKIN = dict(body=dict(hips=.24, spine=.27, chest=.30, neck=.22, tail1=.06, tail2=.05, tail3=.05, tail4=.05, arm=.13, fore=.08, hand=.07, toe=.09, thigh=.17, shin=.09, hock=.055, foot=.09), mane=dict(chest=.24, neck=.24, head=.24), face=dict(head=.3, neck=.10))
ENDS = {'hips': ['spine'], 'chest': ['neck'], 'head': ['none'], '+': dict(toeL=(0, -.05, .14), toeR=(0, -.05, .14), footL=(0, -.05, .14), footR=(0, -.05, .14), tail4=(0, -.10, -.22), head=(0, 0, .3))}
SOFT = dict(body=22, mane=40, face=4); SHARE = dict(body=.36, mane=.34, face=.30)
EXTRA = 420; INFO = dict(eyes=[-.1036, 1.818, .107, 1.821, .0235, .0110], eyeZ=1.05, body=.30, solid=[[0, 1.74, 1.16, .175, .245, .32, 1, 0]])
HAIR = dict(body=dict(share=.44, long=(.09, .24), gap=.0125, lift=.010, wisp=(.0, .10), curl=.35), mane=dict(share=.46, long=(.22, .52), gap=.0125, lift=.05, wisp=(.34, .34), curl=1.), face=dict(share=.10, long=(.12, .30), gap=.010, lift=.02, wisp=(.12, .16), curl=1.))
def onface(W): return np.clip(1.25 - np.linalg.norm((np.atleast_2d(W) - (0, 1.74, 1.16)) / (.175, .245, .32), axis=1), 0, .25) * 4      # what one knows it by stays clear
HAIR['face']['bar'] = lambda x: onface(x)[0] > .5
FL = dict(root=(0, -.3, -1), hips=(0, -.45, -1), spine=(0, -.35, -1), chest=(0, -.45, -1), neck=(0, -.4, -1), head=(0, -.2, -1), jaw=(0, -1, -.3), tail1=(0, -.6, -.7), tail2=(0, -.8, -.45), tail3=(0, -.8, -.5), tail4=(0, -.5, -1), arm=(0, -1, -.75), fore=(0, -1, .25), hand=(0, -1, .3), toe=(0, -.2, 1), thigh=(0, -1, -.25), shin=(0, -.75, -.9), hock=(0, -1, .28), foot=(0, -.2, 1))
def flow(p, W, N, K, ID):
    B = np.zeros_like(W)
    for nm, i in ID.items(): B += K[:, i:i + 1] * np.array(FL[nm.rstrip('LR') if nm[-1] in 'LR' else nm], 'f8')
    if p == 'body': B[:, 1] -= .5 * np.clip(np.abs(W[:, 0]) * 3, 0, 1) * (W[:, 1] > .9); return B
    f = np.clip((W[:, 2] - .72) * 5, 0, 1) * np.clip((1.62 - W[:, 1]) * 5, 0, 1); d = W - (0, 1.76, 1.05); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; return d * (1, 1, .4) + np.stack([0 * f, -.55 - .4 * f, -.75 * (1 - f)], 1)
def thick(p, W, K, ID):
    if p == 'face': return 1 - .985 * np.minimum(1, onface(W) * 1.3)
    if p == 'mane': return np.where((W[:, 2] > 1.0) & (W[:, 1] > 1.5), 0, 1.)      # (behind the face)
    return np.where(np.linalg.norm((W - (0, 1.55, .5)) / (.37, .5, .55), axis=1) < 1, 0., 1.) * (.55 + .75 * (W[:, 2] < -1.7) + .5 * (np.abs(W[:, 0]) > .1) * (W[:, 1] < .9))      # (nothing where the mane covers it, more on the brush of the tail and the legs)
def length(p, x, ID): return (.55 if x[1] < .5 and x[2] > -1.5 else 1) if p == 'body' else 1
def mouth(x): return 1.620 - .27 * np.abs(x - .004)      # the line between the lips
def fix(p, W, N, K, T, ID):
    if p != 'face': return W, N, K, T
    j = np.where((W[:, 1] < mouth(W[:, 0])) & (W[:, 2] > 1.095) & (np.abs(W[:, 0]) < .135) & (W[:, 1] > 1.51), 1., 0.); K = K * (1 - j)[:, None]; K[:, ID['jaw']] += j; m = j[T].sum(1); T = T[(m == 0) | (m == 3)]; return W, N, K, T      # (cut open along the lips: the jaw can fall)
def extra():      # the dark of the mouth, a tongue, four long teeth and a row of small ones: points, triangles, bone, brightness (-1: black)
    C = Clay((-.2, 1.40, .95), (.2, 1.75, 1.35), 90); C.ball((0, 1.625, 1.10), (.092, .030, .115), .0); v, f = C.mesh(); yield v, f, 'head', -1.
    C = Clay((-.2, 1.40, .95), (.2, 1.75, 1.35), 90); C.ball((0, 1.560, 1.12), (.085, .040, .105), .0); v, f = C.mesh(); yield v, f, 'jaw', -1.
    C = Clay((-.2, 1.40, .95), (.2, 1.75, 1.35), 90); C.ball((0, 1.592, 1.15), (.040, .016, .075), .0); v, f = C.mesh(); yield v, f, 'jaw', -.35
    for bone, y, d, L in (('head', 1.618, -1, .062), ('jaw', 1.575, 1, .052)):
        C = Clay((-.2, 1.40, .95), (.2, 1.75, 1.35), 230)
        for s_ in (-1, 1):
            C.tube([(s_ * .050 + .004, y, 1.185), (s_ * .051 + .004, y + d * L * .6, 1.196), (s_ * .047 + .004, y + d * L, 1.190)], [.0125, .0085, .002], .0, 5)
            for k in range(3): C.rod((s_ * .062 + .004, y - .006, 1.155 - k * .022), (s_ * .060 + .004, y + d * .016, 1.155 - k * .022), .008, .003, .0)
        for k in range(4): C.rod(((k - 1.5) * .016 + .004, y + .004, 1.205), ((k - 1.5) * .016 + .004, y + d * .014, 1.207), .0065, .003, .0)
        v, f = C.mesh(); yield v, f, bone, 1.
# ---- how it moves (tools/guard/moves.py): seconds, metres, degrees
TB, TC = 6, 4      # how it holds its tail
def clips(rig, fx):
    from moves import key, turn, tail, fox, Rx, Ry, Rz, FPS
    H = rig.H; I = np.eye(3); sq = lambda n: H[n].copy()
    def go(T, f): return [f(i / FPS) for i in range(int(round(T * FPS)) + 1)]
    r, v, T = fox(rig, fx, 'Run', 1.12, spine=1.15); yield 'run', dict(loop=1, v=5.2, T=round(T, 3)), r
    r, v, T = fox(rig, fx, 'Walk', 1.0, spine=1.); yield 'walk', dict(loop=1, v=3.0, T=round(T, 3)), r
    N = 72
    def ready(i):      # low, shoulders over its back, weight rocking from one side to the other, the tail lashing
        a = i / N * 2 * np.pi; br = np.sin(a * 2); sw = np.sin(a); return dict(hips=H['hips'] + (.030 * sw, -.13 + .010 * br, -.06), hipsR=turn(9, 0, 2.5 * sw), spineR=turn(9, 2 * sw), chestR=turn(4, 3 * sw, -2 * sw), neckR=turn(24, 2 * sw), headR=turn(-4 + 1.5 * br, 0), jaw=3 + 2 * br, tail=tail(TB, 0, TC, 17, i / N, 2), toeL=(H['toeL'] + (-.05, 0, .18), Rx(-6), I), toeR=(H['toeR'] + (.05, 0, -.04), Rx(3), I), footL=(H['footL'] + (-.04, 0, -.14), Rx(8), I), footR=(H['footR'] + (.04, 0, .10), Rx(-4), I))
    yield 'ready', dict(loop=1, T=N / FPS), [ready(i) for i in range(N)]
    def strike(kind, s):      # a blow with one paw (s: -1 its left, +1 its right); the ball is met at C
        C, T = .30, .86; me, ot = ('toeL', 'toeR') if s < 0 else ('toeR', 'toeL'); hi, mi = kind == 'high', kind == 'mid'
        def f(t):
            up = key(t, (0, 0), (.14, -.10 if hi else -.05), (C, .62 if hi else .10 if mi else -.12), (.42, .58 if hi else .08 if mi else -.12), (.66, -.12), (T, -.13)); pi = key(t, (0, 7), (.14, 4 if hi else 6), (C, -50 if hi else -24 if mi else 4), (.44, -30 if hi else -10 if mi else 7), (.66, 10), (T, 7)); fw = key(t, (0, -.02), (.14, -.10), (C, .22), (.5, .26), (T, .0))
            yw = key(t, (0, 0), (.15, 16 * s), (C, -10 * s), (.42, -24 * s), (T, 0)); rl = key(t, (0, 0), (.15, 6 * s), (C, -9 * s), (.45, -7 * s), (T, 0)); ch = pi - key(t, (0, 6), (C, 10 if hi else 8 if mi else -4), (T, 6))
            P0 = H[me] + (0, 0, .18 if s < 0 else -.04); x = s * (.42 if hi else .56 if mi else .52); y = 2.75 if hi else 1.18 if mi else .38; z = 1.15 if hi else 1.52 if mi else 1.40
            paw = key(t, (0, tuple(P0)), (.10, (s * .40, .55 if not hi else .9, .55)), (.19, (s * .78, 1.35 if hi else 1.15 if mi else .50, .42 if not hi else .30)), (C, (x, y, z)), (.38, (s * -.02, y - (.55 if hi else .30 if mi else .10), z + .10)), (.52, (s * -.10, .55 if hi else .40, .98)), (.68, tuple(P0 + (0, .01, .06))), (T, tuple(P0)))
            bend = key(t, (0, 0), (.12, 70), (.20, 30 if not hi else 10), (C, -95 if not hi else -140), (.40, -55), (.56, 15), (.70, 0), (T, 0)); tip = key(t, (0, 0), (.16, 80), (C, -100 if not hi else -120), (.42, -20), (.66, 0), (T, 0)); O0 = H[ot] + (0, 0, .18 if s > 0 else -.04); of = key(t, (0, 0), (.16, 0), (C, 1. if hi else .35 if mi else 0), (.50, .7 if hi else .1), (.64, 0), (T, 0)); oth = O0 * (1 - of) + np.array((-s * .24, 1.35 if hi else .62, .72)) * of
            lift = key(t, (0, 0), (.20, 0), (C, 1), (.44, .9), (.62, 0), (T, 0)) * (1 if hi else 0); FL, FR = H['footL'] + (-.04, .42 * lift, -.14 - .30 * lift), H['footR'] + (.04, .34 * lift, .10 - .48 * lift)
            return dict(hips=H['hips'] + (0, up, fw), hipsR=turn(pi, yw * .45, rl * .5), spineR=turn((pi + ch) / 2, yw * .8, rl), chestR=turn(ch, yw * 1.15, rl), neckR=turn(ch * .45 + 12, yw * .6), headR=turn(-14 if hi else 0, 0), jaw=key(t, (0, 4), (.18, 10), (C, 34), (.5, 26), (T, 4)), tail=tail(TB + 26 * lift, -s * 14 * (yw / 20), TC, 10, t, 2.2),
                **{me: (paw, Rx(bend), Rx(tip)), ot: (oth, Rx(45 * of), Rx(70 * of))}, footL=(FL, Rx(8 + 40 * lift), Rx(55 * lift)), footR=(FR, Rx(-4 + 46 * lift), Rx(60 * lift)))
        return dict(T=T, c=C, s=s), go(T, f)
    for kind in ('low', 'mid', 'high'):
        for s in (-1, 1): info, fr = strike(kind, s); yield kind + ('L' if s < 0 else 'R'), info, fr
    def land(t):      # out of the air onto its forepaws, the back gives way, it rises
        y = key(t, (0, 1.75), (.30, .55), (.42, .02), (.54, -.26), (.95, -.10), (1.1, -.13)); pi = key(t, (0, -26), (.22, 4), (.40, 20), (.54, 9), (1.1, 7)); a = key(t, (0, 1), (.26, .85), (.40, 0), (1.1, 0)); b = key(t, (0, 1), (.36, .9), (.50, 0), (1.1, 0)); q = {}
        for n, dz, s in (('toeL', .18, -1), ('toeR', -.04, 1)): q[n] = (H[n] + (s * .05, 0, dz + .12 * a) + np.array((0, y + .45, .28)) * a, Rx(-28 * a), Rx(-34 * a))
        for n, dz, s in (('footL', -.14, -1), ('footR', .10, 1)): q[n] = (H[n] + (s * .04, 0, dz) + np.array((0, y + .30, -.42)) * b, Rx(46 * b), Rx(58 * b))
        return dict(hips=H['hips'] + (0, y, -.02), hipsR=turn(pi), spineR=turn(pi * .9), chestR=turn(pi * .7 - 3), neckR=turn(14 - 20 * a), headR=turn(6 - 12 * a), jaw=20 * a + 4, tail=tail(TB + 40 * a, 0, TC, 14, t, 1.5), **q)
    yield 'land', dict(T=1.1), go(1.1, land)
    def roar(t):
        T = 2.1; o = key(t, (0, 0), (.32, -.25), (.62, 1), (1.45, 1), (1.85, .1), (T, 0)); sh = np.sin(t * 27) * key(t, (0, 0), (.6, 0), (.8, 1), (1.4, 1), (1.7, 0), (T, 0)); sw = np.sin(t * 9) * o * .5; return dict(hips=H['hips'] + (0, -.13 - .06 * o, -.02 - .10 * o), hipsR=turn(7 + 3 * o), spineR=turn(6 + 2 * o, sw), chestR=turn(1 - 5 * o, sw * 2, sh * 1.2), neckR=turn(20 - 46 * o, sw * 4, sh * 2), headR=turn(4 - 34 * o, sw * 6 + sh * 2.2, sh * 3.4), jaw=3 + 37 * max(0, o) + 1.5 * sh, tail=tail(TB + 26 * o, 0, TC + 16 * o, 10, t, 1.2), toeL=(H['toeL'] + (-.05 - .03 * o, 0, .18 + .05 * o), Rx(-6 - 4 * o), I), toeR=(H['toeR'] + (.05 + .03 * o, 0, -.04 + .06 * o), Rx(3 - 7 * o), I), footL=(H['footL'] + (-.04, 0, -.14), Rx(8), I), footR=(H['footR'] + (.04, 0, .10), Rx(-4), I))
    yield 'roar', dict(T=2.1), go(2.1, roar)
    def rear(t):      # up on its hind legs, as on a coat of arms
        T = 2.6; o = key(t, (0, 0), (.22, -.12), (.70, 1), (1.7, 1), (2.15, .05), (T, 0)); p1, p2 = np.sin(t * 7.5) * max(0, o), np.sin(t * 7.5 + 2.4) * max(0, o); u = max(0, o); pi = 7 - 62 * o; A = lambda n, s, d, z: (H[n] + (s * .05, 0, d)) * (1 - u) + np.array((s * .27, 2.05 + .24 * z, .55 + .16 * z)) * u
        return dict(hips=H['hips'] + (0, -.13 + .06 * o, -.02 + .12 * o), hipsR=turn(pi), spineR=turn(pi - 4 * o, 0), chestR=turn(pi + 2 * o), neckR=turn(20 - 58 * o), headR=turn(4 - 30 * o, 5 * np.sin(t * 5) * u, 3 * np.sin(t * 21) * u), jaw=3 + 36 * u, tail=tail(TB + 44 * o, 0, TC + 10 * o, 14, t, 1.4), toeL=(A('toeL', -1, .18, p1), Rx(-64 * u + 14 * p1), Rx(-30 * u + 24 * p1)), toeR=(A('toeR', 1, -.04, p2), Rx(6 - 64 * u + 14 * p2), Rx(-30 * u + 24 * p2)), footL=(H['footL'] + (-.05, 0, -.14 + .06 * u), Rx(8 - 16 * u), I), footR=(H['footR'] + (.05, 0, .10 - .10 * u), Rx(-4 - 6 * u), I))
    yield 'rear', dict(T=2.6), go(2.6, rear)
    def leave(t):      # it gathers itself and leaps into the sky
        y = key(t, (0, -.13), (.26, -.34), (.40, .10), (.9, 2.6)); pi = key(t, (0, 7), (.26, 10), (.42, -42), (.9, -52)); a = key(t, (0, 0), (.26, 0), (.40, .9), (.9, 1)); b = key(t, (0, 0), (.40, 0), (.55, .9), (.9, 1)); q = {}
        for n, dz, s in (('toeL', .18, -1), ('toeR', -.04, 1)): q[n] = (H[n] + (s * .05, 0, dz) + np.array((0, y + 1.15, .55)) * a, Rx(-70 * a), Rx(-40 * a))
        for n, dz, s in (('footL', -.14, -1), ('footR', .10, 1)): q[n] = (H[n] + (s * .04, 0, dz) + np.array((0, y - .02, -.55)) * b, Rx(52 * b), Rx(70 * b))
        return dict(hips=H['hips'] + (0, y, key(t, (0, -.02), (.26, -.12), (.9, 1.2))), hipsR=turn(pi), spineR=turn(pi), chestR=turn(pi + 3), neckR=turn(pi * .8 + 8), headR=turn(-26 * a), jaw=22 * a, tail=tail(TB + 30 * b, 0, TC, 6, t, 1), **q)
    yield 'leave', dict(T=.9), go(.9, leave)
if __name__ == '__main__':
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 90; B = body(n); tuft(B); M = mane(n); q = np.load(sys.argv[1]); out = {}
    for k, C in (('body', B), ('mane', M)): v, f = C.mesh(); out[k + 'V'], out[k + 'I'] = v.astype('f4'), f.astype('i4'); print(k, len(v))
    V = q['V'].astype('f8').copy(); V -= (0, .60, .06); V[:, 2] = np.where(V[:, 2] > 0, V[:, 2] * 1.45, V[:, 2] * 1.0); V *= 1.08; V += (0, 1.72, 1.03); out['faceV'], out['faceI'] = V.astype('f4'), q['I']      # the face: deeper than the relief it comes from
    n_ = 0; Vs, Is = [], []
    for k in ('body', 'mane', 'face'): Vs.append(out[k + 'V']); Is.append(out[k + 'I'] + n_); n_ += len(out[k + 'V'])
    out['V'], out['I'] = np.concatenate(Vs), np.concatenate(Is); np.savez(sys.argv[2], **out)
