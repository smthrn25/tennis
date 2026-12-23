# The mouth for face.py: it really opens. The pack's heads have a flat pocket behind the lips; here the mesh round it is
# made finer, every point learns whether it belongs to the upper or the lower lip, the lower jaw turns about its joint in
# front of the ear, and inside stand two rows of teeth and a tongue.
LB = 0.030 * HK                                          # how far round the mouth the mesh is refined
def dijkstra(adj, co, seeds, ok):
    import heapq
    D = {}; Q = [(0.0, i, l) for i, l in seeds]; heapq.heapify(Q); lab = {}
    while Q:
        d, i, l = heapq.heappop(Q)
        if i in D: continue
        D[i] = d; lab[i] = l
        for j in adj[i]:
            if j not in D and ok(j): heapq.heappush(Q, (d + (co[i] - co[j]).length, j, l))
    return D, lab
def adjacency(me):
    a = [[] for _ in me.vertices]
    for e in me.edges: p, q = e.vertices; a[p].append(q); a[q].append(p)
    return a
def lips(me):
    """which points lie in the pocket, which on its rim (where the lips meet), and which side each belongs to (+1 lower, -1 upper)"""
    co = [v.co.copy() for v in me.vertices]; adj = adjacency(me); tl = bvh(body); near = lambda c: c.y < HP.y and abs(c.x) < 0.034 * HK and abs(c.z - MZ) < 0.014 * HK; hid = set()
    for i, c in enumerate(co):
        if near(c):
            r = [q[0].y for q in (tl.ray_cast(Vector((c.x, -0.6, c.z + d * 0.001)), Vector((0, 1, 0))) for d in (0, -1.6, -0.8, 0.8, 1.6)) if q[0] is not None]
            if r and (c.y - r[0] > 0.0004 or c.y - min(r) > 0.006): hid.add(i)      # (the lips do not quite touch: a look through the gap also reaches the pocket)
    rim = {j for i in hid for j in adj[i] if j not in hid}
    big = lambda i: abs(co[i].x) < 0.05 * HK and abs(co[i].z - MZ) < 0.03 * HK and co[i].y < HP.y - 0.02
    at = lambda z: min((i for i in range(len(co)) if i not in hid and big(i)), key=lambda i: abs(co[i].x) * 3 + abs(co[i].z - MZ - z))
    _, side = dijkstra(adj, co, [(at(0.0060 * HK), -1), (at(-0.0060 * HK), 1)], lambda j: big(j) and j not in hid)
    _, inn = dijkstra(adj, co, [(i, side.get(i, 1)) for i in rim], lambda j: j in hid)
    side.update({i: l for i, l in inn.items() if i in hid}); return co, adj, hid, rim, side
co0, adj0, hid0, rim0, side0 = lips(body.data)
ring = [sum(1 for j in adj0[i] if j in rim0) for i in rim0]
print('RIM', len(rim0), 'pocket', len(hid0), 'neighbours on the rim', min(ring), max(ring))

# one step of Loop subdivision, only here; the rim stays a sharp line
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table(); bm.faces.ensure_lookup_table()
inside = lambda v: v.index in hid0 or (v.co.y < HP.y - 0.02 and (v.co.x / (0.036 * HK)) ** 2 + ((v.co.z - MZ) / (0.019 * HK)) ** 2 < 1)
reg = {f for f in bm.faces if all(inside(v) for v in f.verts)}; ed = {e for f in reg for e in f.edges}; new = {}; mid = {}
crease = lambda e: e.verts[0].index in rim0 and e.verts[1].index in rim0 and any(any(v.index in hid0 for v in f.verts) for f in e.link_faces) and any(not any(v.index in hid0 for v in f.verts) for f in e.link_faces)
kr = lambda c: tuple(round(x * 2e5) for x in c)
for e in ed:
    a, b = e.verts; m = (a.co + b.co) / 2; p = m.copy()
    if len(e.link_faces) == 2 and all(f in reg for f in e.link_faces) and not crease(e):
        o = [v for f in e.link_faces for v in f.verts if v not in e.verts]
        if len(o) == 2: p = (a.co + b.co) * 0.375 + (o[0].co + o[1].co) * 0.125
    mid[kr(m)] = (p, a.index, b.index)
