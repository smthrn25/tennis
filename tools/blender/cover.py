# The cover of the game (human edition, v110): a ball on the line at night, the lights of the stadium far out of focus behind it; also the ball on the buttons. Own work.
#   python3 tools/blender/cover.py wide wide.png 1704 786 96       (landscape loading screen)      tall tall.png 1024 2220 80: portrait      icon icon.png 1024 1024 128: the icon
#   python3 tools/blender/cover.py ball ball.png 640 640 160       (the ball alone, nothing behind it)       then: python3 tools/paint.py cover wide.png tall.png icon.png ball.png
# needs bpy (Blender as a Python module, 5.x). 1 unit = the radius of a ball (about 3.4 cm)
import sys, math, numpy as np, bpy
from mathutils import Vector
kind, out, W, H, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
rng = np.random.default_rng(7); B = lambda x, y, z: (x, -z, y)      # (y up, z towards the camera, as in the game)
def lin(h): v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(q / 12.92 if q <= .04045 else ((q + .055) / 1.055) ** 2.4 for q in v) + (1,)
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 5; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Khronos PBR Neutral'
def mat(name): m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; return m, n, n.nodes, n.links
def obj(name, data): o = bpy.data.objects.new(name, data); col.objects.link(o); return o
def area(loc, size, power, colour, look=(0, 0, .8), sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = lin(colour)[:3]; l.shape = 'RECTANGLE'; l.size = size; l.size_y = sy or size; o = obj('a', l); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
# ---------------- the ball: rubber seam, and real fibres standing on the rest
A = .44; T = np.linspace(0, 4 * np.pi, 3000, endpoint=False); a = np.pi / 2 - (np.pi / 2 - A) * np.cos(T); b = T / 2 + A * np.sin(2 * T); SEAM = np.c_[np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)]
def seamd(P):
    d = np.empty(len(P))
    for i in range(0, len(P), 4000): d[i:i + 4000] = np.arccos(np.clip((P[i:i + 4000] @ SEAM.T).max(1), -1, 1))
    return d
