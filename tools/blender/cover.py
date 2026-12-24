# The cover of the game (human edition, v109): a ball on the line in front of an open arch, plaster in the sun; also the ball on the buttons. Own work.
#   python3 tools/blender/cover.py wide wide.png 1704 786 128       (landscape loading screen)      tall tall.png 1024 2220 96: portrait      icon icon.png 1024 1024 160: the icon
#   python3 tools/blender/cover.py ball ball.png 640 640 160        (the ball alone, nothing behind it)       then: python3 tools/paint.py cover wide.png tall.png icon.png ball.png
# needs bpy (Blender as a Python module, 5.x) and plaster.py next to it
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plaster import *
kind, out, W, H, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
rng = np.random.default_rng(7); lin3 = lin
lin = lambda h: tuple(lin3(h)) + (1,)
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 7; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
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
    ball(rot(math.pi / 2, .5, .2), 1.); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#ffe9d2'); w.node_tree.nodes['Background'].inputs[1].default_value = .55; sc.render.film_transparent = True
    area((-4, -5, 4.5), 1.6, 1500, '#fff3dc', (0, 0, 0)); area((4, 3.5, 3.5), 3.5, 500, '#ffd9c8', (0, 0, 0)); area((3.5, -6, -2), 3, 160, '#ffe6da', (0, 0, 0)); camera((0, 0, 9), (0, 0, 0), 136)
else:
    X = 0.; Z = -5.2; TH = 1.5; aw = 1.98; top = 4.75 if kind != 'tall' else 5.3      # the wall, how thick it is, half the arch, its height
    COURT, LINE, WALL, REV = '#2456dc', '#fff2dc', '#dc4a7c', '#f58d72'
    box(-60, 60, -.5, 0, -160, 40, COURT, 0.); box(-.62, .62, -.1, .012, -160, 40, LINE, 0.)
    hole = lambda a, t: [(x, y if y > .01 else -.3) for x, y in arch(X - a, X + a, t, n=49)]
    w = outline(rect(-40, 40, -.6, 30), [hole(aw, top)], Z - TH, Z, WALL, .02); w.visible_shadow = False      # (as high as the picture needs; its shadow is that of a lower wall, or all that lies behind it would be in the dark)
    w = outline(rect(-40, 40, -.6, top + .75), [hole(aw + .01, top + .01)], Z - TH + .03, Z - .03, WALL, .001); w.visible_camera = w.visible_diffuse = w.visible_glossy = False
    q = arch(X - aw + .02, X + aw - .02, top - .02, n=49); V = [(x, y, z) for z in (Z - .02, Z - TH) for x, y in q]; n = len(q); done(mesh('rev', V, [(i, i + 1, n + i + 1, n + i) for i in range(1, n - 1)] + [(n - 1, 0, n, 2 * n - 1)]), REV)
    # far behind it: the next court, steps, a tower, trees
    box(-30, 30, 0, .9, Z - 24, Z - 22, '#e8577f', .02); box(3.4, 6.4, 0, 4.4, Z - 30, Z - 26, '#f2a987', .02); [box(1.2 + i * .56, 1.76 + i * .56, 0, .9 + .6 * i, Z - 28, Z - 25.6, '#f6bd9c', .02) for i in range(5)]
    for x, h in ((-3.3, 5.2), (-4.6, 3.8), (-.35, 6.4), (.75, 4.4)): lathe([(.05, 0), (.42, .5), (.50, h * .35), (.30, h * .75), (.02, h)], (x, 0, Z - 21), '#1f5a3c', 20)
    # a palm outside the picture: only its shadow is seen on the wall
    if kind != 'icon':
        pal = (-13.0, 9.7, 1.6) if kind == 'wide' else (-7.2, 12.4, 1.4); tube([(pal[0] - .8, -1, pal[2]), (pal[0] - .3, 6, pal[2]), pal], .17, '#8a6a4a', 1., 8); [frond(pal, a + .3, 3.4 + .5 * (i % 3), 1.5, 3.3 + .4 * (i % 2)) for i, a in enumerate(np.linspace(0, 2 * math.pi, 13, endpoint=False))]
    bpy.context.view_layer.update(); m = plaster('p'); bp = next(q for q in m.node_tree.nodes if q.type == 'BUMP'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .05; [o.data.materials.append(m) for o in parts]
    ball(rot(math.pi / 2, .42, .22), .965, z=.965); world(.92); sunlamp(5.6)
    # the sky that is seen: deeper than the one that gives the light
    me = bpy.data.meshes.new('sky'); me.from_pydata([B(x, y, Z - 60) for x, y in ((-70, -2), (70, -2), (70, 30), (-70, 30))], [], [(0, 1, 2, 3)]); o = obj('sky', me); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    m, nt, N, L = mat('sky'); me.materials.append(m); e = N.new('ShaderNodeEmission'); r = N.new('ShaderNodeValToRGB'); s = N.new('ShaderNodeSeparateXYZ'); g = N.new('ShaderNodeTexCoord'); L.new(g.outputs['Generated'], s.inputs[0]); L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); L.new(e.outputs[0], N['Material Output'].inputs[0])
    q = r.color_ramp.elements; q[0].position = .06; q[0].color = lin('#ffd9b4'); q[1].position = .74; q[1].color = lin('#2f7fd6'); k = q.new(.24); k.color = lin('#a4d0ec')
    if kind == 'wide': camera((-2.35, 1.34, 9.2), (-2.35, 1.34, 0), 35.5, (0, .012))
    elif kind == 'tall': camera((-.12, 1.5, 7.), (-.12, 1.5, 0), 43., (0, .5625))
    else: camera((0, 1.22, 9.4), (0, 1.22, 0), 78., (0, .088))
sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('done', kind)
