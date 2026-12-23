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
# at rest: calm and sure of themselves
bs_, bl_ = (0.02, 0.0) if M else (0.10, 0.0)
for v in body.data.vertices: v.co = v.co + f_smile(v.co) * bs_ - f_blink(v.co) * bl_
for i in lash: v = brows.data.vertices[i]; v.co = v.co - Vector((0, 0, f_blink(v.co).z * bl_))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mouth.py')).read())
# vertex colour of the skin, read by the game's shader: green = how open a point lies (eye sockets, nostrils, ears, between
# the fingers: less); blue = the way to the line where the lips meet: 0.5 on it, 1 from 6 mm outside, 0 from 12 mm inside the mouth
ca = body.data.color_attributes['Color']; tl = bvh(body); LN = [Vector((x, 0, ZL(x))) for x in [XC * (i / 20 - 1) for i in range(41)]]
def to_line(c):
    p = Vector((c.x, 0, c.z)); return min((lambda a, b: (p - a - (b - a) * max(0, min(1, (p - a).dot(b - a) / max(1e-12, (b - a).length_squared)))).length)(a, b) for a, b in zip(LN, LN[1:]))
def lip_b(i, c):
    if i in rim: return 0.5
    if i in pocket: return 0.5 - 0.5 * min(1, depth(i, c) / 0.012)
    if c.y > HP.y - 0.02 or abs(c.x) > 0.04 * HK or abs(c.z - MZ) > 0.02 * HK: return 1.0
    return 0.5 + 0.5 * min(1, to_line(c) / 0.006)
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
for i, c in enumerate(op):
    k = ca.data[i].color; g = max(0.0, min(1.0, (c - 0.12) / 0.80)); b = lip_b(i, co[i]); g = 1.0 if i in pocket else max(g, 0.92 - 0.30 * sm(((b - 0.5) * 2 - 0.4) / 0.6)) if b < 1 else g; ca.data[i].color = (k[0], g, b, 1)
print('OPEN', round(min(op), 2), round(sum(op) / len(op), 2))
for n, f in (('blink', f_blink), ('smile', f_smile), ('frown', f_frown)): morph(body, n, f)
for n, f in (('effort', m_effort), ('shout', m_shout), ('grin', m_grin)):
    k = key(body, n)
    for i, v in enumerate(body.data.vertices): k.data[i].co = v.co + f(i, v.co)
k = key(brows, 'blink')               # the lashes go down with the lid
for i, v in enumerate(brows.data.vertices):
    d = f_blink(v.co) if i in lash else Vector(); k.data[i].co = v.co + Vector((0, d.y - (0.0012 if d.length > 1e-5 else 0), d.z))
inner = lambda c: 1 - sm((abs(c.x) - 0.010 * HK) / (0.040 * HK))
def brow(n, f, lid=0.0):
    k = key(brows, n)
    for i, v in enumerate(brows.data.vertices):
        if i in lash: d = f_blink(v.co) * lid; k.data[i].co = v.co + Vector((0, d.y, d.z))      # (the lashes stay on the lids, whatever the brows do)
        else: k.data[i].co = v.co + f(v.co)
brow('smile', lambda c: Vector((0, 0, 0.0025 * HK))); brow('frown', lambda c: Vector((0, 0, 0.0045 * HK * (inner(c) - 0.45))))
brow('effort', lambda c: Vector((-0.002 * HK * inner(c) * (1 if c.x > 0 else -1), -0.0008, -0.0062 * HK * inner(c))), 0.22); brow('shout', lambda c: Vector((0, 0, 0.0035 * HK)), 0.10)
mp = mouthpiece()
for o in [body, eyes, brows, mp] + parts: bind(o)
