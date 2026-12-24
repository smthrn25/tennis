# Building with plaster in Blender: the pieces the house of the menus (villa.py) and the courts (arena.py) are made of. Own work.
import bpy, bmesh, sys, os, math, json
import numpy as np
from mathutils import Vector, Matrix
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); MODE = sys.argv[1] if len(sys.argv) > 1 else 'look'
FONT = os.environ.get('FONT', ''); SUN = Vector((-.42, .52, .745)).normalized()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c)
B = lambda x, y, z: (x, -z, y)                      # seen -> Blender
PIG = dict(wall='#efe3cf', career='#2447b8', quick='#d2502e', online='#d4467a', drill='#e0a020', tour='#12614a', look='#7fb4d6', gear='#5b2352', set='#8f86c9', floor='#c9694a', white='#fbf3e4', gold='#f0b429', ink='#1c1230')
parts = []            # everything that stands still: (object, pigment, density of its light map)
def done(o, pig, dens=1., smooth=False):
    me = o.data; c = lin(PIG.get(pig, pig)) + (1,); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.tile(np.array(c, 'f'), len(me.loops)))
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o['dens'] = dens; parts.append(o); return o
def mesh(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata([B(*v) for v in V], [], F); me.validate(); o = bpy.data.objects.new(name, me); col.objects.link(o); return o
def fix(o, bevel=0., seg=1):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > .6], offset=bevel, segments=seg, affect='EDGES', profile=.6)
    bm.to_mesh(o.data); bm.free(); return o
def box(x0, x1, y0, y1, z0, z1, pig, bevel=.012, dens=1.):
    V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return done(fix(mesh('box', V, F), bevel), pig, dens)
def lathe(prof, at, pig, n=48, dens=1., smooth=True):      # prof: [(radius, height)]
    V = [(at[0] + r * math.cos(k / n * 2 * math.pi), at[1] + y, at[2] + r * math.sin(k / n * 2 * math.pi)) for r, y in prof for k in range(n)]; m = len(prof)
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(m - 1) for k in range(n)] + [tuple(range(n))] + [tuple(range((m - 1) * n, m * n))]
    return done(fix(mesh('lathe', V, F)), pig, dens, smooth)
def outline(pts, holes, z0, z1, pig, bevel=.014, dens=1.):      # a flat shape with holes, z0..z1 thick, seen from the front
    cu = bpy.data.curves.new('w', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = (z1 - z0) / 2 - bevel; cu.bevel_depth = bevel; cu.bevel_resolution = 0; cu.offset = -bevel
    for P in [pts] + holes: s = cu.splines.new('POLY'); s.points.add(len(P) - 1); [setattr(s.points[i], 'co', (p[0], p[1], 0, 1)) for i, p in enumerate(P)]; s.use_cyclic_u = True
    o = bpy.data.objects.new('w', cu); col.objects.link(o); me = bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o)
    n = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', n); n = n.reshape(-1, 3); q = np.c_[n[:, 0], -(n[:, 2] + (z0 + z1) / 2), n[:, 1]]; me.vertices.foreach_set('co', q.astype('f').ravel()); me.materials.clear()
    o = bpy.data.objects.new('w', me); col.objects.link(o); return done(fix(o), pig, dens)
def arch(x0, x1, top, y0=0., n=25): r = (x1 - x0) / 2; cx = (x0 + x1) / 2; return [(x0, y0), (x1, y0)] + [(cx + r * math.cos(a), top - r + r * math.sin(a)) for a in np.linspace(0, math.pi, n)]
rect = lambda x0, x1, y0, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def text(s, size, z0, z1, pig, place, dens=1.):      # raised letters; place(i) -> the middle of letter i
    for i, ch in enumerate(s):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = ch; cu.font = bpy.data.fonts.load(FONT) if FONT else bpy.data.fonts['Bfont']; cu.size = size; cu.extrude = (z1 - z0) / 2; cu.bevel_depth = .004; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2; cu.bevel_resolution = 0
        o = bpy.data.objects.new('t', cu); col.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear()
        n = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', n); n = n.reshape(-1, 3); n[:, 0] -= (n[:, 0].min() + n[:, 0].max()) / 2; n[:, 1] -= (n[:, 1].min() + n[:, 1].max()) / 2; x, y = place(i)
        me.vertices.foreach_set('co', np.c_[n[:, 0] + x, -(n[:, 2] + (z0 + z1) / 2), n[:, 1] + y].astype('f').ravel()); o = bpy.data.objects.new('t', me); col.objects.link(o); done(fix(o), pig, dens)

