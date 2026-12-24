# The house of the menus (human edition): a sunlit wall with a niche for every page, in the spirit of modernist courtyards. Own work.
#   python3 tools/blender/villa.py look out.png [w h spp]        a rendered picture, to judge shapes and light
#   python3 tools/blender/villa.py bake <workdir> [size spp]      models/villa.glb + img/villa-lm.webp (light that comes from the sky and from coloured walls; the sun itself is live)
# needs bpy (Blender as a Python module, 5.x) and a font for the name (env FONT). Written in the coordinates one sees: x right, y up, z towards the viewer; metres.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plaster import *
import plaster as K
TOP, DEP, TH = 2.95, .60, .75
ARCH = dict(career=(-1.82, -.54), quick=(-.39, .45), online=(.60, 1.44), drill=(1.59, 2.43), tour=(2.58, 3.42)); AH = 2.40
WIN = dict(look=(1.78, 2.40), gear=(.98, 1.60), set=(.18, .80)); WX = (3.62, 4.28)

# ================= the front with its niches
holes = [arch(*ARCH[k], AH) for k in ARCH] + [rect(*WX, *WIN[k]) for k in WIN]
outline(rect(-14, 14, 0, TOP), holes, -DEP, 0, 'wall', .016)
box(-14, 14, TOP + .002, TOP + .10, -DEP - .06, .07, 'wall', .012)                              # the coping
for k, (a, b) in ARCH.items(): e = .03; box(a - .12, b + .12, -.02, AH + .12, -DEP - .10, -DEP + .0, k, .0, 3.); 
for k, (a, b) in WIN.items(): box(WX[0] - .1, WX[1] + .1, a - .1, b + .1, -DEP - .10, -DEP * .72, k, .0, 3.)
def lining(P, k, z0, z1):      # the inside of a niche carries its colour from the edge on: a thin skin just inside the opening
    n = len(P); xs = [p[0] for p in P]; ys = [p[1] for p in P]; cx, hx, y0, y1 = (min(xs) + max(xs)) / 2, (max(xs) - min(xs)) / 2, min(ys), max(ys); e = .0035; Q = [(cx + (x - cx) * (1 - e / hx), y0 + e + (y - y0) * (1 - 2 * e / (y1 - y0))) for x, y in P]
    done(mesh('lin', [(x, y, z) for z in (z0 - .03, z1) for x, y in Q], [(n + i, n + (i + 1) % n, (i + 1) % n, i) for i in range(n)]), k, 3.); q = parts[-1].data.polygons[0]; assert q.normal[2] > .5, 'the lining looks outwards'      # (the first face is the sill: it has to look up)
for k in ARCH: lining(arch(*ARCH[k], AH), k, -DEP + .001, -.013)
for k in WIN: lining(rect(*WX, *WIN[k]), k, -DEP * .72 + .001, -.013)
# ================= the things in the niches
def stairs(x0, x1, z0, z1, n, h, pig, dens=2.):
    for i in range(n): box(x0 + (x1 - x0) * i / n, x1, h * i / n, h * (i + 1) / n, z0, z1, pig, .006, dens)
a, b = ARCH['career']; stairs(a + .06, b - .02, -DEP + .01, -.16, 6, .84, 'career')
CUP = [(.0, 0), (.115, 0), (.115, .03), (.09, .045), (.04, .075), (.028, .13), (.034, .16), (.075, .185), (.13, .25), (.155, .33), (.165, .42), (.158, .42), (.14, .33), (.11, .25), (.0, .21)]
def cup(x, y, z, k, pig='gold', dens=3.):
    lathe([(max(r, .0005) * k, h * k) for r, h in CUP], (x, y, z), pig, 36, dens)
    for s in (-1, 1):
        n, m = 16, 8; V = []; F = []
        for i in range(n + 1):
            t = i / n; ang = math.pi * (.5 - 1.08 * t) ; cxx, cyy = .15 + .085 * math.cos(ang) * (1.05 - .15 * t), .325 + .085 * math.sin(ang)
            for j in range(m): q = j / m * 2 * math.pi; rr = .0125; V.append((x + s * k * (cxx + rr * math.cos(q) * math.cos(ang)), y + k * (cyy + rr * math.cos(q) * math.sin(ang)), z + k * rr * math.sin(q)))
        for i in range(n):
            for j in range(m): F.append((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))
        done(fix(mesh('h', V, F)), pig, dens, True)
