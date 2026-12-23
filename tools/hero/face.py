# Expressions for hero.py: shape keys on the skin, the brows and a small open-mouth piece.
f0 = Vector((0, 0, 1.6225 if M else 1.584)); MZ = hw(f0).z; MW = 0.026 * HK
EZ = hw(Vector((0, 0, 1.699 if M else 1.656))).z; EX = 0.0325 * HK if M else 0.033 * HK
eyeb = bvh(eyes); skb = bvh(body)
my = skb.ray_cast(Vector((0, -0.6, MZ)), Vector((0, 1, 0)))[0].y
def key(o, n):
    if not o.data.shape_keys: o.shape_key_add(name='Basis')
    k = o.shape_key_add(name=n, from_mix=False); k.value = 0.0; return k
g2 = lambda dx, dz, sx, sz: math.exp(-(dx / sx) ** 2 - (dz / sz) ** 2)
sm = lambda x: max(0, min(1, x)) ** 2 * (3 - 2 * max(0, min(1, x)))
def morph(o, n, f):
    k = key(o, n)
    for i, v in enumerate(o.data.vertices): k.data[i].co = v.co + f(v.co)
front = lambda c: c.y < HP.y - 0.02 and c.z > HP.z - 0.03
def f_blink(c):
    if not front(c): return Vector()
    dx = abs(c.x) - EX; dz = c.z - EZ; lat = 1 - sm((abs(dx) - 0.0135 * HK) / (0.0060 * HK)); zc = EZ - 0.0066 * HK * EYE_K[1] + TILT * dx
    KZ = HK * EYE_K[1]
    if lat <= 0 or dz < -0.012 * KZ or dz > 0.026 * KZ: return Vector()
    if dz < -0.0045 * KZ:             # the lower lid comes up to meet it
        w = lat * sm((dz + 0.012 * KZ) / (0.0055 * KZ)); r = eyeb.ray_cast(Vector((c.x, -0.6, c.z + 0.0013 * HK * w)), Vector((0, 1, 0))); return Vector((0, (min(c.y, r[0].y - 0.0014) - c.y) * w if r[0] is not None else 0, 0.0013 * HK * w))
    w = lat * (1 - sm((dz - 0.0125 * KZ) / (0.0125 * KZ))); nz = c.z + (zc - c.z) * w; r = eyeb.ray_cast(Vector((c.x, -0.6, nz)), Vector((0, 1, 0))); y = c.y
    if r[0] is not None and w > 0.05: y = min(c.y, r[0].y - 0.0016)
    return Vector((0, (y - c.y) * min(1, w * 1.6), nz - c.z))
def mouth(c, up, out_, y=0.0):
    if not front(c): return Vector()
    s = 1 if c.x > 0 else -1; q = g2(abs(c.x) - MW, c.z - MZ, 0.013 * HK, 0.014 * HK); ck = g2(abs(c.x) - MW * 1.55, c.z - (MZ + 0.024 * HK), 0.016 * HK, 0.016 * HK)
    return Vector((s * out_ * q, y * q + 0.25 * up * q - 0.35 * abs(up) * ck * (1 if up > 0 else 0), up * q + (0.35 * up * ck if up > 0 else 0)))
def f_smile(c): return mouth(c, 0.0068 * HK, 0.0050 * HK, 0.003)
def f_frown(c):
    if not front(c): return Vector()
    b = g2(abs(c.x) - 0.014 * HK, c.z - (EZ + 0.016 * HK), 0.012 * HK, 0.010 * HK); return mouth(c, -0.0050 * HK, -0.0005) + Vector((0, 0, -0.0035 * HK * b))
def f_effort(c):
    if not front(c): return Vector()
    b = g2(abs(c.x) - 0.016 * HK, c.z - (EZ + 0.016 * HK), 0.014 * HK, 0.010 * HK); lid = f_blink(c) * 0.22; m = mouth(c, 0.0012 * HK, 0.0060 * HK, 0.002); up = g2(c.x, c.z - (MZ + 0.006 * HK), MW, 0.006 * HK); lo_ = g2(c.x, c.z - (MZ - 0.007 * HK), MW, 0.006 * HK)
    return m + lid + Vector((0, 0, -0.0045 * HK * b + 0.0022 * HK * (up - lo_)))
def f_shout(c):
    if not front(c): return Vector()
    t = sm((MZ + 0.001 - c.z) / (0.010 * HK)) * sm(1.5 - abs(c.x) / (0.045 * HK)) * sm((c.z - (MZ - 0.075 * HK)) / (0.030 * HK)); up = g2(c.x, c.z - (MZ + 0.005 * HK), MW, 0.007 * HK); q = g2(abs(c.x) - MW, c.z - MZ, 0.012 * HK, 0.014 * HK)
    return Vector((-0.004 * HK * q * (1 if c.x > 0 else -1), 0.004 * t, -0.0165 * HK * t + 0.0030 * HK * up))
# at rest: calm and sure of themselves
bs_, bl_ = (0.02, 0.0) if M else (0.10, 0.0)
for v in body.data.vertices: v.co = v.co + f_smile(v.co) * bs_ - f_blink(v.co) * bl_
for i in lash: v = brows.data.vertices[i]; v.co = v.co - Vector((0, 0, f_blink(v.co).z * bl_))
# vertex colour of the skin, read by the game's shader: green = how open a point lies (eye sockets, nostrils, ears, between
# the fingers: less), blue = 0 where the lips meet and behind them
ca = body.data.color_attributes['Color']; tl = bvh(body); hid = set(); seam = set()
for i, v in enumerate(body.data.vertices):
    c = v.co
    if c.y < HP.y and abs(c.x) < 0.034 * HK and abs(c.z - MZ) < 0.013 * HK:
        r = tl.ray_cast(Vector((c.x, -0.6, c.z)), Vector((0, 1, 0)))
        if r[0] is not None and c.y - r[0].y > 0.0004: hid.add(i)
