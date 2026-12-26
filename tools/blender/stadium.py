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
  clay=dict(inn='#a4502c', out='#8c4226', end='#132a45', side='#132a45', step='#6d645a', bench='#27455c', ward='#a89c8a', inside='#0c1016', crown='#5a5248', deep='#231f1d', ground='#1e1b17'),
  grass=dict(inn='#4a7c40', out='#38632f', end='#12322a', side='#12322a', step='#5c645f', bench='#1c4434', ward='#9aa29a', inside='#0a120f', crown='#3f4a44', deep='#141f1b', ground='#141d17'))[SURF]
PIG.update(C_); SHIRT = ['#d8dade', '#c9ccd2', '#8d939c', '#2b303a', '#1d222b', '#31445f', '#5a6472', '#b9a98f', '#8c3a34', '#2f5f95', '#e6e2d8', '#6b5a4a', '#40505e', '#a7b4c4']; SKIN = ['#d9a07a', '#8a5a3c', '#e8bd96', '#b67c55', '#c98f68']
GROUP = {'end0': [], 'end1': [], 'main': []}      # far end (away from the viewer), near end, everything else
def grp(name): GROUP[name] += parts[sum(len(v) for v in GROUP.values()):]
class Side:      # u along, v away from the court, y up
    def __init__(s, k): s.k = k; s.len = 2 * XS + 7 if k in ('far', 'near') else 2 * ZB - .5
    def at(s, u, v): return {'far': (u, -(ZB + .35) - v), 'near': (-u, ZB + .35 + v), 'left': (-(XS + .35) - v, -u), 'right': (XS + .35 + v, u)}[s.k]
    def box(s, u0, u1, y0, y1, v0, v1, pig, bevel=.02, dens=1.): (a, c), (b, d) = s.at(u0, v0), s.at(u1, v1); return box(min(a, b), max(a, b), y0, y1, min(c, d), max(c, d), pig, bevel, dens)
SEATS, GLOW, LAMPS = [], [], []      # GLOW: windows and lamps, they shine by themselves; LAMPS: (where, W, colour, how big, whereto, how wide) of what lights the scene at night
def stand(k, wallh):
    S = Side(k); n = int(S.len / PITCH); cuts = [i for i in range(n) if i % 13 == 6]; L = S.len / 2
    for r in range(ROWS):
        top, v = 1.25 + r * SH, .5 + r * SD; S.box(-L, L, max(0, top - SH - .3) if r else 0, top, v - SD / 2, v + SD / 2 + (.02 if r < ROWS - 1 else 0), 'step', .02, .8)
        a = -L
        for c in cuts + [None]:
            b = -L + c * PITCH if c is not None else L
            if b - a > .1: S.box(a + .02, b - .02, top - .05, top + .40, v - .09, v + SD / 2 + .01, 'bench', .02, .8)
            if c is not None:
                if r: S.box(b, b + PITCH, top - SH, top - SH / 2, v - SD / 2 - .32, v - SD / 2 + .02, 'ward', .012, .8)
                a = b + PITCH
        for i in range(n):
            if i % 13 == 6: continue
            u = -L + (i + .5) * PITCH; x, z = S.at(u, v + .1); SEATS.append((k, x, top, z))
    S.box(-L - .3, L + .3, 0, wallh, -.34, -.02, 'end' if k in ('far', 'near') else 'side', .02, 2.); S.box(-L - .3, L + .3, wallh, wallh + .09, -.42, .04, 'ward', .015, 1.5)
    S.box(-L - .3, L + .3, 0, HT + .95, BACK - .47, BACK - .07, 'crown', .02, .8); return S
# --- the bowl (v116): the rows run round the corners; the seats of a corner are counted the same way in js/venues.js (cornerSeats)
BOWL = SURF == 'hard'; CX, CZ = XS + .35, ZB + .35; UP = []      # UP: seats of the upper tiers (x, y, z, facing)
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
def card(S, u, y, v, w, h, c, dens=.25): a, b = S.at(u - w / 2, v), S.at(u + w / 2, v); return done(mesh('p', [(a[0], y, a[1]), (b[0], y, b[1]), (b[0], y + h, b[1]), (a[0], y + h, a[1])], [(0, 1, 2, 3)]), c, dens)
def crowdcard(S, u, y, v):      # somebody far away: a shirt and a head
    for x, dy, w, h, c in ((-.21, .0, .42, .56, rn.choice(SHIRT)), (-.09, .58, .18, .24, rn.choice(SKIN))): card(S, u + x + w / 2, y + dy, v, w, h, c, .22)
