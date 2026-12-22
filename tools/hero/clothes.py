# Clothes, shoes and bands for hero.py (runs inside its namespace).
SH = bone('upperarm_l'); EL = bone('lowerarm_l'); WR = bone('hand_l'); NK = bone('neck_01'); HD = bone('head'); TH = bone('thigh_l'); KN = bone('calf_l'); AN = bone('foot_l')
skin_bvh = bvh(body)
def biggest(o):
    bm = bmesh.new(); bm.from_mesh(o.data); seen = {}; isl = []
    for v in bm.verts:
        if v in seen: continue
        st = [v]; seen[v] = 1; g = [v]
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w not in seen: seen[w] = 1; st.append(w); g.append(w)
        isl.append(g)
    isl.sort(key=len); bmesh.ops.delete(bm, geom=[v for g in isl[:-1] for v in g], context='VERTS'); bm.to_mesh(o.data); bm.free()
def edge(o, it):
    """even out the open edges"""
    bd = boundary(o); me = o.data; nb = {i: [] for i in bd}
    for e in me.edges:
        x, y = e.vertices
        if x in bd and y in bd: nb[x].append(y); nb[y].append(x)
    for _ in range(it):
        c = {i: (me.vertices[i].co * 2 + sum((me.vertices[j].co for j in nb[i]), Vector()) * (2 / max(1, len(nb[i])))) / 4 for i in bd if nb[i]}
        for i, q in c.items(): me.vertices[i].co = q
    me.update()
def planar(o, x0=0.46, z0=0.80, zs=0.78):
    """front of the garment in the left half of the texture, back in the right half"""
    me = o.data; uv = me.uv_layers[0]
    def wrap(c, fr):
        if x0 < 0.4:                  # shorts: round the outside of each leg, the side seam at the edge of the picture
            a = abs(c.x) - TH.x
            return c.x if a <= 0 else math.copysign(TH.x + math.atan2(a, max((TH.y - c.y) if fr else (c.y - TH.y), 1e-4)) * (x0 - TH.x) / (math.pi / 2), c.x)
        # below the armpits the picture goes round the body instead of being projected flat (stripes keep their width)
        t = max(0, min(1, (SH.z - 0.10 - c.z) / 0.07)) * (1 if abs(c.x) < 0.30 else 0) * (1 if x0 > 0.4 else 0); t = t * t * (3 - 2 * t); dy = 0.02 - c.y if fr else c.y - 0.02
        return c.x + (math.atan2(c.x, max(dy, 1e-4)) * (0.155 if M else 0.135) - c.x) * t
    for p in me.polygons:
        cy = sum((me.vertices[i].co.y for i in p.vertices)) / len(p.vertices); fr = (cy < 0.02 if p.center.z < SH.z - 0.10 else p.normal.y < 0) if x0 > 0.4 else cy < TH.y
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; u = (wrap(c, fr) + x0) / (2 * x0) * 0.5
            uv.data[li].uv = (u if fr else 1.0 - u, (c.z - z0) / zs)
def envelope(o, d, rounds=6, it=8, tree=None):
    for _ in range(rounds): smooth(o, it, 0.6); outside(o, tree or skin_bvh, d)
def folds(o, amp, fn):
    o.data.update(); nor = [v.normal.copy() for v in o.data.vertices]
    for v, n in zip(o.data.vertices, nor): v.co += n * amp * fn(v.co)
