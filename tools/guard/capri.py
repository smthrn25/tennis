# The sea-goat that leaps out of the ground and throws the ball up with its horns (v130), sculpted (own work): the fore part of an ibex, the tail of a fish.
#   python3 tools/guard/capri.py <out.npz> [cells per metre]      then alive.py capri <out.npz> models/b-goat.bin. It has no clips: js/guards.js bends it.
# Metres; x right, y up, z where it goes; the middle of its body at 0.
import numpy as np, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hoof import Clay, rot, curve, legs, skin
from sculpt import petal
A = np.array; W_ = .95
BONES = [('root', '', (0, 0, 0)), ('mid', 'root', (0, 0, 0)), ('chest', 'mid', (0, .04, .22)), ('neck', 'chest', (0, .18, .46)), ('head', 'neck', (0, .52, .74)), ('jaw', 'head', (0, .42, .84)),
  ('b1', 'mid', (0, -.01, -.18)), ('b2', 'b1', (0, -.02, -.44)), ('b3', 'b2', (0, -.02, -.70)), ('b4', 'b3', (0, 0, -.96)), ('b5', 'b4', (0, .02, -1.20)), ('fluke', 'b5', (0, .03, -1.38)), ('dor', 'b1', (0, .22, -.24)), ('finL', 'b2', (-.12, -.12, -.50)), ('finR', 'b2', (.12, -.12, -.50))] + [(n + d, p + d if p != 'chest' else p, (q * x, y, z)) for d, q in (('L', -1), ('R', 1)) for n, p, x, y, z in (('arm', 'chest', .15, -.10, .42), ('fore', 'arm', .17, -.32, .28), ('hand', 'fore', .16, -.58, .38), ('toe', 'hand', .16, -.86, .36))]
Z = A([.10, -.18, -.44, -.70, -.96, -1.20, -1.40]); YM = A([.0, -.01, -.02, -.02, .0, .02, .03]); HH = A([.29, .275, .245, .200, .145, .090, .052]); HW = A([.235, .235, .215, .170, .115, .066, .036])
def body(n):
    C = Clay((-.44, -.98, -1.52), (.44, .92, .98), n); b, r, t = C.ball, C.rod, C.tube
    I, P = C.box(C.lo, C.hi); x, y, z = P; m, H, W = (np.interp(z, Z[::-1], q[::-1]) for q in (YM, HH, HW)); q = ((x / W) ** 2 + ((y - m) / H) ** 2) ** .5; end = np.maximum(np.maximum(z - .10, -1.40 - z), 0); d = np.where(q > 1e-4, (q - 1) * np.minimum(W, H), -W); d = np.where(end > 0, (np.maximum(d, 0) ** 2 + end ** 2) ** .5, d)
    s = (-.16 - z); a = np.arctan2((y - m) / H, x / W); row = np.floor(s / .070); g = (a / .32 + .5 * (row % 2)) % 1 - .5; h = (s / .070) % 1 - np.sqrt(np.maximum(0, 1 - 4 * g * g)) * .62; d = d + np.where((s > 0) & (s < 1.2), .016 * np.clip((h % 1) - .5, -.5, .5) * np.clip(s * 10, 0, 1), 0); C.put(I, (d * .8).astype('f4'), .0)      # rows of scales where the fur ends
    b((0, -.02, .24), (.225, .31, .27), .10); b((0, -.16, .44), (.13, .18, .16), .07); t([(0, .27, .44), (0, .28, .14), (0, .26, -.16), (0, .20, -.44)], [.07, .06, .045, .02], .07); r((0, .08, .34), (0, .50, .70), .215, .125, .10); b((0, .14, .54), (.12, .22, .11), .07)
    legs2(C); rs = np.random.default_rng(6)
    for i in range(34):      # the long hair of its chest and throat, in locks
        u = rs.uniform(0, 1); p = A((rs.uniform(-.11, .11), .42 - .62 * u, .70 - .14 * u + rs.uniform(-.03, .03))); L = rs.uniform(.12, .20); C.tube([p, p + (rs.uniform(-.02, .02), -L * .5, .035), p + (rs.uniform(-.03, .03), -L, .015)], [.018, .022, .003], .012, 5)
    for i in range(22): s_ = rs.choice((-1, 1)); p = A((s_ * rs.uniform(.15, .20), rs.uniform(-.20, .16), rs.uniform(-.06, .10))); C.tube([p, p + (s_ * .02, -.04, -.07), p + (s_ * .005, -.07, -.15)], [.016, .020, .003], .012, 5)      # and where it runs out into the scales
    return C
