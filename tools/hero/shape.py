# Sculpting for hero.py, done before anything is built on the body: friendlier, cleaner faces. Coordinates are
# relative to the head bone in units of the pack's own head: x side, y depth (- = front), z up.
g1 = lambda d, s: math.exp(-(d / s) ** 2)
ss = lambda x: max(0.0, min(1.0, x)) ** 2 * (3 - 2 * max(0.0, min(1.0, x)))
EYE = (0.0337, 0.0988) if M else (0.0345, 0.1065); EYE_K = (1.10, 1.17) if M else (1.15, 1.25)
NOSE_Z, MOUTH_Z = (0.0566, 0.0227) if M else (0.0670, 0.0344)
def lid(q):
    """open the upper lid a little (skin and lashes, not the eyeball)"""
    a = abs(q.x); w = ss((0.02 - q.y) / 0.05) * g1(a - EYE[0], 0.013) * g1(q.z - EYE[1] - 0.0085 * EYE_K[1], 0.0055); return Vector((q.x, q.y - 0.0006 * w, q.z + (0.0010 if M else 0.0020) * w))
def sculpt(q):
    x, y, z = q; s = 1 if x >= 0 else -1; a = abs(x)
    if y > 0.09: return q
    fr = ss((0.02 - y) / 0.05)                                            # 1 on the face, 0 toward the ears
    # brow: a softer ridge, set a little higher above the eye
    w = fr * g1(z - EYE[1] - 0.021, 0.013) * ss((0.075 - a) / 0.02); y += (0.0020 if M else 0.0036) * w; z += (0.0020 if M else 0.0026) * w
    # bigger eyes (the eyeball, which is a shell just behind the lids, goes through the same field)
    dx, dz = a - EYE[0], z - EYE[1]; w = fr * (1 - ss((math.hypot(dx / 1.2, dz) - 0.014) / 0.020)); a = EYE[0] + dx * (1 + (EYE_K[0] - 1) * w); z = EYE[1] + dz * (1 + (EYE_K[1] - 1) * w) - (0.05 if M else 0.14) * dx * w
    # nose
    w = fr * ss((0.026 - a) / 0.012) * ss((z - NOSE_Z + 0.022) / 0.012) * ss((EYE[1] + 0.004 - z) / 0.02); a *= 1 - (0.06 if M else 0.09) * w
    w = fr * g1(a, 0.014) * g1(z - NOSE_Z, 0.014); y += (0.0015 if M else 0.0036) * w; z += (0.0006 if M else 0.0012) * w
    # jaw and chin
    w = ss((MOUTH_Z + 0.022 - z) / 0.045) * ss((z + 0.045) / 0.04) * ss((0.055 - y) / 0.05); a *= 1 - (0.035 if M else 0.085) * w
    w = fr * g1(z - MOUTH_Z - 0.036, 0.016) * g1(a - 0.047, 0.018); a += (0.0004 if M else 0.0018) * w; y -= (0.0 if M else 0.0018) * w      # cheeks
    # mouth: corners up a touch, fuller lips
    w = fr * g1(a - 0.0215, 0.009) * g1(z - MOUTH_Z, 0.010); z += (0.0019 if M else 0.0030) * w
    w = fr * ss((0.024 - a) / 0.012) * g1(z - MOUTH_Z, 0.0085); y -= (0.0006 if M else 0.0018) * w
    return Vector((s * a, y, z))
H0, HU = B0['head'], HEAD_K
rel = lambda p: (p - H0) / HU
def skin_y(tree, x, z):
    r = tree.ray_cast(H0 + Vector((x, -0.5, z)) * HU, Vector((0, 1, 0))); return None if r[0] is None else (r[0].y - H0.y) / HU
t0 = bvh(body); bq = [rel(v.co) for v in brows.data.vertices]; gap = []
for q in bq: y = skin_y(t0, q.x, q.z); gap.append(-0.001 if y is None else q.y - y)
for o in (body, eyes):
    for v in o.data.vertices:
        q = rel(v.co)
        if q.z > -0.05: v.co = H0 + (lid(sculpt(q)) if o is body else sculpt(q)) * HU
t1 = bvh(body)
# brows: thinner, higher, and level instead of drawn down toward the nose
# (the woman's mesh also holds her lashes: separate pieces that follow the eye instead)
par = list(range(len(bq)))
def root(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for e in brows.data.edges: a, b = map(root, e.vertices); par[a] = b
isl = {}
for i in range(len(bq)): isl.setdefault(root(i), []).append(i)
lash = set()
for L in isl.values():
    zc = sum(bq[i].z for i in L) / len(L); print('BROW piece', len(L), round(zc, 4), round(min(abs(bq[i].x) for i in L), 4), round(max(abs(bq[i].x) for i in L), 4))
    if zc < EYE[1] + 0.013: lash.update(L)
bins = {}
for i, q in enumerate(bq):
    if i not in lash: bins.setdefault(int(abs(q.x) / 0.004), []).append(q.z)
mid = lambda x: (lambda L: (min(L) + max(L)) / 2)([z for d in (-1, 0, 1) for z in bins.get(int(abs(x) / 0.004) + d, [])])
for i, (v, q, g) in enumerate(zip(brows.data.vertices, bq, gap)):
    if i in lash:
        L = [w.z for k in lash for w in (bq[k],) if abs(w.x - q.x) < 0.0025]; lo_ = min(L); hi_ = max(L); kz = 0.8 if M else 0.6; kz += (1 - kz) * ss((hi_ - lo_ - 0.0045) / 0.004); t = sculpt(Vector((q.x, q.y, lo_ + (q.z - lo_) * kz))); v.co = H0 + lid(t) * HU; continue
    a = abs(q.x); c = mid(q.x); z = c + (q.z - c) * (0.72 if M else 0.55)
    z += (0.0042 if M else 0.0050) + (0.10 if M else 0.13) * (0.034 - a); x = q.x * (1.0 if M else 1.02)
    y = skin_y(t1, x, z); v.co = H0 + Vector((x, (y if y is not None else q.y - g) + g * 0.8 - 0.0003, z)) * HU
for o in (body, eyes, brows): o.data.update()
# the inside of the mouth lies right behind the closed lips and could show through them: push it back
t1 = bvh(body); n_in = 0
for v in body.data.vertices:
    q = rel(v.co)
    if q.y < 0 and abs(q.x) < 0.032 and abs(q.z - MOUTH_Z) < 0.014:
        y = skin_y(t1, q.x, q.z)
        if y is not None and q.y - y > 0.00025: v.co.y += (0.0055 + 0.3 * (q.y - y)) * HU; n_in += 1
body.data.update(); print('MOUTH inside', n_in)
