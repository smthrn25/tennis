# The ram of Aries and the bull of Taurus: hoofed bodies that can run and butt, sculpted (own work); the bull's face is the scan of tools/guard/make.py.
#   python3 tools/guard/aries.py - <out.npz> [cells per metre]      python3 tools/guard/taurus.py <face bull.npz> <out.npz> [cells per metre]
# Metres; x right, y up, z where it looks; standing on y = 0. The joints have the names of the lion's, so tools/guard/moves.py can make them walk, run and strike.
import numpy as np, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_a = sys.argv; sys.argv = ['x', '-', '-']
from sculpt import Clay as Clay0, curve, rot, curls
class Clay(Clay0):
    def box(s, lo, hi): return super().box(np.asarray(lo) - .12, np.asarray(hi) + .12)
    def mesh(s): v, f = super().mesh(); return v, f[:, ::-1]
sys.argv = _a; A = np.array
def bones(mid, arm, leg, tail): return [('root', '', (0, 0, 0))] + mid + tail + [(n + d, (p + d) if p in ('arm', 'fore', 'hand', 'thigh', 'shin', 'hock') else p, (q * c[0], c[1], c[2])) for d, q in (('L', -1), ('R', 1)) for n, p, c in arm + leg]
def legs(C, B, w):      # w: how heavy. Shoulder, forearm, knee, cannon, cloven hoof; haunch, gaskin, hock, cannon, hoof
    b, r, t = C.ball, C.rod, C.tube; H = {n: A(p, 'f8') for n, _, p in B}
    for s, d in ((-1, 'L'), (1, 'R')):
        a, e, k, f = (H[n + d] for n in ('arm', 'fore', 'hand', 'toe')); M = lambda p, q, u: p + (q - p) * u; o = A((s, 0, 0))
        r(a + (-.05 * s, .34 * w, -.10 * w), a, .085 * w, .120 * w, .08); b(a + (s * .035 * w, .10 * w, -.07 * w), (.075 * w, .25 * w, .15 * w), .06, R=rot(-20)); b(a + (s * .02, -.01, .03 * w), (.095 * w, .13 * w, .12 * w), .05)      # shoulder blade, its muscles, its point
        r(a, e, .110 * w, .092 * w, .06); b(M(a, e, .55) + o * .025 * w + (0, 0, -.05 * w), (.070 * w, .15 * w, .10 * w), .04, R=rot(30)); b(e + (0, .02 * w, -.045 * w), (.050 * w, .062 * w, .052 * w), .03)
        r(e, k, .080 * w, .044 * w, .04); b(M(e, k, .30) + o * .012 * w + (0, 0, .012 * w), (.072 * w, .135 * w, .082 * w), .04); t([M(e, k, .05) + o * .055 * w, M(e, k, .5) + o * .048 * w, M(e, k, .9) + o * .030 * w], [.014 * w, .018 * w, .008 * w], .02)
        b(k + (0, 0, .008 * w), (.050 * w, .066 * w, .052 * w), .02); b(k + (0, -.01 * w, -.036 * w), (.026 * w, .040 * w, .022 * w), .015); r(k, f, .036 * w, .034 * w, .02); r(k + (0, -.03 * w, -.026 * w), f + (0, .03 * w, -.030 * w), .013 * w, .015 * w, .014); hoof(C, f, w, s)
        h, n, k, f = (H[q + d] for q in ('thigh', 'shin', 'hock', 'foot'))
        b(h + (s * .02 * w, .08 * w, -.02 * w), (.12 * w, .20 * w, .23 * w), .08); b(M(h, n, .45) + (s * .035 * w, 0, -.09 * w), (.105 * w, .26 * w, .20 * w), .07, R=rot(12)); b(M(h, n, .55) + (s * .075 * w, .0, -.02 * w), (.045 * w, .20 * w, .085 * w), .03, R=rot(-18)); b(M(h, n, .6) + (s * .060 * w, .02 * w, -.20 * w), (.045 * w, .19 * w, .070 * w), .03, R=rot(20)); r(M(h, n, .3) + (0, 0, .05 * w), n, .095 * w, .070 * w, .06); b(n, (.062 * w, .075 * w, .062 * w), .04)
        r(n, k, .078 * w, .042 * w, .04); b(M(n, k, .33) + o * .010 * w, (.062 * w, .140 * w, .075 * w), .04, R=rot(-42)); t([M(n, k, .3) + (0, .02 * w, -.07 * w), M(n, k, .7) + (0, .025 * w, -.055 * w), k + (0, .045 * w, -.048 * w)], [.024 * w, .015 * w, .018 * w], .025)
        b(k, (.044 * w, .060 * w, .048 * w), .02); b(k + (0, .035 * w, -.040 * w), (.026 * w, .038 * w, .026 * w), .015); r(k, f, .038 * w, .035 * w, .02); r(k + (0, -.03 * w, -.026 * w), f + (0, .03 * w, -.030 * w), .013 * w, .015 * w, .014); hoof(C, f, w, s)