for v in {v for f in reg for v in f.verts}:
    if not all(f in reg for f in v.link_faces): continue
    if v.index in rim0:
        c = [e.other_vert(v).co for e in v.link_edges if crease(e)]
        if len(c) == 2: new[v] = v.co * 0.75 + (c[0] + c[1]) * 0.125
        continue
    n = len(v.link_edges); be = 3 / (8 * n) if n > 3 else 3 / 16; s = Vector()
    for e in v.link_edges: s += e.other_vert(v).co
    new[v] = v.co * (1 - n * be) + s * be
new = {v.index: c for v, c in new.items()}; n0 = len(bm.verts); bmesh.ops.subdivide_edges(bm, edges=list(ed), cuts=1, use_grid_fill=True); bm.verts.ensure_lookup_table(); bm.verts.index_update(); org = {}
for i in range(n0, len(bm.verts)):
    h = mid.get(kr(bm.verts[i].co))
    if h: org[i] = h[1:]; new[i] = h[0]
for i, c in new.items(): bm.verts[i].co = c
for f in [f for f in bm.faces if len(f.verts) > 3]:      # the faces next door, some of whose edges were halved: cut from the new point, or a face without any area is left lying along the edge
    m = [k for k, v in enumerate(f.verts) if v.index >= n0]; vs = list(f.verts); n = len(vs)
    if len(m) == 1: bmesh.utils.face_split(f, vs[m[0]], vs[(m[0] + 2) % n])
    elif len(m) > 1: bmesh.utils.face_split(f, vs[m[0]], vs[m[1]])
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); print('no area', sum(1 for f in bm.faces if f.calc_area() < 1e-10)); bm.to_mesh(body.data); bm.free(); cn = body.data.attributes.get('custom_normal'); touched = set(new)
if cn:                                                   # (for whole points at a time: all the corners round one share their normal)
    for _ in range(2): touched |= {v for p in body.data.polygons if any(v in touched for v in p.vertices) for v in p.vertices}
    for l in body.data.loops:
        if l.vertex_index in touched: cn.data[l.index].value = (0, 0)
body.data.update()
print('MOUTH refined', n0, '->', len(body.data.vertices), 'known', len(org))
# the finer points inherit where they belong
pocket = set(hid0); rim = set(rim0); side = dict(side0)
for i, (a, b) in org.items():
    ra, rb, pa, pb = a in rim0, b in rim0, a in hid0, b in hid0
    if pa or pb: pocket.add(i)
    sa, sb = side0.get(a), side0.get(b); side[i] = sa if sa == sb else (0 if sa and sb else (sa or sb or 0))
adj = adjacency(body.data); co = [v.co.copy() for v in body.data.vertices]
for i, (a, b) in org.items():                            # on the rim: between two points of it, next to the pocket and to the outside
    if a in rim0 and b in rim0 and any(j in pocket for j in adj[i]) and any(j not in pocket and j not in rim for j in adj[i]) and i not in pocket: rim.add(i)
XC = max(abs(co[i].x) for i in rim); rimx = sorted({(round(abs(co[i].x), 5), co[i].z, co[i].y) for i in rim})
def along(k):
    """the line where the lips meet: its height (k=1) or depth (k=2) at |x|"""
    xs = [q[0] for q in rimx]
    def f(x):
        x = min(abs(x), XC); num = den = 0.0
        for q in rimx: w = math.exp(-((q[0] - x) / 0.0016) ** 2) + 1e-9; num += w * q[k]; den += w
        return num / den
    return f
ZL, YL = along(1), along(2); zc = ZL(XC); print('LINE corner', round(XC, 4), 'heights', [round((ZL(x) - MZ) * 1000, 2) for x in (0, 0.006, 0.012, 0.018, XC)], 'depths', [round((YL(x) - YL(0)) * 1000, 2) for x in (0, 0.006, 0.012, 0.018, XC)])

# ---- how far each point goes with the lower jaw (0 .. 1)
HGY, HGZ = H0.y - 0.004 * HU, H0.z + 0.074 * HU        # the joint
prof = lambda x: math.sqrt(max(0.0, 1 - min(1.0, abs(x) / XC) ** 2.3))
def jaw_w(i, c):
    if c.y > HGY + 0.012 or c.z > MZ + 0.045 * HK: return 0.0
    ax = abs(c.x); e = prof(ax); s = side.get(i); d = (c.z - ZL(ax)); s = s if s is not None else (-1 if d > 0 else 1)
    if i in pocket: return 0.5 + 0.5 * s * e
    w = (0.012 + 0.020 * sm((ax - XC) / 0.026)) * HK; j = 0.5 + 0.5 * s * (e + (1 - e) * sm(abs(d) / w))
    chin = MZ - 0.050 * HK; back = sm((HGY - 0.004 - c.y) / (0.060 * HK)); neck = 1 - sm((chin - c.z) / (0.030 * HK)) * sm((c.y + 0.090 * HK - H0.y) / (0.030 * HK)); return j * back * neck
