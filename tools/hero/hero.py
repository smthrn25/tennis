# Build a stylised tennis player from Quaternius' "Universal Base Characters" (CC0) and export it as one GLB.
# usage: python3.13 hero.py m|f <pack dir> <tex dir> out.glb      (python = a Python with `bpy`)
# The body, face, eyes, brows and hair caps come from the pack; the proportions, clothes, shoes, extra hair styles
# and facial expressions are made here. Everything is skinned to the pack's UE-style skeleton, renamed to what the
# game expects (Root, pelvis, spine_01.., head).
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix, kdtree, noise
from mathutils.bvhtree import BVHTree
fig, pack, tex, out = sys.argv[1:5]
M = fig == 'm'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; coll = scene.collection
def imp(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]
new = imp(os.path.join(pack, 'Base Characters', f"Superhero_{'Male' if M else 'Female'}_FullBody.gltf"))
arm = next(o for o in new if o.type == 'ARMATURE')
body = next(o for o in new if o.type == 'MESH' and 'uper' in o.name)
eyes = next(o for o in new if o.name.startswith('Eyes')); brows = next(o for o in new if o.name.startswith('Eyebrows'))
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
def only_uv(o):
    me = o.data
    while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
    me.uv_layers[0].name = 'UVMap'
    for a in list(me.color_attributes): me.color_attributes.remove(a)
def weld(o, d=1e-5):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d); bm.to_mesh(o.data); bm.free()
for o in (body, eyes, brows): only_uv(o); weld(o)
A = arm.data
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for b in list(A.edit_bones):
    if '_leaf' in b.name: A.edit_bones.remove(b)
A.edit_bones['root'].name = 'Root'; A.edit_bones['Head'].name = 'head'
bpy.ops.object.mode_set(mode='OBJECT')
for o in (body, eyes, brows):
    for a, b in (('root', 'Root'), ('Head', 'head')):
        if a in o.vertex_groups: o.vertex_groups[a].name = b
    par = {g.index: g.name.replace('04_leaf', '03').replace('_leaf', '') for g in o.vertex_groups if '_leaf' in g.name}     # tip bones: their weight goes to the bone before
    for v in o.data.vertices:
        for g in [(g.group, g.weight) for g in v.groups if g.group in par and g.weight > 0]: o.vertex_groups[par[g[0]]].add([v.index], g[1], 'ADD')
    for g in list(o.vertex_groups):
        if '_leaf' in g.name: o.vertex_groups.remove(g)
def bone(n): return A.bones[n].head_local.copy()

# ---------------------------------------------------------------- proportions
# leaner than the superhero (a tennis player's build); the head about 7.5 times into the height, as in a grown-up
HEAD_K = 1.045 if M else 1.045; HAND_K = 1.01 if M else 1.03; FOOT_K = 1.06
ARM_LU, ARM_LF = (1.17, 1.07) if M else (1.16, 1.02)      # the pack's arms are short (upper arm 18% under a real one of that height): upper arm, forearm
TOR_K = 0.92 if M else 0.93; ARM_R = 0.88 if M else 0.92; LEG_R = 0.92 if M else 0.92
B0 = {b.name: b.head_local.copy() for b in A.bones}
shx = B0['upperarm_l'].x * (1 - TOR_K)
def deform(name, p):
    """where a point that belongs to bone `name` goes"""
    q = p.copy(); s = 1 if p.x >= 0 else -1; side = name[-2:] in ('_l', '_r')
    if name.startswith(('spine', 'pelvis', 'clavicle')) or name == 'Root': q.x *= TOR_K if not name.startswith('pelvis') else (TOR_K + 1) / 2
    elif name == 'neck_01': nk = 0.92 if M else 0.86; q.x *= nk; q.y = B0['neck_01'].y + (p.y - B0['neck_01'].y) * nk
    elif name == 'head': q = B0['head'] + (p - B0['head']) * HEAD_K
    elif name.startswith(('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')):
        ax = B0['upperarm_l']; w = B0['hand_l']; L1 = B0['lowerarm_l'].x - ax.x; L2 = w.x - B0['lowerarm_l'].x
        if name.startswith(('upperarm', 'lowerarm')):
            q.y = ax.y + (p.y - ax.y) * ARM_R; q.z = ax.z + (p.z - ax.z) * ARM_R; d = abs(p.x) - ax.x
            if d > 0: q.x = s * (ax.x + min(d, L1) * ARM_LU + max(0.0, min(d - L1, L2)) * ARM_LF + max(0.0, d - L1 - L2))
        else:
            h = Vector((w.x * s, w.y, w.z)); q = h + (p - h) * HAND_K; q.x += s * (L1 * (ARM_LU - 1) + L2 * (ARM_LF - 1))
        q.x -= s * shx
    elif name.startswith(('thigh', 'calf')):
        t = B0['thigh_l']; q.x = s * t.x + (p.x - s * t.x) * LEG_R; q.y = t.y + (p.y - t.y) * LEG_R
    elif name.startswith(('foot', 'ball')):
        f = B0['foot_l']; q = Vector((s * f.x + (p.x - s * f.x) * FOOT_K, f.y + (p.y - f.y) * FOOT_K, p.z))
    return q