def top(name, sleeve, hem, rx, ry, cy, zfront, zback, d=0.012, loose=1.0):
    o = dup(body, name)
    def f(p):
        e = 1 - math.sqrt((p.x / rx) ** 2 + ((p.y - cy) / ry) ** 2)
        zc_ = zfront + (zback - zfront) * max(0, min(1, (p.y - cy + 0.03) / 0.07))
        return max(min(e * 0.09, p.z - zc_), hem - p.z, (abs(p.x) - sleeve) if p.z > 1.25 else abs(p.x) - 0.3, p.z - (NK.z + 0.07))
    cut(o, f); biggest(o); weld(o, 2e-4); subdiv(o); smooth(o, 14, 0.6); envelope(o, d, 7, 10)
    # hang from the chest and shoulder blades instead of following the waist
    zc = 1.30 if M else 1.25; rb = {}
    for v in o.data.vertices:
        if abs(v.co.z - zc) < 0.03 and abs(v.co.x) < 0.24:
            a = math.atan2(v.co.x, -(v.co.y - 0.02)); rb.setdefault(round(a / 0.2), []).append(math.hypot(v.co.x, v.co.y - 0.02))
    rk = lambda a: (lambda i, t: (1 - t) * rr(i) + t * rr(i + 1))(math.floor(a / 0.2), a / 0.2 - math.floor(a / 0.2))
    rr = lambda i: max(rb.get(i, [0])) if i in rb else max(max(rb.get(i - 1, [0.12])), max(rb.get(i + 1, [0.12])))
    tap = (0.90 if M else 0.80)
    for v in o.data.vertices:
        c = v.co
        if c.z < zc and abs(c.x) < 0.27:
            a = math.atan2(c.x, -(c.y - 0.02)); r = math.hypot(c.x, c.y - 0.02); t = (zc - c.z) / (zc - hem)
            k = 1 - (1 - tap) * min(1, t * 1.7) + 0.05 * max(0, t - 0.6) / 0.4; k = 1 + (k - 1) * loose
            r2 = max(r, rk(a) * k * loose + (1 - loose) * r); s = min(1, t * 6); r2 = r + (r2 - r) * s
            c.x = math.sin(a) * r2; c.y = 0.02 - math.cos(a) * r2
    # sleeves: a looser tube round the arm, opening toward the hem
    if sleeve > SH.x + 0.05:
        for v in o.data.vertices:
            c = v.co; t = (abs(c.x) - SH.x - 0.02) / (sleeve - SH.x - 0.02)
            if t > 0:
                dy, dz = c.y - SH.y, c.z - SH.z; r = math.hypot(dy, dz) or 1e-4; R = (0.069 if M else 0.053) + 0.009 * t; q = max(r, R) / r; q = 1 + (q - 1) * min(1, t * 3)
                c.y = SH.y + dy * q; c.z = SH.z + dz * q
    smooth(o, 4, 0.5); outside(o, skin_bvh, d)
    def fd(p):
        t = max(0, min(1, (zc - p.z) / (zc - hem))); a = math.atan2(p.x, -(p.y - 0.02))
        n1 = noise.noise(Vector((a * 2.6, p.z * 3.5, 1.7))); n2 = noise.noise(Vector((a * 5.5, p.z * 5 + a * 1.5, 7.3)))
        w = noise.noise(Vector((a * 1.5, p.z * 16, 3.1))) * math.exp(-((t - 0.62) / 0.22) ** 2)      # bunching at the waist
        s = noise.noise(Vector((p.x * 9, p.y * 22, p.z * 22))) if abs(p.x) > SH.x else 0
        pull = noise.noise(Vector((p.x * 14, p.z * 14 - abs(p.x) * 14, 5.0))) * max(0, 1 - ((abs(p.x) - 0.15) ** 2 + (p.z - 1.36) ** 2) / 0.02) * 0.7
        return t * (0.9 * n1 + 0.5 * n2) + 0.9 * w + 0.6 * s + pull
    folds(o, 0.004 * loose, fd); outside(o, skin_bvh, d * 0.7); smooth(o, 1, 0.3); edge(o, 12)
    nk = [o.data.vertices[i].co.copy() for i in boundary(o)]; nk = [c for c in nk if c.z > 1.2 and abs(c.x) < (0.14 if 'tee' in name else 0.16)]; kd = kdtree.KDTree(len(nk)); [kd.insert(c, i) for i, c in enumerate(nk)]; kd.balance()
    drape(o, lambda c: 1.0 - max(0, kd.find(c)[2] - 0.006) / 0.035, grow=(0.055 if M else 0.045) if 'tee' in name else 0.035, d=d * 0.55)
    planar(o); lowcopy(o); thicken(o, 0.005); shade(o); return o