JW = [jaw_w(i, c) for i, c in enumerate(co)]
def turn(c, a, back=0.72):
    """a point carried by the jaw opened by a (rad); the joint slides forward as it opens, so it goes back less than on a pure hinge"""
    y, z = c.y - HGY, c.z - HGZ; q = Vector((c.x, HGY + y * math.cos(a) - z * math.sin(a), HGZ + y * math.sin(a) + z * math.cos(a))); q.y = c.y + (q.y - c.y) * back; return q - c
near_lip = lambda i, c, s, r: (math.exp(-(max(0.0, (c.z - ZL(c.x)) * -s) / r) ** 2) if side.get(i, 0) == s or side.get(i) == 0 else 0.0) if c.y < HP.y - 0.02 and abs(c.x) < XC * 1.5 else 0.0
def depth(i, c): return max(0.0, c.y - YL(c.x)) if i in pocket else 0.0
def part(i, c, up, lo):
    """lift the upper lip by `up`, lower the lower lip by `lo` (more in the middle than at the corners)"""
    e = prof(abs(c.x)) ** 0.8; k = 1 - 0.55 * sm(depth(i, c) / 0.018); return Vector((0, 0, up * e * near_lip(i, c, -1, 0.0085 * HK) * k - lo * e * near_lip(i, c, 1, 0.0085 * HK) * k))
def corners(i, c, out_, up, back=0.0):
    if c.y > HP.y - 0.02: return Vector()
    s = 1 if c.x > 0 else -1; q = g2(abs(c.x) - XC, c.z - zc, 0.0145 * HK, 0.0150 * HK); return Vector((s * out_ * q, back * q, up * q))
JA_S, JA_E, JA_G = 0.235, 0.060, 0.030                  # how far the jaw drops: a shout, a stroke, a wide smile (rad)
def m_shout(i, c): return turn(c, JA_S * JW[i]) + part(i, c, 0.0034 * HK, 0.0010 * HK) + corners(i, c, -0.0018 * HK, 0.0016 * HK) + f_blink(c) * 0.10 + Vector((0, 0.016 * HK * sm((depth(i, c) - 0.008) / 0.016), 0))      # (the back of the mouth makes room for the tongue)
def m_effort(i, c):
    b = g2(abs(c.x) - 0.016 * HK, c.z - (EZ + 0.016 * HK), 0.014 * HK, 0.010 * HK) if front(c) else 0; w = g2(abs(c.x) - 0.014 * HK, c.z - (MZ + 0.030 * HK), 0.009 * HK, 0.010 * HK) if front(c) else 0
    return turn(c, JA_E * JW[i]) + part(i, c, 0.0030 * HK, 0.0026 * HK) + corners(i, c, 0.0052 * HK, 0.0010 * HK, 0.0030 * HK) + f_blink(c) * 0.22 + Vector((0, 0, -0.0045 * HK * b + 0.0014 * HK * w))
def m_grin(i, c): return turn(c, JA_G * JW[i]) + part(i, c, 0.0036 * HK, 0.0012 * HK) + corners(i, c, 0.0030 * HK, 0.0010 * HK, 0.0018 * HK)