a, b = ARCH['tour']; cx = (a + b) / 2; box(cx - .2, cx + .2, 0, .34, -.52, -.12, 'white', .01, 2.); cup(cx, .34, -.32, 1.25)
a, b = ARCH['drill']; cx = (a + b) / 2
for i, r in enumerate((.30, .205, .11)): lathe([(r, 0), (r, .03)] if 0 else [(.0005, 0), (r, 0), (r, .022), (.0005, .022)], (cx, .0, 0), ('white', 'drill', 'white')[i], 56, 2., False); o = parts[-1]; o.data.transform(Matrix.Translation(B(cx, .62, -DEP + .001 + .021 * i)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Translation([-q for q in B(cx, 0, 0)]))
a, b = ARCH['online']; cx = (a + b) / 2; box(cx - .012, cx + .012, 0, .52, -.56, -.06, 'white', .004, 2.)
# a cap on a peg
OX = .045; cx, cy = (WX[0] + WX[1]) / 2 + OX, WIN['look'][0] + .20; tube([(cx, cy + .16, -.44), (cx, cy + .16, -.17)], .013, 'white'); 
def dome(cx, cy, cz, r, h, pig, tilt=.25):
    c, s_ = math.cos(tilt), math.sin(tilt); R3 = lambda x, y, z: (cx + x, cy + y * c - z * s_, cz + y * s_ + z * c); n, m = 26, 8; V = [R3(r * math.cos(i / m * math.pi / 2) * math.cos(k / n * 2 * math.pi), h * math.sin(i / m * math.pi / 2), r * 1.12 * math.cos(i / m * math.pi / 2) * math.sin(k / n * 2 * math.pi)) for i in range(m) for k in range(n)] + [R3(0, h, 0)]
    done(fix(mesh('cap', V, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(m - 1) for k in range(n)] + [((m - 1) * n + k, (m - 1) * n + (k + 1) % n, m * n) for k in range(n)] + [tuple(range(n))])), pig, 3., True)
    K = 16; V = []      # the peak
    for d in (0, .012):
        for t in (0, 1):
            for k in range(K + 1): q = math.pi * (.12 + .76 * k / K); e = r * 1.12 * (.93 + t * .80 * math.sin(q) ** 1.2); V.append(R3(r * math.cos(q) * (1 + .05 * t), .004 - d - .030 * t * math.sin(q), e * math.sin(q)))
    w = K + 1; F = [(k, k + 1, w + k + 1, w + k) for k in range(K)] + [(2 * w + k, 2 * w + k + 1, 3 * w + k + 1, 3 * w + k) for k in range(K)] + [(w + k, w + k + 1, 3 * w + k + 1, 3 * w + k) for k in range(K)] + [(k, k + 1, 2 * w + k + 1, 2 * w + k) for k in range(K)] + [(0, w, 3 * w, 2 * w), (K, w + K, 3 * w + K, 2 * w + K)]
    done(fix(mesh('peak', V, F)), 'look', 3., False)