def legs2(C):
    B = [('armL', 'chest', BONES[[q[0] for q in BONES].index('armL')][2])] + [q for q in BONES if q[0][:4] in ('fore', 'hand') or q[0][:3] in ('arm', 'toe')]; import hoof as h_; b, r, t = C.ball, C.rod, C.tube; H = {n: A(p, 'f8') for n, _, p in B}; w = W_
    for s, d in ((-1, 'L'), (1, 'R')):
        a, e, k, f = (H[n + d] for n in ('arm', 'fore', 'hand', 'toe')); M = lambda p, q, u: p + (q - p) * u; o = A((s, 0, 0))
        r(a + (-.05 * s, .30, -.10), a, .08, .11, .08); b(a + (s * .035, .10, -.07), (.070, .22, .14), .06, R=rot(-20)); r(a, e, .105, .085, .06); b(M(a, e, .55) + o * .02 + (0, 0, -.045), (.062, .14, .09), .04, R=rot(30)); r(e, k, .072, .040, .04); b(M(e, k, .30) + (0, 0, .012), (.064, .125, .074), .04)
        b(k, (.045, .058, .046), .02); r(k, f, .032, .030, .02); h_.hoof(C, f, w, s)
def face(n):      # a long ibex face, its beard, two horns like scimitars with thick rings. Space of its own, as in aries.py
    C = Clay((-.40, -.02, -1.02), (.40, 1.22, .42), n); b, w = C.ball, C.rod
    b((0, .665, .00), (.122, .128, .150), .05); w((0, .645, .10), (0, .345, .225), .090, .050, .05); b((0, .53, .170), (.044, .165, .054), .04, R=rot(20)); b((0, .325, .235), (.055, .045, .050), .025); b((0, .276, .195), (.036, .032, .048), .025); w((0, .52, .04), (0, .305, .170), .070, .034, .05); w((0, .58, -.02), (0, .50, -.20), .13, .13, .06)
    rs = np.random.default_rng(3)
    for i in range(16): p = A((rs.uniform(-.030, .030), .262 + rs.uniform(-.01, .02), .175 + rs.uniform(-.03, .03))); C.tube([p, p + (rs.uniform(-.01, .01), -.10, -.015), p + (rs.uniform(-.008, .008), -.21 - rs.uniform(0, .06), .015)], [.016, .017, .003], .010, 5)
    for s in (-1, 1):
        b((s * .072, .545, .080), (.044, .095, .080), .05); w((s * .026, .672, .175), (s * .136, .606, .100), .034, .026, .02); b((s * .100, .572, .142), (.038, .030, .038), .012, True); b((s * .087, .570, .124), .029, .003); w((s * .064, .536, .164), (s * .128, .544, .100), .013, .009, .012); C.tube([(s * .034, .500, .210), (s * .044, .420, .222), (s * .034, .355, .240)], [.010, .013, .008], .02)
        b((s * .028, .330, .276), (.011, .005, .015), .006, True, R=rot(0, 0, s * 48)); w((s * .010, .296, .268), (s * .050, .312, .205), .005, .0045, .009, True); b((s * .205, .560, -.030), (.105, .034, .022), .022, R=rot(0, s * 34, s * -12)); b((s * .214, .562, -.008), (.074, .020, .015), .016, True, R=rot(0, s * 34, s * -12))
        H = [(s * .056, .745, .060), (s * .085, .90, .070), (s * .130, 1.03, -.02), (s * .175, 1.10, -.20), (s * .215, 1.08, -.42), (s * .245, .98, -.62), (s * .260, .82, -.78)]; C.tube(H, lambda t: (.060 * (1 - t) ** .62 + .005) * (1 + .24 * abs(math.sin(t * 40)) ** .6 - .14), .012, 14)
    w((0, .286, .285), (0, .315, .290), .004, .004, .008, True); return C
def veil(C, at, grow, flat, L, w, bend, th=.0095, rib=.55, n=15):
    v = A(grow, 'f8') / np.linalg.norm(grow); u = A(flat, 'f8') - (A(flat, 'f8') @ v) * v; u /= np.linalg.norm(u); C.slab(at, np.stack([u, v, np.cross(u, v)], 1).astype('f4'), petal(L, w, bend, .05, 16), th, .014, rib, n)
