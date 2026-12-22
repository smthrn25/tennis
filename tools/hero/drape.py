# Real cloth for hero.py: every garment is dropped on the body with a cloth simulation (cut slightly too large, so it
# falls into natural folds); the garment itself takes the large folds, the fine ones are baked into a picture
# (red/green = surface slope, blue = how deep in a fold the point lies).
HI = {}
# (the result is kept in <tex dir>/drape_*.npy; delete those files after changing a garment's cut)
def drape(o, pin, grow=0.05, frames=34, mix=1.0, keep=3, d=0.006, stiff=12.0, bend=0.4, damp=2.0):
    import time, numpy as np; t0 = time.time(); sc = bpy.context.scene; hi = dup(o, o.name + '_hi'); hi.vertex_groups.clear(); subdiv(hi, 1); n = len(o.data.vertices)
    cache = os.path.join(tex, f'drape_{fig}_{o.name}.npy'); P = np.load(cache) if os.path.exists(cache) else None
    if P is not None and len(P) == len(hi.data.vertices): return dressed(o, hi, [Vector(q) for q in P], n, keep, d, t0, mix)
    col = dup(body, 'collider'); col.vertex_groups.clear(); lo_, hi_ = min(v.co.z for v in o.data.vertices) - 0.12, max(v.co.z for v in o.data.vertices) + 0.05; xm = max(abs(v.co.x) for v in o.data.vertices) + 0.05
    cut(col, lambda p: max(lo_ - p.z, p.z - hi_, abs(p.x) - xm))
    for x in (hi, col):
        for m in list(x.modifiers): x.modifiers.remove(m)
        x.parent = None
    cm = col.modifiers.new('c', 'COLLISION'); col.collision.thickness_outer = 0.003; col.collision.thickness_inner = 0.02; col.collision.cloth_friction = 12
    g = hi.vertex_groups.new(name='pin')
    for v in hi.data.vertices:
        w = max(0.0, min(1.0, pin(v.co)))
        if w > 0: g.add([v.index], w, 'REPLACE')
    # a little unevenness, so the folds do not start out perfectly even
    hi.data.update(); nor = [v.normal.copy() for v in hi.data.vertices]
    for v, q in zip(hi.data.vertices, nor): v.co += q * 0.003 * noise.noise(v.co * 23) * (1 - min(1, max(0, pin(v.co))))
    m = hi.modifiers.new('cl', 'CLOTH'); s = m.settings; s.quality = 5; s.mass = 0.18; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = 3; s.bending_stiffness = bend; s.air_damping = damp
    s.tension_damping = s.compression_damping = s.shear_damping = 8; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.0; s.shrink_min = -grow; s.shrink_max = -grow
    c = m.collision_settings; c.collision_quality = 2; c.distance_min = 0.003; c.use_self_collision = False
    sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = hi.evaluated_get(bpy.context.evaluated_depsgraph_get()); P = [v.co.copy() for v in ev.data.vertices]
    hi.modifiers.remove(m); sc.frame_set(1); bpy.data.objects.remove(col); np.save(cache, np.array([tuple(q) for q in P], dtype=np.float32)); dressed(o, hi, P, n, keep, d, t0, mix)
def dressed(o, hi, P, n, keep, d, t0, mix):
    import time
    for v, q in zip(hi.data.vertices, P): v.co = v.co.lerp(q, mix)
    if mix == 1: smooth(hi, 40, 0.5, w=lambda c: math.exp(-(c.x / 0.022) ** 2))        # no crease down the middle, where the two halves of the body mesh meet
    if o.name.startswith('top_'): hang(hi, d)
    outside(hi, skin_bvh, d); mv = sum((hi.data.vertices[i].co - o.data.vertices[i].co).length for i in range(n)) / n
    for i in range(n): o.data.vertices[i].co = hi.data.vertices[i].co
    o.data.update(); smooth(o, keep, 0.5); outside(o, skin_bvh, d); hi.hide_render = True; HI[o.name] = hi; print('DRAPE', o.name, len(P), 'moved', round(mv, 4), round(time.time() - t0, 1), 's')
