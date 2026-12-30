# The fish of Pisces that carry their player (v129): one long carp with veils for fins, sculpted (own work); it swims by the bones along its back (js/power.js bends them).
#   python3 tools/guard/fish.py <out.npz> [cells per metre]      then alive.py fish <out.npz> models/b-fish.bin
# Metres; x right, y up, z where it swims; the middle of its body at 0.
import numpy as np, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_a = sys.argv; sys.argv = ['x', '-', '-']
from sculpt import Clay as Clay0, curve, rot, petal
class Clay(Clay0):
    def box(s, lo, hi): return super().box(np.asarray(lo) - .10, np.asarray(hi) + .10)
    def mesh(s): v, f = super().mesh(); return v, f[:, ::-1]
sys.argv = _a
Z0, LEN = .86, 1.62      # its mouth, how long the body is
BONES = [('root', '', (0, 0, 0)), ('mid', 'root', (0, 0, .10)), ('head', 'mid', (0, 0, .42)), ('jaw', 'head', (0, -.05, .66)), ('b1', 'mid', (0, 0, -.12)), ('b2', 'b1', (0, 0, -.36)), ('b3', 'b2', (0, 0, -.58)), ('t1', 'b3', (0, 0, -.78)), ('t2', 't1', (0, 0, -1.12)), ('t3', 't2', (0, 0, -1.50)),
  ('finL', 'mid', (-.15, -.10, .30)), ('tipL', 'finL', (-.36, -.20, .02)), ('finR', 'mid', (.15, -.10, .30)), ('tipR', 'finR', (.36, -.20, .02)), ('dor', 'b1', (0, .22, .06)), ('dot', 'dor', (0, .42, -.36))]
T_ = np.linspace(0, 1, 80); HALF = np.interp(T_, [0, .03, .08, .16, .26, .38, .52, .68, .82, .93, 1], [.018, .062, .108, .158, .200, .222, .208, .160, .108, .076, .066]); WIDE = np.interp(T_, [0, .06, .2, .45, .8, 1], [1.05, .98, .84, .72, .55, .36])
def body(n):
    C = Clay((-.46, -.52, -1.02), (.46, .52, 1.06), n); b, w, tb = C.ball, C.rod, C.tube; I, P = C.box(C.lo, C.hi); x, y, z = P; t = np.clip((Z0 - z) / LEN, 0, 1); H = np.interp(t, T_, HALF); W = H * np.interp(t, T_, WIDE); mid = .012 * np.sin(t * 3.1) - .03 * np.clip(.16 - t, 0, 1); yy = y - mid; end = np.maximum(np.maximum(z - Z0, Z0 - LEN - z), 0)
    r = ((x / W) ** 2 + (yy / H) ** 2) ** .5; d = np.where(r > 1e-4, (r - 1) * np.minimum(W, H) * 1.05, -W); d = np.where(end > 0, (np.maximum(d, 0) ** 2 + end ** 2) ** .5, d)
    s = t * LEN; a = np.arctan2(yy / H, x / W); row = np.floor(s / .062); g = (a / .30 + .5 * (row % 2)) % 1 - .5; h = (s / .062) % 1 - np.sqrt(np.maximum(0, 1 - 4 * g * g)) * .62      # rows of scales, each over the next
    d = d + np.where((s > .37) & (s < 1.52), .0125 * np.clip((h % 1) - .5, -.5, .5) * np.clip((s - .37) * 12, 0, 1), 0); C.put(I, (d * .8).astype('f4'), .0)
    for q in (-1, 1):
        # gill covers, cheeks, brow, eyes, lips, barbels
        b((q * .118, -.005, .56), (.042, .118, .100), .022); b((q * .086, -.030, .68), (.040, .066, .080), .022); C.tube([(q * .092, .125, .53), (q * .150, .045, .487), (q * .142, -.065, .497), (q * .070, -.130, .55)], [.007, .013, .013, .008], .008); w((q * .130, .10, .455), (q * .120, -.10, .46), .010, .008, .010, True)
        b((q * .088, .048, .705), .034, .008); b((q * .100, .049, .713), .026, .004); C.tube([(q * .062, .092, .755), (q * .105, .098, .705), (q * .116, .076, .650)], [.010, .015, .008], .014); C.tube([(q * .015, -.030, .868), (q * .045, -.052, .820), (q * .070, -.074, .752)], [.013, .013, .008], .010); w((q * .010, -.045, .872), (q * .078, -.078, .742), .0065, .005, .008, True); b((q * .030, .030, .826), (.009, .006, .010), .006, True)
        C.tube([(q * .040, -.045, .838), (q * .085, -.105, .850), (q * .115, -.190, .800), (q * .125, -.270, .710)], [.0105, .008, .006, .003], .010); C.tube([(q * .058, -.070, .790), (q * .100, -.140, .765), (q * .115, -.200, .700)], [.009, .007, .003], .010)
    C.tube([(0, .100, .70), (0, .165, .50), (0, .215, .30), (0, .228, .12)], [.010, .016, .016, .010], .03)      # its back
    return C
