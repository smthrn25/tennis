# Build the cat player's parts in Blender (metaballs -> smooth meshes) and export them as one GLB.
# usage: python3.13 cat.py out.glb        (python = a Python with the `bpy` module)
# Parts (glTF axes: +Y up, +Z forward), placed by the game each frame:
#   cat_head  - origin at the head centre, looking along +Z (ears, eyes, nose, whisker pads, whiskers)
#   cat_body  - origin at the centre, spine along +Y, 0.5 m from hips to neck (stretched to fit)
#   cat_leg   - unit length along +Y, centred (stretched between hip/shoulder and paw)
#   cat_paw   - origin at the paw centre, toes toward +Z
#   cat_tail  - unit length along +Y, centred (one of five tail segments)
# Materials are named fur / belly / pink / eye / pupil / dark; the game recolours fur and belly.
import sys, bpy, math
from mathutils import Vector
out = sys.argv[1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
for m in list(bpy.data.materials): bpy.data.materials.remove(m)
coll = bpy.context.scene.collection

def mat(name, col, rough=0.8, metal=0.0, spec=0.3):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
M = { 'fur': mat('fur', (0.75, 0.45, 0.2), 0.9), 'belly': mat('belly', (0.95, 0.9, 0.82), 0.9), 'pink': mat('pink', (0.95, 0.55, 0.6), 0.6),
      'eye': mat('eye', (0.55, 0.75, 0.2), 0.08), 'pupil': mat('pupil', (0.02, 0.02, 0.02), 0.05), 'dark': mat('dark', (0.08, 0.07, 0.06), 0.5) }

def meta(name, elems, res=0.012):
    mb = bpy.data.metaballs.new(name + '_mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = 0.6
    ob = bpy.data.objects.new(name + '_mbo', mb); coll.objects.link(ob)
    for e in elems:
        el = mb.elements.new(); el.co = Vector(e['co']); el.radius = e['r']; el.stiffness = e.get('s', 2.0)
        if 'size' in e: el.type = 'ELLIPSOID'; el.size_x, el.size_y, el.size_z = e['size']
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob, do_unlink=True)
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return o

def assign(o, m):
    o.data.materials.clear(); o.data.materials.append(m)

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); objs[0].name = name; return objs[0]

def prim(kind, name, loc, scale, rot=(0, 0, 0), m=None, **kw):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if m: assign(o, m)
    bpy.ops.object.shade_smooth(); return o

# Blender axes here: forward = -Y, up = +Z  (glTF export turns them into +Z forward, +Y up)
# ---- head ----
skull = meta('skull', [
    {'co': (0, 0.012, 0.02), 'r': 0.105, 'size': (1.0, 0.95, 0.9)},     # cranium
    {'co': (0.055, -0.03, -0.025), 'r': 0.06}, {'co': (-0.055, -0.03, -0.025), 'r': 0.06},   # cheeks
    {'co': (0, -0.05, 0.045), 'r': 0.055},                                # brow
])
assign(skull, M['fur'])
muzzle = meta('muzzle', [
    {'co': (0.022, -0.098, -0.035), 'r': 0.036}, {'co': (-0.022, -0.098, -0.035), 'r': 0.036},   # whisker pads
    {'co': (0, -0.082, -0.066), 'r': 0.026},                                                      # chin
], res=0.008)
assign(muzzle, M['belly'])
parts = [skull, muzzle]
for sx in (-1, 1):
    ear = prim('cone', 'ear', (sx * 0.062, 0.0, 0.098), (0.05, 0.022, 0.085), rot=(math.radians(-12), math.radians(sx * 22), 0), m=M['fur'], vertices=10, radius1=1, depth=1)
    inner = prim('cone', 'earin', (sx * 0.06, -0.008, 0.092), (0.034, 0.008, 0.062), rot=(math.radians(-12), math.radians(sx * 22), 0), m=M['pink'], vertices=10, radius1=1, depth=1)
    eye = prim('uv_sphere', 'eye', (sx * 0.042, -0.083, 0.018), (0.024, 0.016, 0.02), m=M['eye'], segments=20, ring_count=12)
    pup = prim('uv_sphere', 'pupil', (sx * 0.042, -0.097, 0.018), (0.005, 0.004, 0.016), m=M['pupil'], segments=12, ring_count=8)
    parts += [ear, inner, eye, pup]
    for k in (-1, 0, 1):   # whiskers
        w = prim('cylinder', 'whisker', (sx * 0.085, -0.1, -0.03 + k * 0.01), (0.0012, 0.0012, 0.065), rot=(0, math.radians(90 + sx * k * 8), math.radians(sx * 12)), m=M['dark'], vertices=4, depth=1)
        parts.append(w)
nose = prim('uv_sphere', 'nose', (0, -0.128, -0.012), (0.014, 0.01, 0.009), m=M['pink'], segments=12, ring_count=8)
parts.append(nose)
head = join(parts, 'cat_head')

# ---- body: hips to neck, 0.5 m along +Z (Blender) ----
body = meta('cat_body', [
    {'co': (0, 0, -0.16), 'r': 0.2, 'size': (1.0, 1.1, 1.0)},      # hips / haunches
    {'co': (0, 0, -0.02), 'r': 0.18},
    {'co': (0, -0.01, 0.12), 'r': 0.19},                            # chest
    {'co': (0, -0.015, 0.24), 'r': 0.12},                           # neck
])
assign(body, M['fur'])
# ---- leg: unit length along +Z, centred; thicker at the top (+Z), tapering toward the paw ----
leg = prim('cone', 'cat_leg', (0, 0, 0), (1, 1, 1), m=M['fur'], vertices=24, radius1=0.032, radius2=0.05, depth=0.9)
# ---- paw with three toes ----
paw = meta('cat_paw', [{'co': (0, 0, 0), 'r': 0.045, 'size': (1.0, 1.2, 0.7)}] + [{'co': (dx, -0.04, -0.005), 'r': 0.022} for dx in (-0.022, 0, 0.022)], res=0.006)
assign(paw, M['belly'])
# ---- tail segment ----
tail = prim('cone', 'cat_tail', (0, 0, 0), (1, 1, 1), m=M['fur'], vertices=20, radius1=0.03, radius2=0.034, depth=0.95)
for o in bpy.data.objects:
    o.location = (0, 0, 0)
for o in bpy.data.objects: print('PART', o.name, len(o.data.vertices), [round(v, 3) for v in o.dimensions])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