def warp(o):
    names = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        acc = Vector(); tw = 0
        for g in v.groups:
            if g.weight > 0: acc += deform(names[g.group], v.co) * g.weight; tw += g.weight
        if tw > 0: v.co = acc / tw
for o in (body, eyes, brows): warp(o)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for b in A.edit_bones: b.use_connect = False
moved = {b.name: (deform(b.name, b.head.copy()), deform(b.name, b.tail.copy())) for b in A.edit_bones}
for b in A.edit_bones: b.head, b.tail = moved[b.name]
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- materials
def mat(name, col=(0.8, 0.8, 0.8), img=None, nimg=None, rough=0.8, double=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF'] if 'Principled BSDF' in nt.nodes else next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if nimg:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(nimg); t.image.colorspace_settings.name = 'Non-Color'
        n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], n.inputs['Color']); nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
    m.use_backface_culling = not double
    return m
def setmat(o, *ms):
    o.data.materials.clear()
    for m in ms: o.data.materials.append(m)
T = lambda f: os.path.join(tex, f)
setmat(body, mat('skin', img=T(f'skin_{fig}.jpg'), nimg=T(f'skin_{fig}_n.jpg'), rough=0.6))
setmat(eyes, mat('eyes', img=T('eye.png'), rough=0.2)); setmat(brows, mat('brows', rough=0.8))
body.name = 'skin'; eyes.name = 'eyes'; brows.name = 'brows'

# ---------------------------------------------------------------- mesh helpers
def dup(o, name):
    n = o.copy(); n.data = o.data.copy(); n.name = name; n.data.name = name; coll.objects.link(n); n.data.shape_keys and n.shape_key_clear(); return n
def cut(o, f):
    """keep the part of the mesh where f(co) < 0, with a clean edge exactly on f = 0"""
    bm = bmesh.new(); bm.from_mesh(o.data); val = {v: f(v.co) for v in bm.verts}; newv = []
    for e in list(bm.edges):
        a, b = e.verts; fa, fb = val[a], val[b]
        if (fa < 0) != (fb < 0) and abs(fa) > 1e-7 and abs(fb) > 1e-7:
            ne, nv = bmesh.utils.edge_split(e, a, fa / (fa - fb)); val[nv] = 0.0; newv.append(nv)
    nset = set(v for v, x in val.items() if abs(x) < 1e-7)
    for fc in list(bm.faces):
        vs = [v for v in fc.verts if v in nset]
        if len(vs) == 2 and not any(e.other_vert(vs[0]) == vs[1] for e in vs[0].link_edges):
            try: bmesh.utils.face_split(fc, vs[0], vs[1])
            except Exception: pass
    kill = [fc for fc in bm.faces if sum(val[v] for v in fc.verts) > 0]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4])
    bm.to_mesh(o.data); bm.free(); return o
def boundary(o):
    bm = bmesh.new(); bm.from_mesh(o.data); s = set(v.index for v in bm.verts if v.is_boundary); bm.free(); return s
def smooth(o, it, k=0.5, keep=None, w=None):
    me = o.data; n = len(me.vertices); adj = [[] for _ in range(n)]
    for e in me.edges: a, b = e.vertices; adj[a].append(b); adj[b].append(a)
    bd = boundary(o); co = [v.co.copy() for v in me.vertices]
    nb = [[j for j in adj[i] if (j in bd)] if i in bd else adj[i] for i in range(n)]
    for _ in range(it):
        c2 = []
        for i in range(n):
            if keep and keep(co[i]) or not nb[i]: c2.append(co[i]); continue
            m = Vector()
            for j in nb[i]: m += co[j]
            kk = k * (w(co[i]) if w else 1); c2.append(co[i].lerp(m / len(nb[i]), kk))
        co = c2
    for v, c in zip(me.vertices, co): v.co = c
    me.update()
def subdiv(o, n=1):
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; m.render_levels = n; m.boundary_smooth = 'PRESERVE_CORNERS'; m.uv_smooth = 'PRESERVE_BOUNDARIES'; apply(o, m)
def apply(o, m):
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier=m.name); o.select_set(False)
def bvh(o): return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
def outside(o, tree, d, it=1):
    """push every vertex to at least d outside the surface in `tree`"""
    for _ in range(it):
        for v in o.data.vertices:
            p, n, i, dist = tree.find_nearest(v.co)
            if p is None: continue
            s = (v.co - p).dot(n); dd = d(v.co) if callable(d) else d
            if s < dd: v.co = v.co + n * (dd - s)
    o.data.update()
