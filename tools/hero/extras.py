# Low-poly people for the venue, made from the same characters: posed, decimated, coloured by part.
# Vertex colour: r = part code / 8 (0 shirt, 1 skin, 2 hair, 3 trousers, 4 shoes, 5 dark, 6 white), g = soft shading.
CODE = {'shirt': 0, 'skin': 1, 'hair': 2, 'brows': 2, 'shorts': 3, 'shoe_a': 4, 'shoe_b': 4, 'shoe_c': 4, 'socks': 4, 'trim': 6, 'eyes': 5, 'band': 6}
def person(name, parts_, tris, long_legs=False, extra=None):
    obs = [dup(bpy.data.objects[n], 'tmp_' + n) for n in parts_]
    for o in obs:
        for m in list(o.modifiers): o.modifiers.remove(m)
        o.parent = None
        if o.data.shape_keys: o.shape_key_clear()
        cols = o.data.color_attributes.get('Color'); shade_ = [cols.data[i].color[0] if cols and o.name != 'tmp_skin' else 1.0 for i in range(len(o.data.vertices))]
        for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
        ca = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); code = [0] * len(o.data.vertices)
        for p in o.data.polygons:
            n = o.data.materials[p.material_index].name.split('.')[0]; c = CODE.get(n, 2 if n.startswith('hair') or n == 'beard' else 0)
            for v in p.vertices: code[v] = c
        if long_legs and o.name == 'tmp_skin':
            for v in o.data.vertices:
                if v.co.z < 0.95 and abs(v.co.x) < 0.3: code[v.index] = 3
        if o.name == 'tmp_skin':      # no skin under the shirt (it would poke through once simplified)
            bmx = bmesh.new(); bmx.from_mesh(o.data); bmesh.ops.delete(bmx, geom=[f for f in bmx.faces if all(abs(v.co.x) < SLV - 0.06 and 0.93 < v.co.z < NK.z - 0.075 for v in f.verts)], context='FACES'); keepv = [v.index for v in bmx.verts if v.link_faces]
            bmesh.ops.delete(bmx, geom=[v for v in bmx.verts if not v.link_faces], context='VERTS'); bmx.to_mesh(o.data); bmx.free(); code = [code[i] for i in keepv]; shade_ = [shade_[i] for i in keepv]; ca = o.data.color_attributes[0]
        if o.name == 'tmp_eyes': code = [5] * len(code)
        for i in range(len(code)): ca.data[i].color = (code[i] / 8 + 0.03, shade_[i], 0, 1)
    o = join(obs, name)
    if long_legs:      # trousers: puff the legs out a little and cover the ankles
        cd = o.data.color_attributes[0].data
        for v in o.data.vertices:
            if abs(cd[v.index].color[0] * 8 - 0.24 - 3) < 0.4 and v.co.z < 0.62:
                s = 1 if v.co.x > 0 else -1; ax = Vector((s * TH.x, KN.y if v.co.z > 0.3 else AN.y - 0.02, v.co.z)); d = v.co - ax; r = d.length; v.co = ax + d * (max(r, 0.068) / max(r, 1e-4))
    kd = kdtree.KDTree(len(o.data.vertices)); src = [tuple(c.color) for c in o.data.color_attributes[0].data]
    for v in o.data.vertices: kd.insert(v.co, v.index)
    kd.balance()
    n0 = sum(len(p.vertices) - 2 for p in o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / n0); m.use_collapse_triangulate = True; apply(o, m)
    for v in o.data.vertices: o.data.color_attributes[0].data[v.index].color = src[kd.find(v.co)[1]]      # part codes must not blend
    o.data.materials.clear(); o.data.materials.append(mat('people')); shade(o); return o
AX = {'x': Vector((1, 0, 0)), 'y': Vector((0, 1, 0)), 'z': Vector((0, 0, 1))}
def pose(rots):
    for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    for b, ax, deg in rots:
        pb = arm.pose.bones[b]; h = pb.matrix.translation.copy(); R = Matrix.Rotation(math.radians(deg), 4, AX[ax]); pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ pb.matrix; bpy.context.view_layer.update()
def LR(b, ax, d): return [(b + '_l', ax, d), (b + '_r', ax, -d if ax in 'yz' else d)]
def posed(o, rots, drop=0.0):
    pose(rots); mt = {b.name: arm.pose.bones[b.name].matrix @ b.matrix_local.inverted() for b in A.bones}; names = {g.index: g.name for g in o.vertex_groups}; out_ = []
    for v in o.data.vertices:
        c = Vector(); w = 0
        for g in v.groups:
            if g.weight > 0: c += (mt[names[g.group]] @ v.co) * g.weight; w += g.weight
        out_.append((c / w if w else v.co) - Vector((0, 0, drop)))
    return out_