dome(cx, cy + .02, -.27, .150, .130, 'white', .32); lathe([(.0005, 0), (.016, 0), (.016, .012), (.0005, .02)], (cx, cy + .150, -.225), 'look', 12, 2.)
# a racket on the wall
cx, cy = (WX[0] + WX[1]) / 2 + OX, (WIN['gear'][0] + WIN['gear'][1]) / 2 - .02; a = math.radians(38); R = lambda x, y, z=-.36: (cx + (x * math.cos(a) - y * math.sin(a)), cy + (x * math.sin(a) + y * math.cos(a)), z)
hd = .125; tube([R(.105 * math.cos(q), hd + .135 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 34, endpoint=False)], .0105, 'gold', 3., 6, True)
for sx in (-1, 1): tube([R(sx * .068, .022), R(sx * .040, -.035), R(sx * .012, -.090)], .0085, 'gold', 3., 6)
tube([R(0, -.075), R(0, -.275)], .0145, 'white', 3., 8); tube([R(0, -.265), R(0, -.283)], .018, 'gold', 3., 8)
for i in range(-5, 6): x = i * .0175; h = .135 * math.sqrt(max(0, 1 - (x / .105) ** 2)); tube([R(x, hd - h), R(x, hd + h)], .0016, 'white', .5, 3)
for i in range(-7, 8): y = i * .0175; h = .105 * math.sqrt(max(0, 1 - (y / .135) ** 2)); tube([R(-h, hd + y), R(h, hd + y)], .0016, 'white', .5, 3)
# three sliders
for i, p in enumerate((.62, .30, .78)):
    x, y0, y1 = (WX[0] + WX[1]) / 2 + OX * 1.4 + (i - 1) * .165, WIN['set'][0] + .12, WIN['set'][1] - .12; box(x - .016, x + .016, y0, y1, -DEP * .72 - .01, -DEP * .72 + .018, 'white', .004, 2.); y = y0 + (y1 - y0) * p
    o = lathe([(.0005, 0), (.052, 0), (.052, .055), (.046, .066), (.0005, .066)], (0, 0, 0), 'gold' if i == 1 else 'white', 28, 3.); o.data.transform(Matrix.Translation(B(x, y, -DEP * .72 + .016)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
# the name, one letter under the other
if FONT: text('網球對決', .74, .0, .06, 'ink', lambda i: (-2.30, 2.30 - i * .615), 2.)
# ================= the ground
for x0, x1, z0, z1, d in ((-14, -6, -.02, 12, .12), (6, 14, -.02, 12, .12), (-6, 6, -.02, 1.4, 1.), (-6, 6, 1.4, 12, .15)): done(mesh('ground', [(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], [(3, 2, 1, 0)]), 'floor', d)
HOUSE = list(parts); EXTRA = {}
def extra(name): EXTRA[name] = parts[len(HOUSE) + sum(len(v) for v in EXTRA.values()):]
stairs(0, 3.3, 0, .95, 9, 1.98, 'career'); extra('stairs')                    # (page: 0 is the low end)
box(-.27, .27, 0, .62, -.27, .27, 'white', .012); cup(0, .62, 0, 1.75); extra('cup')
for i, r in enumerate((.86, .60, .34, .12)): o = lathe([(.0005, 0), (r, 0), (r, .035), (.0005, .035)], (0, 0, 0), ('white', 'drill', 'white', 'quick')[i], 64, 1., False); o.data.transform(Matrix.Translation(B(0, 0, .034 * i)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
extra('rings')
def cactus(x, z, h, r, seed, n=11):      # a column with ribs
    m, V, F = 14, [], []; N = n * 2
    for i in range(m + 1):
        t = i / m; y = h * t; k = r * (1 if t < .86 else math.sqrt(max(0., 1 - ((t - .86) / .14) ** 2))) * (.90 + .10 * math.sin(t * 9 + seed))
        for j in range(N): q = j / N * 2 * math.pi + .12 * math.sin(seed); rr = max(.001, k * (1. if j % 2 else .80)); V.append((x + rr * math.cos(q), y, z + rr * math.sin(q)))
    for i in range(m):
        for j in range(N): F.append((i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j))
    done(fix(mesh('cactus', V, F)), '#3f7a52', 1., False)
for x, z, h, r, q in ((0, 0, 2.35, .125, 1), (.30, -.10, 1.72, .115, 2), (-.27, .06, 1.38, .11, 3), (.13, .25, .86, .10, 4)): cactus(x, z, h, r, q)
box(-.52, .58, 0, .30, -.36, .46, '#e9d3b4', .02); extra('cacti')
for i in range(13): frond((0, 0, 0), i / 13 * 2 * math.pi + .2 * math.sin(i * 7.), 1.75 + .25 * math.sin(i * 3.), .95 + .35 * math.sin(i * 5.), 1.35 + .35 * math.cos(i * 4.))
tube([(.10, -3.6, 0), (.05, -2.2, 0), (0, -.9, 0), (0, .05, 0)], lambda t: .13 - .03 * t, '#a98563', 1., 9); extra('palm')
prof = [(.0005, 0)] + [(.34 * math.sin(math.pi * min(1., (t * .93 + .10))) ** .62 * (1 - .55 * t) * (1 + .06 * math.sin(t * 40)), t * 3.6) for t in np.linspace(.0, 1., 16)]; lathe(prof, (0, 0, 0), '#2f5a45', 14, 1.); extra('cypress')
parts[:] = HOUSE
# (not part of the model: what stands around, so that light and reflections are right)
SKY, SUNK = .95, 4.6
if MODE == 'gobo':      # python3 tools/blender/villa.py gobo out.png: the crown of a palm as the sun sees it, white on black (-> tools/villa_tex.py palm)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    parts.clear(); import random; rn = random.Random(3)
    for i in range(11): frond((0, 0, 0), i / 11 * 2 * math.pi + rn.uniform(-.2, .2), 1.8 * rn.uniform(.85, 1.15), rn.uniform(.55, 1.25), rn.uniform(.9, 1.7), 15, .030)
    tube([(.12, -3.6, 0), (.05, -2.2, 0), (0, -.9, 0), (0, .05, 0)], .10, '#a98563', 1., 9); m = bpy.data.materials.new('w'); m.use_nodes = True; no = m.node_tree.nodes; e = no.new('ShaderNodeEmission'); m.node_tree.links.new(e.outputs[0], no['Material Output'].inputs[0]); [o.data.materials.append(m) for o in parts]
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1); cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 3.9; o = bpy.data.objects.new('c', cd); col.objects.link(o); S_ = Vector(B(*SUN)); o.location = S_ * 20 + Vector((0, 0, -.15)); o.rotation_euler = S_.to_track_quat('Z', 'Y').to_euler(); sc.camera = o
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.render.resolution_x = sc.render.resolution_y = 1024; sc.view_settings.view_transform = 'Raw'; sc.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True); sys.exit()
if MODE == 'look':
    out = sys.argv[2]; W, H, spp = (int(v) for v in (sys.argv[3:6] + ['852', '393', '48'][len(sys.argv[3:6]):])); m = plaster('p'); [o.data.materials.append(m) for o in parts]; world(SKY); sunlamp(SUNK)
    # somebody standing there, for the size and the shadow
    box(-2.42, -2.02, 0, 1.5, 2.9, 3.1, '#c8302a', .08); lathe([(.001, 1.55), (.09, 1.58), (.115, 1.7), (.09, 1.82), (.001, 1.85)], (-2.22, 0, 3.), '#d9a07a'); [o.data.materials.append(m) for o in parts[-2:]]
    cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); col.objects.link(o); o.location = B(0, 1.5, 8.6); o.rotation_euler = (math.pi / 2, 0, 0); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 12 / math.tan(math.radians(15)); cd.shift_y = -(H / 2 - 172) / H * (H / max(W, H)) * 1.; cd.shift_y = -(H / 2 - 172 / 393 * H) / H; sc.camera = o
    for k, (x, y, z) in dict(cacti=(5.05, 0, .55), palm=(3.1, 4.1, -2.2), cypress=(-1.2, 0, -2.4)).items():
        for q in EXTRA[k]: q.data.transform(Matrix.Translation(B(x, y, z))); q.data.materials.append(m)
    for k in ('stairs', 'cup', 'rings'):
        for q in EXTRA[k]: q.hide_render = True
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 6; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
if MODE == 'bake':
    work = sys.argv[2]; N, spp = (int(v) for v in (sys.argv[3:5] + ['1024', '128'][len(sys.argv[3:5]):])); os.makedirs(work, exist_ok=True)
    m = plaster('house', False); [o.data.materials.append(m) for o in parts]; [setattr(q, 'hide_render', True) for v in EXTRA.values() for q in v]
    # density of the light map per face, then everything becomes one piece
    for o in parts: a = o.data.attributes.new('dens', 'FLOAT', 'FACE'); a.data.foreach_set('value', [o['dens']] * len(o.data.polygons))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); H = bpy.context.view_layer.objects.active; H.name = H.data.name = 'house'; me = H.data
    for u in list(me.uv_layers): me.uv_layers.remove(u)
    nl = len(me.loops); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', vi); P = co[vi]; no_ = np.empty(len(me.polygons) * 3, 'f'); me.polygons.foreach_get('normal', no_); no_ = no_.reshape(-1, 3); tot = np.empty(len(me.polygons), 'i'); me.polygons.foreach_get('loop_total', tot); Nn = np.abs(np.repeat(no_, tot, 0)); ax = Nn.argmax(1)
    uv = np.where((ax == 0)[:, None], P[:, [1, 2]], np.where((ax == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]])) / 2.0; me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype('f').ravel())
    me.uv_layers.new(name='LM'); me.uv_layers.active = me.uv_layers['LM']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0., area_weight=0., correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    # the ground far away and the outer wings of the wall need little, the niches a lot
    dv = np.empty(len(me.polygons), 'f'); me.attributes['dens'].data.foreach_get('value', dv); L = np.empty(nl * 2, 'f'); lm = me.uv_layers['LM']; lm.data.foreach_get('uv', L); L = L.reshape(-1, 2) * np.repeat(np.sqrt(dv), tot)[:, None]; lm.data.foreach_set('uv', L.astype('f').ravel()); me.attributes.remove(me.attributes['dens'])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0022); bpy.ops.object.mode_set(mode='OBJECT')
    im = bpy.data.images.new('lm', N, N, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; t.select = True
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.max_bounces = 8; c.diffuse_bounces = 6; world(SKY); la = sunlamp(SUNK); sc.render.bake.margin = 6; sc.render.bake.use_clear = True; got = []
    for what, sunon, k in (('INDIRECT', True, SKY), ('DIRECT', False, SKY)):
        la.hide_render = not sunon; bpy.ops.object.bake(type='DIFFUSE', pass_filter={what}, margin=6, use_clear=True); a = np.empty(N * N * 4, 'f'); im.pixels.foreach_get(a); got.append(a.reshape(N, N, 4)[..., :3].copy()); print(what, a.reshape(-1, 4)[:, :3].mean(0), flush=True)
    np.save(work + '/lm.npy', sum(got)); nt.nodes.remove(t); print('faces', len(me.polygons), 'loops', nl)
    for k, L_ in EXTRA.items():
        bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in L_]; bpy.context.view_layer.objects.active = L_[0]; [q.data.materials.clear() for q in L_]
        if len(L_) > 1: bpy.ops.object.join()
        q = bpy.context.view_layer.objects.active; q.name = q.data.name = k; EXTRA[k] = q; print(k, len(q.data.polygons))
    bpy.ops.object.select_all(action='DESELECT'); H.select_set(True); [q.select_set(True) for q in EXTRA.values()]; bpy.ops.export_scene.gltf(filepath=work + '/villa.glb', use_selection=True, export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_texcoords=True, export_yup=True, export_apply=True)
