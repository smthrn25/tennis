# Turn the MPFB character (.blend from build.py) into a game-ready GLB:
# shorts cut from the trousers, shirt/shorts split into their own materials, helper geometry and hidden body
# parts removed, shape keys baked, tintable textures (prepared by textures.py), export.
# usage: python process.py m|f in.blend texdir out.glb   (python = a Python with the `bpy` module and MPFB2 installed)
import sys, bpy, bmesh, os
from mathutils import Vector
fig, src, tex, out = sys.argv[1:5]
male = fig == 'm'
import addon_utils
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
from bl_ext.user_default.mpfb.services.targetservice import TargetService
bpy.ops.wm.open_mainfile(filepath=src)
O = {o.name: o for o in bpy.data.objects}
rig = [o for o in O.values() if o.type == 'ARMATURE'][0]
body = O['Human']
suit = [o for o in O.values() if 'suit' in o.name][0]
# bake the body shape (targets) so no morph targets get exported
bpy.context.view_layer.objects.active = body
TargetService.bake_targets(body)
bpy.context.view_layer.update()
H = max((body.matrix_world @ v.co).z for v in body.data.vertices)
knee = 0.285 * H; hip = 0.53 * H        # standard stature ratios (knee joint, hip joint)
cut = knee + 0.16                       # tennis shorts end well above the knee
print('H', H, 'knee', knee, 'hip', hip, 'cut', cut)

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
    zmin = min((MW @ f.calc_center_median()).z for f in isl)
    lower = zc < hip + 0.02   # pieces that reach down the legs are the shorts
    for f in isl: f.material_index = 1 if lower else 0
    print('island', len(isl), round(zc, 3), round(zmin, 3), 'shorts' if lower else 'shirt')
bm.to_mesh(suit.data); bm.free()

# --- body: let the legs show below the shorts (the suit's delete group covered the whole trouser leg)
if male:
    vg = body.vertex_groups.get('Delete.male_casualsuit06')
    BW = body.matrix_world
    rm = [v.index for v in body.data.vertices if (BW @ v.co).z < cut + 0.03]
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
    # drop vertex groups that are not bones (keeps the file small)
    for g in list(o.vertex_groups):
        if g.name not in rig.data.bones: o.vertex_groups.remove(g)

# --- hair: every hair vertex that sits inside the scalp or closer than 5 mm to it is pushed out along the
# scalp normal, so the skull never shows through the cards
from mathutils.bvhtree import BVHTree as _BVH
bpy.context.view_layer.update()
_bb = _BVH.FromObject(body, bpy.context.evaluated_depsgraph_get())
for o in bpy.data.objects:
    if o.type == 'MESH' and ('short' in o.name or 'ponytail' in o.name):
        HW = o.matrix_world; HI = HW.inverted(); moved = 0
        for v in o.data.vertices:
            p = HW @ v.co
            loc, nor, idx, dist = _bb.find_nearest(p)
            if loc is None or dist > 0.05: continue
            side = (p - loc).dot(nor)
            if side < 0.005:
                v.co = HI @ (loc + nor * 0.005 + (p - loc - nor * side)); moved += 1
        print('hair moved', moved, len(o.data.vertices))

# --- materials: simple principled materials on the prepared textures
def mat(name, base, normal=None, alpha=False, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(tex, base))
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
# scalp: a per-vertex weight (colour attribute) for the skin under the hair; the game tints those parts
# with the hair colour (a "hair cap", so sparse hair cards never show bare skin)
from mathutils.bvhtree import BVHTree
hairo = [o for o in bpy.data.objects if o.type == 'MESH' and ('short' in o.name or 'ponytail' in o.name)][0]
dg = bpy.context.evaluated_depsgraph_get()
hb = BVHTree.FromObject(hairo, dg)
ear = H - 0.15
BW = body.matrix_world
setmats(body, [mat('skin', 'skin.jpg', rough=0.55)])
# per-vertex "under the hair" weight (R channel), soft at the hairline, only on top/back of the head
ca = body.data.color_attributes.new('scalp', 'FLOAT_COLOR', 'POINT')
ns = 0
for v in body.data.vertices:
    c = BW @ v.co; w = 0.0
    if c.z > ear:
        hit = hb.find_nearest(c)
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
for o in O.values():
    if o.type != 'MESH' or o in (body, suit): continue
    n = o.name.split('.')[-1]
    if 'eyebrow' in n: setmats(o, [mat('brows', 'brows.png', alpha=True, rough=0.9)])
    elif 'eyelash' in n: setmats(o, [mat('lashes', 'lashes.png', alpha=True, rough=0.9)])
    elif 'low-poly' in n: setmats(o, [mat('eyes', 'eyes.jpg', rough=0.15)])
    elif 'shoes' in n: setmats(o, [mat('shoes', 'shoes.jpg', rough=0.6)])
    else: setmats(o, [mat('hair', 'hair.png', alpha=True, rough=0.55)])
    o.name = {'eyebrow001': 'brows', 'eyelashes01': 'lashes', 'low-poly': 'eyes'}.get(n, 'hair' if ('short' in n or 'ponytail' in n) else n)
body.name = 'body'; suit.name = 'suit'
for o in bpy.data.objects:
    if o.type == 'MESH': print('MESH', o.name, len(o.data.vertices), len(o.data.polygons))
print('suit mat idx', sorted(set(p.material_index for p in suit.data.polygons)), len(suit.data.materials))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_skins=True, export_morph=False,
                          export_animations=False, export_vertex_color='ACTIVE', export_image_format='AUTO', export_yup=True, export_apply=False)
print('exported', out, os.path.getsize(out))
