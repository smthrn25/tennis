# The scorpion whose tail stings with the ball (v130), sculpted (own work): plates of shell, pincers low and open, the tail in a high bow over its back.
#   python3 tools/guard/scorp.py <out.npz> [cells per metre]      then alive.py scorp <out.npz> models/b-scorpion.bin. No clips: js/guards.js bends it.
# Metres; x right, y up, z where it looks; standing on y = 0.
import numpy as np, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hoof import Clay, rot, curve
A = np.array
TAIL = [(0, .42, -.52), (0, .60, -.78), (0, .88, -.92), (0, 1.20, -.90), (0, 1.46, -.70), (0, 1.58, -.42), (0, 1.52, -.16)]
LEG = [(.20, .34, .30, .62, .62, .98, .72), (.21, .34, .12, .72, .64, 1.14, .24), (.21, .34, -.06, .72, .64, 1.14, -.34), (.19, .34, -.24, .62, .62, 1.00, -.84)]      # where it leaves the body (x, y, z), its knee (x, y), its foot (x, z)
BONES = [('root', '', (0, 0, 0)), ('body', 'root', (0, .36, 0))] + [(f't{i + 1}', f't{i}' if i else 'body', TAIL[i]) for i in range(6)] + [('jawL', 'body', (-.07, .32, .50)), ('jawR', 'body', (.07, .32, .50))]
for d, q in (('L', -1), ('R', 1)): BONES += [('arm' + d, 'body', (q * .20, .33, .40)), ('fore' + d, 'arm' + d, (q * .56, .42, .62)), ('hand' + d, 'fore' + d, (q * .58, .40, .92)), ('fing' + d, 'hand' + d, (q * .50, .42, 1.12))] + [(f'l{i + 1}' + d, 'body', (q * p[0], p[1], p[2])) for i, p in enumerate(LEG)]
rs = np.random.default_rng(8)
def grains(C, n, inside, r):
    g = np.argwhere(np.abs(C.D) < C.h * .7); rs.shuffle(g); got = []
    for q in g:
        p = A([C.ax[i][q[i]] for i in range(3)])
        if not inside(p) or any(((p - o) ** 2).sum() < (r * 3.0) ** 2 for o in got): continue
        got.append(p); C.ball(p, r * rs.uniform(.6, 1.1), r * .9)
        if len(got) >= n: break
def body(n):
    C = Clay((-1.24, -.03, -.72), (1.24, .84, .72), n); b, w, t = C.ball, C.rod, C.tube
    b((0, .36, .36), (.235, .115, .23), .04); b((0, .40, .40), (.16, .085, .16), .05); w((0, .475, .22), (0, .455, .52), .010, .010, .02, True); b((0, .30, .10), (.20, .08, .40), .06)      # the shield over its head, a furrow down the middle
    for i in range(7): u = i / 6; z = .13 - .115 * i; R_ = .262 - .085 * u ** 2 + .02 * math.sin(u * 3); b((0, .375 + .02 * math.sin(u * 3), z), (R_, .120 - .025 * u, .078), .004, R=rot(20)); t([(-R_ * .80, .40, z - .052), (0, .505 - .025 * u, z - .062), (R_ * .80, .40, z - .052)], [.008, .013, .008], .010); [b((q * R_ * f, .47 - .04 * f - .03 * u, z - .040), .013, .012) for q in (-1, 1) for f in (.28, .56)]      # seven plates, each over the next
    for q in (-1, 1):
        b((q * .045, .505, .40), .024, .008); [b((q * (.165 + .012 * k), .425 - .010 * k, .545 - .035 * k), .015, .006) for k in range(3)]; t([(q * .09, .48, .30), (q * .13, .475, .42), (q * .10, .43, .55)], [.008, .014, .008], .014)      # eyes in the middle and at the edge
        for i, (x, y, z, kx, ky, fx, fz) in enumerate(LEG):
            a, k, f = A((q * x, y, z)), A((q * kx, ky, z + (fz - z) * .45)), A((q * fx, .0, fz)); m = a + (k - a) * .45 + (0, .02, 0); e = k + (f - k) * .52 + (q * .05, .03, 0); w(a, m, .050, .058, .02); b(m, (.050, .050, .055), .010); w(m, k, .050, .038, .012); b(k, .046, .010); w(k, e, .038, .028, .010); b(e, .032, .008); w(e, f + (0, .012, 0), .024, .008, .008); [w(e + (f - e) * u, e + (f - e) * u + (q * .035, .015, .0), .006, .002, .006) for u in (.25, .5, .75)]
    grains(C, 150, lambda p: p[1] > .36 and abs(p[0]) < .26, .0085); return C
