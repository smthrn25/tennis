# The town behind the harbour arena at night, painted once: a strip of 130 degrees, seen from the middle of the court. Own work.
#   python3 tools/blender/skyline.py out.exr|out.png [width samples]      (a name with '-day' in it: the same town in the sun)
import bpy, sys, math, random
from mathutils import Vector
out = sys.argv[1]; W, SPP = (int(v) for v in (sys.argv[2:4] + ['4096', '48'][len(sys.argv[2:4]):])); rn = random.Random(23)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c) + (1.,)
SPAN, LO, HI = math.radians(130), math.radians(-2), math.radians(26); H = int(W * (HI - LO) / SPAN)
DAY = '-day' in out; HAZE, HAZE2 = lin('#b4cfe6' if DAY else '#1d3654'), lin('#0a1628')
# a front of glass: cells of windows by the metre (UV), each floor and each window lit or not, the frames between them, the haze in front
def facade(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; no, li = m.node_tree.nodes, m.node_tree.links; no.clear(); N = lambda t, **k: [setattr(n := no.new('ShaderNode' + t), a, v) for a, v in k.items()] and n or no.nodes[-1] if False else mk(no, t, k)
    def mk_(t, **k): return mk(no, t, k)
    uv = mk_('UVMap'); sep = mk_('SeparateXYZ'); li.new(uv.outputs[0], sep.inputs[0]); at = mk_('Attribute'); at.attribute_name = 'rnd'; at.attribute_type = 'OBJECT'; ra = mk_('SeparateColor'); 
    oi = mk_('ObjectInfo')
    def M(op, a, b=None, c=None):
        n = mk_('Math'); n.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: li.new(v, n.inputs[i])
        return n.outputs[0]
    fx, fy = dict(office=(1.5, 3.9), home=(3.2, 3.1), glass=(2.6, 4.2))[kind]; u, v = M('DIVIDE', sep.outputs[0], fx), M('DIVIDE', sep.outputs[1], fy); iu, iv = M('FLOOR', u), M('FLOOR', v); fu, fv = M('FRACT', u), M('FRACT', v)
    def noise(x, y, s): c = mk_('CombineXYZ'); li.new(x, c.inputs[0]) if not isinstance(x, (int, float)) else None; li.new(y, c.inputs[1]) if not isinstance(y, (int, float)) else None; li.new(M('ADD', M('MULTIPLY', oi.outputs['Random'], 917.), s), c.inputs[2]); w = mk_('TexWhiteNoise'); w.noise_dimensions = '3D'; li.new(c.outputs[0], w.inputs[0]); return w
    share = dict(office=.30, home=.34, glass=.16)[kind]; each = noise(iu, iv, 1.); blk = noise(M('FLOOR', M('DIVIDE', iu, dict(office=9., home=2., glass=6.)[kind])), iv, 5.); flo = noise(0, iv, 9.)
    on = M('LESS_THAN', each.outputs[0], M('MULTIPLY', M('ADD', M('MULTIPLY', M('LESS_THAN', blk.outputs[0], .42), 1.5), M('MULTIPLY', M('LESS_THAN', flo.outputs[0], .13), 2.2)), share))
    win = M('MULTIPLY', M('MULTIPLY', M('GREATER_THAN', fu, .10 if kind != 'home' else .24), M('LESS_THAN', fu, .90 if kind != 'home' else .76)), M('MULTIPLY', M('GREATER_THAN', fv, .22), M('LESS_THAN', fv, .80))); lit = M('MULTIPLY', on, win)
    ramp = mk_('ValToRGB'); e = ramp.color_ramp.elements; e[0].color = lin('#ffc27a'); e[1].color = lin('#d8e6ff'); q = e.new(.45); q.color = lin('#ffe2b4'); q = e.new(.72); q.color = lin('#fff4e2'); li.new(noise(M('FLOOR', M('DIVIDE', iu, 5.)), iv, 13.).outputs[0], ramp.inputs[0]) if kind != 'home' else li.new(M('MULTIPLY', each.outputs[0], 2.2), ramp.inputs[0])
    st = M('MULTIPLY', M('MULTIPLY', lit, M('ADD', .35, M('MULTIPLY', noise(iu, iv, 21.).outputs[0], 1.3))), dict(office=1.5, home=1.9, glass=1.5)[kind])
    # the skin between the windows: dark, a bit of the glow of the town from below, a cool sheen higher up
    geo = mk_('NewGeometry'); pz = mk_('SeparateXYZ'); li.new(geo.outputs['Position'], pz.inputs[0]); low = M('POWER', 2.718, M('MULTIPLY', pz.outputs[2], -.012)); base = mk_('MixRGB'); base.inputs[1].default_value = lin('#0b1726'); base.inputs[2].default_value = lin('#3a3a42'); li.new(M('MULTIPLY', low, .75), base.inputs[0])
    nz = mk_('SeparateXYZ'); li.new(geo.outputs['Normal'], nz.inputs[0]); shade = M('ADD', .62, M('MULTIPLY', nz.outputs[0], .38)); seam = M('ADD', .72, M('MULTIPLY', .28, M('GREATER_THAN', fv, .14))); b2 = mk_('MixRGB'); b2.blend_type = 'MULTIPLY'; b2.inputs[0].default_value = 1; li.new(base.outputs[0], b2.inputs[1]); cc = mk_('CombineColor'); [li.new(M('MULTIPLY', M('MULTIPLY', shade, seam), M('ADD', .75, M('MULTIPLY', oi.outputs['Random'], .9))), cc.inputs[i]) for i in range(3)]; li.new(cc.outputs[0], b2.inputs[2])
    if DAY:      # walls and glass in the sun, which stands behind the left shoulder of whoever looks
        wall = mk_('ValToRGB'); wall.color_ramp.interpolation = 'CONSTANT'; e = wall.color_ramp.elements; e[0].color = lin('#c9c4ba'); e[1].position = .84; e[1].color = lin('#8fa3b4'); [setattr(e.new(t), 'color', lin(c)) for t, c in ((.2, '#a9a49b'), (.36, '#d8d5cd'), (.52, '#b9a58c'), (.68, '#c3ccd3'))]; li.new(oi.outputs['Random'], wall.inputs[0])
        pane = mk_('MixRGB'); pane.inputs[1].default_value = lin('#38506a'); pane.inputs[2].default_value = lin('#a9cbe4'); li.new(M('ADD', M('MULTIPLY', noise(iu, iv, 31.).outputs[0], .30), M('MULTIPLY', M('SUBTRACT', 1., M('POWER', 2.718, M('MULTIPLY', pz.outputs[2], -.006))), .62)), pane.inputs[0]); mx = mk_('MixRGB'); li.new(M('MULTIPLY', win, .94 if kind != 'home' else .85), mx.inputs[0]); li.new(wall.outputs[0], mx.inputs[1]); li.new(pane.outputs[0], mx.inputs[2])
        sun = M('MAXIMUM', 0., M('ADD', M('ADD', M('MULTIPLY', nz.outputs[0], -.62), M('MULTIPLY', nz.outputs[1], -.48)), M('MULTIPLY', nz.outputs[2], .62))); lit_ = mk_('MixRGB'); lit_.blend_type = 'MULTIPLY'; lit_.inputs[0].default_value = 1; li.new(mx.outputs[0], lit_.inputs[1]); br = mk_('MixRGB'); br.inputs[1].default_value = (.30, .37, .50, 1); br.inputs[2].default_value = (1.22, 1.14, 1.0, 1); li.new(sun, br.inputs[0]); li.new(br.outputs[0], lit_.inputs[2]); e1 = mk_('Emission'); li.new(lit_.outputs[0], e1.inputs[0]); e1.inputs[1].default_value = 1.; return haze(m, no, li, e1.outputs[0], M)
    e1, e2, add = mk_('Emission'), mk_('Emission'), mk_('AddShader'); li.new(b2.outputs[0], e1.inputs[0]); e1.inputs[1].default_value = .9; li.new(ramp.outputs[0], e2.inputs[0]); li.new(st, e2.inputs[1]); li.new(e1.outputs[0], add.inputs[0]); li.new(e2.outputs[0], add.inputs[1]); return haze(m, no, li, add.outputs[0], M)
def mk(no, t, k): n = no.new('ShaderNode' + t); [setattr(n, a, v) for a, v in k.items()]; return n
def haze(m, no, li, sh, M):      # the further away and the lower, the more of the air
    cd = mk(no, 'CameraData', {}); g = mk(no, 'NewGeometry', {}); z = mk(no, 'SeparateXYZ', {}); li.new(g.outputs['Position'], z.inputs[0]); f = M('MULTIPLY', M('SUBTRACT', 1., M('POWER', 2.718, M('DIVIDE', cd.outputs['View Distance'], -2300. if DAY else -2600.))), M('ADD', .42, M('MULTIPLY', .75, M('POWER', 2.718, M('MULTIPLY', z.outputs[2], -.0062)))))
    h = mk(no, 'Emission', {}); h.inputs[0].default_value = HAZE; h.inputs[1].default_value = 1.15; mix = mk(no, 'MixShader', {}); li.new(f, mix.inputs[0]); li.new(sh, mix.inputs[1]); li.new(h.outputs[0], mix.inputs[2]); o = mk(no, 'OutputMaterial', {}); li.new(mix.outputs[0], o.inputs[0]); return m
def glow(name, c, k):
    m = bpy.data.materials.new(name); m.use_nodes = True; no, li = m.node_tree.nodes, m.node_tree.links; no.clear(); e = mk(no, 'Emission', {}); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k
    def M(op, a, b=None, c=None):
        n = mk(no, 'Math', {}); n.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: li.new(v, n.inputs[i])
        return n.outputs[0]
    return haze(m, no, li, e.outputs[0], M)
MATS = {k: facade(k) for k in ('office', 'home', 'glass')}; GL = {k: glow(k, c, 1.) for k, c in (('cool', '#dfe6ec'), ('warm', '#d8cfbf'), ('red', '#c04a3a'), ('blue', '#a8c0d6'), ('dim', '#b9c4cf'))} if DAY else dict(cool=glow('cool', '#dbe8ff', 3.2), warm=glow('warm', '#ffd59a', 3.0), red=glow('red', '#ff4a36', 9.), blue=glow('blue', '#5f9cff', 2.4), dim=glow('dim', '#8fb2e0', .55))
def prism(rings, mat, name='b'):      # rings: [(z, [(x, y)...])] of the same number of corners; walls get UVs in metres
    n = len(rings[0][1]); V, F, U = [], [], []
    for z, P in rings: V += [(x, y, z) for x, y in P]
    for i in range(len(rings) - 1):
        s = 0.
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n; L = math.dist(rings[i][1][k], rings[i][1][(k + 1) % n]); F.append((a, b, b + n, a + n)); U += [(s, rings[i][0]), (s + L, rings[i][0]), (s + L, rings[i + 1][0]), (s, rings[i + 1][0])]; s += round(L / 3) * 3 + 60
    F.append(tuple(range((len(rings) - 1) * n, len(rings) * n))); U += [(-500., -500.)] * n; me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [c for p in U for c in p]); me.materials.append(mat); o = bpy.data.objects.new(name, me); col.objects.link(o); return o
