# The guardians that are sculpted from nothing: ram, crab, scorpion, sea-goat, two fish, scales (and wings, a bow, a jar for the others). Own work.
#   python3 tools/guard/sculpt.py <name> <out.npz> [cells per unit]      shapes are written as distances to their surface, melted into each other, and cut out with marching cubes
# x right, y up, z towards whoever looks; everything is about one unit high.
import numpy as np, sys, math
from skimage.measure import marching_cubes
rn = np.random.default_rng(7); V = lambda *a: np.array(a, 'f4')
class Clay:
    def __init__(s, lo, hi, n=150):
        s.lo, s.hi, s.h = V(*lo), V(*hi), 1. / n; s.ax = [np.arange(l, h + s.h, s.h, 'f4') for l, h in zip(lo, hi)]; s.D = np.full([len(a) for a in s.ax], 9., 'f4')
    def box(s, lo, hi):      # the part of the block round a shape
        I = [slice(max(0, int((l - a[0]) / s.h)), min(len(a), int((h - a[0]) / s.h) + 2)) for a, l, h in zip(s.ax, lo, hi)]; return tuple(I), np.meshgrid(*[a[i] for a, i in zip(s.ax, I)], indexing='ij', sparse=True)
    def put(s, I, d, k, cut=False):
        a = s.D[I]
        if cut: d = -d; s.D[I] = np.maximum(a, d) + (np.maximum(k - np.abs(a - d), 0) ** 2 * .25 / k if k else 0); return s
        s.D[I] = np.minimum(a, d) - (np.maximum(k - np.abs(a - d), 0) ** 2 * .25 / k if k else 0); return s
    def ball(s, c, r, k=.02, cut=False, R=None):      # an egg: r may be three radii, R turns it (columns: its own axes)
        c = V(*c); r = V(*(r if hasattr(r, '__len__') else (r, r, r))); m = max(r) + k + .02; I, P = s.box(c - m, c + m); q = [p - c[i] for i, p in enumerate(P)]
        if R is not None: q = [q[0] * R[0, i] + q[1] * R[1, i] + q[2] * R[2, i] for i in range(3)]
        a = sum((q[i] / r[i]) ** 2 for i in range(3)) ** .5; b = sum((q[i] / r[i] ** 2) ** 2 for i in range(3)) ** .5; return s.put(I, a * (a - 1) / np.maximum(b, 1e-6), k, cut)
    def rod(s, a, b, ra, rb=None, k=.02, cut=False, f=None):
        a, b = V(*a), V(*b); rb = ra if rb is None else rb; m = max(ra, rb) + k + .02; I, P = s.box(np.minimum(a, b) - m, np.maximum(a, b) + m); d = b - a; L = float(d @ d) + 1e-9
        t = np.clip(sum((P[i] - a[i]) * d[i] for i in range(3)) / L, 0, 1); e = sum((P[i] - a[i] - t * d[i]) ** 2 for i in range(3)) ** .5; return s.put(I, e - (ra + (rb - ra) * t), k, cut)
    def tube(s, P, R, k=.012, sub=6, cut=False, own=.0):      # along a smooth curve through P; R: thickness at the points, or f(t)
        Q, T = curve(P, sub); r = [R(t) for t in T] if callable(R) else np.interp(T, np.linspace(0, 1, len(R)), R); c = Clay.__new__(Clay); m = float(max(r)) + k + .03; I, _ = s.box(Q.min(0) - m, Q.max(0) + m); c.ax = [a[i] for a, i in zip(s.ax, I)]; c.h = s.h; c.D = np.full([len(a) for a in c.ax], 9., 'f4')
        for i in range(len(Q) - 1): c.rod(Q[i], Q[i + 1], r[i], r[i + 1], own)
        return s.put(I, c.D, k, cut)
    def slab(s, c, R, pts, t, k=.01, rib=0., n=9, cut=False):      # a flat shape (outline pts in its own x, y), t thick, with ribs that fan out from its origin
        c = V(*c); p = np.array(pts, 'f4'); m = float(np.abs(p).max()) * 1.5 + t + k + .02; I, P = s.box(c - m, c + m); q = [P[i] - c[i] for i in range(3)]; u, v, w = [q[0] * R[0, i] + q[1] * R[1, i] + q[2] * R[2, i] for i in range(3)]
        d = np.full(np.broadcast(u, v).shape, 9., 'f4'); s_ = np.ones_like(d)
        for i in range(len(p)):
            a, b = p[i], p[i - 1]; e = b - a; x, y = u - a[0], v - a[1]; t_ = np.clip((x * e[0] + y * e[1]) / (e @ e + 1e-9), 0, 1); d = np.minimum(d, (x - e[0] * t_) ** 2 + (y - e[1] * t_) ** 2); c1, c2, c3 = v >= a[1], v < b[1], e[0] * y > e[1] * x; s_ = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s_, s_)
        d = s_ * d ** .5; th = t
        if rib: th = t * (1 - rib + rib * np.abs(np.cos(np.arctan2(v, u + 1e-6) * n)))
        z = np.abs(w) - th; return s.put(I, np.where((d > 0) & (z > 0), (np.maximum(d, 0) ** 2 + np.maximum(z, 0) ** 2) ** .5, np.maximum(d, z)), k, cut)
    def rough(s, f): I, P = s.box(s.lo, s.hi); near = np.abs(s.D) < .05; s.D += np.where(near, f(*P), 0); return s
    def mesh(s):
        D = np.pad(s.D, 1, constant_values=1.); v, f, _, _ = marching_cubes(D, 0.); return (v - 1) * s.h + s.lo, f[:, ::-1]
