# Turn the MPFB character (.blend from build.py) into a game-ready GLB:
# shorts cut from the trousers, shirt/shorts split into their own materials, helper geometry and skin hidden
# under the clothes removed, body shape baked, facial expressions as morph targets, three hair styles,
# tintable textures (prepared by textures.py), export.
# usage: python process.py m|f in.blend texdir out.glb   (python = a Python with the `bpy` module and MPFB2 installed)
import sys, bpy, bmesh, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
fig, src, tex, out = sys.argv[1:5]
male = fig == 'm'
import addon_utils
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
import bl_ext.user_default.mpfb as _mpfb
from bl_ext.user_default.mpfb.services.targetservice import TargetService
bpy.ops.wm.open_mainfile(filepath=src)
O = {o.name: o for o in bpy.data.objects}
rig = [o for o in O.values() if o.type == 'ARMATURE'][0]
body = O['Human']
suit = [o for o in O.values() if 'suit' in o.name][0]
hairs = sorted([o for o in O.values() if o.type == 'MESH' and o.name.startswith('hair_')], key=lambda o: o.name != 'hair_short')
# bake the body shape (targets) so the macro shape is the rest shape
bpy.context.view_layer.objects.active = body
TargetService.bake_targets(body)
bpy.context.view_layer.update()
H = max((body.matrix_world @ v.co).z for v in body.data.vertices)
knee = 0.285 * H; hip = 0.53 * H        # standard stature ratios (knee joint, hip joint)
cut = knee + 0.16                       # tennis shorts end well above the knee
print('H', H, 'knee', knee, 'hip', hip, 'cut', cut)

# --- facial expressions (MakeHuman expression units, CC0): deltas per original vertex, turned into shape keys
# after the helper/hidden geometry is gone; each vertex keeps its original index in an attribute
oid = body.data.attributes.new('oid', 'INT', 'POINT')
for i in range(len(body.data.vertices)): oid.data[i].value = i
UNITS = os.path.join(os.path.dirname(_mpfb.__file__), 'data', 'targets', 'expression', 'units', 'caucasian')
EXPR = {
    'blink': {'eye-left-closure': 1.0, 'eye-right-closure': 1.0},
    'effort': {'mouth-compression': 0.7, 'eyebrows-left-down': 0.6, 'eyebrows-right-down': 0.6, 'eye-left-slit': 0.45, 'eye-right-slit': 0.45, 'nose-compression': 0.3},
    'smile': {'mouth-corner-puller': 1.0, 'eye-left-slit': 0.25, 'eye-right-slit': 0.25},
    'shout': {'mouth-open': 0.85, 'mouth-upward-retraction': 0.4, 'eyebrows-left-down': 0.7, 'eyebrows-right-down': 0.7, 'neck-platysma': 0.5},
    'frown': {'mouth-depression': 0.8, 'eyebrows-left-inner-up': 0.8, 'eyebrows-right-inner-up': 0.8},
}
base = [v.co.copy() for v in body.data.vertices]
deltas = {}
for ex, units in EXPR.items():
    acc = {}
    for u, w in units.items():
        k = TargetService.load_target(body, os.path.join(UNITS, u + '.target.gz'), weight=0.0, name='x_' + u)
        for i, d in enumerate(k.data):
            dv = (d.co - base[i]) * w
            if dv.length_squared > 1e-12: acc[i] = acc.get(i, Vector()) + dv
        body.shape_key_remove(k)
    deltas[ex] = acc
    print('expression', ex, len(acc), 'vertices')
if body.data.shape_keys:
    for k in list(body.data.shape_keys.key_blocks): body.shape_key_remove(k)

# --- the suit: cut the trouser legs into shorts and split the shirt from the shorts by connected pieces
suit.data.materials.clear(); suit.data.materials.append(bpy.data.materials.new('a')); suit.data.materials.append(bpy.data.materials.new('b'))
bm = bmesh.new(); bm.from_mesh(suit.data)
MW = suit.matrix_world
if male:
    # a clean straight hem: split the trouser legs at the cut height, then drop everything below it
    loc = MW.inverted() @ Vector((0, 0, cut))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=loc, plane_no=(0, 0, 1))
    kill = [f for f in bm.faces if (MW @ f.calc_center_median()).z < cut]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