def veil(C, at, R, L, w, bend, th=.0095, rib=.55, n=15): C.slab(at, R, petal(L, w, bend, .05, 16), th, .014, rib, n)
def fins(n):      # thin, long, with rays: they stream behind it
    C = Clay((-.86, -.92, -2.30), (.86, .86, .50), n); X, Y = np.array((1, 0, 0.)), np.array((0, 1, 0.))
    F = lambda grow, flat: (lambda v, u: np.stack([u, v, np.cross(u, v)], 1).astype('f4'))(*(lambda v: (v, (lambda u: u / np.linalg.norm(u))(np.array(flat, 'f8') - (np.array(flat, 'f8') @ v) * v)))(np.array(grow, 'f8') / np.linalg.norm(grow)))      # grow: where it grows to, flat: a direction in it
    veil(C, (0, .0, -.70), F((0, .40, -1), (0, 1, 0)), 1.18, .150, .22); veil(C, (0, .0, -.70), F((0, -.40, -1), (0, 1, 0)), 1.12, .145, -.22); veil(C, (.004, .0, -.72), F((.05, .08, -1), (0, 1, 0)), .86, .120, .05); veil(C, (-.004, .0, -.72), F((-.05, -.14, -1), (0, 1, 0)), .80, .110, -.05)      # the tail
    for i, (z, L, a, w) in enumerate(((.20, .34, .30, .10), (.08, .42, .62, .11), (-.06, .46, .95, .11), (-.22, .42, 1.30, .10), (-.36, .34, 1.7, .08))): veil(C, (0, .185 - .035 * i * i * .16, z), F((0, 1, -a), (0, 0, 1)), L, w, -.10, .009)      # the back
    for q in (-1, 1):
        veil(C, (q * .125, -.105, .33), F((q * .80, -.36, -.78), (0, .30, -1)), .62, .145, .16 * q, .009); veil(C, (q * .12, -.115, .30), F((q * .62, -.50, -.95), (0, .30, -1)), .46, .105, .10 * q, .009)
        veil(C, (q * .070, -.185, -.14), F((q * .45, -.62, -.95), (0, .3, -1)), .36, .085, .06 * q, .009)
    veil(C, (0, -.150, -.42), F((0, -.62, -1), (0, 1, 0)), .40, .085, -.08, .009)
    return C
SKIN = dict(body=dict(mid=.24, head=.22, jaw=.05, b1=.22, b2=.20, b3=.16, t1=.12), fins=dict(mid=.08, b1=.10, b2=.10, b3=.10, t1=.14, t2=.18, t3=.20, fin=.11, tip=.14, dor=.13, dot=.15)); SHARE = dict(body=.62, fins=.38)
ENDS = {'root': ['none'], 'mid': ['head'], 'head': ['none'], 'b1': ['b2'], '+': dict(head=(0, 0, .40), jaw=(0, -.02, .20), t3=(0, 0, -.45), tipL=(-.24, -.10, -.30), tipR=(.24, -.10, -.30), dot=(0, .02, -.36))}; SOFT = dict(body=14, fins=26)
INFO = dict(eyes=[-.118, .049, .118, .049, .022, .022], eyeZ=.62, body=.34, solid=[[0, 0, .70, .20, .20, .26, .9, 0]])
HAIR = dict(body=dict(share=.40, long=(.08, .24), gap=.0125, lift=.012, wisp=(.10, .16), curl=.25, blow=(0, .0, -.10)), fins=dict(share=.60, long=(.24, .70), gap=.0120, lift=.03, wisp=(.50, .42), curl=.0, blow=(0, .0, -.12)))
HAIR['body']['bar'] = lambda x: x[2] > .60
def flow(p, W, N, K, ID):
    B = np.zeros_like(W); B[:] = (0, 0, -1)
    if p == 'fins':
        a = W - (0, 0, -.62); t = np.clip((-.66 - W[:, 2]) * 8, 0, 1)[:, None]; B = B * (1 - t) + t * a / (np.linalg.norm(a, axis=1)[:, None] + 1e-6); u = np.clip((W[:, 1] - .17) * 14, 0, 1) * (W[:, 2] > -.72); B[:, 1] += .9 * u; q = np.clip((np.abs(W[:, 0]) - .10) * 12, 0, 1) * (W[:, 2] > -.6); B[:, 0] += .8 * q * np.sign(W[:, 0]); B[:, 1] -= .4 * q
    return B
def thick(p, W, K, ID): return np.where(W[:, 2] > .56, .02, 1.) if p == 'body' else 1.
def length(p, x, ID): return 1
if __name__ == '__main__':
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 120; out = {}
    for k, f in (('body', body), ('fins', fins)): v, t = f(n).mesh(); out[k + 'V'], out[k + 'I'] = v.astype('f4'), t.astype('i4'); print(k, len(v))
    a, b = (out[k + 'V'] for k in ('body', 'fins')); out['V'] = np.vstack([a, b]); out['I'] = np.vstack([out['bodyI'], out['finsI'] + len(a)]); np.savez_compressed(sys.argv[1], **out)
