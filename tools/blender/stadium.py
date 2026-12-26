# The stadiums of the human edition: real tennis arenas under floodlights, one design for each surface. Own work.
#   python3 tools/blender/stadium.py look <hard|clay|grass> <day|night> out.png [w h spp]      a picture from where one plays, to judge shapes and light
#   python3 tools/blender/stadium.py bake <hard|clay|grass> <workdir> [size spp]                <workdir>/arena.glb, day.npy, night.npy (all light, sun and shadows included), ground-*.npy
# Written in the coordinates one sees: x right, y up, z towards the viewer; metres. Seats are exactly where js/venues.js puts the people.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plaster import *
import random, base64
from denoise import denoise
if MODE == 'bake':      # (no rounded edges in the model: nobody comes near enough to see them)
    _b = box
    def box(x0, x1, y0, y1, z0, z1, pig, bevel=0., dens=1.): return _b(x0, x1, y0, y1, z0, z1, pig, 0., dens)
SURF, TIME = sys.argv[2], sys.argv[3] if MODE == 'look' else 'day'; rn = random.Random({'hard': 5, 'clay': 9, 'grass': 14}[SURF])
HL, DW, XS, ZB = 11.885, 5.485, 15., 18.885; ROWS, SH, SD, PITCH = 9, .62, .95, .64; HT = 1.25 + ROWS * SH; BACK = .5 + ROWS * SD
SUN.xyz = Vector((-.38, .84, .39)).normalized()      # (high enough that no roof throws its shadow on the court itself)
C_ = dict(
  hard=dict(inn='#2f689f', out='#22405f', end='#0f2036', side='#0f2036', step='#59606a', bench='#1c3a63', ward='#8b929b', inside='#0a0f18', crown='#3a414b', deep='#141b26', ground='#1a2027'),
  clay=dict(inn='#a4502c', out='#8c4226', end='#132a45', side='#132a45', step='#8d8270', bench='#27455c', ward='#cbbda4', inside='#0c1016', crown='#a8997f', deep='#231f1d', ground='#1e1b17'),
  grass=dict(inn='#4a7c40', out='#38632f', end='#12322a', side='#12322a', step='#6d756e', bench='#1c4434', ward='#d9ddd2', inside='#0a120f', crown='#24402f', deep='#13241c', ground='#141d17'))[SURF]
PIG.update(C_); SHIRT = ['#d8dade', '#c9ccd2', '#8d939c', '#2b303a', '#1d222b', '#31445f', '#5a6472', '#b9a98f', '#8c3a34', '#2f5f95', '#e6e2d8', '#6b5a4a', '#40505e', '#a7b4c4']; SKIN = ['#d9a07a', '#8a5a3c', '#e8bd96', '#b67c55', '#c98f68']
GROUP = {'end0': [], 'end1': [], 'main': []}      # far end (away from the viewer), near end, everything else
def grp(name): GROUP[name] += parts[sum(len(v) for v in GROUP.values()):]
class Side:      # u along, v away from the court, y up
    def __init__(s, k): s.k = k; s.len = 2 * XS + 7 if k in ('far', 'near') else 2 * ZB - .5
    def at(s, u, v): return {'far': (u, -(ZB + .35) - v), 'near': (-u, ZB + .35 + v), 'left': (-(XS + .35) - v, -u), 'right': (XS + .35 + v, u)}[s.k]
    def box(s, u0, u1, y0, y1, v0, v1, pig, bevel=.02, dens=1.): (a, c), (b, d) = s.at(u0, v0), s.at(u1, v1); return box(min(a, b), max(a, b), y0, y1, min(c, d), max(c, d), pig, bevel, dens)
SEATS, GLOW, LAMPS = [], [], []      # GLOW: windows and lamps, they shine by themselves; LAMPS: (where, W, colour, how big, whereto, how wide) of what lights the scene at night
# --- the bowl (v116): the rows run round the corners; the seats of a corner are counted the same way in js/venues.js (cornerSeats)
CX, CZ = XS + .35, ZB + .35; UP = []      # UP: seats of the upper tiers (x, y, z, facing)
def band(sx, sz, r0, r1, y0, y1, pig, dens=1., n=0, a0=0., a1=90.):      # a piece of a ring round the corner of the court, sx sz: which corner
    n = n or max(2, int((a1 - a0) / 90 * (4 + r1 * .9))); V = []; A = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    for a in A: c, q = math.sin(a), math.cos(a); V += [(sx * (CX + r * c), y, sz * (CZ + r * q)) for r, y in ((r0, y0), (r1, y0), (r1, y1), (r0, y1))]
    F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n) for j in range(4)] + [(0, 1, 2, 3), tuple(n * 4 + j for j in range(4))]
    return done(fix(mesh('band', V, F)), pig, dens)
def bandglow(sx, sz, r0, r1, y0, y1, c, n=0, a0=0., a1=90.): o = band(sx, sz, r0, r1, y0, y1, c, .1, n, a0, a1); GLOW.append(o); o.visible_shadow = False; return o
def cornerseats(sx, sz):
    k = 'far' if sz < 0 else 'near'
    for r in range(ROWS):
        v = .5 + r * SD; m = int(math.pi / 2 * v / PITCH)
        for i in range(m): a = (i + .5) / m * math.pi / 2; SEATS.append((k + 'c', sx * (CX + (v + .1) * math.sin(a)), 1.25 + r * SH, sz * (CZ + (v + .1) * math.cos(a))))
def bowl(k, wallh):      # one straight side
    S = Side(k); end = k in ('far', 'near'); n = int(S.len / PITCH); L0 = S.len / 2; L = CX if end else CZ
    for r in range(ROWS):
        top, v = 1.25 + r * SH, .5 + r * SD; S.box(-L, L, max(0, top - SH - .3) if r else 0, top, v - SD / 2, v + SD / 2 + (.02 if r < ROWS - 1 else 0), 'step', .02, .9)
        a = -L; cuts = [-L0 + i * PITCH for i in range(n) if i % 13 == 6 and abs(-L0 + (i + .5) * PITCH) < L - .4]
        for u in cuts + [None]:
            b = u if u is not None else L
            if b - a > .1: S.box(a + .02, b - .02, top - .02, top + .34, v - .02, v + SD / 2 + .01, 'bench', .02, .8)['seat'] = 1
            if u is not None:
                if r: S.box(u, u + PITCH, top - SH, top - SH / 2, v - SD / 2 - .32, v - SD / 2 + .02, 'step', .012, .8); S.box(u, u + PITCH, top - .012, top + .006, v - SD / 2 - .01, v - SD / 2 + .05, 'ward', 0, .5)
                a = u + PITCH
        for i in range(n):
            if i % 13 == 6: continue
            u = -L0 + (i + .5) * PITCH; x, z = S.at(u, v + .1); SEATS.append((k, x, top, z))
    for r in (2, 5, 8):      # rails beside the stairs
        for u in [-L0 + i * PITCH for i in range(n) if i % 13 == 6 and abs(-L0 + (i + .5) * PITCH) < L - .4]: t = 1.25 + r * SH; v = .5 + r * SD; bar(S, u + PITCH / 2, v - 1.7, t - .25, u + PITCH / 2, v + .1, t + .92, .022, 'ward', 5); bar(S, u + PITCH / 2, v + .1, t, u + PITCH / 2, v + .1, t + .92, .022, 'ward', 5); bar(S, u + PITCH / 2, v - 1.7, t - 1.2, u + PITCH / 2, v - 1.7, t - .25, .022, 'ward', 5)
    S.box(-L, L, 0, wallh, -.34, -.02, 'end' if end else 'side', .02, 2.); S.box(-L, L, wallh, wallh + .09, -.42, .04, 'ward', .015, 1.5); return S