def suites(S, L, y, h=2.8, warm=.7):      # glass boxes, a little light in some of them; above them the ribbon board
    S.box(-L, L, y - .1, y + .12, BACK - 1.5, BACK + 2.4, 'crown', .02, .7); S.box(-L, L, y + h - .05, y + h + .3, BACK - 1.7, BACK + 2.4, 'crown', .02, .8); S.box(-L, L, y, y + h, BACK + 1.3, BACK + 1.5, 'inside', .0, .4); n = int(2 * L / 3.1); w = 2 * L / n
    for i in range(n + 1): u = -L + i * w; S.box(u - .07, u + .07, y + .1, y + h, BACK - 1.4, BACK + 1.4, 'deep', .0, .5)
    for i in range(n):
        u = -L + (i + .5) * w
        if rn.random() < warm: S_glow(S, u - w / 2 + .15, u + w / 2 - .15, y + h - .35, y + h - .1, BACK + 1.0, BACK + 1.25, rn.choice(['#ffe0b0', '#ffd49a', '#f2f0ea', '#ffe8c6']))
        for j in range(rn.randint(0, 3)): crowdcard(S, u + rn.uniform(-.9, .9), y + .35, BACK + rn.uniform(-.6, .5))
def upper(S, L, y1, n, vb0, rise=.74, deep=.88, full=.87):      # a second tier: n rows, its first one vb0 behind the back of the lower stand
    for r in range(n):
        top, v = y1 + .55 + r * rise, BACK + vb0 + r * deep; S.box(-L, L, top - rise - .25, top, v - deep / 2, v + deep / 2 + .02, 'step', .0, .4); S.box(-L, L, top - .05, top + .42, v + .30, v + .42, 'bench', .0, .4)
        for i in range(int(S.len / .62)):
            u = -L + (i + .5) * .62
            if i % 14 == 7 or rn.random() > full: continue
            crowdcard(S, u, top + .34, v + .05)
    S.box(-L, L, y1 + .5, y1 + 1.45, BACK + vb0 - .55, BACK + vb0 - .43, 'crown', .0, .7); return y1 + .5 + n * rise, BACK + vb0 + n * deep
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
def screen(S, y): S.box(-5.1, 5.1, y - .3, y + 5.1, BACK - .55, BACK + 1.0, 'deep', .04, .8); S.box(-4.3, 4.3, y + .55, y + 4.15, BACK - .62, BACK - .5, 'inside', .02, .6)
def doors(S):
    for u in (-13.1, 13.1): S.box(u - .95, u + .95, 0, 2.1, -.41, -.30, 'inside', .0, 1.)
