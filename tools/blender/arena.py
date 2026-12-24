# The courts of the human edition: stands, walls and arcades of coloured plaster in hard sunlight, one set of pigments per surface. Own work.
#   python3 tools/blender/arena.py look <hard|clay|grass> <day|night> out.png [w h spp]      a picture from where one plays, to judge shapes and light
#   python3 tools/blender/arena.py bake <hard|clay|grass> <workdir> [size spp]                <workdir>/arena.glb, day.npy, night.npy (all light, sun and shadows included), ground-*.npy, seats.json
# Written in the coordinates one sees: x right, y up, z towards the viewer; metres. Seats are exactly where js/venues.js puts the people.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plaster import *
import plaster as K, random, json, base64
from denoise import denoise
if MODE == 'bake':      # (no rounded edges in the model: nobody comes near enough to see them)
    _b, _o = box, outline
    def box(x0, x1, y0, y1, z0, z1, pig, bevel=0., dens=1.): return _b(x0, x1, y0, y1, z0, z1, pig, 0., dens)
    def outline(pts, holes, z0, z1, pig, bevel=0., dens=1.):      # (front, back and edges come as separate pieces: joined, so that all of them face outwards)
        o = _o(pts, holes, z0, z1, pig, 0., dens); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
SURF, TIME = sys.argv[2], sys.argv[3] if MODE == 'look' else 'day'; rn = random.Random({'hard': 5, 'clay': 9, 'grass': 14}[SURF])
HL, DW, XS, ZB = 11.885, 5.485, 15., 18.885; ROWS, SH, SD, PITCH = 9, .62, .95, .64; HT = 1.25 + ROWS * SH; BACK = .5 + ROWS * SD
SUN.xyz = Vector((-.66, .56, .50)).normalized() if TIME == 'day' else Vector((-.30, .86, .42)).normalized()
C_ = dict(
  hard=dict(inn='#2b62d9', out='#2a3f9e', end='#d4467a', side='#d4467a', step='#f0a488', bench='#e98a72', ward='#f3b9a2', inside='#7a2350', crown='#f2b49c', deep='#c23a5e', town=['#f2b49c', '#e8607a', '#f6d2bd', '#d4467a', '#2447b8', '#f0a488', '#fbe3cf'], ground='#d98a78'),
  clay=dict(inn='#c4532a', out='#b04a26', end='#2447b8', side='#2447b8', step='#ecd3aa', bench='#dcb983', ward='#f2dfbd', inside='#16307f', crown='#f0d6ab', deep='#b5532c', town=['#f4e2c2', '#ecc78e', '#e0a868', '#f8ecd6', '#c86a3a', '#f0d6ab', '#2447b8'], ground='#c78a55'),
  grass=dict(inn='#3f9150', out='#2c6c43', end='#5b2352', side='#5b2352', step='#efe3cc', bench='#dccbab', ward='#f4ead6', inside='#34122f', crown='#f3e8d2', deep='#7a2f6a', town=['#f6eedd', '#efe3cc', '#e7d3e0', '#f6eedd', '#8f4a80', '#dfe6d2', '#f3e8d2'], ground='#4f8f52'))[SURF]
for k in ('inn', 'out', 'end', 'side', 'step', 'bench', 'ward', 'inside', 'crown', 'deep', 'ground'): PIG[k] = C_[k]
GROUP = {'end0': [], 'end1': [], 'main': []}      # far end (away from the viewer), near end, everything else
def grp(name): GROUP[name] += parts[sum(len(v) for v in GROUP.values()):]
class Side:      # u along, v away from the court, y up
    def __init__(s, k): s.k = k; s.len = 2 * XS + 7 if k in ('far', 'near') else 2 * ZB - .5
    def at(s, u, v): return {'far': (u, -(ZB + .35) - v), 'near': (-u, ZB + .35 + v), 'left': (-(XS + .35) - v, -u), 'right': (XS + .35 + v, u)}[s.k]
    def box(s, u0, u1, y0, y1, v0, v1, pig, bevel=.02, dens=1.): (a, c), (b, d) = s.at(u0, v0), s.at(u1, v1); return box(min(a, b), max(a, b), y0, y1, min(c, d), max(c, d), pig, bevel, dens)
    def flat(s, pts, holes, y, v0, v1, pig, bevel=.03, dens=1.):      # a wall standing along the side: pts (u, y)
        n = len(parts); o = outline(pts, holes, -v1, -v0, pig, bevel, dens); R = {'far': 0, 'near': math.pi, 'left': math.pi / 2, 'right': -math.pi / 2}[s.k]; x, z = s.at(0, 0); o.data.transform(Matrix.Translation(Vector(B(x, y, z))) @ Matrix.Rotation(R, 4, 'Z')); return o