def curve(P, sub):      # Catmull-Rom
    P = np.array(P, 'f4'); q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out, T = [], []; n = len(P) - 1
    for i in range(n):
        a, b, c, d = q[i:i + 4]
        for j in range(sub): t = j / sub; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); T.append((i + t) / n)
    return np.array(out + [P[-1]], 'f4'), np.array(T + [1.])
def rot(x=0, y=0, z=0): c, s = (lambda a: (math.cos(math.radians(a)), math.sin(math.radians(a)))), None; (a, b), (e, f), (g, h) = c(x), c(y), c(z); return (np.array([[g, -h, 0], [h, g, 0], [0, 0, 1]]) @ np.array([[e, 0, f], [0, 1, 0], [-f, 0, e]]) @ np.array([[1, 0, 0], [0, a, -b], [0, b, a]])).astype('f4')
def petal(L, w, bend=0., root=.022, m=12):      # the outline of a fin: a leaf that grows along +y and bends to one side
    t = np.linspace(0, 1, m); mid = np.stack([bend * t ** 2, L * t], 1); h = w * np.sin(np.pi * t ** .8) ** .8 + root * (1 - t); return [(a[0] - b, a[1]) for a, b in zip(mid, h)] + [(a[0] + b, a[1]) for a, b in list(zip(mid, h))[::-1]]
def curls(C, n, inside, r, k=.010, seed=3):      # wool: small coils sitting on the surface, evenly spread
    r_ = np.random.default_rng(seed); D = C.D; g = np.argwhere(np.abs(D) < C.h * .7); r_.shuffle(g); got = []
    for q in g:
        p = np.array([C.ax[i][q[i]] for i in range(3)])
        if not inside(p) or any(((p - o) ** 2).sum() < (r * 1.55) ** 2 for o in got): continue
        got.append(p)
        if len(got) >= n: break
    G = np.array(np.gradient(D[::2, ::2, ::2])); 
    for p in got:
        i = tuple(min(int((p[a] - C.ax[a][0]) / C.h / 2), G.shape[a + 1] - 1) for a in range(3)); m = G[(slice(None),) + i]; m = m / (np.linalg.norm(m) + 1e-6); u = np.cross(m, (0, 1, .2)); u /= np.linalg.norm(u) + 1e-6; v = np.cross(m, u); a0 = r_.uniform(0, 6.28)
        C.tube([p + m * r * (.25 + .5 * t) + (u * math.cos(a0 + t * 7.5) + v * math.sin(a0 + t * 7.5)) * r * (.95 - .75 * t) for t in np.linspace(0, 1, 6)], [r * .42, r * .36], k, 2)
    return C