def thicken(o, t):
    """a hem: fold the open edges inward so the cloth has visible thickness"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
    be = [e for e in bm.edges if e.is_boundary]
    r = bmesh.ops.extrude_edge_only(bm, edges=be); vs = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
    for v in vs: v.co -= v.normal * t if v.normal.length > 0 else Vector()
    nrm = {}
    for e in [g for g in r['geom'] if isinstance(g, bmesh.types.BMEdge)]:
        pass
    bm.to_mesh(o.data); bm.free()
def shade(o, ang=60):
    for p in o.data.polygons: p.use_smooth = True
def copyweights(o, src, maxd=None):
    """skin weights from the nearest points of src (interpolated over the triangle)"""
    me = src.data; me.calc_loop_triangles(); tris = [tuple(t.vertices) for t in me.loop_triangles]; cs = [v.co.copy() for v in me.vertices]
    tr = BVHTree.FromPolygons(cs, tris); names = {g.index: g.name for g in src.vertex_groups}
    W = [{names[g.group]: g.weight for g in v.groups if g.weight > 1e-4} for v in me.vertices]
    o.vertex_groups.clear()
    for v in o.data.vertices:
        p, n, i, d = tr.find_nearest(v.co); a, b, c = tris[i]
        from mathutils.geometry import barycentric_transform
        bc = barycentric_transform(p, cs[a], cs[b], cs[c], Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)))
        w = {}
        for k, vi in zip(bc, (a, b, c)):
            for nme, x in W[vi].items(): w[nme] = w.get(nme, 0) + max(0, k) * x
        setw(o, v.index, w)
def setw(o, i, w):
    top = sorted(w.items(), key=lambda t: -t[1])[:4]; s = sum(x for _, x in top) or 1
    for n, x in top:
        g = o.vertex_groups.get(n) or o.vertex_groups.new(name=n); g.add([i], x / s, 'REPLACE')
def rigid(o, bonename):
    o.vertex_groups.clear(); o.vertex_groups.new(name=bonename).add(range(len(o.data.vertices)), 1.0, 'REPLACE')
def bind(o):
    o.parent = arm
    for m in list(o.modifiers): o.modifiers.remove(m)
    m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm
def meshobj(name, vs, fs, uvs=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in vs], [], fs); o = bpy.data.objects.new(name, me); coll.objects.link(o)
    uv = me.uv_layers.new(name='UVMap')
    if uvs:
        for l in me.loops: uv.data[l.index].uv = uvs[l.vertex_index]
    me.update(); return o
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name; objs[0].data.name = name; objs[0].select_set(False); return objs[0]
def fixn(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
def ao(o, others, n=24, dist=0.22, lo=0.45, pw=1.0):
    """bake soft shading into vertex colours (gives cloth and hair a painted depth)"""
    tr = [bvh(x) for x in others]; me = o.data; me.calc_loop_triangles() 
    ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); dirs = []
    for i in range(n):
        z = 1 - (i + 0.5) / n; r = math.sqrt(1 - z * z); a = i * 2.399963; dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    nor = [v.normal.copy() for v in me.vertices]; col = []
    for v, nn in zip(me.vertices, nor):
        q = Vector((0, 0, 1)).rotation_difference(nn); hit = 0; tot = 0; p = v.co + nn * 0.004
        for d in dirs:
            w = d.z + 0.15; tot += w; dd = q @ d
            for t in tr:
                r = t.ray_cast(p, dd, dist)
                if r[0] is not None: hit += w * (1 - r[3] / dist) ** 0.5; break
        col.append(lo + (1 - lo) * (1 - hit / tot) ** pw)
    adj = [[] for _ in col]
    for e in me.edges: a, b = e.vertices; adj[a].append(b); adj[b].append(a)
    for _ in range(3): col = [(c + sum(col[j] for j in adj[i]) / max(1, len(adj[i]))) / 2 for i, c in enumerate(col)]
    for i, c in enumerate(col): ca.data[i].color = (c, c, c, 1)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shape.py')).read())
LAB = os.environ.get('HERO_LAB')      # HERO_LAB=1: head and hair only, to try out faces quickly
if LAB:
    parts = []; bandM = mat('band', rough=0.95)
    def undercut():
        ca = body.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
        for i in range(len(body.data.vertices)): ca.data[i].color = (0, 1, 1, 1)
else:
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'drape.py')).read())
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'clothes.py')).read())
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hairs.py')).read())
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'face.py')).read())
if len(sys.argv) > 5:                # extras: crowd, umpire, ball kids... (see extras.py)
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extras.py')).read()); sys.exit(0)
for o in coll.all_objects:
    if o.type == 'MESH': print('PART', o.name, len(o.data.vertices), 'v', sum(len(p.vertices) - 2 for p in o.data.polygons), 't', [m.name for m in o.data.materials])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_skins=True, export_morph=True, export_morph_normal=True, export_tangents=False,
    export_animations=False, export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_influences=False, export_def_bones=False)