SEATS, GLOW, BULB = [], [], []      # GLOW: windows and lamps, bright at night; BULB: where the lamps hang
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
def arcade(S, u0, u1, y, h, w, gap, v0, v1, pig, pin, top=.35, dens=.9):      # a row of arches; pin: what one sees through them
    n = max(1, int((u1 - u0) / (w + gap))); g = ((u1 - u0) - n * w) / (n + 1); H_ = [arch(u0 + g + i * (w + g), u0 + g + i * (w + g) + w, h - top) for i in range(n)]
    H_ = [[(p[0], p[1] + .02) for p in q] for q in H_]; S.flat(rect(u0, u1, 0, h), H_, y, v0, v1, pig, .03, dens)
    for i in range(n): x, z = S.at(u0 + g + i * (w + g) + w / 2, (v0 + v1) / 2); BULB.append((x, y + h - top - .55, z, w))
PALMS, CYP, LAMPS = [], [], []
WALLH = 2.5
for k, g in (('far', 'end0'), ('near', 'end1')):
    S = stand(k, WALLH); L = S.len / 2
    # above the far stand: blocks, a stair, towers, the frame of the score board
    y = HT + .9; S.box(-5.1, 5.1, y - .3, y + 5.1, BACK - .55, BACK + 1.6, 'deep', .04, .8); S.box(-4.3, 4.3, y + .55, y + 4.15, BACK - .62, BACK - .5, 'inside', .02, .6)
    arcade(S, -L, -9.2, y - .02, 4.3, 2.1, .75, BACK - .5, BACK + .5, 'crown', None); arcade(S, 9.2, L, y - .02, 4.3, 2.1, .75, BACK - .5, BACK + .5, 'crown', None)
    S.box(-L, -9.2, y - .4, y + .02, BACK - .5, BACK + 4.2, 'ward', .03, .4); S.box(9.2, L, y - .4, y + .02, BACK - .5, BACK + 4.2, 'ward', .03, .4); S.box(-L, -9.2, y - .4, y + 4.9, BACK + 3.6, BACK + 4.2, 'step', .03, .5); S.box(9.2, L, y - .4, y + 4.9, BACK + 3.6, BACK + 4.2, 'step', .03, .5)
    for u in (-13.1, 13.1):      # the ways in: a dark arch in the wall, with a frame
        S.flat(arch(u - 1.02, u + 1.02, 2.22), [arch(u - .8, u + .8, 2.0)], .0, -.41, -.34, 'ward', .012, 2.); S.flat(arch(u - .8, u + .8, 2.0), [], .0, -.352, -.342, 'inside', .0, 1.)
    for i in range(6): S.box(-9.2 + i * .68, -9.2 + (i + 1) * .68 + .02, y - .3, y + 3.4 - i * .52, BACK - .45, BACK + 1.4, 'ward', .02, .7); S.box(9.2 - (i + 1) * .68 - .02, 9.2 - i * .68, y - .3, y + 3.4 - i * .52, BACK - .45, BACK + 1.4, 'ward', .02, .7)
    grp(g)