def tree(x, z, h, w, c='#0f1a12', n=8, y=-1.): lathe([(.001, 0), (w * .55, h * .28), (w * .92, h * .46), (w, h * .60), (w * .74, h * .82), (.34 * w, h * .95), (.001, h)], (x, y, z), c, n, .03)
def windows(x, z, w, h, y0, face, dx, dy, share, C):      # lit windows on the side of a house that looks to the court
    for j in range(int(w / dx)):
        for q in range(max(0, int((h - y0) / dy))):
            if rn.random() < share: u = x - w / 2 + (j + .5) * dx; lampbox(u - .3, u + .3, y0 - 1.4 + q * dy, y0 - .45 + q * dy, face - .02, face + .02, rn.choice(C))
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
        y1 = y + 3.55; vb0 = -1.1; n = 11; rise, deep = .74, .88; exits = [(-.62, 3), (-.21, 3), (.21, 3), (.62, 3)]
        for r in range(n):
            top, v = y1 + .55 + r * rise, BACK + vb0 + r * deep; S.box(-L, L, top - rise - .25, top, v - deep / 2, v + deep / 2 + .02, 'step', .0, .55); S.box(-L, L, top - .02, top + .30, v + .06, v + .42, 'bench', .0, .4)['seat'] = 1
            for i in range(int(2 * L / .62)):
                u = -L + (i + .5) * .62
                if i % 14 == 7 or any(abs(u - q * L) < 1.25 and 1 <= r <= 4 for q, _ in exits): continue
                x, z = S.at(u, v + .1); UP.append((x, top, z, k))
        for q, r in exits: v0 = BACK + vb0 + deep * .5; S.box(q * L - 1.15, q * L + 1.15, y1 + .9, y1 + 3.5, v0 + .1, v0 + deep * 4, 'deep', .0, .5); S.box(q * L - .85, q * L + .85, y1 + 1.0, y1 + 3.15, v0 + .02, v0 + .14, 'inside', .0, .5); S_glow(S, q * L - .8, q * L + .8, y1 + 2.95, y1 + 3.07, v0 - .02, v0 + .03, '#ffe2b4')
        yt, vb = y1 + .55 + (n - 1) * rise, BACK + vb0 + n * deep; S.box(-L, L, y1 + .55, y1 + 1.42, BACK + vb0 - .52, BACK + vb0 - .44, 'crown', .0, .7)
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
elif SURF == 'clay':      # an open bowl of pale stone in the hills: flags and slim lamp posts along the rim, pines and a lit village behind
    for k, g in (('far', 'end0'), ('near', 'end1')):
        S = stand(k, 2.5); L = S.len / 2; S.box(-L, L, y - .1, y + .35, BACK - .5, BACK + 2.4, 'crown', .02, .7); screen(S, y); doors(S)
        for i in range(9):      # stone piers with a lamp between two of them
            for s in (-1, 1): u = s * (6.4 + i * 1.42); S.box(u - .24, u + .24, y + .3, y + 2.6, BACK - .2, BACK + .4, 'ward', .02, .6); (S_glow(S, u + s * .52, u + s * .90, y + .42, y + .54, BACK + .02, BACK + .10, '#ffcf92') if i < 8 else None)
        S.box(-L, -5.9, y + 2.55, y + 3.0, BACK - .35, BACK + .55, 'ward', .02, .6); S.box(5.9, L, y + 2.55, y + 3.0, BACK - .35, BACK + .55, 'ward', .02, .6)
        grp(g)
    for k in ('left', 'right'):
        S = stand(k, 1.3); L = S.len / 2; s = -1 if k == 'left' else 1; S.box(-L, L, y - .1, y + 1.5, BACK - .5, BACK + .1, 'ward', .02, .7); S.box(-L, L, y + .35, y + 1.1, BACK - .56, BACK - .48, 'inside', .0, .6)
        yt, vb = upper(S, L, y + 1.0, 9, .9, .72, .90); S.box(-L - .4, L + .4, y, yt + .9, vb + .05, vb + .45, 'ward', .0, .4); S.box(-L - .4, L + .4, yt + .9, yt + 1.1, vb - .15, vb + .6, 'crown', .0, .4)
        for i in range(8):      # posts with a short row of lamps, flags between them
            u = -L + (i + .5) * 2 * L / 8; bar(S, u, vb + .2, yt + .9, u, vb + .2, yt + 6.2, .08, '#4f4a44'); bar(S, u, vb + .2, yt + 6.1, u, vb - 1.5, yt + 6.5, .06, '#4f4a44', 4); S_glow(S, u - .95, u + .95, yt + 6.32, yt + 6.52, vb - 1.75, vb - 1.45, '#fff4e2')
            if i < 7: u2 = u + L / 8; bar(S, u2, vb + .2, yt + .9, u2, vb + .2, yt + 3.7, .04, '#8a8278', 4); a, b = S.at(u2 + .05, vb + .2), S.at(u2 + 1.25, vb + .32); done(mesh('flag', [(a[0], yt + 2.8, a[1]), (b[0], yt + 2.7, b[1]), (b[0], yt + 3.5, b[1]), (a[0], yt + 3.65, a[1])], [(0, 1, 2, 3), (3, 2, 1, 0)]), rn.choice(['#d9d4c8', '#20466e', '#b8542e']), .3)
        for i in range(4): z = (i - 1.5) * 9.; LAMPS.append(((s * (XS + .35 + vb - 1.6), yt + 6.2, z), 15000, '#fff2e0', .7, (-s, 0, z * .7), 80, .6)); LAMPS.append(((s * (XS + .3 + vb - 6), yt + 7., z), 3000, '#ffe9cf', .7, (s * 24, 9, z), 110, .8))
    for sx in (-1, 1):
        for sz in (-1, 1): x0, z0 = sx * (XS + 4.2), sz * (ZB + 4.0); a, b, c, d = min(x0, x0 + sx * 7), max(x0, x0 + sx * 7), min(z0, z0 + sz * 7), max(z0, z0 + sz * 7); box(a, b, 0, HT + 1.6, c, d, 'crown', .0, .5); box(a - .2, b + .2, HT + 1.6, HT + 1.95, c - .2, d + .2, 'ward', .0, .4); mast(sx * 22.4, sz * 27., 17.2, 5, 3, HT, 40000, '#fff6ea')
    for s in (-1, 1):      # pines, then the hill with its houses
        for i in range(26): x = -58 + i * 4.6 + rn.uniform(-2.2, 2.2); tree(x, s * rn.uniform(40, 52), rn.uniform(8.5, 12.5) + (3.5 if abs(x) > 17 else 0), rn.uniform(1.0, 1.9), '#0f1711', 7)
        for i in range(9): x = -84 + i * 21 + rn.uniform(-5, 5); r, h = rn.uniform(26, 40), rn.uniform(26, 44); lathe([(r, 0), (r * .86, h * .34), (r * .60, h * .68), (r * .30, h * .92), (.01, h)], (x, -2, s * rn.uniform(118, 136)), '#14161a', 14, .02)
        for i in range(96): x = rn.gauss(0, 36); y_ = 12 + 20 * rn.random() ** 1.3 * max(.3, 1 - abs(x) / 90); z = s * (84 + (y_ - 12) * 1.5); w = rn.uniform(1.8, 3.4); h = rn.uniform(1.8, 3.2); box(x - w / 2, x + w / 2, y_ - 2.4, y_ + h, z - 1.4, z + 1.4, '#1a1918', .0, .02); (lampbox(x - .38, x + .02, y_ + h * .35, y_ + h * .35 + .75, z - s * 1.46, z - s * 1.42, rn.choice(['#e0a050', '#c88a44', '#e8bc78'])) if rn.random() < .85 else None)