bm.faces.ensure_lookup_table()
seen = set(); islands = []
for f in bm.faces:
    if f.index in seen: continue
    stack = [f]; isl = []; seen.add(f.index)
    while stack:
        g = stack.pop(); isl.append(g)
        for e in g.edges:
            for h in e.link_faces:
                if h.index not in seen: seen.add(h.index); stack.append(h)
    islands.append(isl)
for isl in islands:
    zc = sum((MW @ f.calc_center_median()).z for f in isl) / len(isl)
    lower = zc < hip + 0.02   # pieces centred low are the shorts
    for f in isl: f.material_index = 1 if lower else 0
    print('island', len(isl), round(zc, 3), 'shorts' if lower else 'shirt')
bm.to_mesh(suit.data); bm.free()

# --- body: let the legs show below the shorts (the suit's delete group covered the whole trouser leg)
if male:
    vg = body.vertex_groups.get('Delete.male_casualsuit06')
    rm = [v.index for v in body.data.vertices if (body.matrix_world @ v.co).z < cut + 0.03]
    if vg: vg.remove(rm)
# apply the mask modifiers (helpers, hidden body under clothes)
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type != 'ARMATURE':
            try: bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception as e: print('apply fail', o.name, m.name, e)
    if o.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for g in list(o.vertex_groups):
        if g.name not in rig.data.bones: o.vertex_groups.remove(g)

# --- skin hidden under the shirt and shorts: a vertex whose outward normal runs into the cloth within 5 cm is
# covered; faces made only of covered vertices go (no skin poking through the sleeves when the arm is raised)
dg = bpy.context.evaluated_depsgraph_get()
cloth = BVHTree.FromObject(suit, dg)
bm = bmesh.new(); bm.from_mesh(body.data); bm.normal_update()
cov = set()
for v in bm.verts:
    hit = cloth.ray_cast(v.co + v.normal * 0.001, v.normal, 0.05)
    if hit[0] is not None: cov.add(v.index)
kill = [f for f in bm.faces if all(v.index in cov for v in f.verts)]
bmesh.ops.delete(bm, geom=kill, context='FACES')
loose = [v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm, geom=loose, context='VERTS')
bm.to_mesh(body.data); bm.free(); body.data.update()
print('covered skin faces removed', len(kill))

# --- hair: every hair vertex inside the scalp or closer than 5 mm to it is pushed out along the scalp normal
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
bb = BVHTree.FromObject(body, dg)
for o in hairs:
    HW = o.matrix_world; HI = HW.inverted(); moved = 0
    for v in o.data.vertices:
        p = HW @ v.co
        loc, nor, idx, dist = bb.find_nearest(p)
        if loc is None or dist > 0.05: continue
        side = (p - loc).dot(nor)
        if side < 0.005:
            v.co = HI @ (loc + nor * 0.005 + (p - loc - nor * side)); moved += 1
    print('hair moved', o.name, moved, len(o.data.vertices))

# --- materials: simple principled materials on the prepared textures
def mat(name, base_img, normal=None, alpha=False, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(tex, base_img))
    nt.links.new(im.outputs['Color'], p.inputs['Base Color'])
    if alpha:
        nt.links.new(im.outputs['Alpha'], p.inputs['Alpha'])
        m.surface_render_method = 'DITHERED'
    if normal:
        nm = nt.nodes.new('ShaderNodeTexImage'); nm.image = bpy.data.images.load(os.path.join(tex, normal)); nm.image.colorspace_settings.name = 'Non-Color'
        nn = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(nm.outputs['Color'], nn.inputs['Color']); nt.links.new(nn.outputs['Normal'], p.inputs['Normal'])
    return m
def setmats(o, mats):
    # replace slot by slot: clearing the list would reset every face to material 0
    for i, m in enumerate(mats):
        if i < len(o.data.materials): o.data.materials[i] = m
        else: o.data.materials.append(m)