def jaws(C):
    for q in (-1, 1): C.tube([(q * .062, .33, .50), (q * .085, .325, .61), (q * .040, .30, .70)], [.050, .048, .010], .012); C.tube([(q * .035, .345, .56), (q * .020, .33, .64), (q * .028, .305, .69)], [.022, .018, .004], .010)
def tail(n):
    C = Clay((-.22, .28, -1.14), (.22, 1.84, .26), n); b, w, t = C.ball, C.rod, C.tube
    for i in range(5):
        p, q = A(TAIL[i]), A(TAIL[i + 1]); d = q - p; L = np.linalg.norm(d); d /= L; o = np.cross(d, (1, 0, 0)); o = o if o @ (p - (0, .9, -.3)) > 0 else -o; r = .098 - .008 * i; t([p + d * .02, p + d * L * .5, p + d * L * .92], [r * .72, r * 1.16, r * .86], .010, 6)      # five links, thick in the middle, with keels
        for x in (-1, 1): t([p + d * L * .10 + o * r * .75 + A((x * r * .62, 0, 0)), p + d * L * .5 + o * r * 1.06 + A((x * r * .74, 0, 0)), p + d * L * .90 + o * r * .85 + A((x * r * .64, 0, 0))], [.008, .015, .010], .010, 5); [b(p + d * L * u + o * r * 1.10 + A((x * r * .74, 0, 0)), .014, .008) for u in (.3, .5, .7, .88)]
        w(p + d * L * .97 - A((.12, 0, 0)), p + d * L * .97 + A((.12, 0, 0)), .010, .010, .014, True)
    p = A(TAIL[5]); b(p + (0, -.005, .13), (.098, .088, .140), .02, R=rot(14)); t([p + (0, -.02, .24), p + (0, -.05, .34), p + (0, -.17, .42), p + (0, -.31, .41)], [.060, .042, .026, .003], .03); b(p + (0, -.085, .19), (.030, .030, .040), .02)      # the poison, the sting
    grains(C, 120, lambda q: q[1] > .5, .0085); return C
def arms(n):
    C = Clay((-.98, .18, .26), (.98, .74, 1.62), n); b, w, t = C.ball, C.rod, C.tube; jaws(C)
    for q in (-1, 1):
        t([(q * .17, .33, .38), (q * .36, .36, .46), (q * .56, .42, .62)], [.055, .070, .066], .012); b((q * .56, .42, .62), .074, .012); t([(q * .56, .42, .64), (q * .62, .43, .78), (q * .59, .40, .92)], [.066, .086, .062], .012); b((q * .59, .40, .93), .062, .010)
        b((q * .56, .41, 1.05), (.112, .092, .150), .03, R=rot(0, q * -10)); t([(q * .62, .41, 1.12), (q * .645, .40, 1.28), (q * .585, .39, 1.43), (q * .485, .385, 1.52)], [.070, .052, .034, .005], .03); t([(q * .52, .49, .96), (q * .60, .50, 1.06), (q * .66, .47, 1.20)], [.008, .016, .008], .014)
        [b((q * (.60 - .010 * k), .40, 1.18 + .048 * k), .016, .008) for k in range(6)]; [b((q * (.30 + .06 * k), .435 + .012 * k, .43 + .045 * k), .014, .010) for k in range(5)]
    grains(C, 130, lambda p: abs(p[0]) > .2 and p[2] < 1.16, .0085); return C