for k in ('left', 'right'):
    S = stand(k, 1.3); L = S.len / 2; y = HT + .9; arcade(S, -L, L, y - .02, 4.6, 2.5, .95, BACK - .5, BACK + .35, 'crown', None); S.box(-L, L, y + 4.55, y + 4.9, BACK - .75, BACK + .6, 'ward', .03, .5)
for sx in (-1, 1):      # the corners between the stands
    for sz in (-1, 1): x0, z0 = sx * (XS + 4.2), sz * (ZB + 4.0); box(min(x0, x0 + sx * 6), max(x0, x0 + sx * 6), 0, HT + 2.6, min(z0, z0 + sz * 6), max(z0, z0 + sz * 6), 'deep', .04, .4)
def leaf(x, z, turn, pts, holes, y, t, pig):      # a slab standing in front of a face that looks along +z, turned about the upright axis through (x, z)
    o = outline(pts, holes, 0, t, pig, .03, .5); o.data.transform(Matrix.Translation(Vector(B(x, y, z))) @ Matrix.Rotation(turn, 4, 'Z')); return o
for sx in (-1, 1):      # tall niches in their faces, a smaller block on top
    for sz in (-1, 1):
        x0, z0 = sx * (XS + 4.2), sz * (ZB + 4.0); cx, cz = x0 + sx * 3, z0 + sz * 3; h = HT + 2.6
        leaf(cx, z0, 0 if sz < 0 else math.pi, rect(-3, 3, 0, h), [arch(-1.25, 1.25, h - 1.0, h - 5.6)], 0, .55, 'deep'); leaf(x0, cz, math.pi / 2 if sx < 0 else -math.pi / 2, rect(-3, 3, 0, h), [arch(-1.25, 1.25, h - 1.0, h - 5.6)], 0, .55, 'deep')
        box(cx - 3.75, cx + 3.75, h, h + .38, cz - 3.75, cz + 3.75, 'ward', .03, .5); box(cx - 1.9, cx + 1.9, h + .38, h + 2.5, cz - 1.9, cz + 1.9, 'crown', .03, .5)
box(-60, 60, -.6, -.02, -90, -ZB - 9.6, 'ground', .0, .02); box(-60, 60, -.6, -.02, ZB + 9.6, 90, 'ground', .0, .02); box(-60, -XS - 9.6, -.6, -.021, -ZB - 9.6, ZB + 9.6, 'ground', .0, .02); box(XS + 9.6, 60, -.6, -.021, -ZB - 9.6, ZB + 9.6, 'ground', .0, .02)
def cube(x, z, w, d, h, pig, win=True):
    y0 = -.5; box(x - w / 2, x + w / 2, y0, h, z - d / 2, z + d / 2, pig, .05, .16)
    if win and h > 6:
        s = 1 if z < 0 else -1; zf = z + s * d / 2
        for i in range(max(1, int(w / 3.2))):
            for j in range(max(1, int((h - 8) / 3.6)) if h > 10 else 1):
                if rn.random() < .55: u = x - w / 2 + (i + .5) * w / max(1, int(w / 3.2)); yy = h - 2.6 - j * 3.6; o = outline(arch(-.55, .55, 1.9), [], -.05, .03, 'inside', .0, .3); GLOW.append(o); o.data.transform(Matrix.Translation(Vector(B(u, yy, zf))) @ (Matrix.Identity(4) if s > 0 else Matrix.Rotation(math.pi, 4, 'Z')))