def hoof(C, f, w, s):
    b, r = C.ball, C.rod; b(f, (.046 * w, .042 * w, .046 * w), .02); r(f, f + (0, -.045 * w, .034 * w), .036 * w, .038 * w, .02); y = .034 * w
    for q in (-1, 1): x = f[0] + q * .026 * w; C.tube([(x, y + .030 * w, f[2] + .012 * w), (x + q * .004 * w, y + .004, f[2] + .056 * w), (x + q * .002 * w, y - .012 * w, f[2] + .100 * w)], [.030 * w, .032 * w, .020 * w], .008); r((x + q * .006 * w, f[1] - .012 * w, f[2] - .046 * w), (x + q * .010 * w, f[1] - .038 * w, f[2] - .054 * w), .013 * w, .008 * w, .008)
def trunk(C, P, ridge):      # P: eggs (z, y, half width, half height, half length); one line along the back
    for z, y, a, h, l in P: C.ball((0, y, z), (a, h, l), .11)
    C.tube(ridge[0], ridge[1], .08, 8)
# ---- what alive.py wants to know
def skin(w): return dict(hips=.24 * w, spine=.26 * w, chest=.29 * w, neck=.21 * w, tail1=.06, tail2=.05, tail3=.05, tail4=.05, arm=.13 * w, fore=.08 * w, hand=.055 * w, toe=.07 * w, thigh=.17 * w, shin=.09 * w, hock=.055 * w, foot=.07 * w)
def ends(w, last): return {'hips': ['spine'], 'chest': ['neck'], 'head': ['none'], '+': dict({n: (0, -.05 * w, .09 * w) for n in ('toeL', 'toeR', 'footL', 'footR')}, **last, head=(0, -.10, .26))}
FL = dict(root=(0, -.3, -1), hips=(0, -.45, -1), spine=(0, -.35, -1), chest=(0, -.45, -1), neck=(0, -.4, -1), head=(0, -.2, -1), jaw=(0, -1, -.3), tail1=(0, -1, -.4), tail2=(0, -1, -.3), tail3=(0, -1, -.2), tail4=(0, -1, -.3), arm=(0, -1, -.55), fore=(0, -1, .2), hand=(0, -1, .1), toe=(0, -.6, 1), thigh=(0, -1, -.25), shin=(0, -.75, -.9), hock=(0, -1, .20), foot=(0, -.6, 1))
def flow0(W, K, ID):
    B = np.zeros_like(W)
    for nm, i in ID.items(): B += K[:, i:i + 1] * A(FL[nm.rstrip('LR') if nm[-1] in 'LR' else nm], 'f8')
    return B