def rot(rx, ry, rz):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def ball(R, squash=1., n=520000, z=None, see=(0, -1, 0)):
    me = bpy.data.meshes.new('core'); N, M = 180, 90; u = np.linspace(0, 2 * np.pi, N, endpoint=False); v = np.linspace(0, np.pi, M + 1); P = np.array([[math.sin(q) * math.cos(p), math.sin(q) * math.sin(p), math.cos(q)] for q in v for p in u]); d = seamd(P); k = np.clip((d - .085) / .02, 0, 1); rr = .972 + .018 * np.exp(-(d / .07) ** 4)
    F = [(i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N) for i in range(M) for j in range(N)]; X = (P * rr[:, None]) @ R.T; X[:, 2] *= squash; me.from_pydata(X.tolist(), [], F); me.polygons.foreach_set('use_smooth', [True] * len(F)); at = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[k, k, k, np.ones_like(k)].ravel()); o = obj('core', me)
    m, nt, no, li = mat('core'); p = no['Principled BSDF']; v = no.new('ShaderNodeVertexColor'); v.layer_name = 'k'; mx = no.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = lin('#ffffff'); mx.inputs[7].default_value = lin('#c3d80c'); li.new(v.outputs[0], mx.inputs[0]); li.new(mx.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6; me.materials.append(m)
    Q = rng.normal(size=(n, 3)); Q /= np.linalg.norm(Q, axis=1)[:, None]; Q = Q[((Q @ R.T) @ np.array(see)) > -.3]; n = len(Q); d = seamd(Q); Q = Q[d > .096 + .012 * rng.random(n)]; n = len(Q); t = rng.normal(size=(n, 3)); t -= (t * Q).sum(1)[:, None] * Q; t /= np.linalg.norm(t, axis=1)[:, None]; u = np.cross(Q, t); K = 7; L = (.05 + .035 * rng.random(n) + (rng.random(n) > .99) * .05)[:, None]; ph = rng.random(n)[:, None] * 6.283; om = (3.5 + 4 * rng.random(n))[:, None]; am = (.12 + .3 * rng.random(n))[:, None]; li_ = (.18 + .5 * rng.random(n) ** 1.6)[:, None]; C = []
    for i in range(K): x = i / (K - 1); C.append(Q * .975 + L * (li_ * x ** .7 * Q + (.95 * x) * t + am * x * (np.cos(ph + om * x) * u + .6 * np.sin(ph + om * x) * Q)))
    C = np.stack(C, 1) @ R.T; C[..., 2] *= squash
    h = bpy.data.hair_curves.new('felt'); h.add_curves([K] * n); h.attributes['position'].data.foreach_set('vector', C.astype('f').ravel()); ra = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(np.linspace(.0021, .0009, K, dtype='f'), n)); f = obj('felt', h)
    m, nt, no, li = mat('felt'); p = no['Principled BSDF']; ci = no.new('ShaderNodeHairInfo'); mx = no.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = lin('#e0f010'); mx.inputs[7].default_value = lin('#fdff5c'); li.new(ci.outputs['Random'], mx.inputs[0]); li.new(mx.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .85; tr = no.new('ShaderNodeBsdfTranslucent'); li.new(mx.outputs[2], tr.inputs[0]); ms = no.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .3; li.new(p.outputs[0], ms.inputs[1]); li.new(tr.outputs[0], ms.inputs[2]); li.new(ms.outputs[0], no['Material Output'].inputs[0]); h.materials.append(m)
    if z is not None: o.location.z = f.location.z = z
    return o, f
def camera(loc, look, lens, shift=(0, 0), focus=None, fstop=2.8):
    cd = bpy.data.cameras.new('c'); o = obj('c', cd); o.location = B(*loc); o.rotation_euler = (Vector(B(*look)) - Vector(B(*loc))).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'; cd.shift_x, cd.shift_y = shift; cd.clip_end = 900
    if focus: cd.dof.use_dof = True; cd.dof.focus_distance = focus; cd.dof.aperture_fstop = fstop
    sc.camera = o; return o
if kind == 'ball':
    ball(rot(math.pi / 2, .5, .2), 1.); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#c8d8ff'); w.node_tree.nodes['Background'].inputs[1].default_value = .45; sc.render.film_transparent = True
    area((-4, -5, 4.5), 1.6, 1500, '#f6f8ff', (0, 0, 0)); area((4, 3.5, 3.5), 3.5, 500, '#a9c4ff', (0, 0, 0)); area((3.5, -6, -2), 3, 160, '#c8d8ff', (0, 0, 0)); camera((0, 0, 9), (0, 0, 0), 136)
else:
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#081430'); w.node_tree.nodes['Background'].inputs[1].default_value = .40
    # the court: painted, fine grains of sand in the paint, a little shine from the lights
    def slab(x0, x1, z0, z1, y, colour, rough, grain):
        me = bpy.data.meshes.new('s'); me.from_pydata([B(x0, y, z0), B(x1, y, z0), B(x1, y, z1), B(x0, y, z1)], [], [(3, 2, 1, 0)]); o = obj('s', me); m, nt, N, L = mat('s'); me.materials.append(m); p = N['Principled BSDF']; g = N.new('ShaderNodeTexCoord'); p.inputs['Roughness'].default_value = rough; p.inputs['Specular IOR Level'].default_value = .30
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 16; n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .72; L.new(g.outputs['Object'], n.inputs['Vector']); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 21; L.new(g.outputs['Object'], v.inputs['Vector'])
        r = N.new('ShaderNodeValToRGB'); q = r.color_ramp.elements; q[0].position = .34; q[1].position = .70; a = np.array(lin(colour)); q[0].color = tuple(a * np.array([.55, .58, .62, 1])); q[1].color = tuple(np.minimum(1, a * np.array([1.25, 1.22, 1.18, 1]))); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs['Base Color'])
        mt = N.new('ShaderNodeMath'); mt.operation = 'MULTIPLY_ADD'; mt.inputs[1].default_value = -.9; L.new(v.outputs['Distance'], mt.inputs[0]); L.new(n.outputs[0], mt.inputs[2]); b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = grain; b.inputs['Distance'].default_value = .055; L.new(mt.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal']); return o
    slab(-90, 90, -700, 14, 0, '#123c88', .62, .60); slab(-.76, .76, -700, 14, .012, '#dfe7f7', .50, .45); slab(-90, 90, -372, -370.4, .02, '#eef3ff', .5, .2)
    ball(rot(math.pi / 2, .42, .22), .965, z=.965)
    # the stadium, all of it far out of focus: rows of people, a board, the lamps
    def glow(name, k): m, nt, N, L = mat(name); e = N.new('ShaderNodeEmission'); at = N.new('ShaderNodeVertexColor'); at.layer_name = 'k'; L.new(at.outputs[0], e.inputs[0]); e.inputs[1].default_value = k; L.new(e.outputs[0], N['Material Output'].inputs[0]); return m
    def specks(name, P, S, C, k):      # P: centres (x, y, z), S: half width and height, C: colours
        n = len(P); q = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]); V = np.array([B(p[0] + s[0] * a, p[1] + s[1] * b, p[2]) for p, s in zip(P, S) for a, b in q]); me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(n)]); o = obj(name, me)
        a = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.repeat(np.c_[C, np.ones(n)], 4, 0).astype('f').ravel()); me.materials.append(glow(name, k)); return o
    Z = -700.; n = 5200; R = rng.random((n, 4)); X = (R[:, 0] - .5) * 1500; row = np.floor(R[:, 1] * 26); Y = 24 + row * 2.7; pal = np.array([lin(q)[:3] for q in ('#f2f4fa', '#8fa6cc', '#3d63a8', '#1f2f55', '#c9b8a4', '#a8483c', '#d8dce8', '#5b6a88')]); C = pal[(R[:, 2] * 8).astype(int)] * (.35 + .65 * R[:, 3:4]) * np.interp(np.abs(X), [0, 700], [1., .45])[:, None]
    specks('crowd', np.c_[X, Y, Z - row * 6], np.full((n, 2), (3.0, 2.6)), C, .42)
    me = bpy.data.meshes.new('st'); me.from_pydata([B(-800, 0, Z - 8), B(800, 0, Z - 8), B(800, 20, Z - 8), B(-800, 20, Z - 8), B(-800, 20, Z - 9), B(800, 20, Z - 9), B(800, 100, Z - 180), B(-800, 100, Z - 180)], [], [(0, 1, 2, 3), (4, 5, 6, 7)]); o = obj('st', me); m, nt, N, L = mat('st'); me.materials.append(m); N['Principled BSDF'].inputs['Base Color'].default_value = lin('#0c1a3a'); N['Principled BSDF'].inputs['Roughness'].default_value = .9
    specks('board', [(x, 10, Z + 1) for x in (-620, -310, 0, 310, 620)], [(150, 7)] * 5, np.array([lin('#2d63c8')[:3]] * 5) * .5, .8); specks('words', [(x + d, 10, Z + 3) for x in (-620, -310, 0, 310, 620) for d in range(-54, 55, 12)], [(3.6, 3.4)] * 50, np.full((50, 3), 1.), .9)
    specks('roof', [(x, 106, Z - 150) for x in range(-760, 761, 38)], [(4, 1.1)] * 41, np.full((41, 3), (1., .80, .56)), 5.)
    lamps = {'wide': [(-352, 110), (-150, 113), (268, 113)], 'tall': [(-140, 150), (150, 152)], 'icon': [(-152, 126), (158, 130)]}[kind]
    for x, y in lamps: specks('lamp', [(x + (i - 1) * 41, y, Z - 60) for i in range(3)], [(3.0, 3.0)] * 3, np.full((3, 3), (.72, .86, 1.)), 26.)
    m = 64; Q = rng.random((m, 3)); specks('phones', np.c_[(Q[:, 0] - .5) * 900, 26 + Q[:, 1] * 66, np.full(m, Z + 2.)], np.full((m, 2), (1.0, 1.0)), np.array([lin(q)[:3] for q in ('#ffffff', '#ffe2b8', '#bcd4ff')])[(Q[:, 2] * 3).astype(int)] * (.25 + .75 * rng.random((m, 1))), 17.)
    # the light on the ball and the court: from the lamps, high behind it on both sides; a soft one from the front
    area((-26, 24, 13), 5, 27000, '#e6eeff', (0, 0, .9)); area((25, 27, 10), 5, 17000, '#a9c6ff', (0, 0, .9)); area((-11, -8, 9), 3.0, 620, '#f4f7ff', (0, 0, .9)); area((0, 150, 70), 70, 9000, '#7fa8ff', (0, 60, 0), 14)
    if kind == 'wide': camera((-2.30, 1.02, 9.2), (-2.30, 1.02, 0), 35.5, (0, .078), 9.2, .070)
    elif kind == 'tall': camera((-.06, 1.10, 7.6), (-.06, 1.10, 0), 43., (0, .54), 7.6, .050)
    else: camera((0, .92, 9.4), (0, .92, 0), 66., (0, .125), 9.4, .110)
sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('done', kind)