def corner(sx, sz):      # the rows round a corner, two stairs in them
    for r in range(ROWS): top, v = 1.25 + r * SH, .5 + r * SD; band(sx, sz, max(.001, v - SD / 2), v + SD / 2 + (.02 if r < ROWS - 1 else 0), max(0, top - SH - .3) if r else 0, top, 'step', .9); band(sx, sz, max(.02, v - .02), v + SD / 2 + .01, top - .02, top + .34, 'bench', .8)['seat'] = 1
    cornerseats(sx, sz)
def lampbox(x0, x1, y0, y1, z0, z1, c): o = box(x0, x1, y0, y1, z0, z1, c, 0., .1); GLOW.append(o); o.visible_shadow = False; return o
def S_glow(S, u0, u1, y0, y1, v0, v1, c): (a, p), (b, d) = S.at(u0, v0), S.at(u1, v1); return lampbox(min(a, b), max(a, b), y0, y1, min(p, d), max(p, d), c)
def slab(S, u0, u1, v0, y0, v1, yb, t, pig, dens=.4):      # a roof: from (v0, y0) up to (v1, yb), t thick
    q = [S.at(u0, v0), S.at(u1, v0), S.at(u1, v1), S.at(u0, v1)]; Y = (y0, y0, yb, yb)
    return done(fix(mesh('roof', [(p[0], h, p[1]) for p, h in zip(q, Y)] + [(p[0], h + t, p[1]) for p, h in zip(q, Y)], [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])), pig, dens)
def bar(S, u0, v0, y0, u1, v1, y1, r, pig, n=5): a, b = S.at(u0, v0), S.at(u1, v1); return tube([(a[0], y0, a[1]), (b[0], y1, b[1])], r, pig, .4, n)
def mast(mx, mz, h, nx=6, ny=4, foot=0., k=42000, tint='#f6f8ff'):      # a pole with a panel of lamps that looks at the court
    s, t = (1 if mx > 0 else -1), (1 if mz > 0 else -1); tube([(mx, foot, mz), (mx, h - .4, mz)], .24, '#525a66', .5, 8); R = math.atan2(-mx, -mz)
    for i in range(nx):
        for j in range(ny):
            u, y = (i - (nx - 1) / 2) * .92, h + j * .82; o = lathe([(.001, 0), (.33, 0), (.33, .10), (.001, .10)], (0, 0, 0), '#f4f8ff', 10, .1); o.data.transform(Matrix.Translation(Vector(B(mx + u * math.cos(R), y, mz - u * math.sin(R)))) @ (Vector(B(-mx * .9, -22, -mz * .9)).to_track_quat('Z', 'Y').to_matrix().to_4x4())); GLOW.append(o); o.visible_shadow = False
    w, t_ = nx * .46 + .14, ny * .82; o = box(-w, w, -.45, t_ - .18, -.14, .0, '#2a313b', .0, .3); o.data.transform(Matrix.Translation(Vector(B(mx + s * .25, h - .1, mz + t * .25))) @ Matrix.Rotation(R, 4, 'Z')); LAMPS.append(((mx * .965, h + 1.7, mz * .965), k, tint, 1.2, (s * 1.5, 0, t * 5), 70, .5))
def doors(S):
    for u in (-13.1, 13.1): S.box(u - .95, u + .95, 0, 2.1, -.41, -.30, 'inside', .0, 1.)
def second(S, k, L, n, y1, vb0=-1.1, rise=.74, deep=.88, exits=(-.62, -.21, .21, .62), glow='#ffe2b4'):      # an upper tier with its doorways; gives the height of its last row and where its back is
    for r in range(n):
        top, v = y1 + .55 + r * rise, BACK + vb0 + r * deep; S.box(-L, L, top - rise - .25, top, v - deep / 2, v + deep / 2 + .02, 'step', .0, .55); S.box(-L, L, top - .02, top + .30, v + .06, v + .42, 'bench', .0, .4)['seat'] = 1
        for i in range(int(2 * L / .62)):
            u = -L + (i + .5) * .62
            if i % 14 == 7 or any(abs(u - q * L) < 1.25 and 1 <= r <= 4 for q in exits): continue
            x, z = S.at(u, v + .1); UP.append((x, top, z, k))
    for q in exits: v0 = BACK + vb0 + deep * .5; S.box(q * L - 1.15, q * L + 1.15, y1 + .9, y1 + 3.5, v0 + .1, v0 + deep * 4, 'deep', .0, .5); S.box(q * L - .85, q * L + .85, y1 + 1.0, y1 + 3.15, v0 + .02, v0 + .14, 'inside', .0, .5); S_glow(S, q * L - .8, q * L + .8, y1 + 2.95, y1 + 3.07, v0 - .02, v0 + .03, glow)
    return y1 + .55 + (n - 1) * rise, BACK + vb0 + n * deep
def terrace(S, k, L, y, m, warm, share=.7):      # who stands or sits in the boxes between the tiers
    w = 2 * L / m
    for i in range(m):
        for j in range(5): (UP.append((*[(q := S.at(-L + (i + .5) * w + (j - 2) * .62 + rn.uniform(-.1, .1), BACK - .55))[0], y + .28, q[1]][:3], k + 'b')) if rn.random() < share else None)
def gable(S, k, L, P, pig):      # both ends of a side: a wall that follows its outline
    for sz in (-1, 1):
        u0 = sz * L; V = [(S.at(u0 + d, v)[0], h, S.at(u0 + d, v)[1]) for d in (0, .3 * sz) for v, h in P]; m_ = len(P); done(fix(mesh('gable', V, [tuple(range(m_)), tuple(range(m_, 2 * m_))] + [(i, (i + 1) % m_, m_ + (i + 1) % m_, m_ + i) for i in range(m_)])), pig, .5)