def ram(n):      # the face hangs down (we look up at it), the horns roll up beside it so that each shows its whole curl
    C = Clay((-.62, -.05, -.42), (.62, 1.02, .50), n); b, w = C.ball, C.rod
    w((0, .02, -.10), (0, .50, -.07), .27, .165, .05); b((0, .05, .04), (.26, .16, .20), .08)
    b((0, .66, .00), (.138, .135, .155), .05); w((0, .645, .11), (0, .365, .215), .100, .060, .05); b((0, .53, .175), (.054, .155, .058), .04, R=rot(18)); b((0, .335, .225), (.066, .052, .056), .025); b((0, .284, .185), (.042, .034, .050), .025); w((0, .52, .04), (0, .315, .155), .075, .038, .05)
    for s in (-1, 1):
        b((s * .082, .525, .085), (.048, .100, .085), .05); w((s * .036, .676, .172), (s * .150, .612, .098), .034, .026, .02); b((s * .112, .570, .158), (.046, .040, .046), .014, True); b((s * .098, .572, .134), .036, .003); w((s * .072, .530, .176), (s * .142, .540, .108), .014, .010, .012)
        b((s * .034, .340, .272), (.013, .0045, .016), .006, True, R=rot(0, 0, s * 48)); w((s * .010, .306, .262), (s * .058, .320, .205), .0055, .005, .010, True)
        b((s * .225, .500, .060), (.100, .042, .022), .025, R=rot(0, s * 22, s * -24)); b((s * .235, .500, .086), (.070, .024, .016), .018, True, R=rot(0, s * 22, s * -24))
        ph = math.radians(34); f = lambda t: math.radians(150 - 446 * t); r = lambda t: .222 - .158 * t ** .92
        P = [(s * (.292 + .045 * t + r(t) * math.cos(f(t)) * math.cos(ph)), .612 - .035 * t + r(t) * math.sin(f(t)), -.060 + .235 * t - r(t) * math.cos(f(t)) * math.sin(ph)) for t in np.linspace(0, 1, 19)]
        C.tube(P, lambda t: (.086 * (1 - t) ** .66 + .007) * (1 + .19 * abs(math.sin(t * 40)) ** .7 - .12), .012, 12)
    w((0, .296, .280), (0, .325, .284), .004, .004, .008, True)
    curls(C, 330, lambda p: (p[1] < .47 and p[2] < .30 and not (abs(p[0]) > .20 and p[1] > .26) and not (abs(p[0]) < .10 and p[1] > .24 and p[2] > .06)) or (p[1] > .71 and abs(p[0]) < .080 and p[2] > -.04), .034); return C