# ---- teeth and tongue: one small mesh, coloured by its vertices (dark where the light does not reach)
def mouthpiece():
    vs = []; fs = []; col = []; jw = []; tw = []; z0 = ZL(0); y0 = YL(0); dk = lambda c, k: tuple(q * k for q in c)
    IV = (0.66, 0.60, 0.49); GUM = (0.40, 0.13, 0.12); TON = (0.44, 0.13, 0.12)
    arch = lambda x: 0.0155 * (abs(x) / (0.0220 * HK)) ** 2.2 * HK                                   # how far back the row has come at x
    WID = [4.25, 3.35, 3.8, 3.5, 3.5, 5.0], [2.7, 3.0, 3.5, 3.5, 3.6, 5.2]                             # half the width of each tooth from the middle outwards (mm): upper, lower
    def row(up, dy, rows, jawk):
        X = []; x = 0.0                                                                                # columns: gap, shoulder, crown, shoulder, gap ...
        for t, w in enumerate(WID[0 if up else 1]):
            w *= 2e-3 * HK if up else 1.7e-3 * HK
            for q, g in ((0.0, 1.0), (0.09, 0.12), (0.5, -0.45), (0.91, 0.12)): X.append((x + q * w, g, t))
            x += w
            if x > 0.027 * HK: break
        X.append((x, 1.0, len(WID[0]))); X = [(-a, g, t) for a, g, t in reversed(X[1:])] + X; n = len(X); b = len(vs)
        for (h, back, c0, gap) in rows:
            for x, g, t in X:
                sh = 1 - 0.80 * sm((abs(x) - 0.010 * HK) / (0.016 * HK)); z = h * HK + (0.0016 if up else -0.0004) * HK * (abs(x) / (0.022 * HK)) ** 2
                if up and t == 1 and h < 0: z += 0.0006 * HK                                       # the second tooth is a little shorter
                if g > 0.9 and gap > 0: z += (0.0009 if up else -0.0007) * HK * (1 if (h < 0) == up else -1) * gap
                vs.append(Vector((x, y0 + (dy + back + 0.0007 * g * gap) * HK + arch(x), z0 + z))); col.append([q * sh * (1 - 0.62 * gap * (g > 0.9)) for q in c0]); jw.append(jawk); tw.append(0)
        for r in range(len(rows) - 1):
            for k in range(n - 1): q = b + r * n + k; fs.append((q, q + 1, q + n + 1, q + n))
    row(True, 0.0044, [(0.0105, 0.0022, dk(GUM, 0.35), 0), (0.0068, 0.0002, dk(GUM, 0.75), 0.4), (0.0062, 0.0, dk(IV, 0.62), 1), (0.0020, -0.0006, dk(IV, 0.88), 1), (-0.0026, 0.0, IV, 1), (-0.0031, 0.0009, dk(IV, 0.85), 0.8), (-0.0014, 0.0034, dk(IV, 0.35), 0)], 0.0)
    row(False, 0.0064, [(-0.0022, 0.0030, dk(IV, 0.3), 0), (-0.0010, 0.0010, dk(IV, 0.72), 0.8), (-0.0015, 0.0001, dk(IV, 0.86), 1), (-0.0050, 0.0, dk(IV, 0.72), 1), (-0.0072, 0.0004, dk(GUM, 0.6), 0.4), (-0.0088, 0.0016, dk(GUM, 0.4), 0)], 1.0)
    b = len(vs); nu, nv = 9, 7
    for v in range(nv):                                      # the tongue, from its tip backwards: it lies behind the lower teeth and stays up a little when the jaw drops
        q = v / (nv - 1); yy = y0 + (0.0092 + 0.0200 * q) * HK; ww = 0.0180 * HK * math.sqrt(max(0.10, 1 - (1 - min(1, q * 1.7 + 0.16)) ** 2)); top = (-0.0064 + 0.0050 * math.sin(min(1, q * 1.15) * math.pi * 0.72) - 0.0050 * max(0, q - 0.7) / 0.3) * HK
        for u in range(nu):
            s = u / (nu - 1) * 2 - 1; z = top - 0.0034 * HK * abs(s) ** 3.4 - 0.0007 * HK * math.exp(-(s / 0.16) ** 2) * (1 - q * 0.4); vs.append(Vector((s * ww, yy, z0 + z))); col.append(list(dk(TON, (1.0 - 0.72 * q) * (1 - 0.40 * abs(s) ** 2) * (1 - 0.18 * math.exp(-(s / 0.12) ** 2))))); jw.append(1.0); tw.append(1)
    for v in range(nv - 1):
        for u in range(nu - 1): q = b + v * nu + u; fs.append((q, q + 1, q + nu + 1, q + nu))
    o = meshobj('mouth', vs, fs, [(0, 0)] * len(vs)); shade(o); ca = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
    for i, c in enumerate(col): ca.data[i].color = (*[max(0, min(1, x)) for x in c], 1)
    setmat(o, mat('mouth', (1, 1, 1), rough=0.3, double=True))
    for name, a, t in (('shout', JA_S, 0.0066), ('effort', JA_E, -0.0022), ('grin', JA_G, -0.0010)):
        k = key(o, name)
        for i, v in enumerate(vs): k.data[i].co = v + turn(v, a * jw[i]) + Vector((0, 0, t * HK * tw[i]))
    rigid(o, 'head'); return o