def pyramid(cx, cz, w, y0, y1, pig, dens=.3): done(fix(mesh('spire', [(cx - w, y0, cz - w), (cx + w, y0, cz - w), (cx + w, y0, cz + w), (cx - w, y0, cz + w), (cx, y1, cz)], [(0, 1, 2, 3), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])), pig, dens)
y = HT + .9
if SURF == 'hard':      # a big modern arena at a harbour: the lower rows run all the way round, both ends are low and look out over the water; two tiers and a roof along the sides
    RIM = HT + .55
    for k, g, sz in (('far', 'end0', -1), ('near', 'end1', 1)):
        S = bowl(k, 2.5); L = CX; doors(S)
        # the rim: a gangway, a parapet with a line of light, glass on top; behind the board a lighter house on legs
        S.box(-L, L, 0, HT - .1, BACK - .47, BACK + 2.6, 'crown', .02, .6); S.box(-L, L, HT - .1, RIM + .62, BACK + 2.2, BACK + 2.6, 'crown', .02, .8); S_glow(S, -L, L, RIM + .36, RIM + .42, BACK + 2.16, BACK + 2.2, '#cfe0ff')
        for i in range(22): u = -L + (i + .5) * 2 * L / 22; (bar(S, u, BACK + 2.4, RIM + .6, u, BACK + 2.4, RIM + 1.55, .025, 'ward', 5) if abs(u) > 5.4 else None)
        for s in (-1, 1): bar(S, s * 5.4, BACK + 2.4, RIM + 1.55, s * L, BACK + 2.4, RIM + 1.55, .03, 'ward', 5)
        S.box(-5.35, 5.35, y - .55, y + 5.25, BACK - .55, BACK - .20, 'deep', .04, .8); S.box(-4.3, 4.3, y + .55, y + 4.15, BACK - .62, BACK - .5, 'inside', .02, .6); S.box(-5.0, 5.0, y - .55, y + 4.9, BACK - .2, BACK + 1.6, 'crown', .04, .5)
        S_glow(S, -5.35, 5.35, y + 5.30, y + 5.36, BACK - .52, BACK - .46, '#cfe0ff'); S_glow(S, -5.35, 5.35, y - .68, y - .62, BACK - .52, BACK - .46, '#cfe0ff')
        for sx in (-1, 1):
            corner(sx, sz); band(sx, sz, BACK - .47, BACK + 2.6, 0, HT - .1, 'crown', .6); band(sx, sz, BACK + 2.2, BACK + 2.6, HT - .1, RIM + .62, 'crown', .8); bandglow(sx, sz, BACK + 2.16, BACK + 2.2, RIM + .36, RIM + .42, '#cfe0ff', 12); band(sx, sz, BACK + 2.37, BACK + 2.43, RIM + 1.52, RIM + 1.58, 'ward', .4, 10)
            for i in range(7): a = math.radians(8 + i * 12.3); tube([(sx * (CX + (BACK + 2.4) * math.sin(a)), RIM + .6, sz * (CZ + (BACK + 2.4) * math.cos(a))), (sx * (CX + (BACK + 2.4) * math.sin(a)), RIM + 1.55, sz * (CZ + (BACK + 2.4) * math.cos(a)))], .025, 'ward', .4, 5)
        grp(g)
    for k in ('left', 'right'):
        S = bowl(k, 1.3); L = CZ; s = -1 if k == 'left' else 1; S.box(-L, L, 0, HT + .95, BACK - .47, BACK - .07, 'crown', .02, .8)
        # glass boxes with warm rooms behind, the board that runs above them
        S.box(-L, L, y - .1, y + .12, BACK - 1.5, BACK + 3.4, 'crown', .02, .7); S.box(-L, L, y + 2.8, y + 3.95, BACK - 1.72, BACK + 3.4, 'deep', .02, .8); S.box(-L, L, y, y + 2.8, BACK + 3.0, BACK + 3.2, '#6a5238', .0, .7); m = 12; w = 2 * L / m
        S_glow(S, -L, L, y + 2.86, y + 2.93, BACK - 1.79, BACK - 1.72, '#dbe8ff'); S_glow(S, -L, L, y + 3.84, y + 3.91, BACK - 1.79, BACK - 1.72, '#dbe8ff')
        for i in range(m + 1): u = -L + i * w; S.box(u - .06, u + .06, y + .1, y + 2.8, BACK - 1.3, BACK + 3.0, 'deep', .0, .4)
        for i in range(m):
            u = -L + (i + .5) * w; warm = rn.choice(['#ffd9a0', '#ffe2b4', '#ffcf90', '#fff0d8'])
            for j in range(3): S_glow(S, u - w / 2 + .35 + j * w / 3.2, u - w / 2 + .35 + j * w / 3.2 + w / 6, y + 2.70, y + 2.78, BACK - .3, BACK + 2.2, warm)
            LAMPS.append(((s * (XS + .35 + BACK + 1.0), y + 2.5, -u), 1100, '#ffcf96', .5, (s * (XS + BACK), y, -u), 150, .8))
            S.box(u - w / 2 + .06, u + w / 2 - .06, y + 2.72, y + 2.8, BACK - 1.6, BACK + 3.0, '#a89c88', .0, .7); S.box(u - w / 2 + .3, u + w / 2 - .3, y + .1, y + .62, BACK - .75, BACK - .15, '#3a3430', .0, .4)
            for j in range(5): (UP.append((*[(q := S.at(u + (j - 2) * .62 + rn.uniform(-.1, .1), BACK - .55))[0], y + .28, q[1]][:3], k + 'b')) if rn.random() < .7 else None)
        # the second tier
        y1 = y + 3.55; vb0 = -1.1; yt, vb = second(S, k, L, 11, y1); S.box(-L, L, y1 + .55, y1 + 1.42, BACK + vb0 - .52, BACK + vb0 - .44, 'crown', .0, .7)
        S.box(-L, L, y1 + .6, yt + 4.7, vb + .1, vb + .5, 'crown', .0, .4)
        # the roof: a thin wing on ribs, a double line of lamps along its edge
        ye, yb, ve = yt + 3.9, yt + 5.2, BACK - 6.0; slab(S, -L - 1.2, L + 1.2, ve, ye, vb + .8, yb, .22, '#2a3340'); f = lambda v: ye + (yb - ye) * (v - ve) / (vb + .8 - ve)
        for i in range(17):
            u = -L + i * 2 * L / 16; bar(S, u, ve + .25, f(ve + .25) - .28, u, vb, f(vb) - 1.5, .085, '#aab4c2', 6); bar(S, u, ve + .25, f(ve + .25) - .1, u, vb, f(vb) - .1, .06, '#aab4c2', 5)
            for j in range(5): v2 = ve + 1.6 + j * 2.7; q = (v2 - ve - .25) / (vb - ve - .25); lo = f(ve + .25) - .28 + q * (f(vb) - 1.5 - f(ve + .25) + .28); bar(S, u, v2, lo, u, v2 + 1.35, f(v2 + 1.35) - .1, .035, '#aab4c2', 4)
        for q in (.6, 5.2, 9.8): bar(S, -L, ve + q, f(ve + q) - .16, L, ve + q, f(ve + q) - .16, .06, '#aab4c2', 5)
        for i in range(30): u = -L + (i + .5) * 2 * L / 30; S_glow(S, u - .46, u + .46, ye - .50, ye - .30, ve - .10, ve + .04, '#f4f8ff'); S_glow(S, u - .46, u + .46, ye - .52, ye - .47, ve + .10, ve + .42, '#f4f8ff')
        S.box(-L - 1.2, L + 1.2, ye - .56, ye + .02, ve + .02, ve + .12, 'deep', .0, .4)
        for i in range(5): z = (i - 2) * 8.; LAMPS.append(((s * (XS + ve + .3), ye - .7, z * 1.12), 21000, '#f2f6ff', 1.6, (-s * 1.5, 0, z * 1.15), 96, .9)); LAMPS.append(((s * (XS + ve), ye - .8, z * 1.1), 5200, '#e4ecff', 1.2, (s * 24, 8, z * 1.1), 128, .9))
        # both ends of it: a wall that follows the steps, a tower of glass with the stairs in it
        for sz in (-1, 1):
            u0 = -sz * L if k == 'left' else sz * L; P = [(BACK - .47, 0), (vb + .5, 0), (vb + .5, yt + 4.6), (vb, yt + 4.6), (vb, yt + .9), (BACK + vb0 - .5, y1 + 1.35), (BACK + vb0 - .5, y - .1), (BACK - .47, y - .1)]
            V = [(S.at(u0 + d, v)[0], h, S.at(u0 + d, v)[1]) for d in (0, .3 * (1 if u0 > 0 else -1)) for v, h in P]; m_ = len(P); done(fix(mesh('gable', V, [tuple(range(m_)), tuple(range(m_, 2 * m_))] + [(i, (i + 1) % m_, m_ + (i + 1) % m_, m_ + i) for i in range(m_)])), 'crown', .5)
            z0 = sz * (L + .5); z1 = sz * (L + 4.3); x0, x1 = s * (XS + 10.6), s * (XS + 15.2); a, b, c, d = min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1); TH = yt + 3.2
            box(a + .5, b - .5, 0, TH, c + .5, d - .5, '#565046', .0, .5); [box(a, b, h_, h_ + .22, c, d, 'crown', .0, .5) for h_ in [HT + i * 3.05 for i in range(int((TH - HT) / 3.05) + 1)] + [TH]]
            for i in range(int((TH - HT) / 3.05)):
                h_ = HT + i * 3.05; lampbox(a + .7, b - .7, h_ + 2.86, h_ + 2.96, c + .02, d - .02, rn.choice(['#ffdca8', '#ffe8c6', '#fff0dc'])); LAMPS.append((((a + b) / 2 - s * 1.9, h_ + 2.6, (c + d) / 2 + sz * 1.95), 420, '#ffd9a4', .4, ((a + b) / 2, h_, (c + d) / 2), 170, .8))
                for q in range(9): xx = a + (b - a) * q / 8; box(xx - .035, xx + .035, h_, h_ + 3.05, c if sz < 0 else d - .06, c + .06 if sz < 0 else d, 'ward', .0, .25); zz = c + (d - c) * q / 8; box(a if s > 0 else b - .06, a + .06 if s > 0 else b, h_, h_ + 3.05, zz - .035, zz + .035, 'ward', .0, .25)
    for sx in (-1, 1):
        for sz in (-1, 1): mast(sx * 23.2, sz * 27.8, 20.2, 7, 4, foot=0, k=15000)