def crab(n):
    C = Clay((-1.08, -.02, -.36), (1.08, 1.36, .42), n); b, w = C.ball, C.rod; T = rot(-24)
    b((0, .44, 0), (.42, .235, .17), .03, R=T); b((0, .49, .06), (.36, .16, .13), .06, R=T); b((0, .355, .10), (.25, .11, .11), .05)
    for i in range(-7, 8): a = i / 7.6 * 1.45; x, y = math.sin(a) * .415, .47 + math.cos(a) * .165; w((x, y, .03), (x * 1.13, y + .055 * math.cos(a) + .012, .05), .026, .004, .02)
    for i in range(46): a, r = rn.uniform(0, 6.28), rn.uniform(0, 1) ** .5; b((math.cos(a) * r * .34, .50 + math.sin(a) * r * .14, .155 + .02 * math.sin(a) - .09 * r * r), .014, .016)
    for s in (-1, 1):
        w((s * .075, .565, .13), (s * .098, .668, .175), .024, .019, .02); b((s * .100, .690, .185), .034, .008); w((s * .030, .39, .20), (s * .060, .30, .215), .030, .016, .015); w((s * .085, .40, .19), (s * .105, .30, .20), .026, .014, .015); w((s * .135, .565, .13), (s * .26, .72, .19), .008, .004, .01)
        C.tube([(s * .34, .47, .06), (s * .52, .46, .12), (s * .665, .60, .14)], [.062, .070, .078], .02); b((s * .690, .665, .14), (.078, .070, .070), .02)
        b((s * .665, .845, .15), (.128, .165, .088), .03, R=rot(0, 0, s * 9)); C.tube([(s * .755, .90, .15), (s * .80, 1.05, .16), (s * .735, 1.20, .17), (s * .610, 1.295, .18)], [.088, .070, .044, .008], .03); C.tube([(s * .575, .92, .15), (s * .515, 1.04, .17), (s * .520, 1.16, .18), (s * .580, 1.245, .19)], [.066, .050, .032, .007], .03)
        for j, t in enumerate((.25, .42, .58, .74)): q = curve([(s * .755, .90, .15), (s * .80, 1.05, .16), (s * .735, 1.20, .17), (s * .610, 1.295, .18)], 8)[0][int(t * 24)]; b((q[0] - s * .052 * (1 - t * .6), q[1] - .012, q[2] + .01), .017 * (1.2 - t * .6), .012)
        for i in range(12): b((s * (.665 + rn.uniform(-.09, .09)), .845 + rn.uniform(-.12, .12), .235 - .02 * rn.uniform()), .013, .012)
        for i, (x1, y1, x2, y2, x3, y3) in enumerate(((.60, .47, .86, .37, .985, .10), (.60, .38, .81, .22, .885, .00), (.54, .29, .70, .12, .745, -.01), (.45, .24, .55, .09, .575, .0))): z = .02 - i * .07; C.tube([(s * (.345 - .03 * i), .42 - .03 * i, z), (s * x1 * .95, y1 + .02, z), (s * x1, y1, z)], [.046, .040, .042], .018, 4); w((s * x1, y1, z), (s * x2, y2, z), .040, .026, .012); w((s * x2, y2, z), (s * x3, y3, z + .02), .028, .005, .010)
    return C
def scorpion(n):
    C = Clay((-.92, .0, -.78), (.92, 1.42, .66), n); b, w = C.ball, C.rod
    b((0, .30, .16), (.185, .085, .20), .03); b((0, .335, .20), (.12, .065, .14), .04)
    for s in (-1, 1):
        b((s * .035, .392, .24), .022, .006); b((s * .11, .345, .325), .013, .006); C.tube([(s * .045, .29, .34), (s * .060, .285, .42), (s * .030, .26, .47)], [.036, .034, .008], .012)
        C.tube([(s * .15, .29, .28), (s * .33, .27, .42), (s * .47, .40, .44), (s * .53, .56, .40)], [.040, .050, .046, .054], .016); b((s * .47, .40, .44), .056, .02)
        b((s * .545, .70, .37), (.092, .145, .068), .03, R=rot(0, 0, s * -4)); C.tube([(s * .60, .78, .37), (s * .635, .92, .36), (s * .60, 1.06, .36), (s * .525, 1.15, .37)], [.056, .042, .028, .005], .025); C.tube([(s * .50, .80, .37), (s * .465, .92, .37), (s * .47, 1.03, .37), (s * .505, 1.12, .38)], [.044, .034, .023, .005], .025)
        for i, (x1, y1, x2, y2, z2) in enumerate(((.40, .44, .60, .02, .34), (.46, .47, .72, .02, .10), (.46, .48, .74, .02, -.18), (.40, .46, .66, .02, -.44))): z = .20 - i * .13; w((s * .12, .28, z), (s * x1 * .62, .37, z + (z2 - z) * .3), .036, .030, .016); w((s * x1 * .62, .37, z + (z2 - z) * .3), (s * x1, y1, z + (z2 - z) * .55), .031, .026, .010); w((s * x1, y1, z + (z2 - z) * .55), (s * x2, y2, z2), .027, .006, .010)
    for i in range(6): t = i / 5; b((0, .315 + .012 * i, -.02 - .085 * i), (.172 - .062 * t * t - .012 * i, .088 - .018 * t, .070), .006, R=rot(16)); w((-.10, .385 + .010 * i, -.035 - .085 * i), (.10, .385 + .010 * i, -.035 - .085 * i), .012, .012, .012)
    P = [(0, .37, -.50), (.17, .44, -.60), (.33, .62, -.58), (.39, .85, -.49), (.31, 1.07, -.37), (.13, 1.21, -.22)]; Q, T = curve(P, 12); N = 5; C.tube(P, [.050, .052, .052, .050, .046, .042], .02)
    for i in range(N): a, c, e = Q[int(i * 60 / N)], Q[int((i + .5) * 60 / N)], Q[min(60, int((i + .86) * 60 / N))]; C.tube([a, c, e], [.060, .078, .052], .006, 5); m = (c + e) / 2; [b(c + V(*o), .018, .014) for o in ((.05, .05, .03), (-.05, .05, .03), (.0, .04, .07))]
    w((.13, 1.21, -.22), (.0, 1.245, -.12), .040, .040, .02); b((-.025, 1.250, -.10), (.095, .074, .074), .02, R=rot(0, 30, 6)); C.tube([(-.09, 1.255, -.06), (-.195, 1.225, .01), (-.245, 1.125, .07), (-.225, 1.01, .10)], [.055, .034, .021, .003], .02); return C
