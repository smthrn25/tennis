# Hair for hero.py (runs inside its namespace): caps from the pack plus styles built from tapered clumps.
HK = HEAD_K; HP = B0['head']; hw = lambda p: HP + (p - HP) * HK
skull = bvh(body)
hv = [v.co for v in body.data.vertices if v.co.z > HP.z + 0.12 * HK]
TOPZ = max(c.z for c in hv); C = Vector((0, (min(c.y for c in hv) + max(c.y for c in hv)) / 2 + 0.004, TOPZ - 0.098 * HK))
def hairZ(a):
    """height of the hairline round the head: a = 0 front, pi back"""
    a = abs((a + math.pi) % math.tau - math.pi); tab = [(0, -0.046), (0.55, -0.047), (0.95, -0.062), (1.25, -0.095), (1.55, -0.108), (1.9, -0.128), (2.4, -0.165), (math.pi, -0.172)]
    for (x0, y0), (x1, y1) in zip(tab, tab[1:]):
        if a <= x1: k = (a - x0) / (x1 - x0); k = k * k * (3 - 2 * k); return TOPZ + (y0 + (y1 - y0) * k) * HK
    return TOPZ - 0.172 * HK
def on(d, off=0.0):
    d = d.normalized(); r = skull.ray_cast(C + d * 0.3, -d); p = r[0] if r[0] is not None else C + d * 0.09
    return p + d * off
def rootdir(a, up=0.0):
    z = hairZ(a) + up; d = Vector((math.sin(a), -math.cos(a), 0))
    for _ in range(6):
        p = on(d); d.z += (z - p.z) / 0.1
    return d.normalized()
def slerp(a, b, t):
    w = math.acos(max(-1, min(1, a.dot(b))))
    return a if w < 1e-4 else (a * math.sin((1 - t) * w) + b * math.sin(t * w)) / math.sin(w)
hairM = {}
def hm(k):
    if k not in hairM: hairM[k] = mat('hair_' + k, rough=0.55, double=True)
    return hairM[k]
def clump(P, Nn, W, H, m=6, round_=1.0):
    """a tapered lock of hair along P: half width W, height H above the surface normal"""
    vs = []; fs = []; uvs = []; n = len(P)
    for i in range(n):
        t = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); s = t.cross(Nn[i]).normalized(); u = s.cross(t).normalized()
        for j in range(m + 1): a = j / m * 2 - 1; vs.append(P[i] + s * W[i] * a + u * (H[i] * (1 - abs(a) ** 2.0) - 0.0015)); uvs.append((j / m, i / (n - 1)))
        vs.append(P[i] - u * H[i] * 0.35 * round_); uvs.append((0.5, i / (n - 1)))
    k = m + 2
    for i in range(n - 1):
        for j in range(k): b = (j + 1) % k; fs.append((i * k + j, i * k + b, (i + 1) * k + b, (i + 1) * k + j))
    o = meshobj('cl', vs, fs, uvs); shade(o); return o
def slick(G, N=30, h=0.0085, steps=11, part=None):
    paths = []
    for i in range(N):
        a = (i + 0.5) / N * math.tau; d0 = rootdir(a); paths.append([slerp(d0, G, t / steps) for t in range(steps + 1)])
    out_ = []
    for i, D in enumerate(paths):
        P = [on(d, 0.003 + 0.004 * min(1, k / 2)) for k, d in enumerate(D)]; nxt = paths[(i + 1) % N]; W = [max(0.0025, (on(D[k]) - on(nxt[k])).length * 0.62) for k in range(steps + 1)]
        H = [h * (0.35 if k == 0 else 1) * (0.9 + 0.35 * ((i * 7) % 3) / 2) for k in range(steps + 1)]; W[0] *= 0.8
        out_.append(clump(P, [d.copy() for d in D], W, H))
    return out_
def torus(c, ax, R, r, N=20, K=8):
    q = Vector((0, 0, 1)).rotation_difference(ax); vs = []; fs = []
    for i in range(N):
        for k in range(K): a, b = i / N * math.tau, k / K * math.tau; vs.append(c + q @ Vector((math.cos(a) * (R + r * math.cos(b)), math.sin(a) * (R + r * math.cos(b)), r * math.sin(b))))
    for i in range(N):
        for k in range(K): fs.append((i * K + k, (i + 1) % N * K + k, (i + 1) % N * K + (k + 1) % K, i * K + (k + 1) % K))
    o = meshobj('to', vs, fs, [(0, 0)] * len(vs)); fixn(o); shade(o); return o