def tube(P, r, pig, dens=2., m=7, closed=False, flat=1.):      # a bent rod through the points P
    P = [Vector(p) for p in P]; n = len(P); V = []; F = []
    for i in range(n):
        d = (P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]); d.normalize(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .01 else Vector((1, 0, 0)); w = d.cross(u); rr = r(i / (n - 1)) if callable(r) else r
        for j in range(m): q = j / m * 2 * math.pi; V.append(tuple(P[i] + u * rr * math.cos(q) + w * rr * flat * math.sin(q)))
    for i in range(n if closed else n - 1):
        for j in range(m): F.append((i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j))
    if not closed: F += [tuple(range(m)), tuple(range((n - 1) * m, n * m))]
    return done(fix(mesh('tube', V, F)), pig, dens, True)
def frond(o, az, le, lift, droop, n=17, br=.017, rib=True):      # one leaf of a palm: a rib with leaflets
    P = []; ca, sa = math.cos(az), math.sin(az)
    for i in range(n + 1): t = i / n; P.append(Vector((o[0] + ca * le * t * (1 - .12 * t), o[1] + lift * t - droop * t * t, o[2] + sa * le * t * (1 - .12 * t))))
    V, F = [], []
    for i in range(1, n + 1):
        t = i / n; d = (P[i] - P[i - 1]).normalized(); side = d.cross(Vector((0, 1, 0))).normalized(); L_ = le * .30 * math.sin(math.pi * min(1, t * .88 + .12)) ** .7; w = le * br
        for s_ in (-1, 1): q = (side * s_ * .86 + d * .55 + Vector((0, -.34, 0))).normalized(); b = len(V); V += [tuple(P[i] - d * w), tuple(P[i] + d * w), tuple(P[i] + q * L_ * .55 + d * w * .9), tuple(P[i] + q * L_)]; F.append((b, b + 1, b + 2, b + 3))
    done(mesh('frond', V, F), '#4c8a4a', 1., False)
    if rib: tube([tuple(p) for p in P], lambda t: .022 * (1 - .8 * t), '#7d8f4a', 1., 4)
def world(k=1.):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; no, li = w.node_tree.nodes, w.node_tree.links; tc = no.new('ShaderNodeTexCoord'); s = no.new('ShaderNodeSeparateXYZ'); r = no.new('ShaderNodeValToRGB'); li.new(tc.outputs['Generated'], s.inputs[0]); li.new(s.outputs[2], r.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0.; e[0].color = lin('#ffe2c4') + (1,); e[1].position = .75; e[1].color = lin('#3f86d8') + (1,); q = e.new(.18); q.color = lin('#a9d2ef') + (1,); li.new(r.outputs[0], no['Background'].inputs[0]); no['Background'].inputs[1].default_value = k
def sunlamp(k): l = bpy.data.lights.new('sun', 'SUN'); l.energy = k; l.angle = math.radians(.6); l.color = (1., .93, .80); o = bpy.data.objects.new('sun', l); col.objects.link(o); o.rotation_euler = Vector(B(*SUN)).to_track_quat('Z', 'Y').to_euler(); return o
def plaster(name, bump=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; no, li = m.node_tree.nodes, m.node_tree.links; p = no['Principled BSDF']; a = no.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; li.new(a.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .9; p.inputs['Specular IOR Level'].default_value = .1
    if bump: tc = no.new('ShaderNodeTexCoord'); n = no.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5.; n.inputs['Detail'].default_value = 9.; n.inputs['Roughness'].default_value = .62; b = no.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .03; li.new(tc.outputs['Object'], n.inputs[0]); li.new(n.outputs[0], b.inputs['Height']); li.new(b.outputs[0], p.inputs['Normal'])
    return m