elif SURF == 'clay':      # an open theatre of pale stone under old pines: an arcade with warm light in it between the tiers, a row of columns along the top, no roof
    RIM = HT + .55; WARM = ['#ffcf90', '#ffd9a0', '#ffe2b4']
    for k, g, sz in (('far', 'end0', -1), ('near', 'end1', 1)):
        S = bowl(k, 2.5); L = CX; doors(S); b0, b1 = BACK + 2.05, BACK + 2.75
        S.box(-L, L, 0, HT - .1, BACK - .47, BACK + 2.9, 'step', .02, .6); S.box(-L, L, HT - .1, RIM + .78, b0 + .12, b1 - .1, 'crown', .02, .8); S.box(-L, L, RIM + .78, RIM + 1.0, b0 - .06, b1 + .06, 'ward', .03, .8); S_glow(S, -L, L, RIM + .70, RIM + .75, b0 + .02, b0 + .06, '#ffd9a0')
        for i in range(12):      # piers in the parapet, a stone ball on every second one
            u = -L + (i + .5) * 2 * L / 12
            if abs(u) > 6.6: S.box(u - .30, u + .30, HT - .1, RIM + 1.16, b0 - .14, b1 + .14, 'ward', .02, .7); (lathe([(.001, 0), (.10, .02), (.10, .10), (.26, .26), (.30, .42), (.22, .62), (.001, .72)], (S.at(u, (b0 + b1) / 2)[0], RIM + 1.16, S.at(u, (b0 + b1) / 2)[1]), 'ward', 12, .7) if i % 2 else None)
        # the board between two pylons
        S.box(-5.35, 5.35, y - .55, y + 5.25, BACK - .55, BACK - .20, 'deep', .04, .8); S.box(-4.3, 4.3, y + .55, y + 4.15, BACK - .62, BACK - .5, 'inside', .02, .6); S.box(-5.0, 5.0, y - .55, y + 4.9, BACK - .2, BACK + 1.6, 'crown', .04, .5)
        for s in (-1, 1): S.box(min(s * 5.45, s * 6.35), max(s * 5.45, s * 6.35), HT - .1, y + 5.9, BACK - .62, BACK + 1.0, 'ward', .03, .8); S.box(min(s * 5.35, s * 6.45), max(s * 5.35, s * 6.45), y + 5.9, y + 6.12, BACK - .72, BACK + 1.1, 'ward', .02, .7); S_glow(S, s * 5.9 - .28, s * 5.9 + .28, y - .52, y - .46, BACK - .72, BACK - .64, '#ffd9a0')
        for sx in (-1, 1):
            corner(sx, sz); band(sx, sz, BACK - .47, BACK + 2.9, 0, HT - .1, 'step', .6); band(sx, sz, b0 + .12, b1 - .1, HT - .1, RIM + .78, 'crown', .8); band(sx, sz, b0 - .06, b1 + .06, RIM + .78, RIM + 1.0, 'ward', .8); bandglow(sx, sz, b0 + .02, b0 + .06, RIM + .70, RIM + .75, '#ffd9a0', 12)
            for i in range(5): a = 9 + i * 18.; r0 = math.degrees(.30 / b0); band(sx, sz, b0 - .14, b1 + .14, HT - .1, RIM + 1.16, 'ward', .7, 1, a - r0, a + r0)
        grp(g)
    for k in ('left', 'right'):
        S = bowl(k, 1.3); L = CZ; s = -1 if k == 'left' else 1; S.box(-L, L, 0, HT + .95, BACK - .47, BACK - .07, 'crown', .02, .8)
        S.box(-L, L, y - .1, y + .12, BACK - 1.5, BACK + 3.6, 'step', .02, .7); S.box(-L, L, y + 2.8, y + 3.95, BACK - 1.72, BACK + 3.6, 'ward', .02, .8); S.box(-L, L, y + 3.95, y + 4.10, BACK - 1.86, BACK - 1.2, 'ward', .02, .7); S.box(-L, L, y, y + 2.8, BACK + 3.2, BACK + 3.4, '#b08c62', .0, .7); m = 13; w = 2 * L / m
        S.box(-L, L, y + 2.92, y + 3.84, BACK - 1.75, BACK - 1.70, 'end', .0, .9)
        for i in range(m + 1): u = -L + i * w; S.box(max(-L, u - .34), min(L, u + .34), y + .1, y + 2.8, BACK - 1.55, BACK - .85, 'ward', .02, .7); S.box(max(-L, u - .42), min(L, u + .42), y + 1.72, y + 1.86, BACK - 1.62, BACK - .8, 'ward', .01, .6)
        for i in range(m):      # arches
            u = -L + (i + .5) * w; R = w / 2 - .34; n_ = 8; P = [(u - w / 2 + .3, y + 2.82)] + [(u - R * math.cos(math.pi * j / n_), y + 1.80 + .92 * math.sin(math.pi * j / n_)) for j in range(n_ + 1)] + [(u + w / 2 - .3, y + 2.82)]; V = [(S.at(a_, v_)[0], h_, S.at(a_, v_)[1]) for v_ in (BACK - 1.5, BACK - .9) for a_, h_ in P]; q = len(P)
            for j in range(1, q - 2):      # (the spandrel, piece by piece: a plate from the arch up to the beam)
                (a0, h0), (a1, h1) = P[j], P[j + 1]; W = [(S.at(a_, v_)[0], h_, S.at(a_, v_)[1]) for v_ in (BACK - 1.5, BACK - .9) for a_, h_ in ((a0, h0), (a1, h1), (a1, y + 2.82), (a0, y + 2.82))]; done(fix(mesh('arch', W, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4)])), 'ward', .7)
            warm = rn.choice(WARM); LAMPS.append(((s * (XS + .35 + BACK + 1.2), y + 2.5, -u), 1700, warm, .5, (s * (XS + BACK), y, -u), 150, .8)); S_glow(S, u - .16, u + .16, y + 2.15, y + 2.55, BACK + .9, BACK + 1.2, warm); S.box(u - w / 2 + .5, u + w / 2 - .5, y + .1, y + .62, BACK - .75, BACK - .15, '#5a4a3a', .0, .4)
        terrace(S, k, L, y, m, WARM, .75)
        y1 = y + 3.55; vb0 = -1.1; yt, vb = second(S, k, L, 10, y1); S.box(-L, L, y1 + .55, y1 + 1.42, BACK + vb0 - .52, BACK + vb0 - .40, 'crown', .0, .7); S.box(-L, L, y1 + 1.42, y1 + 1.50, BACK + vb0 - .60, BACK + vb0 - .34, 'ward', .0, .6)
        # along the top: a wall, columns before it, a beam on them, light from below between them
        c0, H0, H1 = vb + .9, yt + .9, yt + 5.1; S.box(-L, L, y1 + .6, H0, vb + .1, vb + 3.0, 'crown', .0, .4); S.box(-L, L, H0, H1 + .3, vb + 2.5, vb + 3.0, '#b39a74', .0, .5); S.box(-L - .2, L + .2, H1, H1 + .95, vb + .45, vb + 3.0, 'ward', .02, .5); S.box(-L - .4, L + .4, H1 + .95, H1 + 1.18, vb + .22, vb + 3.2, 'ward', .02, .5); n = 15
        for i in range(n):
            u = -L + .7 + i * (2 * L - 1.4) / (n - 1); x, z = S.at(u, c0); lathe([(.36, 0), (.36, .16), (.29, .20), (.29, .30), (.265, H1 - H0 - .42), (.27, H1 - H0 - .34), (.36, H1 - H0 - .16), (.38, H1 - H0)], (x, H0, z), 'ward', 12, .5)
            if i < n - 1: u2 = u + (L - .7) / (n - 1); S_glow(S, u2 - .5, u2 + .5, H0 + .02, H0 + .08, vb + 2.0, vb + 2.3, '#ffd49a'); LAMPS.append(((S.at(u2, vb + 1.6)[0], H0 + .3, S.at(u2, vb + 1.6)[1]), 700, '#ffc98a', .4, (S.at(u2, vb + 2.6)[0], H1, S.at(u2, vb + 2.6)[1]), 140, .8))
        for i in range(8): u = -L + (i + .5) * 2 * L / 8; bar(S, u, vb + 1.7, H1 + 1.1, u, vb + 1.7, H1 + 4.6, .045, '#8a8278', 5); a_, b_ = S.at(u + .05, vb + 1.7), S.at(u + 1.5, vb + 1.95); done(mesh('flag', [(a_[0], H1 + 3.4, a_[1]), (b_[0], H1 + 3.25, b_[1]), (b_[0], H1 + 4.25, b_[1]), (a_[0], H1 + 4.45, a_[1])], [(0, 1, 2, 3), (3, 2, 1, 0)]), rn.choice(['#d9d4c8', '#20466e', '#b8542e']), .3)
        for i in range(5):      # slim posts with a double row of lamps over the columns
            u = (i - 2) * 9.2; bar(S, u, vb + 2.2, H1 + 1.1, u, vb - .3, H1 + 6.6, .10, '#6a6258', 6); S.box(u - 1.9, u + 1.9, H1 + 6.35, H1 + 7.55, vb - .30, vb - .15, '#3a352f', .0, .4)
            for j in range(4):
                for q in range(2): S_glow(S, u - 1.72 + j * .9, u - .98 + j * .9, H1 + 6.46 + q * .52, H1 + 6.88 + q * .52, vb - .40, vb - .30, '#fff2e0')
            z = s * u; LAMPS.append(((s * (XS + .35 + vb - .6), H1 + 6.9, z), 52000, '#fff0dc', 1.6, (-s * 1.0, 0, z * 1.05), 62, .9)); LAMPS.append(((s * (XS + .35 + vb - 1.), H1 + 7.4, z), 9000, '#ffe6c8', 1.2, (s * 24, 8, z), 120, .9))
        for i in range(5): LAMPS.append(((s * (XS + BACK - 7.), yt + 5.2, (i - 2) * 8.8), 5200, '#ffe9cf', 1.6, (s * 24, 8, (i - 2) * 8.8), 128, .9))
        gable(S, k, L, [(BACK - .47, 0), (vb + 3.0, 0), (vb + 3.0, H1 + .9), (vb + .5, H1 + .9), (vb + .5, H0), (vb, yt + .9), (BACK + vb0 - .5, y1 + 1.35), (BACK + vb0 - .5, y - .1), (BACK - .47, y - .1)], 'crown')
    for sx in (-1, 1):
        for sz in (-1, 1): mast(sx * 23.2, sz * 27.8, 20.2, 6, 4, foot=0, k=15000, tint='#fff4e4')