def goat(n):      # the sea-goat, from its side: horned head and forelegs of a goat, tail of a fish
    C = Clay((-.86, .0, -.30), (.86, 1.34, .34), n); b, w = C.ball, C.rod
    # head (looks to the left and a little to us)
    b((-.40, .985, .04), (.105, .100, .090), .03); w((-.44, .965, .05), (-.635, .855, .085), .074, .046, .04); b((-.655, .845, .09), (.044, .040, .040), .02); b((-.605, .805, .08), (.045, .026, .032), .02); w((-.40, .92, .04), (-.58, .82, .075), .06, .026, .04); C.tube([(-.585, .79, .08), (-.600, .71, .085), (-.575, .625, .085)], [.032, .024, .004], .02)
    for s in (-1, 1):
        z = .04 + s * .062; w((-.455, 1.030, z + s * .012), (-.375, 1.030, z + s * .026), .022, .020, .02); b((-.445, .985, z + s * .024), .022, .006); b((-.672, .858, .09 + s * .032), (.012, .008, .010), .01, True)
        b((-.315, .955, z + s * .075), (.090, .030, .030), .02, R=rot(0, s * -48, -16)); H = [(-.385, 1.06, .04 + s * .045), (-.345, 1.18, .04 + s * .065), (-.235, 1.275, .04 + s * .095), (-.095, 1.275, .04 + s * .125), (.005, 1.19, .04 + s * .145)]; C.tube(H, lambda t: (.042 * (1 - t) ** .7 + .005) * (1 + .13 * abs(math.sin(t * 34)) ** .7), .012, 9)
    # neck, chest, forelegs
    C.tube([(-.36, .95, .03), (-.25, .82, .02), (-.17, .64, .0)], [.098, .130, .185], .05); b((-.20, .56, .0), (.165, .20, .150), .06); b((-.02, .50, .0), (.24, .185, .150), .06)
    for s, P in ((1, [(-.24, .47, .09), (-.415, .485, .12), (-.500, .345, .125), (-.590, .290, .125)]), (-1, [(-.24, .47, -.08), (-.44, .60, -.09), (-.605, .500, -.09), (-.690, .555, -.09)])): w(P[0], P[1], .066, .044, .04); w(P[1], P[2], .040, .028, .014); b(P[1], .045, .012); w(P[2], P[3], .028, .026, .012); b(P[2], .032, .010); b(P[3], (.044, .032, .030), .008, R=rot(0, 0, 20))
    # the tail: down, round and up again
    P = [(.05, .49, .0), (.26, .36, .0), (.47, .30, .02), (.64, .42, .03), (.66, .64, .02), (.55, .82, .0)]; C.tube(P, [.175, .150, .120, .088, .060, .036], .05)
    Q, T = curve(P, 14); e = Q[-1]; [C.slab(e + V(0, 0, z), rot(y, 0, 31 + a), petal(L, w_, b_), .011, .014, .5, 15) for a, L, w_, b_, y, z in ((-38, .40, .085, -.08, 8, .006), (38, .42, .085, .08, 8, -.006), (0, .26, .055, .02, -6, 0))]
    C.slab((.27, .47, .0), rot(0, 0, -10), [(-.17, -.06), (-.17, .06), (-.10, .19), (.0, .22), (.09, .16), (.17, .02), (.18, -.08)], .011, .016, .5, 15); [C.slab((.30, .27, z), rot(r_, 0, 205), petal(.24, .055, .06), .010, .014, .5, 13) for z, r_ in ((.07, 26), (-.07, -26))]
    def scales(x, y, z):      # rows of scales on the tail
        A = np.stack([q[:2] for q in Q]); d = np.full(np.broadcast(x, y).shape, 9., 'f4'); s = np.zeros_like(d); L = 0.
        for i in range(len(A) - 1): e = A[i + 1] - A[i]; l = float((e @ e) ** .5); t = np.clip(((x - A[i][0]) * e[0] + (y - A[i][1]) * e[1]) / l / l, 0, 1); q = (x - A[i][0] - t * e[0]) ** 2 + (y - A[i][1] - t * e[1]) ** 2; m = q < d; d = np.where(m, q, d); s = np.where(m, L + t * l, s); L += l
        r = np.interp(s, np.linspace(0, L, 6), [.175, .150, .120, .088, .060, .036]); d = d ** .5; f = np.arctan2(np.minimum(d, .3) + 1e-5, z) * 2.2; u = s / .052; row = np.floor(u); g = (f * r / .075 + .5 * (row % 2)) % 1 - .5; h = (u % 1) - np.sqrt(np.maximum(0, 1 - 4 * g * g)) * .55; return np.where((s > .10) & (d < r + .03), -.012 * np.clip(.5 - h % 1, -.5, .5), 0)
    C.rough(scales)
    for i in range(70): b((-.21 + rn.uniform(-.15, .14), .56 + rn.uniform(-.18, .16), .135 + rn.uniform(-.01, .01)), (.012, .030, .012), .012, R=rot(0, 0, rn.uniform(-25, 25)))
    return C