def finish(objs, k, tail=None):
    for o in objs:
        if not o.data.materials: setmat(o, hm(k))
        if tail and o in tail: pass
        else: rigid(o, 'head')
    o = join(objs, 'hair_' + k); fixn(o) if False else None; return o
hairs = []
def packhair(f, k, fem):
    n = imp(os.path.join(pack, 'Hairstyles', 'Rigged', f + '.gltf')); o = next(q for q in n if q.type == 'MESH' and q.name.startswith('Hair'))
    o.parent = None
    for m in list(o.modifiers): o.modifiers.remove(m)
    only_uv(o); weld(o); dz = (0.043 if fem else 0) - (0 if M else 0.043)
    for v in o.data.vertices:
        c = v.co.copy(); c.z += dz; v.co = hw(c)
    for q in n:
        if q is not o: bpy.data.objects.remove(q)
    o.name = 'hair_' + k; setmat(o, hm(k)); rigid(o, 'head'); return o
def buzzcap(k): return packhair('Hair_Buzzed' if M else 'Hair_BuzzedFemale', k, not M)
_a, _b = buzzcap('short'), packhair('Hair_SimpleParted', 'short', False); hairs.append(join([_b, _a], 'hair_short')); hairs.append(packhair('Hair_Long', 'long', True)); hairs.append(packhair('Hair_Buns', 'buns', True)); hairs.append(buzzcap('buzz'))
# bones for a ponytail that swings
def direction(az, el): return Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
GP = direction(math.pi, 0.42); gp = on(GP, 0.012)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
t1 = A.edit_bones.new('tail_1'); t1.head = gp + GP * 0.012; t1.tail = gp + Vector((0, 0.06, -0.07)); t1.parent = A.edit_bones['head']
t2 = A.edit_bones.new('tail_2'); t2.head = t1.tail; t2.tail = t1.tail + Vector((0, 0.01, -0.12)); t2.parent = t1
bpy.ops.object.mode_set(mode='OBJECT')
def tailw(o):
    o.vertex_groups.clear()
    for v in o.data.vertices:
        d = (v.co - gp).length; a = max(0, min(1, (d - 0.01) / 0.05)); b = max(0, min(1, (d - 0.07) / 0.09)); setw(o, v.index, {'head': 1 - a, 'tail_1': a * (1 - b), 'tail_2': a * b})
def ponytail():
    objs = slick(GP); tl = []; L = 0.30 if not M else 0.20
    tie = torus(gp + GP * 0.010, GP, 0.0165, 0.0075); setmat(tie, bandM); objs.append(tie)
    for i in range(9):
        a = i / 8 * math.tau; r = 0 if i == 8 else 1; P = []; Nn = []; W = []; H = []; n = 14; ln = L * (1.0 if i == 8 else 0.80 + 0.17 * ((i * 5) % 4) / 3)
        for k in range(n + 1):
            t = k / n; s = t * ln; y = 0.085 * (1 - math.exp(-s / 0.07)); z = 0.018 * math.sin(min(1, s / 0.05) * math.pi / 2) - s * 0.86 * (1 - math.exp(-s / 0.05)); c = gp + GP * 0.008 + Vector((0, y, z))
            fat = 0.010 + 0.030 * math.sin(min(1, t * 1.5) * math.pi / 2) * (1 - t) ** 0.55; u = Vector((math.cos(a), math.sin(a) * 0.65, math.sin(a) * 0.55 * (1 - t))); P.append(c + u * fat * 0.62 * r); Nn.append((u if r else Vector((0, 1, 0.2))).normalized()); e = (1 - t) ** 0.55
            W.append(max(0.0008, (0.007 + 0.016 * min(1, t * 4)) * e)); H.append(max(0.0006, (0.005 + 0.009 * min(1, t * 4)) * e))
        q = clump(P, Nn, W, H, round_=1.6); tailw(q); tl.append(q)
    return finish(objs + tl, 'pony', tl)