else:      # a club among old trees: hedges round the rim, a pavilion of glass and white wood between the tiers, a light roof over the upper one
    RIM = HT + .55; WARM = ['#ffd9a0', '#ffe2b4', '#fff0d8']; HEDGE = '#1d3a22'
    def clump(o, k=.06):      # clipped green, never quite even
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 1.2], cuts=9, use_grid_fill=True)
        for v in bm.verts: v.co += Vector((rn.uniform(-k, k), rn.uniform(-k, k), rn.uniform(-k, k)))
        bm.to_mesh(o.data); bm.free(); return o
    for k, g, sz in (('far', 'end0', -1), ('near', 'end1', 1)):
        S = bowl(k, 2.5); L = CX; doors(S)
        S.box(-L, L, 0, HT - .1, BACK - .47, BACK + 2.6, 'step', .02, .6); S.box(-L, L, HT - .1, RIM + .30, BACK + 1.9, BACK + 2.1, 'ward', .02, .8); S_glow(S, -L, L, RIM + .20, RIM + .25, BACK + 1.84, BACK + 1.88, '#fff0d8')
        for s in (-1, 1): clump(S.box(min(s * 5.7, s * L), max(s * 5.7, s * L), HT - .1, RIM + 1.25, BACK + 2.15, BACK + 3.1, HEDGE, .0, .8))
        S.box(-5.35, 5.35, y - .55, y + 5.25, BACK - .55, BACK - .20, 'deep', .04, .8); S.box(-4.3, 4.3, y + .55, y + 4.15, BACK - .62, BACK - .5, 'inside', .02, .6); S.box(-5.0, 5.0, y - .55, y + 4.9, BACK - .2, BACK + 1.6, 'crown', .04, .5); S.box(-5.6, 5.6, y + 5.25, y + 5.45, BACK - .8, BACK + 1.8, 'ward', .02, .7)
        for s in (-1, 1): S.box(min(s * 5.38, s * 5.62), max(s * 5.38, s * 5.62), HT - .1, y + 5.25, BACK - .60, BACK - .30, 'ward', .02, .7)
        S_glow(S, -5.2, 5.2, y + 5.17, y + 5.23, BACK - .78, BACK - .70, '#fff4e2')
        for sx in (-1, 1): corner(sx, sz); band(sx, sz, BACK - .47, BACK + 2.6, 0, HT - .1, 'step', .6); band(sx, sz, BACK + 1.9, BACK + 2.1, HT - .1, RIM + .30, 'ward', .8); bandglow(sx, sz, BACK + 1.84, BACK + 1.88, RIM + .20, RIM + .25, '#fff0d8', 12); clump(band(sx, sz, BACK + 2.15, BACK + 3.1, HT - .1, RIM + 1.25, HEDGE, .8, 26), .07)
        grp(g)
    for k in ('left', 'right'):
        S = bowl(k, 1.3); L = CZ; s = -1 if k == 'left' else 1; S.box(-L, L, 0, HT + .95, BACK - .47, BACK - .07, 'crown', .02, .8)
        # the pavilion: white posts and rails, tall windows, warm rooms behind them, the board above
        S.box(-L, L, y - .1, y + .12, BACK - 1.5, BACK + 3.4, 'step', .02, .7); S.box(-L, L, y + 2.8, y + 3.95, BACK - 1.72, BACK + 3.4, 'crown', .02, .8); S.box(-L, L, y + 3.95, y + 4.05, BACK - 1.82, BACK - 1.2, 'ward', .01, .7); S.box(-L, L, y + 2.72, y + 2.80, BACK - 1.80, BACK - 1.2, 'ward', .01, .7); S.box(-L, L, y, y + 2.8, BACK + 3.0, BACK + 3.2, '#8a6a48', .0, .7); m = 11; w = 2 * L / m
        for i in range(m + 1): u = -L + i * w; S.box(u - .09, u + .09, y + .1, y + 2.8, BACK - 1.55, BACK - 1.37, 'ward', .0, .5); S.box(u - .05, u + .05, y + .1, y + 2.8, BACK + .55, BACK + 3.0, 'ward', .0, .4)
        for h_ in (.95, .55, .25): S.box(-L, L, y + h_, y + h_ + .05, BACK - 1.49, BACK - 1.43, 'ward', .0, .5)
        for i in range(m):
            u = -L + (i + .5) * w; warm = rn.choice(WARM)
            for j in range(4): S.box(u - w / 2 + (j + 1) * w / 5 - .025, u - w / 2 + (j + 1) * w / 5 + .025, y + .1, y + 2.8, BACK + .55, BACK + .61, 'ward', .0, .4)
            S.box(u - w / 2, u + w / 2, y + 2.05, y + 2.11, BACK + .55, BACK + .61, 'ward', .0, .4); S.box(u - w / 2 + .3, u + w / 2 - .3, y + .1, y + .62, BACK - .75, BACK - .15, '#4a3a2c', .0, .4)
            for j in range(2): S_glow(S, u - .9 + j * 1.5, u - .6 + j * 1.5, y + 2.35, y + 2.62, BACK + 1.5, BACK + 1.8, warm)
            LAMPS.append(((s * (XS + .35 + BACK + 1.0), y + 2.5, -u), 1300, '#ffd29a', .5, (s * (XS + BACK), y, -u), 150, .8)); S.box(u - w / 2 + .06, u + w / 2 - .06, y + 2.72, y + 2.8, BACK - 1.6, BACK + 3.0, '#d2cdbf', .0, .7)
        terrace(S, k, L, y, m, WARM, .75)
        y1 = y + 3.55; vb0 = -1.1; yt, vb = second(S, k, L, 9, y1); S.box(-L, L, y1 + .55, y1 + 1.42, BACK + vb0 - .52, BACK + vb0 - .44, 'crown', .0, .7); S.box(-L, L, y1 + 1.42, y1 + 1.49, BACK + vb0 - .58, BACK + vb0 - .38, 'ward', .0, .6); S.box(-L, L, y1 + .6, yt + 4.4, vb + .1, vb + .5, 'crown', .0, .4)
        # the roof: rises from the back, a white lattice under dark green, a skirt of glass at its edge
        ve = BACK - 3.0; f = lambda v: yt + 3.7 + 1.7 * math.sin(math.pi * .5 * (v - ve) / (vb + .8 - ve)); N_ = 5; vs = [ve + (vb + .8 - ve) * j / N_ for j in range(N_ + 1)]
        for a_, b_ in zip(vs, vs[1:]): slab(S, -L - 1.2, L + 1.2, a_, f(a_), b_, f(b_), .16, '#e6e8de'); slab(S, -L - 1.2, L + 1.2, a_, f(a_) + .165, b_, f(b_) + .165, .10, '#24402f')
        for i in range(15):
            u = -L + i * 2 * L / 14; low = [(v, f(v) - .16 - 1.25 * math.sin(math.pi * min(1, (v - ve) / (vb + .8 - ve) * 1.0)) ** .8) for v in vs]
            for (v0, h0), (v1, h1) in zip(low, low[1:]): bar(S, u, v0, h0, u, v1, h1, .07, 'ward', 5)
            for (v0, h0), (v1, h1) in zip(low[1:-1], low[2:]): bar(S, u, v0, h0, u, v0, f(v0), .035, 'ward', 4); bar(S, u, v0, h0, u, v1, f(v1), .03, 'ward', 4)
        for v in vs[1:-1]: bar(S, -L, v, f(v) - .1, L, v, f(v) - .1, .05, 'ward', 5)
        S.box(-L - 1.2, L + 1.2, f(ve) - .62, f(ve) + .30, ve - .06, ve + .06, 'crown', .0, .5); S.box(-L - 1.2, L + 1.2, f(ve) - .70, f(ve) - .62, ve - .12, ve + .12, 'ward', .0, .5)
        for i in range(26): u = -L + (i + .5) * 2 * L / 26; S_glow(S, u - .40, u + .40, f(ve) - .56, f(ve) - .34, ve - .14, ve - .04, '#fff8ea')
        for i in range(5): z = (i - 2) * 8.; LAMPS.append(((s * (XS + ve + .1), f(ve) - .9, z * 1.12), 21000, '#fffaf0', 1.6, (-s * 1.5, 0, z * 1.15), 96, .9)); LAMPS.append(((s * (XS + ve), f(ve) - .9, z * 1.1), 5200, '#fff0dc', 1.2, (s * 24, 8, z * 1.1), 128, .9))
        gable(S, k, L, [(BACK - .47, 0), (vb + .5, 0), (vb + .5, yt + 4.4), (vb, yt + 4.4), (vb, yt + .9), (BACK + vb0 - .5, y1 + 1.35), (BACK + vb0 - .5, y - .1), (BACK - .47, y - .1)], 'crown')
        for sz in (-1, 1):      # a white house at each end, a pointed roof, a clock on one of them
            cx, cz, w2 = s * (XS + 12.6), sz * (L + 3.0), 2.5; TH = yt + 1.8; box(cx - w2, cx + w2, 0, TH, cz - w2, cz + w2, '#c9ccbf', .0, .6); [box(cx - w2 - .08, cx + w2 + .08, h_, h_ + .16, cz - w2 - .08, cz + w2 + .08, 'ward', .0, .5) for h_ in [HT + i * 3.2 for i in range(int((TH - HT) / 3.2) + 1)]]; box(cx - w2 - .35, cx + w2 + .35, TH, TH + .22, cz - w2 - .35, cz + w2 + .35, 'ward', .0, .5); pyramid(cx, cz, w2 + .3, TH + .22, TH + 4.4, '#24402f', .5); tube([(cx, TH + 4.3, cz), (cx, TH + 6.2, cz)], .05, 'ward', .4, 5)
            for i in range(int((TH - HT) / 3.2)):
                h_ = HT + i * 3.2 + .9
                for q in (-1.25, 0, 1.25): c_ = rn.choice(WARM + ['#c89a60']); lampbox(cx + q - .36, cx + q + .36, h_, h_ + 1.5, cz + sz * w2 - .03, cz + sz * w2 + .03, c_); lampbox(cx - s * w2 - .03, cx - s * w2 + .03, h_, h_ + 1.5, cz + q - .36, cz + q + .36, c_)
    for sx in (-1, 1):
        for sz in (-1, 1): mast(sx * 23.2, sz * 27.8, 20.2, 6, 4, foot=0, k=15000, tint='#fffaf0')