SLV = SH.x + (0.165 if M else 0.12)
shirtM = mat('shirt', rough=0.85, double=True); shortsM = mat('shorts', rough=0.85, double=True); trimM = mat('trim', rough=0.8, double=True)
nx, ny, ncy = (0.083, 0.088, 0.035) if M else (0.074, 0.080, 0.032)
tee = top('top_tee', SLV, 0.90 if M else 0.955, nx, ny, ncy, NK.z - 0.12, NK.z + (0.03 if M else -0.015), loose=1.0 if M else 0.75); setmat(tee, shirtM); setmat(tee, mat('shirt_tee', nimg=bakefolds(tee), rough=0.85, double=True))
tank = top('top_tank', SH.x - 0.028 if M else SH.x - 0.036, 0.90 if M else 0.945, nx + 0.022, ny + 0.02, ncy, NK.z - 0.17, NK.z - (0.0 if M else 0.05), d=0.009, loose=0.95 if M else 0.35); setmat(tank, mat('shirt_tank', nimg=bakefolds(tank), rough=0.85, double=True))
def tube_on(o, sel, rad, mt, name, close=True):
    """a round piping along an open edge of a garment (collar rib, sleeve trim)"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    be = [e for e in bm.edges if e.is_boundary and sel(e.verts[0].co) and sel(e.verts[1].co)]; nb = {}
    for e in be: a, b = e.verts; nb.setdefault(a.index, []).append(b.index); nb.setdefault(b.index, []).append(a.index)
    # follow the edge both ways from each start, then join the pieces end to end (the edge can pinch and branch)
    frag = []; seen = set()
    for s in nb:
        if s in seen: continue
        L = [s]; seen.add(s)
        for _ in range(2):
            while True:
                nx_ = [j for j in nb[L[-1]] if j not in seen]
                if not nx_: break
                L.append(nx_[0]); seen.add(nx_[0])
            L.reverse()
        frag.append([bm.verts[i].co.copy() for i in L])
    frag.sort(key=len, reverse=True); loops = []
    while frag:
        L = frag.pop(0)
        while frag:
            best = min(((L[-1] - f[-k]).length, i, k) for i, f in enumerate(frag) for k in (0, 1))
            if best[0] > 0.03 or best[0] >= (L[-1] - L[0]).length: break
            f = frag.pop(best[1]); L += f[::-1] if best[2] else f
        if len(L) > 24: loops.append(L); print('LOOP', o.name, len(L), 'gap', round((L[0] - L[-1]).length, 4), 'z', round(L[0].z, 3))
    bm.free(); obs = []
    for L in loops:
        # resample evenly, smooth
        n = max(24, min(64, int(sum((L[i] - L[i - 1]).length for i in range(len(L))) / 0.011))); d = [0]
        for i in range(1, len(L) + 1): d.append(d[-1] + (L[i % len(L)] - L[i - 1]).length)
        P = []; j = 0
        for k in range(n):
            t = d[-1] * k / n
            while d[j + 1] < t: j += 1
            P.append(L[j].lerp(L[(j + 1) % len(L)], (t - d[j]) / max(1e-9, d[j + 1] - d[j])))
        for _ in range(3): P = [(P[i - 1] + P[i] * 2 + P[(i + 1) % n]) / 4 for i in range(n)]
        vs = []; fs = []; uvs = []; m = 7; cen = sum(P, Vector()) / n
        for i in range(n):
            t = (P[(i + 1) % n] - P[i - 1]).normalized(); u = (P[i] - cen); u = (u - t * u.dot(t)).normalized(); w = t.cross(u)
            for a in range(m): an = a / m * math.tau; vs.append(P[i] + u * math.cos(an) * rad[0] + w * math.sin(an) * rad[1]); uvs.append((i / n * 6, a / m))
        for i in range(n):
            for a in range(m): b = (a + 1) % m; i2 = (i + 1) % n; fs.append((i * m + a, i2 * m + a, i2 * m + b, i * m + b))
        q = meshobj(name, vs, fs, uvs); fixn(q); setmat(q, mt); shade(q); copyweights(q, body); obs.append(q)
    return obs
tr = tube_on(tee, lambda c: NK.z - 0.16 < c.z < NK.z + 0.06 and abs(c.x) < 0.14, (0.0055, 0.011), trimM, 't') + tube_on(tee, lambda c: abs(c.x) > SH.x + 0.04, (0.0055, 0.010), trimM, 't')
teetrim = join(tr, 'top_tee_trim')
tr = tube_on(tank, lambda c: 1.2 < c.z < NK.z + 0.05, (0.0045, 0.008), trimM, 't'); tanktrim = join(tr, 'top_tank_trim')
# polo collar: a folded strip standing on the neckline of the tee, open at the front
def neckloop(o):
    bm = bmesh.new(); bm.from_mesh(o.data); nb = {}
    for e in bm.edges:
        if e.is_boundary and all(NK.z - 0.16 < v.co.z < NK.z + 0.06 and abs(v.co.x) < 0.14 for v in e.verts):
            i, j = e.verts[0].index, e.verts[1].index; nb.setdefault(i, []).append(j); nb.setdefault(j, []).append(i)
    pts = [v.co.copy() for v in bm.verts]; bm.free(); s0 = min(nb, key=lambda i: pts[i].y); L = [s0]
    while True:
        n = [j for j in nb[L[-1]] if j not in L[-2:] and not (j == s0 and len(L) < 5)]
        if not n or n[0] == s0 or len(L) > 2000: break
        L.append(n[0])
    return [pts[i] for i in L]
def collar():
    L = neckloop(tee); n = 48; c = sum(L, Vector()) / len(L); ang = lambda p: math.atan2(p.x - c.x, -(p.y - c.y)) % math.tau
    if ang(L[len(L) // 4]) > math.pi: L.reverse()
    d = [0.0]
    for i in range(len(L)): d.append(d[-1] + (L[(i + 1) % len(L)] - L[i]).length)
    P = []; j = 0
    for i in range(n + 1):
        t = d[-1] * (0.02 + 0.96 * i / n)
        while d[j + 1] < t: j += 1
        P.append(L[j].lerp(L[(j + 1) % len(L)], (t - d[j]) / max(1e-9, d[j + 1] - d[j])))
    for _ in range(6): P = [P[0]] + [(P[i - 1] + P[i] * 2 + P[i + 1]) / 4 for i in range(1, n)] + [P[-1]]
    vs = []; fs = []; uvs = []; prof = ((-0.002, -0.004), (-0.006, 0.020), (-0.004, 0.031), (0.004, 0.034), (0.014, 0.024), (0.026, 0.004), (0.034, -0.010))
    for i, p in enumerate(P):
        u = Vector((p.x - c.x, p.y - c.y, 0)).normalized(); fr = abs(i / n * 2 - 1) ** 5
        for j, (o_, h) in enumerate(prof):
            f = max(0, j - 3) / 3; vs.append(p + u * (o_ + 0.004 * fr * f) + Vector((0, 0, h * (1 - 0.25 * fr) - 0.030 * fr * f))); uvs.append((i / n, j / 6))
    J = len(prof)
    for i in range(n):
        for j in range(J - 1): a = i * J + j; fs.append((a, a + 1, a + J + 1, a + J))
    o = meshobj('top_polo', vs, fs, uvs); fixn(o); tb = bvh(tee)
    for v in o.data.vertices:
        j = v.index % J
        if j >= 4:
            q, nn, _, dist = tb.find_nearest(v.co); s_ = (v.co - q).dot(nn)
            if s_ < 0.005: v.co += nn * (0.005 - s_)
    outside(o, skin_bvh, 0.005); smooth(o, 2, 0.4); thicken(o, 0.003); shade(o); setmat(o, trimM); copyweights(o, body); return o
polo = collar()

# ---------------------------------------------------------------- shorts / skirt
def shorts(name, waist, hem, flare, d):
    o = dup(body, name); cut(o, lambda p: max(p.z - waist, hem - p.z, abs(p.x) - 0.33)); weld(o, 2e-4); subdiv(o); smooth(o, 14, 0.6); envelope(o, d, 6, 10)
    for v in o.data.vertices:
        c = v.co; t = (0.88 - c.z) / (0.88 - hem)
        if t > 0:
            s = 1 if c.x > 0 else -1; cx = s * TH.x; dx, dy = c.x - cx, c.y - (TH.y - 0.01); r = math.hypot(dx, dy) or 1e-4
            R = (0.108 if M else 0.102) * (1 + flare * t); q = 1 + (max(r, R) / r - 1) * min(1, t * 2.5); c.x = cx + dx * q; c.y = TH.y - 0.01 + dy * q
            if c.x * s < 0.006: c.x = s * 0.006
    smooth(o, 4, 0.5); outside(o, skin_bvh, d)
    def fd(p):
        t = max(0, min(1, (0.98 - p.z) / (0.98 - hem))); s = 1 if p.x > 0 else -1; a = math.atan2(p.x - s * TH.x, -(p.y - TH.y))
        return t * (noise.noise(Vector((a * 2.2 + s * 9, p.z * 3, 2.2))) + 0.5 * noise.noise(Vector((a * 5 + s, p.z * 6, 4.4)))) + 0.7 * noise.noise(Vector((p.x * 10, p.z * 26, 1.1))) * math.exp(-((p.z - 0.88) / 0.05) ** 2)
    folds(o, 0.004, fd); outside(o, skin_bvh, d * 0.7); drape(o, lambda c: (c.z - (waist - 0.045)) / 0.02, grow=0.05, d=d * 0.55)
    planar(o, 0.30, 0.55, 0.52); lowcopy(o); thicken(o, 0.005); shade(o); setmat(o, shortsM); return o
short = shorts('bot_shorts', 0.962, 0.635 if M else 0.73, 0.16 if M else 0.10, 0.010); setmat(short, mat('shorts_legs', nimg=bakefolds(short), rough=0.85, double=True))
def skirt():
    N, K = 96, 12; vs = []; fs = []; uvs = []; top_, hem = 0.960, 0.715; o0 = Vector((0, 0.045, 0)); ps = 16
    for j in range(K + 1):
        t = j / K; z = top_ + (hem - top_) * t
        for i in range(N):
            a = i / N * math.tau; d = Vector((math.sin(a), -math.cos(a), 0)); r = skin_bvh.ray_cast(Vector((0, 0.045, max(z, 0.90))) + d * 0.5, -d); rb = (r[0] - Vector((0, 0.045, r[0].z))).length if r[0] is not None else 0.15
            R = rb + 0.011 + 0.105 * t ** 1.15; pl = 0.014 * min(1, t * 3) * (abs(((i / N * ps) % 1) * 2 - 1) - 0.5) * 2
            vs.append(Vector((0, 0.045, z - 0.012 * math.cos(2 * a) * t)) + d * (R + pl)); uvs.append((i / N, 1 - t))
    for j in range(K):
        for i in range(N): i2 = (i + 1) % N; fs.append((j * N + i, (j + 1) * N + i, (j + 1) * N + i2, j * N + i2))
    o = meshobj('bot_skirt', vs, fs, uvs); fixn(o); uv = o.data.uv_layers[0]
    for p_ in o.data.polygons:            # the last strip closes the circle at u = 1, not back at 0
        us = [uv.data[l].uv[0] for l in p_.loop_indices]
        if max(us) - min(us) > 0.5:
            for l in p_.loop_indices:
                if uv.data[l].uv[0] < 0.5: uv.data[l].uv = (uv.data[l].uv[0] + 1, uv.data[l].uv[1])
    drape(o, lambda c: (c.z - 0.905) / 0.02, grow=0.03, d=0.004, stiff=20, bend=1.2, keep=2, mix=0.38); lowcopy(o); o.name = 'bot_skirt'; thicken(o, 0.003); shade(o); setmat(o, mat('shorts_skirt', nimg=bakefolds(o, 1024, 256), rough=0.85, double=True))
    for v in o.data.vertices:
        c = v.co; t = max(0, min(1, (0.98 - c.z) / 0.26)); s = c.x / 0.18; l = max(0, min(1, 0.5 + s * 0.9)); fr = max(0, min(1, (0.075 - c.y) / 0.09)); w = (0.66 + 0.30 * fr) * min(1, t * (1 + 0.8 * fr))
        setw(o, v.index, {'pelvis': 1 - w, 'thigh_l': w * l, 'thigh_r': w * (1 - l)})
    return o
parts = [tee, tank, teetrim, tanktrim, polo, short]
if not M:
    sk = skirt()
    und = dup(body, 'bot_under'); cut(und, lambda p: max(p.z - 0.945, 0.77 - p.z, abs(p.x) - 0.33)); smooth(und, 12, 0.5); envelope(und, 0.005, 3, 5); shade(und); setmat(und, mat('under', rough=0.85, double=True)); parts += [sk, und]

# ---------------------------------------------------------------- socks, shoes
sockM = mat('socks', rough=0.9, double=True)
sock = dup(body, 'socks'); cut(sock, lambda p: max(p.z - 0.205, 0.075 - p.z)); smooth(sock, 10, 0.5); outside(sock, skin_bvh, lambda c: 0.005 + 0.004 * (1 if c.z > 0.178 else 0) + (0.0015 * math.sin(c.z * 420) if c.z > 0.178 else 0))
thicken(sock, 0.006); shade(sock); setmat(sock, sockM); parts.append(sock)
shA, shB, shC = mat('shoe_a', rough=0.55), mat('shoe_b', rough=0.6), mat('shoe_c', rough=0.5)
def shoe():
    ys = [v.co.y for v in body.data.vertices if v.co.z < 0.05 and v.co.x > 0]; y0, y1 = min(ys) - 0.013, max(ys) + 0.011; LN = y1 - y0
    kw = 1.0 if M else 0.93; Y = lambda t: y0 + LN * t
    def lerp(tab, t):
        for (a, x), (b, y) in zip(tab, tab[1:]):
            if t <= b: k = (t - a) / (b - a); k = k * k * (3 - 2 * k); return x + (y - x) * k
        return tab[-1][1]
    HW = [(0, 0.043), (0.10, 0.046), (0.28, 0.0535), (0.5, 0.047), (0.68, 0.042), (0.85, 0.043), (1, 0.041)]
    HT = [(0, 0.040), (0.12, 0.048), (0.30, 0.062), (0.46, 0.086), (0.60, 0.112), (0.72, 0.110), (0.86, 0.108), (1.0, 0.112)]
    CX = [(0, -0.010), (0.3, 0.001), (0.6, 0.0), (1, 0.001)]
    def rnd(t):
        e = 1.0
        if t < 0.20: e = max(0, 1 - (min(1, (0.20 - t) / 0.20)) ** 2.3) ** 0.5
        if t > 0.84: e = max(0, 1 - (min(1, (t - 0.84) / 0.16)) ** 2.6) ** 0.5
        return max(e, 0.0)
    base = lambda t: 0.024 + 0.010 * max(0, t - 0.35) + 0.40 * max(0, 0.16 - t) ** 1.6                       # midsole top: heel drop + toe spring
    def pt(t, s, off=0.0):
        """a point of the upper: t = toe..heel, s = outside edge .. over the top .. inside edge"""
        def raw(t, s):
            ph = math.pi * s; c, sn = math.cos(ph), math.sin(ph); e = rnd(t); hh = (lerp(HT, t) - base(t)) * (0.55 + 0.45 * e) if t < 0.3 else (lerp(HT, t) - base(t)) * (0.90 + 0.10 * e)
            hz = abs(sn) ** 0.72; w = lerp(HW, t) * kw * e * (1 - 0.30 * hz ** 2 * min(1, t * 2.2)); x = math.copysign(abs(c) ** 0.62, c) * w
            return Vector((AN.x + lerp(CX, t) + x, Y(t) + (0.010 * hz if t > 0.8 else 0) * -(t - 0.8) / 0.2, base(t) - 0.004 + hh * hz))
        p = raw(t, s)
        if off:
            d1 = raw(min(1, t + 0.012), s) - raw(max(0, t - 0.012), s); d2 = raw(t, min(1, s + 0.02)) - raw(t, max(0, s - 0.02)); n = d1.cross(d2)
            if n.length < 1e-9: n = Vector((0, -1 if t < 0.5 else 1, 0.3))
            n.normalize(); cen = Vector((AN.x, Y(min(0.85, max(0.15, t))), 0.03))
            if n.dot(p - cen) < 0: n = -n
            p = p + n * off
        return p
    def patch(f, nu, nv, off, mt, closed=True):
        """a panel: f(u, v) -> (t, s) in the shoe's own coordinates, with a rim going down to the surface"""
        vs = [pt(*f(i / nu, j / nv), off) for i in range(nu + 1) for j in range(nv + 1)]; fs = [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)]
        if closed:
            ring = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]; b0 = len(vs)
            vs += [pt(*f(i / nu, j / nv), -0.002) for i, j in ring]; R = len(ring)
            for k in range(R): a, b = ring[k], ring[(k + 1) % R]; fs.append((a[0] * (nv + 1) + a[1], b[0] * (nv + 1) + b[1], b0 + (k + 1) % R, b0 + k))
        o = meshobj('pn', vs, fs, [(v.y * 6, v.z * 6 + v.x * 3) for v in vs]); fixn(o); shade(o); setmat(o, mt); return o
    bits = [patch(lambda u, v: (0.002 + 0.99 * u ** 1.0, v), 34, 18, 0.0, shA, False)]
    bits.append(patch(lambda u, v: (0.004 + (0.15 + 0.05 * abs(v * 2 - 1) ** 2) * u, 0.02 + 0.96 * v), 7, 16, 0.0028, shC))                       # toe cap
    bits.append(patch(lambda u, v: (0.83 + 0.05 * math.sin(math.pi * v) + (0.158 - 0.05 * math.sin(math.pi * v)) * u, 0.02 + 0.96 * v), 9, 18, 0.0032, shC))   # heel counter
    for a, b in ((0.03, 0.36), (0.97, 0.64)): bits.append(patch(lambda u, v, a=a, b=b: (0.66 - 0.24 * v + (0.10 - 0.055 * v) * (u - 0.5), a + (b - a) * v), 4, 12, 0.0034, shC))   # side bands
    for a, b in ((0.36, 0.45), (0.64, 0.55)): bits.append(patch(lambda u, v, a=a, b=b: (0.30 + 0.29 * u, a + (b - a) * v), 12, 3, 0.0036, shA))              # eyestays
    bits.append(patch(lambda u, v: (0.29 + 0.33 * u, 0.44 + 0.12 * v), 10, 5, 0.0016, shB))                                                               # tongue
    for k in range(6): t = 0.325 + k * 0.047; bits.append(cable([pt(t + 0.012 * abs(i / 5 - 1), 0.375 + 0.25 * i / 10, 0.0062) for i in range(11)], 0.0030, shB))
    hb_ = [Vector((AN.x + lerp(CX, 1) + sx * 0.0125, 0, 0)) for sx in (-1, 0, 1)]; vs = []; fs = []
    for j in range(9):
        z = 0.030 + 0.080 * j / 8
        for k, hx in enumerate(hb_): vs.append(Vector((hx.x, y1 + (0.0015 if k == 1 else -0.0045) - 0.008 * (j / 8) ** 2 + 0.002 * math.sin(j / 8 * math.pi), z)))
    for j in range(8):
        for k in range(2): a = j * 3 + k; fs.append((a, a + 1, a + 4, a + 3))
    ht = meshobj('ht', vs, fs, [(0, 0)] * len(vs)); fixn(ht)
    if ht.data.polygons[0].normal.y < 0: ht.data.flip_normals()
    shade(ht); setmat(ht, shA); bits.append(ht)
    # padded collar round the ankle
    cy_ = AN.y - 0.006; rx_, ry_ = 0.0405 * kw, 0.054; vs = []; fs = []; N, K = 32, 8
    for i in range(N):
        a = i / N * math.tau; c = Vector((AN.x + math.sin(a) * rx_, cy_ - math.cos(a) * ry_, 0.100 + 0.008 * math.cos(a * 2) - 0.002 * math.cos(a))); u = Vector((math.sin(a), -math.cos(a), 0)).normalized()
        for k in range(K): b = k / K * math.tau; vs.append(c + u * math.cos(b) * 0.0085 + Vector((0, 0, math.sin(b) * 0.0115)))
    for i in range(N):
        for k in range(K): i2, k2 = (i + 1) % N, (k + 1) % K; fs.append((i * K + k, i2 * K + k, i2 * K + k2, i * K + k2))
    co = meshobj('co', vs, fs, [(0, 0)] * len(vs)); fixn(co); shade(co); setmat(co, shA); bits.append(co)
    # midsole + outsole
    n = 26; ring = []
    for i in range(n + 1): t = (1 - math.cos(math.pi * i / n)) / 2; ring.append((t, 1))
    for i in range(n - 1, 0, -1): t = (1 - math.cos(math.pi * i / n)) / 2; ring.append((t, -1))
    def ground(t): return 0.40 * max(0, 0.16 - t) ** 1.6 * 0.9
    def sole(prof, mt):
        vs = []; fs = []; m = len(ring); K = len(prof)
        for h, o_ in prof:
            for t, s in ring:
                w = lerp(HW, t) * kw * rnd(t); z0 = ground(t); z1 = base(t) + 0.006; e = o_
                vs.append(Vector((AN.x + lerp(CX, t) + s * (w + e * (0.3 + 0.7 * rnd(t))), Y(t) + (-e if t < 0.02 else e if t > 0.98 else -e * max(0, 0.2 - t) / 0.2 + e * max(0, t - 0.84) / 0.16), z0 + (z1 - z0) * h)))
        for j in range(K - 1):
            for i in range(m): i2 = (i + 1) % m; fs.append((j * m + i, j * m + i2, (j + 1) * m + i2, (j + 1) * m + i))
        for j in (0, K - 1):
            for i in range(1, n): fs.append((j * m + i, j * m + i + 1, j * m + (m - i - 1) % m, j * m + (m - i) % m)) if i < n - 0 and i + 1 <= n else None
            fs.append((j * m, j * m + 1, j * m + m - 1))
        fs = [f for f in fs if len(set(f)) == len(f)]
        o = meshobj('so', vs, fs, [(v.x, v.y) for v in vs]); bmx = bmesh.new(); bmx.from_mesh(o.data); bmesh.ops.remove_doubles(bmx, verts=bmx.verts, dist=1e-5); bmx.to_mesh(o.data); bmx.free(); fixn(o); shade(o); setmat(o, mt); return o
    bits.append(sole([(0.20, 0.004), (0.32, 0.0075), (0.60, 0.0070), (0.88, 0.0035), (1.0, -0.002)], shB)); bits.append(sole([(0.0, -0.002), (0.03, 0.004), (0.18, 0.0055), (0.24, 0.0030)], shC))
    for o in bits:
        o.vertex_groups.clear()
        for v in o.data.vertices: t = (v.co.y - y0) / LN; b = max(0, min(1, (0.38 - t) / 0.16)); setw(o, v.index, {'ball_l': b, 'foot_l': 1 - b})
    return join(bits, 'shoe_l')