def fish(n):      # one fish in a half circle, its head at the upper end; two of them make the sign
    C = Clay((-.62, -1.02, -.26), (.74, .74, .28), n); b, w = C.ball, C.rod; R = .40; a0 = 1.9; pt = lambda s, r=R: (math.cos(a0 - s) * r, math.sin(a0 - s) * r, 0)      # s: along it (rad), 0 at the mouth
    prof = lambda t: .135 * max(0., math.sin(math.pi * min(1, t * .90 + .055))) ** .72 * (1 - .42 * t) + .006; S_ = np.linspace(0, 2.15, 9)
    P = [pt(s) for s in S_]; I, G = C.box(C.lo, C.hi); x, y, z = G; r = (x * x + y * y) ** .5; s = (a0 - np.arctan2(y, x)); s = np.where(s < -1.2, s + 2 * np.pi, s); t = np.clip(s / 2.15, 0, 1); q = np.interp(t, np.linspace(0, 1, 60), [prof(v) for v in np.linspace(0, 1, 60)]); u = r - R; end = np.where(s < 0, -s, np.maximum(s - 2.15, 0)) * R; zz = z * 1.42; d = ((u * u + zz * zz + end * end) ** .5 - q)
    f = np.arctan2(zz, u); row = np.floor(s / .105); g = (f / .44 + .5 * (row % 2)) % 1 - .5; h = (s / .105) % 1 - np.sqrt(np.maximum(0, 1 - 4 * g * g)) * .6; d = d + np.where((s > .50) & (s < 2.1), .010 * np.clip((h % 1) - .5, -.5, .5), 0) + np.where((s > .44) & (s < .50), .010, 0); C.put(I, (d * .8).astype('f4'), .0)
    T = lambda s, r, z_=0: (math.cos(a0 - s) * r, math.sin(a0 - s) * r, z_); ang = lambda s: math.degrees(a0 - s)
    for sg in (-1, 1): b(T(.25, R + .030, sg * .066), .026, .010); b(T(.25, R + .030, sg * .087), .013, .004); w(T(.045, R - .030, sg * .030), T(.17, R - .052, sg * .056), .008, .006, .012, True); C.tube([T(.05, R - .035, sg * .035), T(-.02, R - .10, sg * .07), T(.07, R - .17, sg * .10)], [.011, .008, .003], .01)
    C.slab(T(1.02, R + .085), rot(0, 0, ang(1.02) - 90), [(-.27, -.06), (-.23, .08), (-.15, .17), (-.05, .19), (.05, .15), (.15, .09), (.25, .05), (.29, -.10)], .009, .014, .5, 19)
    [C.slab(T(1.55, R - .055, sg * .03), rot(0, 0, ang(1.55) + 122) @ rot(sg * -24), petal(.20, .045, .05), .009, .012, .5, 13) for sg in (-1, 1)]
    [C.slab(T(.66, R - .055, sg * .080), rot(0, 0, ang(.66) + 128) @ rot(sg * -40), petal(.34, .070, .08), .009, .014, .5, 13) for sg in (-1, 1)]
    e = V(*T(2.13, R)); A = ang(2.13) - 180; [C.slab(e + V(0, 0, z), rot(0, 0, A + a) @ rot(y), petal(L, w_, b_), .010, .016, .5, 17) for a, L, w_, b_, y, z in ((-22, .60, .105, -.16, 7, .008), (20, .56, .095, .18, 7, -.008), (2, .36, .065, .04, -8, 0))]; return C
