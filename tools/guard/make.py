# The twelve guardians: every part (own sculptures, CC0 scans of Poly Haven, the game's own people in a pose) melted into one statue, its ridges worked out, made light, written as GLB.
#   python3 tools/guard/make.py <sign> <src dir> <out.glb> [triangles]        src: ph_<id>/… (Poly Haven glTF), hero/m.glb f.glb (unpacked), g/<name>.npz (sculpt.py)
# Statue: x right, y up (glTF), z towards whoever looks, feet at 0, 1 unit high. Colour attribute: r = ridge (.5 flat, 1 crest, 0 hollow)
import bpy, bmesh, sys, os, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
sign, SRC, out = sys.argv[1:4]; TRI = int(sys.argv[4]) if len(sys.argv) > 4 else 9000; rad = math.radians
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; ALL = []
def up(): bpy.context.view_layer.update()
def new(name, v, f):
    m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set('co', np.asarray(v, 'f4').ravel()); f = np.asarray(f, 'i4'); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(len(f)) * 3); m.update(calc_edges=True); m.validate(); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
def arr(o):      # world-space points and triangles of an object, as drawn (pose applied)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); m.calc_loop_triangles(); v = np.zeros(len(m.vertices) * 3, 'f4'); m.vertices.foreach_get('co', v); f = np.zeros(len(m.loop_triangles) * 3, 'i4'); m.loop_triangles.foreach_get('vertices', f); v = v.reshape(-1, 3); M = np.array(o.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]; e.to_mesh_clear(); return v, f.reshape(-1, 3)
R3 = lambda x=0, y=0, z=0: np.array(Matrix.Rotation(rad(z), 3, 'Z') @ Matrix.Rotation(rad(y), 3, 'Y') @ Matrix.Rotation(rad(x), 3, 'X'))
def put(v, f, s=1, r=None, t=(0, 0, 0), flip=False):      # everything here is in "statue space": x right, y up, z to the viewer
    v = np.asarray(v) * s
    if flip: v = v * [-1, 1, 1]; f = np.asarray(f)[:, ::-1]
    if r is not None: v = v @ r.T
    m = bpy.data.meshes.new('w'); m.from_pydata((v + np.array(t)).tolist(), [], np.asarray(f).tolist()); b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=float(np.ptp(v[:, 1])) * 2e-5)      # sewn up again along the seams of the picture, holes closed
    bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=0); bmesh.ops.triangulate(b, faces=b.faces); open_ = sum(e.is_boundary for e in b.edges); b.verts.index_update(); ALL.append((np.array([q.co[:] for q in b.verts]), np.array([[q.index for q in g.verts] for g in b.faces]))); b.free(); print('   part', len(f), 'triangles, open edges left', open_)
def gltf(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); up(); return [o for o in bpy.data.objects if o not in old]
Y = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)      # Blender (z up, -y front) -> statue space
def scan(k):      # a Poly Haven model, 1 high, standing on 0
    V, F, n = [], [], 0
    for o in gltf(f'{SRC}/ph_{k}/{k}_1k.gltf'):
        if o.type == 'MESH': v, f = arr(o); V.append(Y(v)); F.append(f + n); n += len(v)
    v, f = np.concatenate(V), np.concatenate(F); s = 1 / np.ptp(v[:, 1]); v = (v - [v[:, 0].mean(), v[:, 1].min(), v[:, 2].mean()]) * s; return v, f