def town():
    T = C_['town']
    for s in (-1, 1):
        for i in range(34 if SURF == 'clay' else 26):
            a = rn.uniform(-1, 1); x = a * (44 if SURF == 'clay' else 40); z = s * rn.uniform(33, 62); near = (abs(z) - 33) / 29; h = rn.uniform(9, 13) + near * (13 if SURF == 'clay' else 7) * rn.uniform(.5, 1.2)
            if SURF == 'hard' and abs(x) < 9: h = min(h, 11.)
            cube(x, z, rn.uniform(4, 8), rn.uniform(4, 8), h, rn.choice(T))
        for i in range(9): x = rn.uniform(-34, 34); PALMS.append((x, rn.uniform(12.5, 17), s * rn.uniform(29, 36), rn.uniform(1.5, 2.1)))
        for i in range(14): x = rn.uniform(-38, 38); CYP.append((x, 0, s * rn.uniform(29.5, 34), rn.uniform(3.4, 4.6)))
    for sx in (-1, 1):
        for i in range(12): cube(sx * rn.uniform(33, 52), rn.uniform(-30, 30), rn.uniform(5, 9), rn.uniform(5, 9), rn.uniform(9, 17), rn.choice(T), False)
        for i in range(5): PALMS.append((sx * rn.uniform(26.5, 30), rn.uniform(12.5, 16.5), rn.uniform(-22, 16), rn.uniform(1.5, 2.)))
town(); grp('main'); HOUSE = list(parts)
def palm(x, y, z, k, seed):
    r = random.Random(seed)
    for i in range(11): frond((x, y, z), i / 11 * 2 * math.pi + r.uniform(-.2, .2), 1.8 * k * r.uniform(.9, 1.15), r.uniform(.6, 1.2) * k, r.uniform(.9, 1.6) * k, 9, .040, False)
    tube([(x + .3, -.2, z), (x + .15, y * .5, z), (x, y, z)], .15 * k, '#a98563', 1., 7)
def night():
    world(.56); e = [x for x in sc.world.node_tree.nodes if x.type == 'VALTORGB'][0].color_ramp.elements; e[0].color = lin('#d8607a') + (1,); e[1].position = .16; e[1].color = lin('#5a2f86') + (1,); e[2].position = .60; e[2].color = lin('#120f3e') + (1,)
    def lamp(kind, at, k, c, r=.1, to=None, cone=60, soft=.25):
        l = bpy.data.lights.new('l', kind); l.energy = k; l.color = lin(c); l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); col.objects.link(o); o.location = B(*at)
        if to: o.rotation_euler = (Vector(B(*at)) - Vector(B(*to))).to_track_quat('Z', 'Y').to_euler(); l.spot_size = math.radians(cone); l.spot_blend = soft
        return o
    for sx in (-1, 1):
        for sz in (-1, 1): lamp('SPOT', (sx * 21, 21, sz * 22), 30000, '#eaf0ff', .5, (sx * 2, 0, sz * 4), 62, .35)
    for x, y, z, w in BULB: lamp('POINT', (x, y, z), 230 if w > 2.3 else 170, '#ffae66', .12); lathe([(.001, -.15), (.11, -.1), (.15, 0), (.11, .1), (.001, .15)], (x, y, z), '#ffd9a0', 8); parts[-1].data.materials.clear(); parts[-1].data.materials.append(GM); parts[-1].visible_shadow = False
    for o in GLOW: o.data.materials.clear(); o.data.materials.append(GM)
