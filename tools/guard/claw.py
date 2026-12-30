# The claw of Cancer that catches the ball (v129): the pincer of a big shore crab with its wrist and arm, sculpted (own work). The game draws it twice, once mirrored.
#   python3 tools/guard/claw.py <out.npz> [cells per metre]      then alive.py claw <out.npz> models/b-claw.bin
# Metres; it reaches along +z, the finger that moves is the upper one; its wrist is at 0.
import numpy as np, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_a = sys.argv; sys.argv = ['x', '-', '-']
from sculpt import Clay as Clay0, curve, rot
class Clay(Clay0):
    def box(s, lo, hi): return super().box(np.asarray(lo) - .10, np.asarray(hi) + .10)
    def mesh(s): v, f = super().mesh(); return v, f[:, ::-1]
sys.argv = _a; rs = np.random.default_rng(4)
BONES = [('root', '', (0, 0, 0)), ('palm', 'root', (0, 0, 0)), ('fing', 'palm', (0, .155, .56)), ('wrist', 'palm', (0, 0, -.02)), ('arm', 'wrist', (0, .02, -.26))]
LOW = [(0, -.10, .46), (0, -.165, .66), (0, -.165, .86), (0, -.115, 1.03), (0, -.030, 1.165)]; UP = [(0, .145, .52), (0, .250, .68), (0, .245, .88), (0, .165, 1.05), (0, .035, 1.175)]
def bumps(C, n, inside, r):      # the small knobs of its shell
    g = np.argwhere(np.abs(C.D) < C.h * .7); rs.shuffle(g); got = []
    for q in g:
        p = np.array([C.ax[i][q[i]] for i in range(3)])
        if not inside(p) or any(((p - o) ** 2).sum() < (r * 3.4) ** 2 for o in got): continue
        got.append(p); k = rs.uniform(.6, 1.15); C.ball(p, r * k, r * .9)
        if len(got) >= n: break
def teeth(C, P, side, r0, n):      # the row of blunt teeth on the inside of a finger
    Q = curve(P, 12)[0]
    for i in range(n): t = .16 + .74 * i / (n - 1); q = Q[int(t * (len(Q) - 1))]; r = r0 * (1.25 - .75 * t) * (1.25 if i in (1, 4) else .9); C.ball((q[0], q[1] + side * (.104 * (1 - .80 * t)), q[2]), (r * .85, r * 1.1, r), .010)
def body(n):
    C = Clay((-.34, -.42, -1.02), (.34, .46, 1.26), n); b, w, t = C.ball, C.rod, C.tube
    b((0, .010, .32), (.140, .228, .330), .05); b((0, -.045, .44), (.128, .180, .240), .05); b((0, .070, .46), (.120, .150, .170), .05); w((0, 0, .04), (0, .01, .18), .080, .130, .05)      # the hand
    t([(0, .170, .10), (0, .245, .26), (0, .255, .40), (0, .215, .54)], [.006, .022, .024, .008], .04); t([(0, -.150, .10), (0, -.215, .24), (0, -.232, .44), (0, -.225, .70), (0, -.165, .95)], [.006, .016, .018, .014, .004], .04)      # its two edges
    for q in (-1, 1): t([(q * .100, .080, .16), (q * .142, .070, .34), (q * .118, .060, .52)], [.010, .016, .010], .03); t([(q * .098, -.070, .18), (q * .130, -.085, .38), (q * .095, -.120, .62), (q * .050, -.150, .84)], [.010, .014, .012, .006], .03); b((q * .100, .130, .565), (.040, .050, .046), .02)
    t(LOW, [.120, .100, .076, .050, .010], .04, 10); teeth(C, LOW, 1, .030, 8)
    for i in range(6): a = i / 5; w((0, .215 - .06 * abs(a - .45), .15 + .38 * a), (0, .315 - .09 * abs(a - .45), .19 + .40 * a), .026, .005, .014)      # thorns on its back
    # wrist and arm: they fade away into the dark behind
    b((0, .010, -.10), (.112, .128, .130), .03); b((0, .100, -.10), (.040, .050, .050), .02); w((0, .100, -.10), (0, .175, -.05), .026, .004, .015); w((0, .010, -.20), (0, .03, -.30), .070, .078, .03); t([(0, .02, -.28), (0, .055, -.52), (0, .030, -.80), (0, -.02, -.94)], [.088, .122, .098, .040], .03); t([(0, .125, -.30), (0, .175, -.52), (0, .125, -.80)], [.012, .018, .010], .02)
    for i in range(4): b((0, .180 - .05 * abs(i - 1.2) * .5, -.36 - .13 * i), (.014, .028, .020), .010)
    C.rod((-.2, 0, -.018), (.2, 0, -.018), .012, .012, .016, True); C.rod((-.2, .02, -.245), (.2, .02, -.245), .012, .012, .016, True)
    bumps(C, 170, lambda p: -.02 < p[2] < .78 and abs(p[0]) > .03, .0125); bumps(C, 60, lambda p: p[2] < -.03, .012); return C
def fing(n):      # the finger that opens
    C = Clay((-.24, -.14, .36), (.24, .46, 1.28), n); b, t = C.ball, C.tube
    b((0, .160, .555), (.084, .098, .098), .03); t(UP, [.096, .092, .072, .048, .009], .04, 10); teeth(C, UP, -1, .028, 8); t([(0, .255, .56), (0, .345, .70), (0, .318, .88), (0, .205, 1.06)], [.012, .018, .014, .005], .025)
    for q in (-1, 1): t([(q * .070, .200, .60), (q * .070, .262, .74), (q * .050, .235, .92), (q * .018, .130, 1.10)], [.008, .012, .009, .004], .02)
    bumps(C, 46, lambda p: p[2] < .84 and p[1] > .15, .0115); return C
SKIN = dict(body=dict(palm=.3, wrist=.13, arm=.13), fing=dict(fing=.3)); SOFT = dict(body=3, fing=0); SHARE = dict(body=.70, fing=.30)
ENDS = {'root': ['none'], 'palm': ['fing'], '+': dict(palm=(0, 0, 1.1), fing=(0, .05, 1.16), wrist=(0, .02, -.24), arm=(0, 0, -.94))}
INFO = dict(body=.42, solid=[[0, .03, .90, .30, .36, .46, 1, 0], [0, .0, .30, .20, .28, .30, .55, 0]])
HAIR = dict(body=dict(share=.70, long=(.08, .26), gap=.0125, lift=.012, wisp=(.16, .20), curl=.5, blow=(0, .02, -.10)), fing=dict(share=.30, long=(.07, .22), gap=.0125, lift=.010, wisp=(.14, .16), curl=.6, blow=(0, .04, -.10)))
def flow(p, W, N, K, ID): B = np.zeros_like(W); B[:] = (0, 0, -1); B[:, 1] += .3 * np.sign(W[:, 1]) * (W[:, 2] < .2); return B
def thick(p, W, K, ID): return np.where(W[:, 2] > .84, .15, .7) + .6 * (W[:, 2] < -.2)
def length(p, x, ID): return 1
if __name__ == '__main__':
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 130; out = {}
    for k, f in (('body', body), ('fing', fing)): v, t = f(n).mesh(); out[k + 'V'], out[k + 'I'] = v.astype('f4'), t.astype('i4'); print(k, len(v))
    a, b = (out[k + 'V'] for k in ('body', 'fing')); out['V'] = np.vstack([a, b]); out['I'] = np.vstack([out['bodyI'], out['fingI'] + len(a)]); np.savez_compressed(sys.argv[1], **out)