def cable(P, r, mt):
    vs = []; fs = []; m = 6; n = len(P)
    for i in range(n):
        t = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); u = Vector((0, 0, 1)); u = (u - t * u.dot(t)).normalized(); w = t.cross(u)
        for a in range(m): an = a / m * math.tau; vs.append(P[i] + u * math.cos(an) * r * 0.7 + w * math.sin(an) * r * 1.25)
    for i in range(n - 1):
        for a in range(m): b = (a + 1) % m; fs.append((i * m + a, (i + 1) * m + a, (i + 1) * m + b, i * m + b))
    fs += [tuple(range(m)), tuple(reversed(range((n - 1) * m, n * m)))]
    o = meshobj('cb', vs, fs, [(0, 0)] * len(vs)); fixn(o); shade(o); setmat(o, mt); return o
def mirror(o, name):
    n = dup(o, name)
    for v in n.data.vertices: v.co.x = -v.co.x
    n.data.flip_normals()
    sw = {g.index: (g.name[:-2] + ('_r' if g.name.endswith('_l') else '_l')) if g.name[-2:] in ('_l', '_r') else g.name for g in n.vertex_groups}
    for g in list(n.vertex_groups): g.name = '~' + g.name
    for g in list(n.vertex_groups): g.name = sw[g.index]
    return n