GM = bpy.data.materials.new('glow'); GM.use_nodes = True; _e = GM.node_tree.nodes.new('ShaderNodeEmission'); _e.inputs[0].default_value = lin('#ffb060') + (1,); _e.inputs[1].default_value = 5.; GM.node_tree.links.new(_e.outputs[0], GM.node_tree.nodes['Material Output'].inputs[0])
if MODE == 'look':
    out = sys.argv[4]; W, H, spp = (int(v) for v in (sys.argv[5:8] + ['852', '393', '40'][len(sys.argv[5:8]):])); day = TIME == 'day'
    # the court itself, and people
    for a, b, c, d, p, y in ((-XS, XS, -ZB, ZB, 'out', 0), (-DW, DW, -HL, HL, 'inn', .004)): done(mesh('g', [(a, y, c), (b, y, c), (b, y, d), (a, y, d)], [(3, 2, 1, 0)]), p)
    ln = lambda x0, x1, z0, z1: done(mesh('l', [(x0, .008, z0), (x1, .008, z0), (x1, .008, z1), (x0, .008, z1)], [(3, 2, 1, 0)]), '#fff6e6'); q = .05
    for x in (-DW, -4.115, 4.115, DW): ln(x - q, x + q, -HL, HL)
    for z in (-HL, HL): ln(-DW, DW, z - q, z + q)
    for z in (-6.4, 6.4): ln(-4.115, 4.115, z - q, z + q)
    ln(-q, q, -6.4, 6.4); box(-6.4, 6.4, .06, .93, -.015, .015, '#10142e', 0); box(-6.4, 6.4, .90, 1.0, -.03, .03, '#fff6e6', 0)
    def man(x, y, z, shirt, seat=True): box(x - .19, x + .19, y + (.42 if seat else .75), y + (1.0 if seat else 1.5), z - .12, z + .12, shirt, .05); lathe([(.001, 0), (.10, .06), (.115, .14), (.09, .24), (.001, .28)], (x, y + (1.02 if seat else 1.54), z), rn.choice(['#d9a07a', '#8a5a3c', '#e8bd96', '#b67c55']), 7)
    G0, G1, G2 = {'hard': ('#fbe3cf', '#e8607a', '#2447b8'), 'clay': ('#f8ecd6', '#e0a868', '#2447b8'), 'grass': ('#f6eedd', '#c46a9a', '#2f7d4a')}[SURF]
    def mixc(a, b, t): A, B_ = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(int(p + (q_ - p) * t) for p, q_ in zip(A, B_))
    for k, x, y, z in SEATS:
        if k == 'near' or rn.random() > .8: continue
        t = (x / 18 + 1) / 2 if k == 'far' else (z / 19 + 1) / 2; t = min(1, max(0, t + rn.gauss(0, .16))); man(x, y - .02, z, mixc(G0, G1, t * 2) if t < .5 else mixc(G1, G2, t * 2 - 1))
    man(-.6, 0, 12.6, '#c8302a', False); box(-.78, -.42, 0, .8, 12.5, 12.7, '#f3f3f1', .05); man(1.6, 0, -12.6, '#f0a020', False); box(1.42, 1.78, 0, .8, -12.7, -12.5, '#1b2742', .05); lathe([(.001, -.09), (.07, -.05), (.09, 0), (.07, .05), (.001, .09)], (.7, 2.2, 2.), '#e9fb3e', 12)
    for i, (x, y, z, k) in enumerate(PALMS): palm(x, y, z, k, i)
    pr = [(.0005, 0)] + [(.34 * math.sin(math.pi * min(1., (t * .93 + .10))) ** .62 * (1 - .55 * t) * (1 + .06 * math.sin(t * 40)), t * 3.6) for t in np.linspace(.0, 1., 16)]
    for x, y, z, k in CYP: lathe([(r * k, h * k) for r, h in pr], (x, y, z), '#2f5a45', 9)
    m = plaster('p'); [o.data.materials.append(m) for o in parts]
    if day: world(.95); sunlamp(4.8)
    else:
        night()
    cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); col.objects.link(o); o.location = B(0, 3.7, 16.94); o.rotation_euler = (math.pi / 2, 0, 0); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 24 * 320 / 393; cd.shift_y = -(196.5 - 150) / 393; sc.camera = o; cd.clip_end = 400
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 5; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)