else:      # a club among old trees: a pavilion of glass and dark wood on both sides, sloping roofs over the back rows
    for k, g in (('far', 'end0'), ('near', 'end1')):
        S = stand(k, 2.5); L = S.len / 2; S.box(-L, L, y - .1, y + .35, BACK - .5, BACK + 2.4, 'crown', .02, .7); screen(S, y); doors(S)
        for s in (-1, 1):      # a low roof on slim posts
            a, b = (5.5, L) if s > 0 else (-L, -5.5); slab(S, a, b, BACK - 3.6, y + 3.5, BACK + 1.6, y + 4.6, .22, '#22302a')
            for i in range(5): u = a + (i + .5) * (b - a) / 5; bar(S, u, BACK - .1, y + .3, u, BACK - .1, y + 4.0, .07, '#46524c'); S_glow(S, u - .55, u + .55, y + 3.38, y + 3.5, BACK - 3.3, BACK - 3.05, '#fff0d8')
        grp(g)
    for k in ('left', 'right'):
        S = stand(k, 1.3); L = S.len / 2; s = -1 if k == 'left' else 1; suites(S, L, y, 3.0, .92); S.box(-L, L, y + 3.2, y + 3.9, BACK - 1.6, BACK - 1.5, 'crown', .0, .6)
        yt, vb = upper(S, L, y + 3.0, 5, -1.1); S.box(-L - .6, L + .6, y + 2.6, yt + 4., vb + .1, vb + .5, 'deep', .0, .3); ye, yb, ve = yt + 2.6, yt + 5.8, BACK - 4.2; slab(S, -L - 1.2, L + 1.2, ve, ye, vb + .8, yb, .30, '#1f2b26'); slab(S, -L - 1.2, L + 1.2, vb + 7.4, ye + .4, vb + .8, yb, .30, '#1f2b26')
        for i in range(11): u = -L + i * 2 * L / 10; bar(S, u, ve + .4, ye - .1, u, BACK - 1.0, y + 3.2, .075, '#5a665f'); bar(S, u, ve + .2, ye - .15, u, vb, yb - .3, .09, '#46524c')
        for i in range(18): u = -L + (i + .5) * 2 * L / 18; S_glow(S, u - .55, u + .55, ye - .46, ye - .22, ve - .10, ve + .02, '#fbf6ea')
        for i in range(5): z = (i - 2) * 8.; LAMPS.append(((s * (XS + .3 + ve), ye - .7, z), 11500, '#fdf6ea', .7, (-s, 0, z * .7), 84, .6)); LAMPS.append(((s * (XS + ve), ye - .8, z), 2200, '#fff0da', .7, (s * 23, 9, z), 110, .8))
    for sx in (-1, 1):
        for sz in (-1, 1): x0, z0 = sx * (XS + 4.2), sz * (ZB + 4.0); a, b, c, d = min(x0, x0 + sx * 7), max(x0, x0 + sx * 7), min(z0, z0 + sz * 7), max(z0, z0 + sz * 7); box(a, b, 0, HT + 1.4, c, d, 'deep', .0, .5); mast(sx * 22.4, sz * 27., 17.6, 5, 4, HT, 40000, '#fbf8f0'); [tree(sx * rn.uniform(27, 34), sz * rn.uniform(24, 34), rn.uniform(12, 17), rn.uniform(3.2, 4.6), '#101d14', 9) for _ in range(4)]
    for s in (-1, 1):
        for i in range(44): tree(-62 + i * 2.9 + rn.uniform(-1.2, 1.2), s * rn.uniform(40, 58), rn.uniform(12.5, 20), rn.uniform(3.2, 5.0), rn.choice(['#0f1c13', '#12201a', '#0d1811']), 9)
        x = -13; box(x - 2.2, x + 2.2, -1, 24, s * 66 - 2.2, s * 66 + 2.2, '#1c211f', .0, .03); done(fix(mesh('spire', [(x - 2.5, 24, s * 66 - 2.5), (x + 2.5, 24, s * 66 - 2.5), (x + 2.5, 24, s * 66 + 2.5), (x - 2.5, 24, s * 66 + 2.5), (x, 32.5, s * 66)], [(0, 1, 2, 3), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])), '#161b19', .03); o = lathe([(.001, 0), (1.25, 0), (1.25, .1), (.001, .1)], (0, 0, 0), '#ffe6b4', 20, .1); o.data.transform(Matrix.Translation(Vector(B(x, 21.6, s * 63.7))) @ Matrix.Rotation(math.pi / 2, 4, 'X')); GLOW.append(o)