FRONT = {}
def frontline():
    """how far forward cloth hangs at each (x, z): stretched across the chest from side to side, then straight down from it"""
    if FRONT: return FRONT
    X = [i * 0.01 for i in range(-18, 19)]; prev = {}
    for k in range(0, 60):
        z = 1.42 - k * 0.01; pts = []
        for x in X:
            r = skin_bvh.ray_cast(Vector((x, -0.6, z)), Vector((0, 1, 0)), 0.75)
            if r[0] is not None: pts.append((x, r[0].y))
        hull = []
        for p in pts:                    # lower hull in y: the taut line over everything that sticks out
            while len(hull) > 1 and (hull[-1][0] - hull[-2][0]) * (p[1] - hull[-2][1]) - (hull[-1][1] - hull[-2][1]) * (p[0] - hull[-2][0]) <= 0: hull.pop()
            hull.append(p)
        for i, x in enumerate(X):
            y = 9.0
            for a, b in zip(hull, hull[1:]):
                if a[0] <= x <= b[0]: y = a[1] + (b[1] - a[1]) * (x - a[0]) / max(1e-6, b[0] - a[0])
            y = min(y, prev.get(i, 9.0) + 0.0030); prev[i] = y; FRONT[(i, k)] = y
    return FRONT
def hang(o, d):
    F = frontline(); me = o.data; big = dup(o, 'big'); smooth(big, 25, 0.5); det = [v.co - b.co for v, b in zip(me.vertices, big.data.vertices)]; me.update(); nor = [v.normal.copy() for v in big.data.vertices]
    def at(x, z):
        i = min(35.999, max(0, (x + 0.18) / 0.01)); k = min(58.999, max(0, (1.42 - z) / 0.01)); a, b = int(i), int(k); s, t = i - a, k - b
        return (F[(a, b)] * (1 - s) + F[(a + 1, b)] * s) * (1 - t) + (F[(a, b + 1)] * (1 - s) + F[(a + 1, b + 1)] * s) * t
    for v, b, q, n in zip(me.vertices, big.data.vertices, det, nor):
        c = b.co; w = max(0, min(1, (-n.y - 0.15) / 0.35)) * max(0, min(1, (0.165 - abs(c.x)) / 0.04)) * max(0, min(1, (1.42 - c.z) / 0.05))
        if w > 0:
            y = at(c.x, c.z) - d
            if y < c.y: v.co = Vector((c.x, c.y + (y - c.y) * w, c.z)) + q
    bpy.data.objects.remove(big); me.update(); smooth(o, 2, 0.4)
def lowcopy(o): q = dup(o, o.name + '_lo'); q.vertex_groups.clear(); q.hide_render = True; HI[o.name + '_lo'] = q
def bakefolds(o, w=1024, h=512, ext=0.014, name=None):
    """slope and depth of the simulated cloth, seen from the garment that goes into the game"""
    import time; import numpy as np; from PIL import Image; t0 = time.time(); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
    hi, lo = HI[o.name], HI[o.name + '_lo']; subdiv(hi, 1); shade(hi); shade(lo); hid = {x: x.hide_render for x in bpy.data.objects}
    for x in bpy.data.objects: x.hide_render = x not in (hi, lo)
    mt = bpy.data.materials.new('bk'); mt.use_nodes = True; nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); mt.node_tree.nodes.active = nd; setmat(lo, mt); setmat(hi, bpy.data.materials.new('bh')); out_ = []
    wd = sc.world or bpy.data.worlds.new('w'); sc.world = wd; wd.light_settings.distance = 0.07
    for ty, smp in (('NORMAL', 4), ('AO', 48)):
        im = bpy.data.images.new('bk' + ty, w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; nd.image = im; sc.cycles.samples = smp
        bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
        bpy.ops.object.bake(type=ty, use_selected_to_active=True, cage_extrusion=ext, max_ray_distance=ext * 2.2, margin=10, normal_space='TANGENT')
        a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a); out_.append(a.reshape(h, w, 4)[::-1])
    N, A = out_; a = np.clip(A[..., 0], 0, 1); px = np.dstack([N[..., 0], N[..., 1], a]); px = np.where((N[..., 2:3] < 0.05), np.array([0.5, 0.5, 1.0]), px)
    f = os.path.join(tex, f'fold_{fig}_{name or o.name}.jpg'); Image.fromarray((np.clip(px, 0, 1) * 255).round().astype('uint8')).save(f, quality=90, subsampling=0)
    for x, q in hid.items(): x.hide_render = q
    for x in (hi, lo): bpy.data.objects.remove(x)
    print('BAKE', o.name, 'ao', a[a > 0].mean().round(3), 'slope', np.abs(N[..., :2] - 0.5).mean().round(4), round(time.time() - t0, 1), 's', os.path.getsize(f)); return f
