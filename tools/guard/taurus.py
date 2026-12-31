# The bull that throws back whatever comes (tools/guard/hoof.py): python3 tools/guard/taurus.py <face bull.npz> <out.npz> [cells per metre]
import sys, numpy as np
from hoof import *
import hoof
W_ = 1.18
BONES = bones([('hips', 'root', (0, 1.22, -.74)), ('spine', 'hips', (0, 1.24, -.28)), ('chest', 'spine', (0, 1.22, .20)), ('neck', 'chest', (0, 1.36, .56)), ('head', 'neck', (0, 1.42, .98)), ('jaw', 'head', (0, 1.28, 1.08))],
  [('arm', 'chest', (.21, 1.02, .54)), ('fore', 'arm', (.24, .78, .34)), ('hand', 'fore', (.22, .43, .44)), ('toe', 'hand', (.22, .125, .42))], [('thigh', 'hips', (.17, 1.14, -.76)), ('shin', 'thigh', (.24, .82, -.54)), ('hock', 'shin', (.21, .50, -.92)), ('foot', 'hock', (.21, .125, -.84))], [('tail1', 'hips', (0, 1.28, -1.10)), ('tail2', 'tail1', (0, 1.02, -1.22)), ('tail3', 'tail2', (0, .74, -1.22)), ('tail4', 'tail3', (0, .50, -1.22))])
def body(n):
    C = Clay((-.62, -.03, -1.42), (.62, 1.86, 1.28), n); b, t = C.ball, C.tube
    trunk(C, [(.36, 1.06, .315, .43, .36), (.0, 1.05, .320, .37, .44), (-.38, 1.08, .295, .325, .42), (-.74, 1.13, .270, .285, .32)], ([(0, 1.50, .62), (0, 1.60, .40), (0, 1.50, .06), (0, 1.40, -.40), (0, 1.42, -.80), (0, 1.32, -1.04)], [.09, .13, .10, .08, .08, .05]))
    b((0, 1.44, .42), (.20, .24, .34), .10); b((0, .84, .56), (.17, .24, .20), .09); C.rod((0, 1.24, .48), (0, 1.40, .98), .285, .205, .12); b((0, 1.16, .80), (.10, .24, .20), .08); t([(0, .98, .96), (0, .88, .84), (0, .74, .68), (0, .66, .50)], [.03, .045, .05, .03], .07)      # hump, brisket, the folds under its neck
    for s in (-1, 1): t([(s * .19, 1.42, .66), (s * .23, 1.30, .74), (s * .21, 1.12, .80)], [.03, .045, .03], .06); b((s * .245, 1.36, .30), (.085, .22, .17), .06, R=rot(-20)); t([(s * .30, .98, .02), (s * .31, .92, -.24), (s * .26, .98, -.48)], [.03, .04, .03], .06)
    t([(0, 1.36, -1.02), (0, 1.32, -1.14), (0, 1.10, -1.24), (0, .74, -1.23), (0, .52, -1.23)], [.075, .055, .036, .030, .030], .05, 8); rs = np.random.default_rng(4)
    for i in range(15): a = rs.uniform(0, 6.28); q = A((np.cos(a), 0, np.sin(a))) * .06; t([(0, .56, -1.23), A((0, .42, -1.23)) + q, A((0, .24 - rs.uniform(0, .06), -1.24)) + q * .6], [.026, .036, .005], .012, 5)
    legs(C, BONES, W_); return C
T_ = lambda v: (np.asarray(v) - (0, .60, -.02)) @ rot(20).T.astype('f8') * 1.12 + (0, 1.42, 1.00)
SKIN = dict(body=skin(W_), face=dict(head=.3, neck=.12)); ENDS = ends(W_, dict(tail4=(0, -.24, 0))); SOFT = dict(body=22, face=6); SHARE = dict(body=.62, face=.38)
E_ = T_([[-.112, .690, .118], [.112, .690, .118]]); INFO = dict(eyes=[*E_[0][:2].round(4).tolist(), *E_[1][:2].round(4).tolist(), .024, .012], eyeZ=float(round(E_[0][2] - .035, 3)), body=.34, solid=[[0, *T_([[0, .62, .14]])[0][1:].round(3).tolist(), .20, .26, .30, 1, 0], [.27, *T_([[0, .86, .06]])[0][1:].round(3).tolist(), .20, .26, .20, .9, 1]])
HAIR = dict(body=dict(share=.74, long=(.08, .24), gap=.0135, lift=.010, wisp=(.02, .10), curl=.45), face=dict(share=.26, long=(.08, .24), gap=.0115, lift=.010, wisp=(.06, .12), curl=1.))
def flow(p, W, N, K, ID):
    B = flow0(W, K, ID)
    if p == 'body': B[:, 1] -= .4 * np.clip(np.abs(W[:, 0]) * 3, 0, 1) * (W[:, 1] > .8)
    return B
def thick(p, W, K, ID): return np.where(W[:, 2] > 1.16, .12, .7) if p == 'face' else .75 + .5 * (np.abs(W[:, 0]) > .12) + .7 * (W[:, 2] < -1.12)
def length(p, x, ID): return .7 if x[1] < .55 and x[2] > -1.1 else 1
def clips(rig, fx): return hoof.clips(rig, fx, dict(w=W_, head=-8, down=20, duck=26, lift=34, nod=16, step=1.05, spine=.8, v=5.6))
if __name__ == '__main__':
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 84; out = {}; v, t = body(n).mesh(); out['bodyV'], out['bodyI'] = v.astype('f4'), t.astype('i4'); q = np.load(sys.argv[1]); V, I = q['V'].astype('f8'), q['I']; h = np.clip((np.abs(V[:, 0]) - .15) * 6, 0, 1) * np.clip((V[:, 1] - .72) * 12, 0, 1); V[:, 0] *= 1 + .38 * h; V[:, 1] += h * (V[:, 1] - .72) * .30; V[:, 2] += h * .10 * np.clip((V[:, 1] - .80) * 5, 0, 1);      # (longer horns, pointing forward)
    k = V[:, 1] > .36; I = I[k[I].all(1)]; m = np.cumsum(np.bincount(I.ravel(), minlength=len(V)) > 0) - 1; u = np.bincount(I.ravel(), minlength=len(V)) > 0; out['faceV'], out['faceI'] = T_(V[u]).astype('f4'), m[I].astype('i4')
    out['V'] = np.vstack([out['bodyV'], out['faceV']]); out['I'] = np.vstack([out['bodyI'], out['faceI'] + len(v)]); print(len(v), len(out['faceV'])); np.savez_compressed(sys.argv[2], **out)