def cutoff(v, f, keep): k = keep(v); return v, f[k[f].all(1)]
def clay(k): q = np.load(f'{SRC}/g/{k}.npz'); return q['V'], q['I']
def tube(P, r, m=10):      # a closed pipe through points; r: thickness (list or number)
    P = np.array(P, 'f8'); r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; u = np.cross(T[0], (0.3, .2, 1.)); V, F = [], []
    for i in range(len(P)): u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(T[i], u); a = np.linspace(0, 2 * np.pi, m, endpoint=False); V.append(P[i] + r[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    for i in range(len(P) - 1):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; F += [(a, b, b + m), (a, b + m, a + m)]
    n = len(P) * m; V = np.vstack(V + [P[0], P[-1]]); F += [(n, (j + 1) % m, j) for j in range(m)] + [(n + 1, n - m + j, n - m + (j + 1) % m) for j in range(m)]; return V, np.array(F)
def ball(c, r, n=12):
    r = np.array(r if hasattr(r, '__len__') else (r, r, r)); a = np.linspace(0, np.pi, n + 1); return tube([np.array(c) + (0, -math.cos(t) * r[1], 0) for t in a], [max(1e-4, math.sin(t)) * r[0] for t in a], 16)
def star(c, r, k=5, t=.35):      # a solid star that looks at us
    V = [(0, 0, r * t), (0, 0, -r * t)] + [(math.cos(i * math.pi / k + math.pi / 2) * r * (.42 if i % 2 else 1), math.sin(i * math.pi / k + math.pi / 2) * r * (.42 if i % 2 else 1), 0) for i in range(2 * k)]; n = 2 * k; return np.array(V) + c, np.array([(0, 2 + i, 2 + (i + 1) % n) for i in range(n)] + [(1, 2 + (i + 1) % n, 2 + i) for i in range(n)])
def lathe(prof, m=40, fold=None):      # turned round the y axis: [(radius, y)…], closed; fold(angle, k) scales the radius
    V, F = [], []; n = len(prof)
    for i, (r, y) in enumerate(prof):
        for j in range(m): a = j / m * 2 * math.pi; q = r * (fold(a, i / (n - 1)) if fold else 1); V.append((math.cos(a) * q, y, math.sin(a) * q))
    for i in range(n - 1):
        for j in range(m): a, b = i * m + j, i * m + (j + 1) % m; F += [(a, a + m, b + m), (a, b + m, b)]
    c = len(V); V += [(0, prof[0][1], 0), (0, prof[-1][1], 0)]; F += [(c, j, (j + 1) % m) for j in range(m)] + [(c + 1, c - m + (j + 1) % m, c - m + j) for j in range(m)]; return np.array(V), np.array(F)
class Man:      # one of the game's people as a statue
    def __init__(s, k, parts): s.N = gltf(f'{SRC}/hero/{k}.glb'); s.A = [o for o in s.N if o.type == 'ARMATURE'][0]; s.parts = [o for o in s.N if o.type == 'MESH' and o.name.split('.')[0] in parts]; [setattr(b, 'rotation_mode', 'QUATERNION') for b in s.A.pose.bones]; up()
    def at(s, b): return s.A.matrix_world @ s.A.pose.bones[b].head
    def spin(s, b, q, about=None):      # turn a bone (world space, Blender axes) about its head
        p = s.A.pose.bones[b]; W = s.A.matrix_world; h = s.at(b) if about is None else about; M = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h); p.matrix = W.inverted() @ M @ W @ p.matrix; up()
    def aim(s, b, child, d): c = (s.at(child) - s.at(b)).normalized(); s.spin(b, c.rotation_difference(Vector((d[0], -d[2], d[1])).normalized()))      # d in statue space
    def fist(s, sd, a=(62, 78, 50)):
        x = (s.at('pinky_01_' + sd) - s.at('index_01_' + sd)).normalized(); g = 1 if sd == 'l' else -1
        for f in ('index', 'middle', 'ring', 'pinky'):
            for i, q in enumerate(a): s.spin(f'{f}_0{i + 1}_{sd}', Quaternion(x, rad(q * g)))
    def take(me, keep=None, **k):
        for o in me.parts:
            v, f = arr(o); v = Y(v)
            if keep: v, f = cutoff(v, f, keep)
            if len(f): put(v, f, **k)
# ---------------------------------------------------------------- the statues
def lion(): v, f = scan('lion_head'); put(*cutoff(v, f, lambda v: v[:, 1] > .10))
def bull(): v, f = scan('bull_head'); put(*cutoff(v, f, lambda v: v[:, 1] > .09))
def ram(): put(*clay('ram'))
def crab(): put(*clay('crab'))
def scorpion(): put(*clay('scorpion'), r=R3(34, -16))      # (tipped towards us: the back, the claws and the tail are all in sight)
def goat(): put(*clay('goat'), r=R3(0, 14))
def libra(): put(*clay('scales'))
def fishes():
    v, f = clay('fish'); put(v, f, r=R3(0, 0, 8), t=(.02, .06, .02)); put(v, f, r=R3(0, 0, 188), t=(-.02, -.06, -.02))      # they chase each other; a band ties them together
    a = np.linspace(0, 1, 40); put(*tube(np.stack([np.sin(a * 6.283) * .12, .30 - .60 * a, np.cos(a * 9) * .05], 1), .012, 8))
def twins():
    v, f = scan('marble_bust_01'); v, f = cutoff(v, f, lambda v: v[:, 1] > .215)
    for s in (-1, 1): put(v, f, r=R3(0, s * 34), t=(s * .285, 0, -s * .03), flip=s > 0); put(*star((s * .30, 1.17, .02), .085, 4, .4))
def goddess():
    v, f = scan('gothic_statue'); put(v, f); w, g = clay('wing')
    for s in (-1, 1): put(w, g, s=.47, r=R3(0, -s * 22, s * 14), t=(s * .035, .735, -.105), flip=s < 0)
def unit(*a): a = np.array(a, 'f8'); return a / np.linalg.norm(a)
P_ = lambda q: np.array((q[0], q[2], -q[1]))      # a point of Blender's in statue space
def reach(m, sd, elbow, hand):      # upper arm along a direction, lower arm towards a point (statue space, metres)
    m.aim('upperarm_' + sd, 'lowerarm_' + sd, elbow); m.aim('lowerarm_' + sd, 'hand_' + sd, unit(*(np.array(hand) - P_(m.at('lowerarm_' + sd)))))
def archer():      # a rearing horse whose neck is a man, bow drawn upwards
    v, f = scan('horse_statue_01'); keep = lambda v: (v[:, 1] > .115) & (v[:, 1] < .702); put(*cutoff(v, f, keep), flip=True)
    m = Man('m', ('skin', 'hair_curly', 'beard', 'top_tank', 'eyes', 'mouth')); up_ = Vector((0, 0, 1)); d = unit(.90, .42, .14); [m.spin(b, Quaternion(up_, rad(a))) for b, a in (('spine_01', 12), ('spine_02', 12), ('spine_03', 10), ('neck_01', 14), ('head', 24))]; [m.spin(b, Quaternion(Vector((0, 1, 0)), rad(a))) for b, a in (('spine_02', -5), ('head', -14))]
    m.aim('clavicle_l', 'upperarm_l', (.95, .18, .10)); reach(m, 'l', d, P_(m.at('upperarm_l')) + d * .7); h = P_(m.at('hand_l')) + d * .07; m.aim('hand_l', 'middle_01_l', unit(.90, .30, .2)); nock = P_(m.at('head')) + (.055, .035, .125); reach(m, 'r', (-.80, .30, .22), nock); nock = P_(m.at('hand_r')) + unit(*(h - P_(m.at('hand_r')))) * .08; [m.fist(q) for q in 'lr']
    d = unit(*(h - nock)); up2 = unit(*(np.array((0, 1, 0)) - d * d[1])); lean = unit(*(up2 + np.array((0, 0, .10)))); k = .60; T = np.array((.016, .668, -.048)); w = P_(m.at('pelvis')) + (0, .02, 0); mv = lambda q: (np.array(q) - w) * k + T
    m.take(lambda v: v[:, 1] > .93, s=k, t=T - w * k)
    bow = [h + lean * .66 * a - d * (.30 * a * a - .16 * abs(a) ** 7) for a in np.linspace(-1, 1, 33)]; put(*tube([mv(q) for q in bow], [.010 * k, .017 * k, .022 * k, .026 * k, .022 * k, .017 * k, .010 * k])); put(*tube([mv(q) for q in (bow[0], nock, bow[-1])], .0125 * k, 6)); tip = h + d * .20
    put(*tube([mv(nock - d * .03), mv(tip)], .0105 * k, 8)); put(*tube([mv(tip - d * .02), mv(tip), mv(tip + d * .10)], [.012 * k, .036 * k, .002 * k], 8))
    put(*ball(mv(w + (0, -.02, .0)), (.094, .085, .078))); put(*ball((.022, .655, -.050), (.088, .085, .066)))      # the belly runs into the chest of the horse
def water():      # a youth with a jar on the shoulder; the water runs out and round the feet
    m = Man('m', ('skin', 'hair_curly', 'top_tank', 'eyes', 'mouth')); m.spin('head', Quaternion(Vector((0, 1, 0)), rad(-15))); m.spin('head', Quaternion(Vector((0, 0, 1)), rad(16))); m.spin('spine_02', Quaternion(Vector((0, 1, 0)), rad(-5))); L = P_(m.at('upperarm_l')); c = L + (.085, .245, .015); a = unit(.90, -.36, .24)
    reach(m, 'l', (.78, -.22, .34), c + a * .16 + np.array((.02, -.04, .05))); reach(m, 'r', (.02, .90, .34), c - a * .17 + np.array((0, .085, .03))); [m.fist(q, (30, 36, 20)) for q in 'lr']; m.take()
    jar = [(.030, -.215), (.062, -.210), (.068, -.195), (.060, -.180), (.105, -.120), (.128, -.040), (.122, .040), (.088, .105), (.052, .145), (.048, .185), (.074, .212), (.074, .224), (.040, .226)]; v, f = lathe(jar, 40); y = a; x = unit(*np.cross((0, 0, 1.), y)); z = np.cross(x, y); put(v @ np.stack([x, y, z]), f, t=c)
    for s_ in (-1, 1): put(*tube([c + y * .16 + z * s_ * .045, c + y * .15 + z * s_ * .115, c + y * .08 + z * s_ * .155, c + y * .01 + z * s_ * .122], .013, 8))
    mouth = c + y * .215; g = [mouth + np.array((.50 * t, -.02 * t - 2.05 * t * t, .16 * t)) for t in np.linspace(0, .86, 16)]; land = g[-1]
    for i in range(7):      # strands of water: they fall, land, and flow round in front
        o = i / 6 - .5; q = [p + np.array((o * .06 * (1 + 2.6 * t), .012 * math.cos(o * 9), ((i * 3 % 7) / 6 - .5) * .10 * (.4 + 1.3 * t))) + np.array((math.sin(t * 11 + i * 1.7), 0, math.cos(t * 9 + i * 2.1))) * .024 * t for t, p in zip(np.linspace(0, 1, 16), g)][:15]; e = q[-1]
        a0 = math.atan2(e[2], e[0]); r0 = math.hypot(e[0], e[2]); q += [np.array((math.cos(a0 + u * (2.7 - i * .16)) * (r0 + (.30 - r0 + i * .040) * min(1, u * 1.3)), .035 + (e[1] - .035) * (1 - u) ** 5 + .022 * math.sin(u * 13 + i * 1.3), math.sin(a0 + u * (2.7 - i * .16)) * (r0 + (.30 - r0 + i * .040) * min(1, u * 1.3)))) for u in np.linspace(.08, 1, 18)]; q = np.array(q)
        for _ in range(5): q[1:-1] = .25 * q[:-2] + .5 * q[1:-1] + .25 * q[2:]
        put(*tube(q, [.022, .021, .022, .023, .026, .030, .030, .026, .019, .004], 8))
    fold = lambda t, k: 1 + (.13 * k + .02) * math.cos(12 * t + 1.6 * math.sin(2 * t)) + .06 * k * math.cos(21 * t + 1.1) + .05 * k * math.cos(3 * t); v, f = lathe([(.150, 1.045), (.176, 1.02), (.188, .97), (.196, .88), (.200, .74), (.206, .55), (.222, .36), (.246, .18), (.272, .045), (.262, .03)], 160, fold); put(v * (1.02, 1, .80), f, t=(0, 0, -.045))      # the cloth round the hips
    put(*tube([(math.cos(t) * .176, 1.03 + .030 * math.sin(t + .6) + .008 * math.sin(t * 9), math.sin(t) * .138 - .045) for t in np.linspace(0, 6.4, 60)], [.030, .038, .030, .040, .028, .038, .032], 10)); S_ = [(.11, 1.03, .08), (.125, .92, .11), (.115, .78, .125), (.13, .62, .13), (.12, .50, .135)]
    for i in range(3): put(*tube([np.array(q) + (i * .030 - .03, .02 * i, .012 * (i % 2)) for q in S_], [.022, .026, .022, .024, .010], 8))
if __name__ == '__main__':
    globals()[sign](); n = 0; V, F = [], []
    for v, f in ALL: V.append(v); F.append(f + n); n += len(v)
    v, f = np.concatenate(V), np.concatenate(F); lo, hi = v.min(0), v.max(0); s = 1 / (hi[1] - lo[1]); v = (v - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
    o = new('statue', v, f); vox = float(os.environ.get('VOX', .0042)); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m.adaptivity = 0; up(); W, T = arr(o)
    # ridges and hollows: how far the neighbours lie below the tangent plane, seen near and wide
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); cnt = np.bincount(E[:, 0], minlength=len(W)) + 1e-9
    around = lambda a: np.stack([np.bincount(E[:, 0], a[E[:, 1], i], len(W)) for i in range(a.shape[1])], 1) / cnt[:, None]
    for _ in range(2): W = .5 * W + .5 * around(W)
    c = np.cross(W[T[:, 1]] - W[T[:, 0]], W[T[:, 2]] - W[T[:, 0]]); N = np.zeros_like(W); [np.add.at(N, T[:, i], c) for i in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; r = np.zeros(len(W)); Q = W.copy(); done = 0
    for it, w in ((3, .8), (10, 1.), (26, .9)):
        while done < it: Q = .5 * Q + .5 * around(Q); done += 1
        d = ((W - Q) * N).sum(1); r += w * np.clip(d / (np.std(d) + 1e-9), -2.5, 2.5)
    r = np.clip(r / 3.4, -1, 1)
    o2 = new('s2', W, T); d = o2.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, TRI / len(T)); up(); P, G = arr(o2)
    from mathutils.kdtree import KDTree
    k = KDTree(len(W)); [k.insert(p, i) for i, p in enumerate(W)]; k.balance(); near = np.array([k.find(p)[1] for p in P]); rr, nn = r[near], N[near]
    o3 = new(sign, np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1), G); me = o3.data; ca = me.color_attributes.new('r', 'BYTE_COLOR', 'POINT'); col = np.ones((len(P), 4), 'f4'); col[:, 0] = col[:, 1] = col[:, 2] = rr * .5 + .5; ca.data.foreach_set('color', col.ravel()); me.color_attributes.active_color = ca
    me.normals_split_custom_set_from_vertices(np.stack([nn[:, 0], -nn[:, 2], nn[:, 1]], 1)); [setattr(x, 'hide_viewport', True) for x in bpy.data.objects if x is not o3]; bpy.ops.object.select_all(action='DESELECT'); o3.select_set(True); bpy.context.view_layer.objects.active = o3
    bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_yup=True, export_apply=False)
    np.savez_compressed(out[:-4] + '.npz', V=W.astype('f4'), N=N.astype('f4'), I=T.astype('i4'), r=r.astype('f4')); print(sign, 'clay', len(T), '->', len(G), 'triangles', len(P), 'points; width', round(float(np.ptp(P[:, 0])), 2), 'depth', round(float(np.ptp(P[:, 2])), 2), os.path.getsize(out) // 1024, 'KB')