for s in (-1, 1): LAMPS.append(((0, 26, s * 6), 9000, '#e4ecff', 2.5, (0, 3, s * 27), 100, .9))
for s in (-1, 1): box(-110, 110, -.6, -.02, min(s * (ZB + 9.6), s * 130), max(s * (ZB + 9.6), s * 130), 'ground', .0, .02); box(min(s * (XS + 9.6), s * 110), max(s * (XS + 9.6), s * 110), -.6, -.021, -ZB - 9.6, ZB + 9.6, 'ground', .0, .02); LAMPS.append(((0, 22, s * 8), 9000, '#dfe9ff', 1.5, (0, 6, s * 26), 84, .8))
grp('main')
GM = bpy.data.materials.new('glow'); GM.use_nodes = True; _n = GM.node_tree.nodes; _e = _n.new('ShaderNodeEmission'); _v = _n.new('ShaderNodeVertexColor'); _v.layer_name = 'Col'; GM.node_tree.links.new(_v.outputs[0], _e.inputs[0]); _e.inputs[1].default_value = 3.5; GM.node_tree.links.new(_e.outputs[0], _n['Material Output'].inputs[0])
def shine(): [(o.data.materials.clear(), o.data.materials.append(GM)) for o in GLOW]
def day(): GM.node_tree.nodes['Emission'].inputs[1].default_value = .3; world(.9); shine(); return sunlamp(4.4)
def night():
    GM.node_tree.nodes['Emission'].inputs[1].default_value = 3.5; world(.05); e = [x for x in sc.world.node_tree.nodes if x.type == 'VALTORGB'][0].color_ramp.elements; e[0].color = lin('#27466e') + (1,); e[1].position = .2; e[1].color = lin('#122847') + (1,); e[2].position = .7; e[2].color = lin('#060d1c') + (1,)
    for at, k, c, r, to, cone, soft in LAMPS: l = bpy.data.lights.new('l', 'SPOT'); l.energy = k; l.color = lin(c); l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); col.objects.link(o); o.location = B(*at); o.rotation_euler = (Vector(B(*at)) - Vector(B(*to))).to_track_quat('Z', 'Y').to_euler(); l.spot_size = math.radians(cone); l.spot_blend = soft
    shine()
