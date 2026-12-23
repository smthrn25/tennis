# Sculpting for hero.py, done before anything is built on the body: grown-up, athletic faces (small, sharp eyes under a
# low brow, clear cheekbones and jaw). Coordinates are relative to the head bone in units of the pack's own head:
# x side, y depth (- = front), z up.
g1 = lambda d, s: math.exp(-(d / s) ** 2)
ss = lambda x: max(0.0, min(1.0, x)) ** 2 * (3 - 2 * max(0.0, min(1.0, x)))
EYE = (0.0337, 0.0988) if M else (0.0345, 0.1065)
EYE_K = (0.98, 0.84) if M else (1.00, 0.90)            # how wide and how high the lids open, next to the pack's
TILT = 0.055 if M else 0.095                          # the outer corner of the eye sits higher than the inner one
BALL_K = 0.95 if M else 0.97                          # the eyeball itself stays round
NOSE_Z, MOUTH_Z = (0.0566, 0.0227) if M else (0.0670, 0.0344)
def ball(q):
    s = 1 if q.x >= 0 else -1; c = Vector((s * EYE[0], 0, EYE[1])); return Vector((c.x + (q.x - c.x) * BALL_K, q.y, c.z + (q.z - c.z) * BALL_K))
def sculpt(q):
    x, y, z = q; s = 1 if x >= 0 else -1; a = abs(x)
    # ears: smaller and closer to the head
    w = ss((y + 0.022) / 0.014) * ss((a - 0.066) / 0.010) * ss((z - 0.03) / 0.01) * ss((0.135 - z) / 0.01); a -= (a - 0.066) * 0.30 * w; z -= (z - 0.088) * 0.12 * w; y -= (y - 0.0) * 0.10 * w
    if y > 0.09: return Vector((s * a, y, z))
    fr = ss((0.02 - y) / 0.05)                                            # 1 on the face, 0 toward the ears
    # brow: the ridge stands out a little over the eye
    w = fr * g1(z - EYE[1] - 0.016, 0.010) * ss((0.060 - a) / 0.02) * ss((a - 0.006) / 0.010); y -= (0.0016 if M else 0.0002) * w; z -= (0.0012 if M else 0.0) * w
    # the lids: narrower, the outer corner a little higher than the inner one
    dx, dz = a - EYE[0], z - EYE[1]; w = fr * (1 - ss((math.hypot(dx / 1.25, dz) - 0.012) / 0.014)); a = EYE[0] + dx * (1 + (EYE_K[0] - 1) * w); z = EYE[1] + dz * (1 + (EYE_K[1] - 1) * w) + TILT * dx * w
    # nose: a straight, slim bridge, a smaller tip, narrower wings
    w = fr * ss((0.028 - a) / 0.014) * ss((z - NOSE_Z + 0.020) / 0.012) * ss((EYE[1] + 0.012 - z) / 0.02); a *= 1 - (0.13 if M else 0.19) * w
    w = fr * g1(a, 0.013) * g1(z - NOSE_Z, 0.012); y += (0.0010 if M else 0.0042) * w; z += (-0.0004 if M else 0.0012) * w
    w = fr * g1(a, 0.008) * g1(z - NOSE_Z - 0.020, 0.014); y -= (0.0012 if M else 0.0004) * w
    # cheekbones out, the cheeks under them in
    w = fr * g1(z - EYE[1] + 0.021, 0.013) * g1(a - 0.060, 0.016); a += (0.0022 if M else 0.0016) * w; y -= (0.0012 if M else 0.0014) * w
    w = fr * g1(z - MOUTH_Z - 0.018, 0.016) * g1(a - 0.050, 0.016); a -= (0.0034 if M else 0.0030) * w; y += (0.0022 if M else 0.0018) * w
    # jaw: a corner below the ear, a firm chin
    w = g1(z - MOUTH_Z + 0.006, 0.017) * ss((a - 0.030) / 0.016) * ss((0.022 - y) / 0.02) * ss((y + 0.066) / 0.03); a += (0.0050 if M else 0.0006) * w; z -= (0.0022 if M else 0.0004) * w
    if not M: w = ss((MOUTH_Z + 0.012 - z) / 0.040) * ss((z + 0.045) / 0.04) * ss((-0.02 - y) / 0.05); a *= 1 - 0.060 * w
    cz = MOUTH_Z - 0.028; w = fr * g1(z - cz, 0.013) * ss((0.034 - a) / 0.016) * ss((-0.055 - y) / 0.02); y -= (0.0040 if M else 0.0026) * w; z -= (0.0026 if M else 0.0010) * w; a *= 1 + (0.10 if M else -0.02) * w
    w = fr * g1(a, 0.016) * g1(z - MOUTH_Z + 0.0135, 0.0050); y += (0.0014 if M else 0.0010) * w                 # the dip between lip and chin
    # mouth: a little narrower, level
    w = fr * ss((0.040 - a) / 0.014) * g1(z - MOUTH_Z, 0.012); a *= 1 - (0.05 if M else 0.08) * w
    w = fr * ss((0.024 - a) / 0.012) * g1(z - MOUTH_Z, 0.0085); y -= (-0.0006 if M else 0.0010) * w
    return Vector((s * a, y, z))
H0, HU = B0['head'], HEAD_K
rel = lambda p: (p - H0) / HU
def skin_y(tree, x, z):
    r = tree.ray_cast(H0 + Vector((x, -0.5, z)) * HU, Vector((0, 1, 0))); return None if r[0] is None else (r[0].y - H0.y) / HU
t0 = bvh(body); bq = [rel(v.co) for v in brows.data.vertices]; gap = []
for q in bq: y = skin_y(t0, q.x, q.z); gap.append(-0.001 if y is None else q.y - y)
for v in eyes.data.vertices: v.co = H0 + ball(rel(v.co)) * HU
eyes.data.update(); eb = bvh(eyes)
def before_ball(p, d):
    """a point of the lids lies in front of the eyeball, never in it"""
    q = rel(p); a = abs(q.x) - EYE[0]
    if q.y < 0 and abs(a) < 0.024 and abs(q.z - EYE[1]) < 0.018:
        r = eb.ray_cast(Vector((p.x, H0.y - 0.6, p.z)), Vector((0, 1, 0)))
        if r[0] is not None and p.y > r[0].y - d * HU and p.y < r[0].y + 0.006 * HU: return Vector((p.x, r[0].y - d * HU, p.z))
    return p
for v in body.data.vertices:
    q = rel(v.co)
    if q.z > -0.05: v.co = before_ball(H0 + sculpt(q) * HU, 0.0009)
t1 = bvh(body)
# brows: a little thinner than the pack's, low and straight over the eye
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
        L = [w.z for k in lash for w in (bq[k],) if abs(w.x - q.x) < 0.0025]; lo_ = min(L); hi_ = max(L); kz = 0.8 if M else 0.52; kz += (1 - kz) * ss((hi_ - lo_ - 0.0045) / 0.004); t = sculpt(Vector((q.x, q.y, lo_ + (q.z - lo_) * kz))); v.co = before_ball(H0 + t * HU, 0.0018); continue
    a = abs(q.x); c = mid(q.x); z = c + (q.z - c) * (0.84 if M else 0.60)
    z += (-0.0004 if M else 0.0022) + (0.02 if M else 0.04) * (0.034 - a); x = q.x * (0.98 if M else 1.0)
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