def bake(o, rots, up=None, drop=0.0, turn=0):
    a = posed(o, rots, drop); b = posed(o, up, drop) if up else None
    for v, c in zip(o.data.vertices, a): v.co = c
    if b:
        o.shape_key_add(name='Basis'); k = o.shape_key_add(name='up', from_mix=False); k.value = 0
        for i, c in enumerate(b): k.data[i].co = c
    o.vertex_groups.clear(); o.data.update(); return o
hipZ = TH.z
SIT = LR('thigh', 'x', -86) + LR('calf', 'x', 84)
KNEES = LR('upperarm', 'y', 74) + LR('upperarm', 'x', -26) + LR('lowerarm', 'x', -46) + LR('lowerarm', 'z', -14) + [('spine_02', 'x', 8), ('neck_01', 'x', -6)]
CHEER = LR('upperarm', 'y', -52) + LR('lowerarm', 'y', -28) + [('spine_02', 'x', -6), ('neck_01', 'x', -8)]
CLAP = [('upperarm_l', 'y', -56), ('lowerarm_l', 'y', -20), ('upperarm_r', 'y', -66), ('upperarm_r', 'x', -30), ('lowerarm_r', 'x', -80), ('spine_02', 'z', 8)]
base = ['skin', 'top_tee', 'bot_shorts', 'shoes', 'socks']
keepers = []
def crowd(name, hair, up, tris=430, arms=KNEES):
    keepers.append(bake(person(name, base + [hair], tris, True), SIT + arms, SIT + up, drop=hipZ))
if M:
    crowd('crowd_m1', 'hair_short', CHEER); crowd('crowd_m2', 'hair_curly', CLAP)
    face = ['eyes', 'brows']
    keepers.append(bake(person('ump', base + face + ['top_polo', 'hair_short'], 5200, True), SIT + KNEES, None, drop=hipZ))
    keepers.append(bake(person('judge', base + face + ['top_polo', 'hair_buzz'], 3600, True), LR('upperarm', 'y', 68) + LR('upperarm', 'x', 24) + LR('lowerarm', 'z', 40) + LR('lowerarm', 'x', 20) + LR('thigh', 'y', -7)))
    keepers.append(bake(person('kid', base + face + ['hair_messy'], 3600), [('pelvis', 'x', 34)] + LR('thigh', 'x', -62) + LR('calf', 'x', 62) + LR('foot', 'x', -22) + LR('upperarm', 'y', 78) + LR('upperarm', 'x', -46) + LR('lowerarm', 'x', -18) + [('neck_01', 'x', -30)] + LR('thigh', 'y', -12)))
    keepers.append(bake(person('photo', base + face + ['hair_curly'], 2600, True), [('thigh_l', 'x', -80), ('calf_l', 'x', 88), ('thigh_r', 'x', 6), ('calf_r', 'x', 78), ('foot_r', 'x', 30)] + LR('upperarm', 'y', 62) + LR('upperarm', 'x', -58) + LR('lowerarm', 'x', -88) + LR('lowerarm', 'z', 18)))
else:
    crowd('crowd_f1', 'hair_long', CHEER); crowd('crowd_f2', 'hair_pony', CLAP)
    face = ['eyes', 'brows']
    keepers.append(bake(person('coach', base + face + ['top_polo', 'hair_pony'], 3600, True), SIT + KNEES, None, drop=hipZ))
    keepers.append(bake(person('kid2', base + face + ['hair_pony'], 3600), LR('upperarm', 'y', 70) + LR('upperarm', 'x', 20) + LR('lowerarm', 'z', 36) + LR('lowerarm', 'x', 18) + LR('thigh', 'y', -8)))
# stand on the ground
for o in keepers:
    if not o.name.startswith(('crowd', 'ump', 'coach')):
        z = min(v.co.z for v in o.data.vertices)
        for v in o.data.vertices: v.co.z -= z
    o.parent = None; o.data.update(); print('PART', o.name, len(o.data.vertices), sum(len(p.vertices) - 2 for p in o.data.polygons), [round(max(v.co[i] for v in o.data.vertices) - min(v.co[i] for v in o.data.vertices), 2) for i in range(3)])
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
for o in list(bpy.data.objects):
    if o not in keepers: bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_skins=False, export_morph=True, export_morph_normal=False, export_animations=False, export_vertex_color='ACTIVE')