def rect(cx, cy, w, d, a, r=0.):
    P = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]
    if r: P = [(sx * (w / 2 - r) + r * math.cos(t), sy * (d / 2 - r) + r * math.sin(t)) for sx, sy, t0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)) for t in [math.radians(t0 + q) for q in (0, 30, 60, 90)]]
    c, s = math.cos(a), math.sin(a); return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in P]
def ringlight(z, P, h, m, grow=1.004): cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P); Q = [(cx + (x - cx) * grow, cy + (y - cy) * grow) for x, y in P]; prism([(z, Q), (z + h, Q)], m, 'g')
def tower(az, dist, w, d, h, kind, style, crown=None):
    cx, cy = dist * math.sin(az), dist * math.cos(az); a = -az + rn.uniform(-.5, .5); m = MATS[kind]
    if style == 'plain': R = rect(cx, cy, w, d, a); prism([(0, R), (h, R)], m); top = R; prism([(h, rect(cx, cy, w * .6, d * .5, a)), (h + rn.uniform(3, 9), rect(cx, cy, w * .6, d * .5, a))], MATS['glass'])
    elif style == 'step':
        z = 0; k = 1.
        for i, q in enumerate((.55, .27, .18)): R = rect(cx, cy, w * k, d * k, a); prism([(z, R), (z + h * q, R)], m); z += h * q; k *= .78; (ringlight(z - 1.6, R, 1.4, GL['warm']) if crown == 'warm' else None)
        top = R
    elif style == 'round': R = rect(cx, cy, w, d, a, min(w, d) * .42); T = rect(cx, cy, w * .92, d * .92, a, min(w, d) * .38); prism([(0, R), (h * .86, R), (h, T)], m); top = T
    elif style == 'taper':
        rings = [(h * t, rect(cx, cy, w * (1 - .52 * t ** 1.7), d * (1 - .52 * t ** 1.7), a, w * .10)) for t in [i / 9 for i in range(10)]]; prism(rings, m); top = rings[-1][1]
    elif style == 'twist': rings = [(h * t, rect(cx, cy, w * (1 - .30 * t), d * (1 - .30 * t), a + 1.25 * t, w * .12)) for t in [i / 26 for i in range(27)]]; prism(rings, m); top = rings[-1][1]
    elif style == 'slant': R = rect(cx, cy, w, d, a); prism([(0, R), (h * .86, R)], m); V = [(x, y, h * .86) for x, y in R] + [(x, y, h * (1.0 if i in (0, 3) else .87)) for i, (x, y) in enumerate(R)]; me = bpy.data.meshes.new('s'); me.from_pydata(V, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]); me.uv_layers.new(name='UVMap'); me.materials.append(m); o = bpy.data.objects.new('s', me); col.objects.link(o); top = R
    if crown in ('cool', 'blue', 'warm') and style != 'slant': ringlight(h - 5, top, 4.4, GL[crown]); ringlight(h * .985 - 13, [(x, y) for x, y in top], .8, GL['dim'])
    if crown == 'edge':      # lines of light up two corners
        for i in (0, len(top) // 2):
            if style in ('taper', 'twist'):
                for (z0, A), (z1, B_) in zip(rings, rings[1:]): line((A[i][0], A[i][1], z0), (B_[i][0], B_[i][1], z1), .55, GL['cool'])
            else: line((top[i][0], top[i][1], h * .12), (top[i][0], top[i][1], h), .5, GL['cool'])
    if h > 150: line((cx, cy, h), (cx, cy, h + h * .10), .7, MATS['glass']); ball((cx, cy, h + h * .10), 1.5, GL['red'])
def line(a, b, r, m):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .01 else Vector((1, 0, 0)); w = d.cross(u); V = [tuple(p + (u * s + w * t) * r) for p in (a, b) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; me = bpy.data.meshes.new('l'); me.from_pydata(V, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.uv_layers.new(name='UVMap'); me.materials.append(m); o = bpy.data.objects.new('l', me); col.objects.link(o)
def ball(p, r, m): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=p); o = bpy.context.object; o.data.materials.append(m)
D = math.radians
# the ones that make the outline, by hand: a group right of the middle, a lower one left, the tallest off centre so that the board in the stadium does not hide it
for q in ((-13, 900, 46, 46, 226, 'glass', 'taper', 'edge'), (-18.5, 980, 44, 40, 205, 'office', 'round', 'cool'), (-9.2, 1050, 40, 44, 218, 'office', 'slant', None), (-23.5, 900, 50, 36, 158, 'home', 'step', 'warm'), (-29, 1000, 40, 40, 190, 'office', 'plain', 'blue'), (-35, 940, 52, 40, 142, 'glass', 'round', 'cool'), (-41, 1100, 44, 44, 205, 'office', 'twist', 'edge'), (-47, 1000, 50, 44, 150, 'home', 'plain', None),
          (12.5, 860, 48, 48, 248, 'office', 'twist', 'edge'), (17.8, 940, 46, 42, 238, 'glass', 'slant', None), (8.2, 1080, 42, 40, 196, 'office', 'step', 'warm'), (22.8, 980, 44, 48, 210, 'office', 'round', 'blue'), (27.6, 900, 50, 40, 172, 'home', 'plain', None), (33, 1040, 42, 42, 246, 'glass', 'taper', 'cool'), (39, 960, 50, 40, 150, 'office', 'step', 'warm'), (45, 1080, 44, 44, 188, 'office', 'round', 'cool'), (3.0, 1250, 44, 44, 176, 'office', 'plain', None), (-4.2, 1200, 40, 40, 190, 'glass', 'round', 'dim'), (52, 1000, 46, 46, 160, 'home', 'plain', None), (-54, 960, 46, 46, 180, 'office', 'taper', 'cool')): tower(D(q[0]), *q[1:])
for i in range(150):      # the rest of the town, nearer ones lower
    az = D(rn.uniform(-68, 68)); r = rn.random(); dist = 700 + 1500 * r; tower(az, dist, rn.uniform(24, 52), rn.uniform(22, 46), rn.uniform(38, 92) * (.7 + r * 1.35) * (1.15 if abs(math.degrees(az)) < 45 else .8), rn.choice(['office', 'home', 'home', 'glass']), rn.choice(['plain', 'plain', 'plain', 'step', 'round']), rn.choice([None, None, None, None, 'cool', 'warm', 'dim']) if r > .2 else None)
for i in range(60): az = D(rn.uniform(-68, 68)); dist = rn.uniform(2400, 3600); tower(az, dist, rn.uniform(40, 80), 50, rn.uniform(120, 330), rn.choice(['office', 'home']), 'plain', None)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; no, li = w.node_tree.nodes, w.node_tree.links; tc = no.new('ShaderNodeTexCoord'); s = no.new('ShaderNodeSeparateXYZ'); r = no.new('ShaderNodeValToRGB'); li.new(tc.outputs['Generated'], s.inputs[0]); li.new(s.outputs[2], r.inputs[0]); e = r.color_ramp.elements
e[0].position = 0.; e[0].color = lin('#33507a'); e[1].position = .46; e[1].color = lin('#050d1c'); q = e.new(.07); q.color = lin('#213a5c'); q = e.new(.20); q.color = lin('#0f2039'); li.new(r.outputs[0], no['Background'].inputs[0])
cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); col.objects.link(o); o.location = (0, 0, 4); o.rotation_euler = (math.pi / 2, 0, 0); sc.camera = o; cd.type = 'PANO'; cd.clip_end = 9000; q = cd if hasattr(cd, 'panorama_type') else cd.cycles; q.panorama_type = 'EQUIRECTANGULAR'; q.latitude_min, q.latitude_max, q.longitude_min, q.longitude_max = LO, HI, -SPAN / 2, SPAN / 2
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = SPP; c.max_bounces = 0; c.use_denoising = False; c.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True; tmp = out + '.exr'; sc.render.filepath = tmp; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)
# finishing: the lights bloom into the damp air over the water, the air over the town glows; the picture lies over the sky (what is not a house is only its glow)
import numpy as np, os
from scipy.ndimage import gaussian_filter as gf
from PIL import Image
im = bpy.data.images.load(tmp); im.colorspace_settings.name = 'Non-Color'; w_, h_ = im.size; a = np.empty(w_ * h_ * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(h_, w_, 4)[::-1]; os.environ.get('KEEP') or os.remove(tmp); al, c = a[..., 3:], a[..., :3]; k = W / 4096
if DAY: c = np.maximum(c, 0) * al; g = np.where(c > .0031308, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055, c * 12.92); al = gf(al[..., 0], .4 * k)
else:
    hot = np.maximum(c - .35, 0); bl = sum(np.dstack([gf(hot[..., i], s * k, mode='nearest') for i in range(3)]) * q for s, q in ((2.2, .30), (9, .34), (34, .42), (110, .9)))
    y = np.linspace(HI, LO, h_)[:, None, None]; up = np.maximum(y, 0) / math.radians(1); air = np.array(lin('#f0a868')[:3]) * .032 * np.exp(-up / 1.7) + np.array(lin('#6f9ad8')[:3]) * .050 * np.exp(-up / 6.5); skyglow = gf(al[..., 0], 60 * k, mode='nearest')[..., None] * .5 + .5
    body = np.minimum(c, .06); c = (c - body) + body * np.array([.62, .82, 1.12]) + bl * (1 - .35 * al) + air * skyglow * (1 - .72 * al); c = c * 1.05 / (1 + np.maximum(c.max(-1, keepdims=True) - .55, 0) * .55); g = np.where(c > .0031308, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055, c * 12.92); al = gf(al[..., 0], .5 * k)
ow = int(sys.argv[4]) if len(sys.argv) > 4 else W; o = Image.merge('RGBA', [Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype('uint8')).resize((ow, round(h_ * ow / w_)), Image.LANCZOS) for q in (g[..., 0], g[..., 1], g[..., 2], al)]);      # (one by one: together they would lose the glow where nothing stands)
o.save(out, **(dict(quality=80, method=6, exact=True) if out.endswith('.webp') else {})); print(o.size, os.path.getsize(out))