if MODE == 'bake':
    work = sys.argv[3]; N, spp = (int(v) for v in (sys.argv[4:6] + ['1024', '32'][len(sys.argv[4:6]):])); os.makedirs(work, exist_ok=True); import time; T0 = time.time(); say = lambda *a: print('%.0fs' % (time.time() - T0), *a, flush=True)
    m = plaster('house', False); main = [o for o in parts if o not in GLOW]; order = ['end0', 'end1', 'main']
    for g, k in enumerate(order):
        for o in GROUP[k]: o['g'] = g
    for o in main: o.data.materials.append(m); o.data.attributes.new('g', 'INT', 'FACE'); o.data.attributes['g'].data.foreach_set('value', [o['g']] * len(o.data.polygons))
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
    for i, (x, y, z, k) in enumerate(PALMS): palm(x, y, z, k, i)
    pr = [(.0005, 0)] + [(.34 * math.sin(math.pi * min(1., (q * .93 + .10))) ** .62 * (1 - .55 * q) * (1 + .06 * math.sin(q * 40)), q * 3.6) for q in np.linspace(.0, 1., 12)]
    for x, y, z, k in CYP: lathe([(r * k, h * k) for r, h in pr], (x, y, z), '#2f5a45', 8)
    for o in parts:
        if not o.data.materials: o.data.materials.append(m)
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.max_bounces = 6; c.diffuse_bounces = 5; sc.render.bake.use_clear = True; out = {}
    def bake(o, i, w, h, mar):
        t.image = i; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=mar, use_clear=True); a = np.empty(w * h * 4, 'f'); i.pixels.foreach_get(a); return denoise(a.reshape(h, w, 4)[..., :3])
    for T_ in ('day', 'night'):
        if T_ == 'day': world(.95); la = sunlamp(4.8)
        else: bpy.data.objects.remove(la); night()
        out[T_] = bake(H, im, N, N, 5); np.save('%s/%s.npy' % (work, T_), out[T_]); say(T_, out[T_].mean((0, 1))); g = bake(gr, ig, 640, 800, 0); np.save('%s/ground-%s.npy' % (work, T_), g); say('ground', g.mean((0, 1)))
    # the light on every seat: what lies on the bench under it
    H.data.calc_loop_triangles(); info = dict(palms=[[round(v, 2) for v in p] for p in PALMS], cyp=[[round(v, 2) for v in p] for p in CYP], bulbs=[[round(v, 2) for v in p] for p in BULB]); dg = bpy.context.evaluated_depsgraph_get(); S_ = {k: [] for k in out}
    from mathutils.interpolate import poly_3d_calc
    for k, x, y, z in SEATS:
        ok, loc, _, fi, ob, _ = sc.ray_cast(dg, Vector(B(x, y + .9, z)), Vector((0, 0, -1)), distance=2.); v = {k: (0., 0., 0.) for k in out}
        if ok and ob.name == 'arena' and dens[fi] > 0:
            p = me.polygons[fi]; w = poly_3d_calc([me.vertices[i].co for i in p.vertices], loc); u = sum((L[l] * q for l, q in zip(p.loop_indices, w)), np.zeros(2)); px, py = min(N - 1, int(u[0] * N)), min(N - 1, int(u[1] * N)); v = {k: out[k][max(0, py - 1):py + 2, max(0, px - 1):px + 2].reshape(-1, 3).mean(0) for k in out}
        for q in out: S_[q] += [int(min(255, max(0, c / 2.2) ** (1 / 2.2) * 255)) for c in v[q]]
    for q in S_: info['seat_' + q] = base64.b64encode(bytes(S_[q])).decode()
    info['count'] = [sum(1 for s in SEATS if s[0] == k) for k in ('far', 'near', 'left', 'right')]; info['order'] = [k for i, (k, *_) in enumerate(SEATS) if i == 0 or SEATS[i - 1][0] != k]; say('seats', len(SEATS), info['count'], info['order'])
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
    parts.clear(); palm(0, 8., 0, 1., 3); P_ = list(parts); parts.clear(); lathe(pr, (0, 0, 0), '#2f5a45', 8); Q_ = list(parts)
    for n_, L_ in (('palm', P_), ('cypress', Q_)):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L_]; bpy.context.view_layer.objects.active = L_[0]
        if len(L_) > 1: bpy.ops.object.join()
        q = bpy.context.view_layer.objects.active; q.name = q.data.name = n_; q.data.materials.clear(); keep.append(q); print(n_, len(q.data.polygons))
    keep[0]['info'] = json.dumps(info, separators=(',', ':')); bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in keep]
    bpy.ops.export_scene.gltf(filepath=work + '/arena.glb', use_selection=True, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_texcoords=True, export_yup=True, export_apply=True, export_extras=True); say('done')