# ---- how it moves (tools/guard/moves.py): seconds, metres, degrees
def clips(rig, fx, z):      # z: what is different: how low its back goes, how fast it runs, how far its head goes down
    from moves import key, turn, tail, fox, Rx, FPS
    H = rig.H; I = np.eye(3); fr = lambda T, f: [f(i / FPS) for i in range(int(round(T * FPS)) + 1)]; w = z['w']; hd, dn = z['head'], z['down']
    def low(k, u):      # the head goes down while it runs
        k['neckR'] = turn(dn * u) @ k['neckR']; k['headR'] = turn((dn + hd) * u) @ k['headR']; return k
    r, v, T = fox(rig, fx, 'Run', z['step'], spine=z['spine']); yield 'run', dict(loop=1, v=z['v'], T=round(T, 3)), [low(k, 1.) for k in r]
    r, v, T = fox(rig, fx, 'Walk', 1.0, spine=.9); yield 'walk', dict(loop=1, v=2.6, T=round(T, 3)), [low(k, .5) for k in r]
    N = 72
    def ready(i):      # it stands low on its forelegs, the head swings, one hoof scrapes the ground
        a = i / N * 2 * np.pi; br, sw = np.sin(a * 2), np.sin(a); u = max(0, np.sin(a * 2 - .6)); sc = A((0, .05 * u * w, (.10 * np.cos(a * 2 - .6) - .02) * w)) * (sw > 0)
        return dict(hips=H['hips'] + (.02 * sw, -.05 * w + .008 * br, -.02), hipsR=turn(5, 0, 1.5 * sw), spineR=turn(6, 1.5 * sw), chestR=turn(5, 2 * sw), neckR=turn(dn * .8 + 2 * br, 5 * sw), headR=turn((dn + hd) * .8, 6 * sw, 3 * sw), jaw=2, tail=tail(8, 0, 4, 16, i / N, 2), toeL=(H['toeL'] + (-.03, 0, .08), Rx(-4), I), toeR=(H['toeR'] + (.03, 0, -.03) + sc, Rx(5 + 22 * u * (sw > 0)), Rx(30 * u * (sw > 0))), footL=(H['footL'] + (-.03, 0, -.12), Rx(6), I), footR=(H['footR'] + (.03, 0, .04), Rx(-3), I))
    yield 'ready', dict(loop=1, T=N / FPS), [ready(i) for i in range(N)]
    def toss(t):      # it ducks under the ball and throws it back with its horns; both forelegs leave the ground
        T, C = 1.05, .30; d = key(t, (0, 0), (.16, 1), (C, .1), (.40, -.6), (.75, -.15), (T, 0)); up = key(t, (0, 0), (.18, 0), (C, .75), (.42, 1), (.66, .1), (.74, 0), (T, 0)); pi = 5 + 9 * max(d, 0) - 27 * up; fz = key(t, (0, 0), (.16, -.10), (C, .16), (.45, .20), (T, .06)) * w; n = dn * .8 + z['duck'] * max(d, 0) + z['lift'] * min(d, 0) - 20 * up
        A_ = lambda n, s, dz: (H[n] + (s * .03, 0, dz) + A((0, .42 * w, .16 * w)) * up, Rx(-46 * up), Rx(38 * up))
        return dict(hips=H['hips'] + (0, (-.05 - .05 * max(d, 0) + .03 * up) * w, fz), hipsR=turn(pi), spineR=turn(pi - 1), chestR=turn(pi - 4 * up), neckR=turn(n), headR=turn(n + hd * .8 + z['nod'] * max(d, 0) - 24 * up, 0, 7 * np.sin(t * 9) * up), jaw=2 + 10 * up, tail=tail(8 + 40 * up, 0, 6, 12, t, 1.6), toeL=A_('toeL', -1, .08), toeR=A_('toeR', 1, -.03), footL=(H['footL'] + (-.03, 0, -.12), Rx(6 - 8 * up), I), footR=(H['footR'] + (.03, 0, .06), Rx(-3 - 5 * up), I))
    yield 'toss', dict(T=1.05, c=.30), fr(1.05, toss)