for s in ((-1, 1) if BOWL else ()): LAMPS.append(((0, 26, s * 6), 9000, '#e4ecff', 2.5, (0, 3, s * 27), 100, .9))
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
    cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); col.objects.link(o); o.location = B(0, 3.6, 16.9); o.rotation_euler = (math.pi / 2, 0, 0); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 24 * 380 / 393; cd.shift_y = -(196.5 - 130) / 393; sc.camera = o; cd.clip_end = 400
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
    if BOWL:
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
        if BOWL: PR[T_] = bake(pr, ip, PN, PN, 0).reshape(m_, 4, m_, 4, 3)[:, 1:3, :, 1:3].mean((1, 3)); say('plates', PR[T_].mean((0, 1)))
    # the light on every seat: what lies on the bench under it
    H.data.calc_loop_triangles(); info = dict(masts=[[round(v, 2) for v in q[0]] for q in LAMPS if abs(q[0][0]) > 20 and abs(q[0][2]) > 24]); dg = bpy.context.evaluated_depsgraph_get(); S_ = {k: [] for k in out}
    from mathutils.interpolate import poly_3d_calc
    if BOWL:
        for q in out: a_ = PR[q].reshape(-1, 3)[:len(order_)]; S_[q] = [int(min(255, max(0, c / 2.2) ** (1 / 2.2) * 255)) for c in a_.ravel()]
    for k, x, y, z in [] if BOWL else sorted(SEATS, key=lambda q: ['far', 'near', 'left', 'right', 'farc', 'nearc'].index(q[0])) + [('up', *q[:3]) for q in UP]:
        ok, loc, _, fi, ob, _ = sc.ray_cast(dg, Vector(B(x, y + .9, z)), Vector((0, 0, -1)), distance=2.); v = {k: (0., 0., 0.) for k in out}
        if ok and ob.name == 'arena' and dens[fi] > 0:
            p = me.polygons[fi]; w = poly_3d_calc([me.vertices[i].co for i in p.vertices], loc); u = sum((L[l] * q for l, q in zip(p.loop_indices, w)), np.zeros(2)); px, py = min(N - 1, int(u[0] * N)), min(N - 1, int(u[1] * N)); v = {k: out[k][max(0, py - 1):py + 2, max(0, px - 1):px + 2].reshape(-1, 3).mean(0) for k in out}
        for q in out: S_[q] += [int(min(255, max(0, c / 2.2) ** (1 / 2.2) * 255)) for c in v[q]]
    for q in S_: info['seat_' + q] = base64.b64encode(bytes(S_[q])).decode()
    info['count'] = [sum(1 for s in SEATS if s[0] == k) for k in ('far', 'near', 'left', 'right')]
    if BOWL: info['cc'] = sum(1 for s in SEATS if s[0] == 'farc'); info['up'] = [base64.b64encode(np.array([[round(v * 100) for v in q[:3]] for q in UP], '<i2').tobytes()).decode(), len(UP)]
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