sl = shoe(); sr = mirror(sl, 'shoe_r'); shoes = join([sl, sr], 'shoes'); parts.append(shoes)

# ---------------------------------------------------------------- bands
def armband(name, x0, x1, d, mt, rib=True):
    o = dup(body, name); cut(o, lambda p: max(abs(p.x - (x0 + x1) / 2) - (x1 - x0) / 2, 1.2 - p.z)); subdiv(o); smooth(o, 8, 0.5); outside(o, skin_bvh, lambda c: d * (1 - 0.35 * abs((c.x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 4) if rib else d)
    thicken(o, d * 1.1); shade(o); setmat(o, mt); return o
bandM = mat('band', rough=0.95)
def cuff(name, x0, x1, d, mt):
    """a towelling wristband: an even, rounded tube that follows the forearm"""
    ax = (WR - EL).normalized(); P0 = EL + (WR - EL) * ((x0 - EL.x) / (WR.x - EL.x)); P1 = EL + (WR - EL) * ((x1 - EL.x) / (WR.x - EL.x)); u = Vector((0, 0, 1)); u = (u - ax * u.dot(ax)).normalized(); w = ax.cross(u); N = 28
    prof = [(0.03, -0.001), (0.0, 0.35), (0.02, 0.75)] + [(k / 8, 1 - 0.12 * abs(k / 4 - 1) ** 3 + 0.05 * (k % 2)) for k in range(1, 8)] + [(0.98, 0.75), (1.0, 0.35), (0.97, -0.001)]; vs = []; fs = []; uvs = []; R = []
    for t, h in prof:
        c = P0.lerp(P1, t); row = []
        for i in range(N): a = i / N * math.tau; q = u * math.cos(a) + w * math.sin(a); r = skin_bvh.ray_cast(c + q * 0.09, -q, 0.09); row.append((r[0] - c).length if r[0] is not None else 0.027)
        R.append(row)
    for _ in range(3): R = [[(r[i - 1] + 2 * r[i] + r[(i + 1) % N]) / 4 for i in range(N)] for r in R]
    for (t, h), row in zip(prof, R):
        c = P0.lerp(P1, t)
        for i in range(N): a = i / N * math.tau; vs.append(c + (u * math.cos(a) + w * math.sin(a)) * (row[i] + 0.0008 + d * h)); uvs.append((i / N, t))
    for j in range(len(prof) - 1):
        for i in range(N): i2 = (i + 1) % N; fs.append((j * N + i, j * N + i2, (j + 1) * N + i2, (j + 1) * N + i))
    o = meshobj(name, vs, fs, uvs); fixn(o); shade(o); setmat(o, mt); copyweights(o, body); return o
wr = cuff('wrist_r', WR.x - 0.072, WR.x - 0.014, 0.0075, bandM); wl = mirror(wr, 'wrist_l')
wr2 = mirror(wl, 'tmp'); bpy.data.objects.remove(wr2)
# (the pack's left is +x: the band above is on the left arm)
wr.name = 'tmpx'; wl.name = 'wrist_r'; wr.name = 'wrist_l'; parts += [wr, wl]
sl_ = armband('armsleeve_l', EL.x - 0.08, WR.x - 0.02, 0.0035, trimM, False); sr_ = mirror(sl_, 'armsleeve_r'); parts += [sl_, sr_]
# the waist goes inside the shirts (never poking through)
tt = [bvh(tee), bvh(tank)]
for o in (short,) + ((sk,) if not M else ()):
    for _ in range(2):
        for v in o.data.vertices:
            if v.co.z > (0.915 if M else 0.955 if o is short else 0.935):
                for t in tt:
                    p, n, _, dist = t.find_nearest(v.co)
                    if dist < 0.05 and p.z > 0.905 and (v.co - p).dot(n) > -0.010: v.co -= n * ((v.co - p).dot(n) + 0.010)
for o in (tee, tank, short) + ((sk,) if not M else ()): ao(o, [o, body] if o is not tee else [tee, body], lo=0.5)
ao(shoes, [shoes], n=16, dist=0.05, lo=0.55); ao(sock, [shoes], n=16, dist=0.06, lo=0.5)
for o in (teetrim, tanktrim, polo): ao(o, [tee if 'tank' not in o.name else tank], n=12, dist=0.05, lo=0.6)
# hide the skin under the clothes: the body is cut a little inside every garment that is always worn
def undercut():
    me = body.data
    ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')       # r: 1 = scalp (tinted with the hair colour), g: soft contact shade
    for i, v in enumerate(me.vertices): ca.data[i].color = (0, 1, 1, 1)
    bm = bmesh.new(); bm.from_mesh(me)
    kill = [f for f in bm.faces if all((v.co.z < 0.165) or (0.80 < v.co.z < 0.985 and abs(v.co.x) < 0.24) or (1.00 < v.co.z < 1.22 and abs(v.co.x) < 0.2) for v in f.verts)]
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free()
