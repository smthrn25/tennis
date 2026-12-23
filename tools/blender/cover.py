# The cover of the game (human edition, v103): a ball on the line, chalk in the air; also the ball on the buttons. Own work, nothing taken from anywhere.
#   python3 tools/blender/cover.py line wide.png 1704 786 160        (landscape loading screen; 1024 2220: portrait; 820 820: the icon)
#   python3 tools/blender/cover.py ball ball.png 640 640 160         (the ball alone, nothing behind it)       then: python3 tools/paint.py cover wide.png tall.png icon.png ball.png
# needs bpy (Blender as a Python module, 5.x). An optional last word is the tone: blue, clay, green, ink
import bpy, numpy as np, sys, math
from mathutils import Vector
kind, out, W, H, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]); tone = sys.argv[6] if len(sys.argv) > 6 else 'blue'
rng = np.random.default_rng(7); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_denoising = True; c.max_bounces = 6; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Khronos PBR Neutral'
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1,)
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
# ---------------- the ground, with its white line(s)
TONES = {'blue': ('#1746c8', '#0c2f9a'), 'clay': ('#c4521f', '#96370f'), 'green': ('#1f7a45', '#11552d'), 'ink': ('#101a38', '#0a1026')}
def ground(lines, haze=None):      # lines: [(axis, centre, half width, from, to)]
    me = bpy.data.meshes.new('g'); s = 160; me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)]); o = obj('g', me); m, nt, no, li = mat('g'); p = no['Principled BSDF']; tc = no.new('ShaderNodeTexCoord'); sx = no.new('ShaderNodeSeparateXYZ'); li.new(tc.outputs['Object'], sx.inputs[0])
    def M(op, a, b=0., clamp=False):
        q = no.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
        for i, v in enumerate((a, b)): (li.new(v, q.inputs[i]) if hasattr(v, 'is_linked') or hasattr(v, 'links') else setattr(q.inputs[i], 'default_value', v))
        return q.outputs[0]
    def noise(scale, detail=6., rough=.6): q = no.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; li.new(tc.outputs['Object'], q.inputs['Vector']); return q.outputs[0]
    big, fine, grain = noise(.9), noise(14.), noise(60., 3., .7); mask = 0.
    for ax, ce, hw, fr, to in lines:
        u, v = (sx.outputs[0], sx.outputs[1]) if ax == 'y' else (sx.outputs[1], sx.outputs[0]); e = M('ADD', M('ABSOLUTE', M('SUBTRACT', u, ce)), M('MULTIPLY', M('SUBTRACT', fine, .5), .07)); k = M('MULTIPLY', M('SUBTRACT', hw, e), 40., True)
        if fr is not None: k = M('MULTIPLY', k, M('GREATER_THAN', v, fr))
        if to is not None: k = M('MULTIPLY', k, M('LESS_THAN', v, to))
        mask = k if isinstance(mask, float) else M('MAXIMUM', mask, k)
    mask = M('MULTIPLY', mask, M('ADD', .8, M('MULTIPLY', M('GREATER_THAN', grain, .36), .2))); q = no.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.inputs[6].default_value = lin(TONES[tone][1]); q.inputs[7].default_value = lin(TONES[tone][0]); li.new(M('ADD', M('MULTIPLY', big, .7), M('MULTIPLY', grain, .5)), q.inputs[0]); q2 = no.new('ShaderNodeMix'); q2.data_type = 'RGBA'; li.new(mask, q2.inputs[0]); li.new(q.outputs[2], q2.inputs[6]); q2.inputs[7].default_value = lin('#f6f5ee'); li.new(q2.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .8; p.inputs['Specular IOR Level'].default_value = .12; bp = no.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = .035; li.new(M('ADD', M('MULTIPLY', grain, 1.), M('ADD', M('MULTIPLY', fine, .5), M('MULTIPLY', mask, .35))), bp.inputs['Height']); li.new(bp.outputs[0], p.inputs['Normal'])
    if haze: cam = no.new('ShaderNodeCameraData'); e = no.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(haze); e.inputs[1].default_value = 1.; ms = no.new('ShaderNodeMixShader'); li.new(M('DIVIDE', M('SUBTRACT', cam.outputs['View Distance'], 8.), 20., True), ms.inputs[0]); li.new(p.outputs[0], ms.inputs[1]); li.new(e.outputs[0], ms.inputs[2]); li.new(ms.outputs[0], no['Material Output'].inputs[0])
    me.materials.append(m)
def world(top, hor, k=1.):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; no, li = w.node_tree.nodes, w.node_tree.links; tc = no.new('ShaderNodeTexCoord'); s = no.new('ShaderNodeSeparateXYZ'); r = no.new('ShaderNodeValToRGB'); li.new(tc.outputs['Generated'], s.inputs[0]); li.new(s.outputs[2], r.inputs[0]); r.color_ramp.elements[0].position = 0.; r.color_ramp.elements[0].color = lin(hor); r.color_ramp.elements[1].position = .42; r.color_ramp.elements[1].color = lin(top); li.new(r.outputs[0], no['Background'].inputs[0]); no['Background'].inputs[1].default_value = k
def glow(loc, r, colour, k):      # a lamp far away: out of focus it is a disc of light
    me = bpy.data.meshes.new('l'); n = 24; me.from_pydata([(loc[0] + r * math.cos(i / n * 2 * math.pi), loc[1], loc[2] + r * math.sin(i / n * 2 * math.pi)) for i in range(n)], [], [tuple(range(n))]); o = obj('l', me); m, nt, no, li = mat('l'); e = no.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(colour); e.inputs[1].default_value = k; li.new(e.outputs[0], no['Material Output'].inputs[0]); me.materials.append(m); o.visible_diffuse = o.visible_shadow = False
def camera(loc, look, lens, focus=None, fstop=2.8, ortho=None):
    cd = bpy.data.cameras.new('c'); o = obj('c', cd); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens; cd.sensor_width = 36
    if ortho: cd.type = 'ORTHO'; cd.ortho_scale = ortho
    if focus: cd.dof.use_dof = True; cd.dof.focus_distance = focus; cd.dof.aperture_fstop = fstop
    sc.camera = o; return o
def chips(n, colour):      # what the line throws up
    b = rng.random(n) * 2 * np.pi; s = np.abs(rng.normal(size=n)); r = .75 + .95 * s; z = .05 + (rng.random(n) ** 1.7) * (.75 * s + .12); V, F = [], []; g_ = (1 + 5 ** .5) / 2; tet = np.array([(-1, g_, 0), (1, g_, 0), (-1, -g_, 0), (1, -g_, 0), (0, -1, g_), (0, 1, g_), (0, -1, -g_), (0, 1, -g_), (g_, 0, -1), (g_, 0, 1), (-g_, 0, -1), (-g_, 0, 1)]) / 1.9; ICO = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    for i in range(n):
        q = rng.normal(size=(3, 3)); q, _ = np.linalg.qr(q); k = .005 + .024 * rng.random() ** 3; P = (tet * (.65 + .6 * rng.random((12, 1)))) @ q * k * (1, 1, .7) + (r[i] * math.cos(b[i]) * 1.25, r[i] * math.sin(b[i]) * .8, z[i]); j = len(V); V += P.tolist(); F += [(j + x, j + y, j + w) for x, y, w in ICO]
    me = bpy.data.meshes.new('ch'); me.from_pydata(V, [], F); o = obj('ch', me); m, nt, no, li = mat('ch'); p = no['Principled BSDF']; p.inputs['Base Color'].default_value = lin(colour); p.inputs['Roughness'].default_value = 1.; me.materials.append(m)
if kind == 'line':
    NIGHT = tone in ('blue', 'ink'); HZ = {'blue': '#1f4fe0', 'ink': '#1b2f78', 'clay': '#f3b27a', 'green': '#cfe8b0'}[tone]; ground([('y', 0., 1.22, None, None)], HZ); ball(rot(math.pi / 2, .42, .22), .955, z=.955); wide = W > H * 1.3; world('#040822' if NIGHT else '#5d8fe0', HZ, 1.); chips(2400, '#ffffff' if tone != 'clay' else '#ffc9a0')
    area((0, 7, 6.5), 7, 2900 if NIGHT else 3000, '#dfe9ff' if NIGHT else '#ffe0ae', sy=2.5); area((-6, -4, 6), 3.5, 900 if NIGHT else 900, '#fff6e6'); area((3, -8, 2), 3, 90, '#ffffff'); area((6.5, -1.5, 2.6), 3, 420, '#6f9bff' if NIGHT else '#ffd2a0')
    g = np.random.default_rng(3)
    for i in range(150 if NIGHT else 60): glow((g.uniform(-34, 34), 60, 3 + 20 * g.random() ** 1.5), .16 + .2 * g.random(), ['#ffffff', '#9fc3ff', '#ffd9f2', '#ffe9b0'][g.integers(4)] if NIGHT else ['#fff6e0', '#ffe2b8', '#ffffff'][g.integers(3)], (2.5 + 9 * g.random() ** 3) if NIGHT else 1.6)
    if wide: camera((-2.6, -8.2, 1.2), (-2.6, 0, 1.42), 36, 7.3, .4)
    elif H > W * 1.3: camera((0, -7.6, 1.05), (0, 0, 1.52), 42, 6.7, .4)
    else: camera((0, -7.6, 1.05), (0, 0, 1.12), 66, 6.7, .4)
if kind == 'ball':
    ball(rot(math.pi / 2, .5, .2), 1.); world('#1b3fae', '#5f8dff', .5); sc.render.film_transparent = True; area((-4, -5, 4.5), 3.5, 1150, '#fff6e2', (0, 0, 0)); area((4, 3.5, 3.5), 3.5, 1300, '#cfe0ff', (0, 0, 0)); area((3.5, -6, -2), 3, 330, '#ffffff', (0, 0, 0)); camera((0, -9, 0), (0, 0, 0), 136)
sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('done', kind, tone)