def fingers(n):
    C = Clay((-.72, .26, 1.0), (.72, .54, 1.60), n); t = C.tube
    for q in (-1, 1): t([(q * .495, .42, 1.10), (q * .425, .42, 1.25), (q * .420, .405, 1.38), (q * .470, .39, 1.50)], [.060, .044, .030, .005], .02); [C.ball((q * (.462 - .004 * k), .41, 1.20 + .046 * k), .014, .008) for k in range(6)]
    return C
SKIN = dict(body=dict(body=.4, l1=.05, l2=.05, l3=.05, l4=.05), tail=dict(t1=.10, t2=.10, t3=.10, t4=.10, t5=.10, t6=.12), arms=dict(arm=.10, fore=.10, hand=.16, jaw=.09), fing=dict(fing=.3)); SOFT = dict(body=2, tail=2, arms=2, fing=0); SHARE = dict(body=.42, tail=.26, arms=.26, fing=.06)
ENDS = {'root': ['none'], 'body': ['t1'], '+': dict({f'l{i + 1}{d}': (q * (p[5] - p[0]), .0, (p[6] - p[2])) for i, p in enumerate(LEG) for d, q in (('L', -1), ('R', 1))}, body=(0, 0, .5), t6=(0, -.10, .44), jawL=(0, 0, .2), jawR=(0, 0, .2), handL=(-.02, 0, .5), handR=(.02, 0, .5), fingL=(.04, 0, .4), fingR=(-.04, 0, .4))}
INFO = dict(eyes=[-.045, .512, .045, .512, .020, .016], eyeZ=.37, body=.42, solid=[[0, .45, .30, .26, .20, .40, .7, 0], [0, 1.44, -.10, .14, .26, .30, 1, 0], [.54, .40, 1.25, .20, .16, .34, .9, 1]])
HAIR = dict(body=dict(share=.42, long=(.07, .22), gap=.0135, lift=.008, wisp=(.06, .12), curl=.8), tail=dict(share=.30, long=(.07, .20), gap=.0120, lift=.010, wisp=(.14, .20), curl=.6), arms=dict(share=.23, long=(.07, .20), gap=.0125, lift=.008, wisp=(.06, .12), curl=.8), fing=dict(share=.05, long=(.07, .20), gap=.0125, lift=.008, wisp=(.10, .12), curl=.8))
def flow(p, W, N, K, ID):
    B = np.zeros_like(W); B[:] = (0, 0, -1)
    if p == 'tail': B = np.cross(np.tile((1., 0, 0), (len(W), 1)), W - (0, .9, -.35)); B *= np.sign((B * (np.where(W[:, 1:2] < .9, 0, 0) + A((0, .3, 1.)))).sum(1))[:, None] * np.where(W[:, 2:3] < -.75, 1, 1)
    if p == 'body': o = np.abs(W[:, 0]) > .28; B[o] = np.stack([np.sign(W[o, 0]), -.6 * np.sign(np.abs(W[o, 0]) - .66), 0 * W[o, 0]], 1)
    if p in ('arms', 'fing'): B[:] = (0, 0, 1)
    return B
def thick(p, W, K, ID): return np.where(np.abs(W[:, 0]) > .28, .45, .75) if p == 'body' else np.where(W[:, 2] > -.02, .5, .9) if p == 'tail' else .7
def length(p, x, ID): return 1
if __name__ == '__main__':
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 110; out = {}; k = 0; I = []
    for q, f, m in (('body', body, n), ('tail', tail, int(n * 1.2)), ('arms', arms, n), ('fing', fingers, int(n * 1.2))): v, t = f(m).mesh(); out[q + 'V'], out[q + 'I'] = v.astype('f4'), t.astype('i4'); I.append(t + k); k += len(v); print(q, len(v))
    out['V'] = np.vstack([out[q + 'V'] for q in ('body', 'tail', 'arms', 'fing')]); out['I'] = np.vstack(I); np.savez_compressed(sys.argv[1], **out)