def fins(n):
    C = Clay((-.72, -.62, -2.36), (.72, .78, .10), n)
    for g, L, w, b in (((0, .62, -1), .92, .150, .16), ((0, -.62, -1), .84, .140, -.16), ((.05, .10, -1), .60, .090, .03)): veil(C, (0, .03, -1.34), g, (0, 1, 0), L, w, b)
    for i, (z, L, a) in enumerate(((-.12, .30, .4), (-.22, .38, .7), (-.34, .38, 1.0), (-.46, .32, 1.4))): veil(C, (0, .235 - .02 * i, z), (0, 1, -a), (0, 0, 1), L, .095, -.09, .009)
    for q in (-1, 1): veil(C, (q * .12, -.13, -.46), (q * .75, -.45, -.85), (0, .3, -1), .56, .125, .14 * q, .009); veil(C, (q * .11, -.14, -.50), (q * .55, -.60, -1), (0, .3, -1), .42, .095, .10 * q, .009)
    return C
T_ = lambda v: (np.asarray(v) - (0, .60, -.02)) @ rot(-14).T.astype('f8') * 1.02 + (0, .58, .78)
E_ = T_([[-.094, .572, .150], [.094, .572, .150]]); INFO = dict(eyes=[*E_[0][:2].round(4).tolist(), *E_[1][:2].round(4).tolist(), .022, .012], eyeZ=float(round(E_[0][2] - .035, 3)), body=.34, solid=[[0, *T_([[0, .50, .12]])[0][1:].round(3).tolist(), .14, .23, .20, 1, 0], [.15, *T_([[0, 1.0, -.25]])[0][1:].round(3).tolist(), .16, .30, .62, .9, 1]])
SKIN = dict(body=dict(skin(W_), mid=.28, b1=.26, b2=.24, b3=.20, b4=.15, b5=.10, fluke=.06), face=dict(head=.3, neck=.05), fins=dict(b5=.10, b4=.08, fluke=.25, dor=.20, fin=.16, b1=.06, b2=.06)); SOFT = dict(body=18, face=4, fins=20); SHARE = dict(body=.48, face=.28, fins=.24)
ENDS = {'root': ['none'], 'mid': ['chest'], 'chest': ['neck'], 'b1': ['b2'], 'b2': ['b3'], 'head': ['none'], '+': dict(toeL=(0, -.05, .09), toeR=(0, -.05, .09), head=(0, -.10, .26), fluke=(0, 0, -.6), dor=(0, .20, -.22), finL=(-.26, -.16, -.30), finR=(.26, -.16, -.30))}
HAIR = dict(body=dict(share=.52, long=(.07, .22), gap=.0125, lift=.012, wisp=(.10, .14), curl=.45), face=dict(share=.20, long=(.08, .26), gap=.0115, lift=.010, wisp=(.08, .12), curl=1.), fins=dict(share=.28, long=(.20, .55), gap=.0120, lift=.03, wisp=(.45, .36), curl=0., blow=(0, .0, -.12)))
FL = dict(arm=(0, -1, -.4), fore=(0, -1, .2), hand=(0, -1, .1), toe=(0, -.6, 1), neck=(0, -.7, -1), chest=(0, -.5, -1))
def flow(p, W, N, K, ID):
    B = np.zeros_like(W); B[:] = (0, 0, -1)
    if p == 'fins': a = W - (0, .03, -1.30); t = np.clip((-1.32 - W[:, 2]) * 8, 0, 1)[:, None]; B = B * (1 - t) + t * a / (np.linalg.norm(a, axis=1)[:, None] + 1e-6); B[:, 1] += .9 * np.clip((W[:, 1] - .20) * 14, 0, 1) * (W[:, 2] > -1.2); q = np.clip((np.abs(W[:, 0]) - .13) * 12, 0, 1) * (W[:, 2] > -1.2); B[:, 0] += .8 * q * np.sign(W[:, 0]); B[:, 1] -= .5 * q
    if p == 'body':
        for nm, i in ID.items():
            f = FL.get(nm.rstrip('LR') if nm[-1] in 'LR' else nm)
            if f: B += K[:, i:i + 1] * (A(f, 'f8') - (0, 0, -1)) * 1.
    return B
def thick(p, W, K, ID): return np.where((W[:, 2] > .94) & (np.abs(W[:, 0]) < .12) & (W[:, 1] > .34), .05, .6) if p == 'face' else .8
def length(p, x, ID): return .7 if p == 'body' and x[1] < -.35 else 1
if __name__ == '__main__':
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 90; out = {}; k = 0; I = []
    for q, f, m in (('body', body, n), ('face', face, int(n * 1.5)), ('fins', fins, int(n * 1.1))): v, t = f(m).mesh(); v = T_(v) if q == 'face' else v; out[q + 'V'], out[q + 'I'] = v.astype('f4'), t.astype('i4'); I.append(t + k); k += len(v); print(q, len(v))
    out['V'] = np.vstack([out[q + 'V'] for q in ('body', 'face', 'fins')]); out['I'] = np.vstack(I); np.savez_compressed(sys.argv[1], **out)