if MODE == 'bake':      # (all lamps in one piece: hundreds of small things make every look into the scene slow)
    lone = list(GLOW); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in lone]; bpy.context.view_layer.objects.active = lone[0]
    for g in GROUP: GROUP[g] = [o for o in GROUP[g] if o not in lone]
    parts[:] = [o for o in parts if o not in lone]; bpy.ops.object.join(); one = bpy.context.view_layer.objects.active; parts.append(one); GLOW[:] = [one]; one.visible_shadow = False
if MODE == 'look':
    out = sys.argv[4]; W, H, spp = (int(v) for v in (sys.argv[5:8] + ['852', '393', '40'][len(sys.argv[5:8]):]))
    for a, b, c, d, p, y in ((-XS, XS, -ZB, ZB, 'out', 0), (-DW, DW, -HL, HL, 'inn', .004)): done(mesh('g', [(a, y, c), (b, y, c), (b, y, d), (a, y, d)], [(3, 2, 1, 0)]), p)
    ln = lambda x0, x1, z0, z1: done(mesh('l', [(x0, .008, z0), (x1, .008, z0), (x1, .008, z1), (x0, .008, z1)], [(3, 2, 1, 0)]), '#f4f6f8'); q = .05
    for x in (-DW, -4.115, 4.115, DW): ln(x - q, x + q, -HL, HL)
    for z in (-HL, HL): ln(-DW, DW, z - q, z + q)
    for z in (-6.4, 6.4): ln(-4.115, 4.115, z - q, z + q)
    ln(-q, q, -6.4, 6.4); box(-6.4, 6.4, .06, .93, -.015, .015, '#10141c', 0); box(-6.4, 6.4, .90, 1.0, -.03, .03, '#f4f6f8', 0)
    def man(x, y, z, shirt, seat=True): box(x - .19, x + .19, y + (.42 if seat else .75), y + (1.0 if seat else 1.5), z - .12, z + .12, shirt, .05); lathe([(.001, 0), (.10, .06), (.115, .14), (.09, .24), (.001, .28)], (x, y + (1.02 if seat else 1.54), z), rn.choice(SKIN), 7)
    for k, x, y, z in SEATS:
        if k != 'near' and rn.random() < .86: man(x, y - .02, z, rn.choice(SHIRT))
    man(-.6, 0, 12.6, '#e9edf2', False); box(-.78, -.42, 0, .8, 12.5, 12.7, '#1b2742', .05); man(1.6, 0, -12.6, '#2b303a', False); box(1.42, 1.78, 0, .8, -12.7, -12.5, '#c9ccd2', .05)
    m = plaster('p'); [o.data.materials.append(m) for o in parts]; day() if TIME == 'day' else night()
    cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); col.objects.link(o); V_ = [float(v) for v in os.environ.get('VIEW', '0,3.6,16.9,0,3.6,0').split(',')]; o.location = B(*V_[:3]); o.rotation_euler = (Vector(B(*V_[3:])) - Vector(B(*V_[:3]))).to_track_quat('-Z', 'Y').to_euler(); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 24 * 380 / 393; cd.shift_y = 0 if 'VIEW' in os.environ else -(196.5 - 130) / 393; sc.camera = o; cd.clip_end = 400
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 4; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if MODE == 'bake':
    work = sys.argv[3]; N, spp = (int(v) for v in (sys.argv[4:6] + ['1024', '32'][len(sys.argv[4:6]):])); os.makedirs(work, exist_ok=True); import time; T0 = time.time(); say = lambda *a: print('%.0fs' % (time.time() - T0), *a, flush=True)
    m = plaster('house', False); main = [o for o in parts if o not in GLOW]; order = ['end0', 'end1', 'main']
    for g, k in enumerate(order):
        for o in GROUP[k]: o['g'] = g
    for o in main: o.data.materials.append(m); o.data.attributes.new('g', 'INT', 'FACE'); o.data.attributes['g'].data.foreach_set('value', [o['g'] + (10 if o.get('seat') else 0)] * len(o.data.polygons))      # (+10: the place of a row of seats: its light counts, the seats themselves are built in the game)
    for o in GLOW: o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in main]; bpy.context.view_layer.objects.active = main[0]; bpy.ops.object.join(); H = bpy.context.view_layer.objects.active; H.name = H.data.name = 'arena'; me = H.data; nf = len(me.polygons); parts[:] = [H] + list(GLOW); say('faces', nf)
    # what can be seen at all from inside, and from how near: that decides who gets room in the light map
    views = [Vector(B(x, y, z)) for z in (-17., -11., -4., 4., 11., 17.) for x in (-12.5, -5., 5., 12.5) for y in (1.2, 5.)] + [Vector(B(0, 3.7, 17)), Vector(B(0, 3.7, -17)), Vector(B(0, 9, 24)), Vector(B(0, 9, -24))]; dg = bpy.context.evaluated_depsgraph_get(); dens = np.zeros(nf, 'f')
    for p in me.polygons:
        n, c = p.normal, p.center; vs = [me.vertices[i].co for i in p.vertices]; pts = [c] + [c.lerp(v, .86) for v in vs[:: max(1, len(vs) // 4)]]; best = 1e9
        for q in pts:
            q = q + n * .01
            for w in views:
                d = w - q; L_ = d.length
                if L_ >= best or d.dot(n) <= .02 * L_: continue
                if not sc.ray_cast(dg, q, d / L_, distance=L_ - .01)[0]: best = L_
        dens[p.index] = 0 if best > 1e8 else (9. / max(9., best)) ** 1.7
    say('seen', int((dens > 0).sum()))
    for u in list(me.uv_layers): me.uv_layers.remove(u)
    me.uv_layers.new(name='LM'); nl = len(me.loops); tot = np.empty(nf, 'i'); me.polygons.foreach_get('loop_total', tot); me.polygons.foreach_set('select', (dens > 0).tolist())
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0., area_weight=0., correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    lay = lambda: me.uv_layers['LM'].data      # (fetched anew after every change of mode: the old one points at memory that is gone)
    L = np.empty(nl * 2, 'f'); lay().foreach_get('uv', L); L = L.reshape(-1, 2); dl = np.repeat(dens, tot); L *= np.sqrt(np.maximum(dl, 0))[:, None]; lay().foreach_set('uv', L.astype('f').ravel())
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=1.6 / N); bpy.ops.object.mode_set(mode='OBJECT'); L = np.empty(nl * 2, 'f'); lay().foreach_get('uv', L); L = L.reshape(-1, 2); L[dl == 0] = -.5; lay().foreach_set('uv', L.astype('f').ravel()); say('unwrapped')
    # the ground inside the walls has a picture of its own: it is laid over the painted court
    gr = mesh('ground', [(-XS, 0, -ZB), (XS, 0, -ZB), (XS, 0, ZB), (-XS, 0, ZB)], [(3, 2, 1, 0)]); done(gr, 'out'); gr.data.materials.append(m); u = gr.data.uv_layers.new(name='LM'); cg = np.array([[v.co.x, -v.co.y] for v in gr.data.vertices]); li = [l.vertex_index for l in gr.data.loops]; u.data.foreach_set('uv', np.array([[(cg[i, 0] + XS) / 2 / XS, 1 - (cg[i, 1] + ZB) / 2 / ZB] for i in li], 'f').ravel())
    inn = mesh('inn', [(-DW, .003, -HL), (DW, .003, -HL), (DW, .003, HL), (-DW, .003, HL)], [(3, 2, 1, 0)]); done(inn, 'inn'); inn.data.materials.append(m); inn.hide_render = True
    def pimg(n, w, h): i = bpy.data.images.new(n, w, h, alpha=True, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; return i
    im, ig = pimg('lm', N, N), pimg('gr', 640, 800); nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = t; t.select = True
    for o in parts:
        if not o.data.materials: o.data.materials.append(m)
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.max_bounces = 6; c.diffuse_bounces = 5; sc.render.bake.use_clear = True; out = {}
    def bake(o, i, w, h, mar):
        t.image = i; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=mar, use_clear=True); a = np.empty(w * h * 4, 'f'); i.pixels.foreach_get(a); return denoise(a.reshape(h, w, 4)[..., :3])
    order_ = sorted(SEATS, key=lambda q: ['far', 'near', 'left', 'right', 'farc', 'nearc'].index(q[0])) + [('up', *q[:3]) for q in UP]; m_ = 64; PN = m_ * 4; V, F, UVS = [], [], []
    for i, (k, x, y, z) in enumerate(order_):
        t_ = Vector((-x, 0, -z)).normalized(); r_ = Vector((-t_.z, 0, t_.x)); c_ = Vector((x, y + .62, z)) + t_ * .12; n0 = len(V); V += [tuple(c_ + r_ * a * .2 + (Vector((0, .82, 0)) - t_ * .57) * b * .2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F.append((n0, n0 + 1, n0 + 2, n0 + 3)); u, v = i % m_, i // m_; UVS += [((u + a) / m_, (v + b) / m_) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
    pr = mesh('probe', V, F); done(pr, '#808080'); parts.pop(); bm = bmesh.new(); bm.from_mesh(pr.data); bm.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if f.normal.z < 0]); bm.to_mesh(pr.data); bm.free(); ul = pr.data.uv_layers.new(name='LM'); vs_ = [l.vertex_index for l in pr.data.loops]; ul.data.foreach_set('uv', np.array([UVS[i] for i in vs_], 'f').ravel()); pr.data.materials.append(m); pr.hide_render = False; ip = pimg('pr', PN, PN); PR = {}
    # (they must not throw shadows on one another or on the benches)
    pr.visible_shadow = pr.visible_diffuse = pr.visible_glossy = False
    for T_ in ('day', 'night'):
        if T_ == 'day': la = day()
        else: bpy.data.objects.remove(la); night()
        out[T_] = bake(H, im, N, N, 5); np.save('%s/%s.npy' % (work, T_), out[T_]); say(T_, out[T_].mean((0, 1))); g = bake(gr, ig, 640, 800, 0); np.save('%s/ground-%s.npy' % (work, T_), g); say('ground', g.mean((0, 1)))
        PR[T_] = bake(pr, ip, PN, PN, 0).reshape(m_, 4, m_, 4, 3)[:, 1:3, :, 1:3].mean((1, 3)); say('plates', PR[T_].mean((0, 1)))
    # the light on every seat: what lies on the bench under it
    H.data.calc_loop_triangles(); info = dict(masts=[[round(v, 2) for v in q[0]] for q in LAMPS if abs(q[0][0]) > 20 and abs(q[0][2]) > 24]); dg = bpy.context.evaluated_depsgraph_get(); S_ = {k: [] for k in out}
    from mathutils.interpolate import poly_3d_calc
    for q in out: a_ = PR[q].reshape(-1, 3)[:len(order_)]; S_[q] = [int(min(255, max(0, c / 2.2) ** (1 / 2.2) * 255)) for c in a_.ravel()]
    for q in S_: info['seat_' + q] = base64.b64encode(bytes(S_[q])).decode()
    info['count'] = [sum(1 for s in SEATS if s[0] == k) for k in ('far', 'near', 'left', 'right')]
    info['cc'] = sum(1 for s in SEATS if s[0] == 'farc'); info['up'] = [base64.b64encode(np.array([[round(v * 100) for v in q[:3]] for q in UP], '<i2').tobytes()).decode(), len(UP)]
    info['order'] = [k for i, (k, *_) in enumerate(SEATS) if i == 0 or SEATS[i - 1][0] != k]; say('seats', len(SEATS), info['count'], info['order'])
    # the light along the walls round the court (four rows: far, near, left, right), for the words painted on them
    def at(o, d):
        ok, loc, _, fi, ob, _ = sc.ray_cast(dg, o, d, distance=3.)
        if not ok or ob.name != 'arena' or dens[fi] <= 0: return {k: np.full(3, .5) for k in out}
        p = me.polygons[fi]; w = poly_3d_calc([me.vertices[i].co for i in p.vertices], loc); u = sum((L[l] * q for l, q in zip(p.loop_indices, w)), np.zeros(2)); px, py = min(N - 1, int(u[0] * N)), min(N - 1, int(u[1] * N)); return {k: out[k][max(0, py - 1):py + 2, max(0, px - 1):px + 2].reshape(-1, 3).mean(0) for k in out}
    W_ = {k: [] for k in out}
    for row in range(4):
        for i in range(64):
            f = (i + .5) / 64; o, d = ((B((f - .5) * 2 * XS, 1.35, -ZB + 1), (0, 1, 0)), (B((.5 - f) * 2 * XS, 1.35, ZB - 1), (0, -1, 0)), (B(-XS + 1, .7, (.5 - f) * (2 * ZB - 1)), (-1, 0, 0)), (B(XS - 1, .7, (f - .5) * (2 * ZB - 1)), (1, 0, 0)))[row]
            v = at(Vector(o), Vector(d)); [W_[k].extend([int(min(255, max(0, c / 2.2) ** (1 / 2.2) * 255)) for c in v[k]] + [255]) for k in out]
    for k in W_: info['wall_' + k] = base64.b64encode(bytes(W_[k])).decode()
    # only what can be seen goes into the file, in three pieces that can be hidden one by one
    for o in list(bpy.data.objects):
        if o != H and o not in GLOW: bpy.data.objects.remove(o)
    keep = []
    for g, k in enumerate(order):
        q = H.copy(); q.data = me.copy(); q.name = q.data.name = k; col.objects.link(q); bm = bmesh.new(); bm.from_mesh(q.data); gl = bm.faces.layers.int['g']; bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[gl] != g or dens[f.index] <= 0], context='FACES'); bm.to_mesh(q.data); bm.free(); q.data.attributes.remove(q.data.attributes['g']); q.data.materials.clear(); keep.append(q); print(k, len(q.data.polygons))
    bpy.data.objects.remove(H)
    if GLOW:
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in GLOW]; bpy.context.view_layer.objects.active = GLOW[0]
        if len(GLOW) > 1: bpy.ops.object.join()
        q = bpy.context.view_layer.objects.active; q.name = q.data.name = 'glow'; q.data.materials.clear(); keep.append(q)
    keep[0]['info'] = json.dumps(info, separators=(',', ':')); bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in keep]
    bpy.ops.export_scene.gltf(filepath=work + '/arena.glb', use_selection=True, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_texcoords=True, export_yup=True, export_apply=True, export_extras=True); say('done')