hairs.append(ponytail())
def bun():
    G = direction(math.pi, 0.85); objs = slick(G); g = on(G, 0.030); tie = torus(on(G, 0.010), G, 0.024, 0.006); setmat(tie, bandM); objs.append(tie)
    q = Vector((0, 0, 1)).rotation_difference(G)
    for i in range(8):
        P = []; Nn = []; W = []; H = []
        for k in range(12):
            t = k / 11; a = i / 8 * math.tau + t * 1.5; th = 0.25 + t * 2.3; d = q @ Vector((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th) * 0.82)); P.append(g + d * 0.034); Nn.append(d.normalized()); W.append(0.004 + 0.0155 * math.sin(th)); H.append(0.0085)
        objs.append(clump(P, Nn, W, H))
    return finish(objs, 'bun')
hairs.append(bun())
def spikes(k, rows, ln, lift, wd, fwd, seed):
    random.seed(seed); objs = [buzzcap('tmp')]; objs[0].data.materials.clear(); setmat(objs[0], hm(k)); top_ = Vector((0, 0.12, 1)).normalized()
    for r, n in enumerate(rows):
        for i in range(n):
            a = (i + 0.5 * (r % 2) + random.uniform(-0.15, 0.15)) / n * math.tau; d0 = slerp(rootdir(a, 0.006), top_, r / len(rows) + 0.02); p = on(d0, 0.001); fr = max(0, math.cos(a)) * (1 - r / len(rows))
            fl = (slerp(d0, top_, 0.5) - d0).normalized() if (d0 - top_).length > 0.05 else Vector((0, 1, 0)); back = Vector((0, 1, 0.15)); flow = (fl * 0.6 + back * (0.9 if fwd == 0 else 0.3) + Vector((0.35, -fwd * (1 if a else 1), 0)) * (1 if fwd else 0)).normalized(); flow = (flow - d0 * flow.dot(d0)).normalized()
            L = ln * random.uniform(0.8, 1.25) * (1.15 if fr > 0.3 else 1) * (0.55 if p.z < TOPZ - 0.075 * HK else 1); P = []; Nn = []; W = []; H = []; m = 7
            for q in range(m + 1):
                t = q / m; h_ = lift * L * math.sin(t * 1.9); c = p + flow * L * t + d0 * h_; dd = (c - C); s = on(dd); 
                if (c - C).length < (s - C).length + 0.004: c = on(dd, 0.004)
                P.append(c); Nn.append(dd.normalized()); e = (1 - t) ** 0.6; W.append(max(0.0008, wd * (0.65 + 0.7 * math.sin(min(1, t * 2) * math.pi / 2)) * e * 0.8)); H.append(max(0.0008, wd * 0.62 * e))
            objs.append(clump(P, Nn, W, H, m=4))
    return finish(objs, k)
hairs.append(spikes('swept', [15, 14, 11, 7, 3], 0.070, 0.38, 0.017, 0, 3))
hairs.append(spikes('messy', [16, 14, 11, 7, 3], 0.060, 0.30, 0.018, 0.9, 5))
def curly():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1); me = bpy.data.meshes.new('hair_curly'); 
    kill = []
    for v in bm.verts:
        d = v.co.normalized(); a = math.atan2(d.x, -d.y); s = on(d); up = (s.z - hairZ(a)) / HK
        c = noise.voronoi(d * 6.2)[0]; b = (0.55 - c[0]) * 0.030; f = max(0, min(1, (up + 0.004) / 0.035)); f = math.sqrt(f)
        v.co = s + d * ((0.030 + 0.012 * max(0, d.z)) * f + b * f + (-0.004 if f == 0 else 0)); 
        if up < -0.012: kill.append(v)
    bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(me); bm.free(); me.uv_layers.new(name='UVMap'); o = bpy.data.objects.new('hair_curly', me); coll.objects.link(o); shade(o); setmat(o, hm('curly')); rigid(o, 'head'); return o
hairs.append(curly())
if M: hairs.append(packhair('Hair_Beard', 'beard', False)); hairs[-1].name = 'beard'; hairs[-1].data.materials[0].name = 'beard'
for o in hairs: ao(o, [o, body], n=14, dist=0.05, lo=0.35, pw=1.3)
parts += hairs
undercut()
# scalp tint under the hair
ca = body.data.color_attributes['Color']
for i, v in enumerate(body.data.vertices):
    if v.co.z > HP.z + 0.05:
        d = v.co - C; a = math.atan2(d.x, -d.y); k = max(0, min(1, (v.co.z - hairZ(a) + 0.002) / 0.012)); r = (on(d) - C).length
        if d.length > r + 0.012: k = 0
        ca.data[i].color = (k, 1, 1, 1)