def scales(n):
    C = Clay((-.86, -.02, -.28), (.86, 1.40, .28), n); b, w = C.ball, C.rod
    for y, r, h in ((.02, .20, .022), (.065, .16, .020), (.105, .115, .018)): C.ball((0, y, 0), (r, h, r), .006)
    C.tube([(0, .10, 0), (0, .30, 0), (0, .62, 0), (0, .94, 0), (0, 1.06, 0)], lambda t: .036 + .016 * math.sin(t * 17) ** 2 * (1 - t) + .006 * abs(math.sin(t * 60)), .01, 14); b((0, .40, 0), (.066, .050, .066), .012); b((0, .70, 0), (.054, .038, .054), .012)
    tilt = math.radians(7); ca, sa = math.cos(tilt), math.sin(tilt); at = lambda x, y, z=0: (x * ca - y * sa, 1.08 + x * sa + y * ca, z)
    b(at(0, 0), (.085, .085, .060), .012)
    for i in range(16): a = i / 16 * 6.283; w(at(math.cos(a) * .09, math.sin(a) * .09 + .17), at(math.cos(a) * (.185 if i % 2 else .145), math.sin(a) * (.185 if i % 2 else .145) + .17), .017, .003, .010)
    b(at(0, .17, .0), (.088, .088, .045), .008); b(at(0, .17, .035), (.050, .050, .030), .006); b((0, 1.36, 0), .018, .01)
    for s in (-1, 1):
        C.tube([at(s * .06, .0), at(s * .20, .055), at(s * .40, .045), at(s * .56, -.02), at(s * .645, .02), at(s * .690, .085), at(s * .650, .125), at(s * .610, .095)], [.036, .034, .030, .026, .022, .018, .014, .010], .010, 7); C.tube([at(s * .10, -.05), at(s * .21, -.075), at(s * .275, -.02), at(s * .225, .02), at(s * .185, -.012)], [.018, .016, .013, .010, .008], .010, 6)
        hx, hy, _ = at(s * .60, -.03); py = hy - .54; b((hx, hy, 0), .024, .008); b((hx, hy - .035, 0), (.018, .026, .018), .006)
        for i in range(3):
            a = i * 2.094 + .52; ex, ez = hx + math.cos(a) * .205, math.sin(a) * .205; m = 13
            for j in range(m): t = (j + .5) / m; b((hx + (ex - hx) * t, hy - .05 + (py + .055 - hy) * t, ez * t), (.0085, .0185, .0085), .003)
        b((hx, py + .02, 0), (.215, .115, .215), .0); I, P = C.box((hx - .3, py + .01, -.3), (hx + .3, py + .3, .3)); x, y, z = P; r = ((x - hx) ** 2 + z ** 2) ** .5; C.put(I, np.maximum(((r / .200) ** 2 + ((y - py - .035) / .095) ** 2) ** .5 - 1, -(y - py - .035)) * .09, .004, True); I, P = C.box((hx - .3, py - .2, -.3), (hx + .3, py + .3, .3)); x, y, z = P; C.put(I, y - py - .045 - 0 * x, .004, False) if False else None
        # (the bowl ends in a rim)
        I, P = C.box((hx - .3, py + .040, -.3), (hx + .3, py + .2, .3)); C.D[I] = np.maximum(C.D[I], np.where(((P[0] - hx) ** 2 + P[2] ** 2) ** .5 > .10, np.where(np.abs(P[1] - py - .1) < .062, (P[1] - py - .052) * np.where(C.D[I] < .02, 1, 1), 0) - np.where(C.D[I] > .02, 9, 0), -9)) if False else C.D[I]
        [b((hx + math.cos(a) * .212, py + .045, math.sin(a) * .212), .017, .010) for a in np.linspace(0, 6.283, 40)]; b((hx, py - .105, 0), .022, .01)
    return C