# scalp: a per-vertex weight (colour attribute) for the skin under the short hair; the game tints it with the
# hair colour (a "hair cap", so sparse hair cards never show bare skin)
dg = bpy.context.evaluated_depsgraph_get()
hbs = [BVHTree.FromObject(h, dg) for h in hairs]     # every hair style: the scalp under any of them is tinted
ear = H - 0.15
BW = body.matrix_world
setmats(body, [mat('skin', 'skin.jpg', 'skin_n.jpg', rough=0.55)])
ca = body.data.color_attributes.new('scalp', 'FLOAT_COLOR', 'POINT')
ns = 0
for v in body.data.vertices:
    c = BW @ v.co; w = 0.0
    if c.z > ear:
        hits = [h.find_nearest(c) for h in hbs]; hits = [x for x in hits if x[0] is not None]
        hit = min(hits, key=lambda x: x[3]) if hits else (None,)
        if hit[0] is not None:
            n = (BW.to_3x3() @ v.normal).normalized()
            face = max(0.0, min(1.0, (n.z + 0.15) / 0.5)) if n.y < 0.15 else 1.0     # forehead (facing -y) is excluded
            near = max(0.0, min(1.0, (0.03 - hit[3]) / 0.02))
            w = near * face * max(0.0, min(1.0, (c.z - ear) / 0.03))
    if w > 0.01: ns += 1
    ca.data[v.index].color = (w, w, w, 1.0)
body.data.color_attributes.active_color = ca
print('scalp vertices', ns)
setmats(suit, [mat('shirt', 'shirt.jpg', 'suit_n.jpg', rough=0.85), mat('shorts', 'shorts.jpg', rough=0.85)])
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o in (body, suit): continue
    n = o.name.split('.')[-1]
    if o.name.startswith('hair_'): setmats(o, [mat(o.name, o.name + '.png', alpha=True, rough=0.55)]); continue
    if 'eyebrow' in n: setmats(o, [mat('brows', 'brows.png', alpha=True, rough=0.9)])
    elif 'eyelash' in n: setmats(o, [mat('lashes', 'lashes.png', alpha=True, rough=0.9)])
    elif 'low-poly' in n or 'high-poly' in n: setmats(o, [mat('eyes', 'eyes.jpg', rough=0.15)])
    elif 'shoes' in n: setmats(o, [mat('shoes', 'shoes.jpg', rough=0.6)])
    elif 'teeth' in n: setmats(o, [mat('teeth', 'teeth.jpg', rough=0.35)])
    elif 'tongue' in n: setmats(o, [mat('tongue', 'tongue.jpg', rough=0.5)])
    o.name = {'eyebrow001': 'brows', 'eyelashes01': 'lashes', 'low-poly': 'eyes', 'high-poly': 'eyes', 'teeth_base': 'teeth', 'tongue01': 'tongue'}.get(n, n)
body.name = 'body'; suit.name = 'suit'
# the teeth are a dense mesh: thin them out, nobody counts molars from the baseline
th = bpy.data.objects.get('teeth')
if th:
    dm = th.modifiers.new('dec', 'DECIMATE'); dm.ratio = 0.3
    bpy.context.view_layer.objects.active = th; bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')

# --- expressions as shape keys on the body, carried over to eyelashes, brows, teeth and tongue
# (each of their vertices follows the nearest skin vertex)
oids = [d.value for d in body.data.attributes['oid'].data]
body.shape_key_add(name='Basis')
for ex, acc in deltas.items():
    k = body.shape_key_add(name=ex, from_mix=False)
    for i, o_ in enumerate(oids):
        if o_ in acc: k.data[i].co = body.data.vertices[i].co + acc[o_]
kd = KDTree(len(body.data.vertices))
for i, v in enumerate(body.data.vertices): kd.insert(v.co, i)
kd.balance()
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name not in ('brows', 'lashes', 'teeth', 'tongue'): continue
    near = [kd.find(v.co) for v in o.data.vertices]
    o.shape_key_add(name='Basis')
    for ex, acc in deltas.items():
        k = o.shape_key_add(name=ex, from_mix=False)
        for j, (co, i, d) in enumerate(near):
            if d < 0.03 and oids[i] in acc: k.data[j].co = o.data.vertices[j].co + acc[oids[i]]
body.data.attributes.remove(body.data.attributes['oid'])

for o in bpy.data.objects:
    if o.type == 'MESH': print('MESH', o.name, len(o.data.vertices), len(o.data.polygons), o.data.shape_keys and len(o.data.shape_keys.key_blocks))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_skins=True, export_morph=True,
                          export_morph_normal=False, export_try_sparse_sk=True, export_animations=False,
                          export_vertex_color='ACTIVE', export_image_format='AUTO', export_yup=True, export_apply=False)
print('exported', out, os.path.getsize(out))
