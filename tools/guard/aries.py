# The ram that carries its player forward (tools/guard/hoof.py): python3 tools/guard/aries.py - <out.npz> [cells per metre]
import sys, math, numpy as np
from hoof import *
import hoof
W_ = 1.04
BONES = bones([('hips', 'root', (0, 1.00, -.52)), ('spine', 'hips', (0, 1.03, -.16)), ('chest', 'spine', (0, 1.02, .20)), ('neck', 'chest', (0, 1.12, .46)), ('head', 'neck', (0, 1.40, .74)), ('jaw', 'head', (0, 1.27, .84))],
  [('arm', 'chest', (.16, .88, .42)), ('fore', 'arm', (.18, .66, .26)), ('hand', 'fore', (.17, .38, .34)), ('toe', 'hand', (.17, .10, .32))], [('thigh', 'hips', (.13, .94, -.54)), ('shin', 'thigh', (.18, .68, -.36)), ('hock', 'shin', (.16, .42, -.66)), ('foot', 'hock', (.16, .10, -.60))], [('tail1', 'hips', (0, 1.00, -.80)), ('tail2', 'tail1', (0, .84, -.92))])
def body(n):
    C = Clay((-.52, -.03, -1.12), (.52, 1.66, .98), n); trunk(C, [(.28, .92, .265, .36, .31), (-.04, .95, .235, .285, .36), (-.34, .99, .195, .215, .34), (-.58, .97, .195, .225, .24)], ([(0, 1.25, .42), (0, 1.25, .14), (0, 1.19, -.30), (0, 1.17, -.62), (0, 1.02, -.78)], [.07, .08, .06, .06, .04])); C.ball((0, .76, .46), (.15, .20, .18), .08)
    for s in (-1, 1): C.tube([(s * .235, .86, .06), (s * .225, .84, -.16), (s * .185, .92, -.38)], [.02, .03, .02], .05); C.ball((s * .15, 1.10, -.50), (.075, .10, .19), .06, R=rot(14))      # ribs, loin
    C.rod((0, 1.06, .36), (0, 1.40, .68), .265, .185, .10); C.ball((0, 1.10, .60), (.19, .28, .15), .08); C.tube([(0, 1.03, -.76), (0, .95, -.86), (0, .80, -.89)], [.05, .050, .022], .05); legs(C, BONES, W_)
    wool = lambda p: p[1] > .62 + .3 * max(0, .30 - p[2]) and .02 - .9 * max(0, p[1] - 1.05) < p[2] < .82 and not (p[1] < .86 and abs(p[0]) > .15) and not (p[1] > 1.40 and p[2] > .68); return curls(C, 420, wool, .046, .014)      # a heavy ruff on neck, chest and withers; behind it the coat is short
def face(n):      # broad bone between the horns, long nose, the horns rolled up beside it. Space of its own: crown at .72, muzzle at .30
    C = Clay((-.62, .16, -.42), (.62, 1.02, .50), n); b, w = C.ball, C.rod
    b((0, .66, .00), (.142, .138, .160), .05); w((0, .645, .11), (0, .365, .215), .104, .060, .05); b((0, .53, .178), (.052, .165, .060), .04, R=rot(18)); b((0, .335, .225), (.066, .052, .056), .025); b((0, .284, .185), (.044, .036, .052), .025); w((0, .52, .04), (0, .315, .155), .080, .040, .05); w((0, .56, -.02), (0, .52, -.20), .15, .16, .06)
    for s in (-1, 1):
        b((s * .082, .525, .085), (.050, .105, .088), .05); w((s * .030, .672, .188), (s * .156, .598, .112), .040, .032, .02); b((s * .112, .562, .160), (.044, .030, .044), .012, True); b((s * .094, .560, .134), .028, .003); w((s * .072, .530, .178), (s * .146, .538, .110), .016, .011, .012); C.tube([(s * .040, .500, .218), (s * .052, .430, .222), (s * .040, .370, .240)], [.010, .014, .008], .02)
        b((s * .034, .340, .272), (.013, .0055, .018), .006, True, R=rot(0, 0, s * 48)); w((s * .010, .306, .262), (s * .060, .320, .200), .0055, .005, .010, True); b((s * .225, .480, .030), (.100, .042, .022), .025, R=rot(0, s * 22, s * -30)); b((s * .235, .480, .056), (.070, .024, .016), .018, True, R=rot(0, s * 22, s * -30))
        ph = math.radians(34); f = lambda t: math.radians(150 - 470 * t); r = lambda t: .250 - .185 * t ** .92
        P = [(s * (.300 + .075 * t + r(t) * math.cos(f(t)) * math.cos(ph)), .605 - .035 * t + r(t) * math.sin(f(t)), -.060 + .275 * t - r(t) * math.cos(f(t)) * math.sin(ph)) for t in np.linspace(0, 1, 21)]
        C.tube(P, lambda t: (.100 * (1 - t) ** .62 + .006) * (1 + .20 * abs(math.sin(t * 52)) ** .6 - .13), .012, 14)
    w((0, .296, .280), (0, .325, .284), .004, .004, .008, True); curls(C, 60, lambda p: p[1] > .70 and abs(p[0]) < .095 and -.12 < p[2] < .16, .032); return C
SKIN = dict(body=skin(W_), face=dict(head=.3, neck=.05)); ENDS = ends(W_, dict(tail2=(0, -.12, -.05))); SOFT = dict(body=22, face=4); SHARE = dict(body=.62, face=.38)
T_ = lambda v: (np.asarray(v) - (0, .60, -.02)) @ rot(-12).T.astype('f8') * 1.16 + (0, 1.47, .80)
E_ = T_([[-.105, .567, .165], [.105, .567, .165]]); INFO = dict(eyes=[*E_[0][:2].round(4).tolist(), *E_[1][:2].round(4).tolist(), .024, .013], eyeZ=float(round(E_[0][2] - .035, 3)), body=.34, solid=[[0, *T_([[0, .50, .12]])[0][1:].round(3).tolist(), .15, .24, .20, 1, 0], [.40, *T_([[0, .60, .0]])[0][1:].round(3).tolist(), .22, .32, .30, .9, 1]])
HAIR = dict(body=dict(share=.80, long=(.05, .15), gap=.0125, lift=.022, wisp=(.10, .12), curl=1.), face=dict(share=.20, long=(.08, .26), gap=.0115, lift=.010, wisp=(.08, .12), curl=1.))
def flow(p, W, N, K, ID): B = flow0(W, K, ID); return B
def thick(p, W, K, ID): return np.where((W[:, 2] > .96) & (np.abs(W[:, 0]) < .15), .05, .6) if p == 'face' else .7 + .5 * (W[:, 1] > .62)
def length(p, x, ID): return .7 if x[1] < .5 else 1
def clips(rig, fx): return hoof.clips(rig, fx, dict(w=W_, head=22, down=26, duck=22, lift=30, nod=20, step=1.18, spine=1.0, v=6.4))
if __name__ == '__main__':
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 90; out = {}
    for k, f, m in (('body', body, n), ('face', face, int(n * 1.7))): v, t = f(m).mesh(); v = T_(v) if k == 'face' else v; out[k + 'V'], out[k + 'I'] = v.astype('f4'), t.astype('i4'); print(k, len(v))
    out['V'] = np.vstack([out['bodyV'], out['faceV']]); out['I'] = np.vstack([out['bodyI'], out['faceI'] + len(out['bodyV'])]); np.savez_compressed(sys.argv[2], **out)