def wing(n):      # the left wing (its mirror image is the other one): feathers in three rows, opened
    C = Clay((-.10, -.85, -.14), (1.62, .86, .14), n); C.tube([(0, 0, 0), (.16, .20, -.02), (.40, .40, -.03), (.68, .50, -.02), (.90, .47, 0)], [.050, .058, .048, .034, .016], .02)
    A = [(0, 0), (.16, .20), (.40, .40), (.68, .50), (.90, .47)]; Q = curve([(x, y, 0) for x, y in A], 20)[0]
    for row, (cnt, L0, L1, wd, z) in enumerate(((19, .46, .82, .056, -.030), (17, .28, .50, .048, .0), (15, .14, .26, .040, .026))):
        for i in range(cnt):
            t = i / (cnt - 1); p = Q[int(t * 78 + 1)]; a = math.radians(-98 + 112 * t ** 1.15); L = L0 + (L1 - L0) * math.sin(math.pi * (.18 + .62 * t)); d = V(math.cos(a), math.sin(a), 0); c = p + d * L * .5 + V(0, 0, z + .006 * (i % 2)); C.ball(c, (L * .54, wd * (1.1 - .2 * t), .011), .005, R=np.array([[d[0], -d[1], 0], [d[1], d[0], 0], [0, 0, 1]], 'f4')); C.rod(p + V(0, 0, z + .012), p + d * L * .96 + V(0, 0, z + .010), .006, .002, .005)
    return C
MADE = dict(ram=ram, crab=crab, scorpion=scorpion, goat=goat, fish=fish, scales=scales, wing=wing)
if __name__ == '__main__':
    v, f = MADE[sys.argv[1]](int(sys.argv[3]) if len(sys.argv) > 3 else 150).mesh(); np.savez_compressed(sys.argv[2], V=v.astype('f4'), I=f.astype('i4')); print(sys.argv[1], len(v), 'points', len(f), 'triangles', v.min(0).round(2), v.max(0).round(2))