for e in body.data.edges:
    p, q = e.vertices
    if (p in hid) != (q in hid): seam.add(q if p in hid else p)
body.data.update(); dirs = []; nr = [v.normal.copy() for v in body.data.vertices]; op = []
for i in range(26): z = 1 - (i + 0.5) / 26; r = math.sqrt(1 - z * z); a = i * 2.399963; dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
for v, n in zip(body.data.vertices, nr):
    q = Vector((0, 0, 1)).rotation_difference(n); hit = tot = 0.0; p = v.co + n * 0.0012
    for d in dirs:
        w = d.z + 0.1; tot += w; r = tl.ray_cast(p, q @ d, 0.045)
        if r[0] is not None: hit += w * (1 - r[3] / 0.045) ** 0.6
    op.append(1 - hit / tot)
adj = [[] for _ in op]
for e in body.data.edges: p, q = e.vertices; adj[p].append(q); adj[q].append(p)
for _ in range(2): op = [(c * 2 + sum(op[j] for j in adj[i]) / max(1, len(adj[i]))) / 3 for i, c in enumerate(op)]
for i, c in enumerate(op): k = ca.data[i].color; ca.data[i].color = (k[0], max(0.0, min(1.0, (c - 0.12) / 0.80)), 0.0 if i in hid or i in seam else 1.0, 1)
print('LIPS', len(hid), len(seam), 'OPEN', round(min(op), 2), round(sum(op) / len(op), 2))
for n, f in (('blink', f_blink), ('smile', f_smile), ('frown', f_frown), ('effort', f_effort), ('shout', f_shout)): morph(body, n, f)
k = key(brows, 'blink')               # the lashes go down with the lid
for i, v in enumerate(brows.data.vertices):
    d = f_blink(v.co) if i in lash else Vector(); k.data[i].co = v.co + Vector((0, d.y - (0.0012 if d.length > 1e-5 else 0), d.z))
inner = lambda c: 1 - sm((abs(c.x) - 0.010 * HK) / (0.040 * HK))
morph(brows, 'smile', lambda c: Vector((0, 0, 0.0025 * HK))); morph(brows, 'frown', lambda c: Vector((0, 0, 0.0045 * HK * (inner(c) - 0.45))))
morph(brows, 'effort', lambda c: Vector((-0.002 * HK * inner(c) * (1 if c.x > 0 else -1), -0.0008, -0.0062 * HK * inner(c)))); morph(brows, 'shout', lambda c: Vector((0, 0, 0.0035 * HK)))
# open mouth: a dark cavity with a row of teeth, folded away behind the lips until it is needed
mouthM = mat('mouth', (0.13, 0.02, 0.02), rough=0.7, double=True); teethM = mat('teeth', (0.9, 0.88, 0.83), rough=0.35, double=True)
def mouthpiece():
    vs = []; fs = []; tgt = []; n = 20
    def ell(a, k, w, hu, hl): x = math.cos(a) * w * k; s = math.sin(a); return Vector((x, 0, (hu if s > 0 else hl) * s * k))
    for k in (1.0, 0.55, 0.0):
        for i in range(n): a = i / n * math.tau; b = ell(a, k, MW * 0.78, 0.0002, 0.0002); t = ell(a, k, MW * 0.74, 0.0035 * HK, 0.0150 * HK); vs.append(b); tgt.append(t)
    for r in range(2):
        for i in range(n): j = (i + 1) % n; fs.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    nm = len(fs); b0 = len(vs)
    for r in range(2):
        for i in range(9): x = (i / 8 * 2 - 1); vs.append(Vector((x * MW * 0.55, 0, 0))); tgt.append(Vector((x * MW * 0.58, -0.0008, (0.0030 * (1 - x * x * 0.5) if r == 0 else -0.0022 + 0.0012 * x * x) * HK)))
    for i in range(8): fs.append((b0 + i, b0 + i + 1, b0 + 10 + i, b0 + 9 + i))
    def place(p, dy):
        ys = [r[0].y for r in (skb.ray_cast(Vector((p.x, -0.6, MZ + q * HK)), Vector((0, 1, 0))) for q in (-0.010, -0.006, -0.003, 0, 0.003, 0.006)) if r[0] is not None]
        y = (min(ys) if dy < 0 else max(ys)) if ys else my; return Vector((p.x, y + dy + p.y, MZ + p.z))
    o = meshobj('mouth', [place(v, 0.015) for v in vs], fs, [(0, 0)] * len(vs)); shade(o); setmat(o, mouthM, teethM)
    for i, p in enumerate(o.data.polygons): p.material_index = 0 if i < nm else 1
    for name, amt in (('shout', 1.0), ('effort', 0.32)):
        k = key(o, name)
        for i, t in enumerate(tgt): k.data[i].co = place(Vector((t.x, t.y, t.z * amt + (0.0018 * HK if amt < 1 else 0))), -0.0060 if amt == 1 else -0.0030)
    rigid(o, 'head'); return o
mp = mouthpiece()
for o in [body, eyes, brows, mp] + parts: bind(o)
