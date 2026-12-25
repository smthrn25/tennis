# What people do after a point -> js/react.js. Real animators' work: Microsoft Rocketbox (MIT licence), the same skeleton as the people of the game,
# so every bone is taken over exactly as it turns there. Only two things are changed: the free (left) hand always makes the fist (clips are mirrored
# where needed), and the right hand, which holds the racket here, turns a little so that the racket stays clear of the body and the face.
# usage: python bake.py <folder of this file> <folder with the converted animations (tools/people/anim.py)> <out js>
import sys, json, base64, numpy as np
from scipy.ndimage import gaussian_filter1d as gf
HERE, AN, OUT = sys.argv[1:4]; C = json.load(open(HERE + '/clips.json')); FPS, FF = C['fps'], C['fingers']
BN = {'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
for S, s in (('L', 'l'), ('R', 'r')):
    for a, b in (('Clavicle', 'clavicle'), ('UpperArm', 'upperarm'), ('Forearm', 'lowerarm'), ('Hand', 'hand'), ('Thigh', 'thigh'), ('Calf', 'calf'), ('Foot', 'foot'), ('Toe0', 'ball')): BN[f'{b}_{s}'] = f'{S} {a}'
    for i, f in enumerate(('thumb', 'index', 'middle', 'ring', 'pinky')):
        for j, k in enumerate(('', '1', '2')): BN[f'{f}_0{j + 1}_{s}'] = f'{S} Finger{i}{k}'
UP = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r']; PA = dict(spine_01='pelvis', spine_02='spine_01', spine_03='spine_02', neck_01='spine_03', head='neck_01')
for s in 'lr': PA.update({'clavicle_' + s: 'spine_03', 'upperarm_' + s: 'clavicle_' + s, 'lowerarm_' + s: 'upperarm_' + s, 'hand_' + s: 'lowerarm_' + s})
FN = [f'{f}_0{j}_l' for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for j in (1, 2, 3)]
for n in FN: PA[n] = n[:-3] + str(int(n[-3]) - 1) + '_l' if n[-3] != '1' else 'hand_l'
U = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
M3 = np.diag([-1.0, 1, 1]); swap = lambda n: n[:-1] + ('r' if n[-1] == 'l' else 'l') if n[-2:] in ('_l', '_r') else n
def quats(R):      # n x 3 x 3 -> x y z w, without jumps
    w = np.sqrt(np.maximum(0, 1 + R[:, 0, 0] + R[:, 1, 1] + R[:, 2, 2])) / 2; x = np.sqrt(np.maximum(0, 1 + R[:, 0, 0] - R[:, 1, 1] - R[:, 2, 2])) / 2; y = np.sqrt(np.maximum(0, 1 - R[:, 0, 0] + R[:, 1, 1] - R[:, 2, 2])) / 2; z = np.sqrt(np.maximum(0, 1 - R[:, 0, 0] - R[:, 1, 1] + R[:, 2, 2])) / 2
    q = np.stack([w, x, y, z], 1); i = q.argmax(1); o = np.zeros((len(R), 4)); a = np.arange(len(R)); d = 4 * q[a, i]
    k = [np.stack([d / 4, (R[:, 2, 1] - R[:, 1, 2]) / d, (R[:, 0, 2] - R[:, 2, 0]) / d, (R[:, 1, 0] - R[:, 0, 1]) / d], 1), np.stack([(R[:, 2, 1] - R[:, 1, 2]) / d, d / 4, (R[:, 0, 1] + R[:, 1, 0]) / d, (R[:, 0, 2] + R[:, 2, 0]) / d], 1),
         np.stack([(R[:, 0, 2] - R[:, 2, 0]) / d, (R[:, 0, 1] + R[:, 1, 0]) / d, d / 4, (R[:, 1, 2] + R[:, 2, 1]) / d], 1), np.stack([(R[:, 1, 0] - R[:, 0, 1]) / d, (R[:, 0, 2] + R[:, 2, 0]) / d, (R[:, 1, 2] + R[:, 2, 1]) / d, d / 4], 1)]
    for j in range(4): m = i == j; o[m] = k[j][m]
    o = o[:, [1, 2, 3, 0]]; s = np.ones(len(o)); 
    for n in range(1, len(o)): s[n] = s[n - 1] * (1 if o[n] @ o[n - 1] >= 0 else -1)
    return o * s[:, None]
def rotv(ax, a):      # n axes, n angles
    c, s = np.cos(a), np.sin(a); x, y, z = ax.T; k = 1 - c
    return np.stack([np.stack([c + x * x * k, x * y * k - z * s, x * z * k + y * s], 1), np.stack([y * x * k + z * s, c + y * y * k, y * z * k - x * s], 1), np.stack([z * x * k - y * s, z * y * k + x * s, c + z * z * k], 1)], 1)
def seg(p, a, b): ab = b - a; k = np.clip(((p - a) * ab).sum(-1) / np.maximum(1e-9, (ab * ab).sum(-1)), 0, 1); return np.linalg.norm(p - (a + ab * k[..., None]), axis=-1)
def yrot(a): c, s = np.cos(a), np.sin(a); o = np.zeros((len(a), 3, 3)); o[:, 0, 0] = c; o[:, 0, 2] = s; o[:, 1, 1] = 1; o[:, 2, 0] = -s; o[:, 2, 2] = c; return o
pen = lambda x, s: np.maximum(0, x) / s
def racket(D, P, h0, s0, c, dt, fw):      # how the right hand turns and how the handle lies in it: a path of least trouble through all the ways to hold it
    n = len(P['hand_r']); h = D['hand_r'] @ h0; sd = D['hand_r'] @ s0; W = P['hand_r']; f = U(W - P['lowerarm_r'])
    st = np.array([(a, b, e) for a in (.80, 1.0, 1.2, 1.4, 1.6) for b in np.radians((-78, -52, -26, 0, 26, 52, 78)) for e in np.radians((-22, 0, 22))]); K = len(st); up = np.array([0, 1.0, 0])
    def pose(th, ro, ex): R1 = rotv(f, ro); h1 = np.einsum('nij,nj->ni', R1, h); s1 = np.einsum('nij,nj->ni', R1, sd); R2 = rotv(s1, ex); h2 = np.einsum('nij,nj->ni', R2, h1); d = h2 * np.cos(th)[:, None] + s1 * np.sin(th)[:, None]; pn = np.cross(s1, h2); return R1, R2 @ R1, d, W + h2 * .083 + pn * .0285
    d = np.zeros((n, K, 3)); G = np.zeros((n, K, 3)); one = np.ones(n)
    for k, (a, b, e) in enumerate(st): _, _, d[:, k], G[:, k] = pose(one * a, one * b, one * e)
    Hd = P['head'] + (D['head'] @ np.array([0, .10, .02])); hi = np.clip((W[:, 1] - P['lowerarm_r'][:, 1]) / .12 + .2, 0, 1)[:, None]
    C_ = .5 * ((st[:, 0] - c.get('th', 1.2)) / .35)[None] ** 2 + (.45 * (st[:, 1] / .5)[None] ** 2 + 6 * pen(abs(st[:, 1]) - 1.0, .3)[None] ** 2) + .5 * (st[:, 2] / .35)[None] ** 2 + hi * c.get('up_', 3.0) * np.maximum(0, .55 - d[..., 1]) ** 2 / .25 + (1 - hi) * .5 * np.maximum(0, d[..., 1] - .1) ** 2 / .25
    for q, r in ((.14, .02), (.26, .03), (.36, .09), (.47, .14), (.58, .09)):
        X = G + d * q; C_ += 7 * pen(.17 + r - np.linalg.norm(X - Hd[:, None], axis=-1), .1) ** 2 + 6 * pen(.17 + .6 * r - seg(X, P['pelvis'][:, None], P['neck_01'][:, None]), .1) ** 2 + 4 * pen(.07 + .6 * r - seg(X, P['lowerarm_l'][:, None], (P['hand_l'] + (P['hand_l'] - P['lowerarm_l']) * .5)[:, None]), .08) ** 2 + 4 * pen(.07 + .6 * r - seg(X, P['lowerarm_l'][:, None], P['upperarm_l'][:, None]), .08) ** 2
        C_ += 3 * pen(.06 + .5 * r - seg(X, P['lowerarm_r'][:, None], P['upperarm_r'][:, None]), .08) ** 2 + 6 * pen(.03 + r - X[..., 1], .06) ** 2
        for s in 'lr': C_ += 4 * pen(.09 + .5 * r - np.minimum(seg(X, P['thigh_' + s][:, None], P['calf_' + s][:, None]), seg(X, P['calf_' + s][:, None], P['foot_' + s][:, None])), .08) ** 2
    X = G + d * .47
    for a, w in ((0, 1.0), (.5, .8), (-.5, .8), (1.1, .5), (-1.1, .5)):      # it does not hide the face, from wherever somebody looks at it
        v = np.stack([fw[:, 0] * np.cos(a) + fw[:, 2] * np.sin(a), 0 * fw[:, 0] + .1, fw[:, 2] * np.cos(a) - fw[:, 0] * np.sin(a)], 1); v = U(v)[:, None]; e = X - Hd[:, None]; z = (e * v).sum(-1); C_ += 2.4 * w * np.where(z > -.05, pen(.30 - np.linalg.norm(e - z[..., None] * v, axis=-1), .12) ** 2, 0)
    xl = np.cross(up, fw); E_ = U(fw * .75 + xl * .30 + up * -.55)[:, None]; tt = np.arange(n) * dt - .6; T_ = tt[-1] - .6; ed = np.maximum(np.clip(1 - tt / .30, 0, 1), np.clip((tt - T_ + .55) / .45, 0, 1))[:, None]; ed = np.maximum(ed, 1.0 if 'loop' in c else 0); C_ = C_ * (1 - .6 * ed) + ed * 3.5 * (1 - (d * E_).sum(-1))
    pr = np.clip((tt - T_ + c.get('dn', 1.1)) / .3, 0, 1)[:, None] * (0 if 'loop' in c else 1); e = X - P['spine_03'][:, None]; C_ += pr * 5 * pen(e @ xl.T[:, :, None] if 0 else np.einsum('nkj,nj->nk', e, xl) + .16, .15) ** 2 * (np.einsum('nkj,nj->nk', e, fw) > -.1) * (X[..., 1] > P['pelvis'][:, None, 1] + .05)      # (it comes down at the side, not across the face)
    M = C_[0].copy(); B = np.zeros((n, K), int); W_ = c.get('ws', 2.0)
    for i in range(1, n): cs = np.clip(d[i - 1] @ d[i].T, -1, 1); T = M[:, None] + W_ * (np.arccos(cs) / .35) ** 2 + .6 * ((st[:, None, 1] - st[None, :, 1]) / .5) ** 2; B[i] = T.argmin(0); M = T.min(0) + C_[i]
    j = int(M.argmin()); pa = [j]
    for i in range(n - 1, 0, -1): j = B[i][j]; pa.append(j)
    q = gf(st[pa[::-1]], .10 / dt, axis=0, mode='nearest'); R1, R2, d, G = pose(q[:, 0], q[:, 1], q[:, 2]); hh = G + d * .47
    print('     racket: th %.2f..%.2f roll %.0f..%.0f wrist %.0f..%.0f | clear of head %.2f, trunk %.2f, left arm %.2f | fastest %.0f deg/frame' % (q[:, 0].min(), q[:, 0].max(), *np.degrees([q[:, 1].min(), q[:, 1].max(), q[:, 2].min(), q[:, 2].max()]), np.linalg.norm(hh - Hd, axis=1).min(), seg(hh, P['pelvis'], P['neck_01']).min(), seg(hh, P['lowerarm_l'], P['hand_l']).min(), np.degrees(np.arccos(np.clip((d[1:] * d[:-1]).sum(1), -1, 1))).max()))
    return q[:, 0], rotv(f, q[:, 1] * .5), R2
SEG, rows, frows, off, foff = {}, [], [], 0, 0; rest = {}; cache = {}
def rest_of(sex):
    if sex not in rest: z = np.load(f"{AN}/{'Sports_Female_01' if sex == 'f' else 'Sports_Male_02'}_rest.npz"); rest[sex] = {str(b).replace('Bip01 ', ''): z['T'][i].astype(float) for i, b in enumerate(z['bones'])}
    return rest[sex]
for name, c in C['clips'].items():
    f = c['f']; R0 = rest_of(f[0]); mir = c.get('mir', 0)
    if f not in cache: z = np.load(f'{AN}/{f}.npz'); cache[f] = (z['T'].astype(float), [str(b).replace('Bip01 ', '') for b in z['bones']], float(z['fps']))
    T, B, fps = cache[f]; ix = {b: i for i, b in enumerate(B)}; t0, t1 = c['t'][:2]; dt = 1 / fps; lo = c.get('lo', 1); FD = 0
    if 'loop' in c:      # standing about, round and round: the two moments that look most alike, and a soft change from the one into the other
        T = np.concatenate([T[int(u * fps):int(v * fps)] for u, v in zip(c['t'][::2], c['t'][1::2])]); FD = 1.0; X_ = T[::3, :, :3, 3].reshape(len(T[::3]), -1); V_ = np.gradient(X_, axis=0) * fps / 3; X_ = np.concatenate([X_, .25 * V_], 1); f3 = fps / 3; n_ = len(X_); lo_, hi_ = int(.7 * f3), n_ - int(1.8 * f3); best = (9e9, 0, 0)
        for u in range(lo_, hi_ - int(c['loop'] * f3)): e = ((X_[u + int(c['loop'] * f3):hi_] - X_[u]) ** 2).mean(1); j = int(e.argmin()); best = min(best, (float(e[j]), u, u + int(c['loop'] * f3) + j))
        t0, t1 = best[1] / f3, best[2] / f3; print(f'     loop {t0:.2f}..{t1:.2f} s, apart {np.sqrt(best[0]) * 1000:.0f} mm')
    a, b = max(0, int((t0 - .6) * fps)), min(len(T), int((t1 + .6 + FD) * fps) + 2); t = np.arange(a, b) * dt; D, P = {}, {}
    for g, s in BN.items():
        X = T[a:b, ix[s]]; d = X[:, :3, :3] @ R0[s][:3, :3].T; p = X[:, :3, 3]
        if mir: d = M3 @ d @ M3; p = p @ M3
        D[swap(g) if mir else g] = d; P[swap(g) if mir else g] = p
    H0 = {(swap(g) if mir else g): (R0[s][:3, 3] @ M3 if mir else R0[s][:3, 3]) for g, s in BN.items()}
    leg = np.mean([np.linalg.norm(H0['thigh_' + s] - H0['calf_' + s]) + np.linalg.norm(H0['calf_' + s] - H0['foot_' + s]) for s in 'lr']); ank = np.percentile(np.concatenate([P['foot_l'][:, 1], P['foot_r'][:, 1]]), 4); sm = lambda v, s: gf(v, s / dt, axis=0, mode='nearest')
    fz = D['pelvis'] @ np.array([0, 0, 1.0]); th = sm(np.unwrap(np.arctan2(fz[:, 0], fz[:, 2])), .16); k0 = (t >= t0 - .02) & (t <= t0 + .12); h0 = th[k0].mean() if 'h0' not in c else np.radians(c['h0'])
    if c.get('still', 1): th = np.full(len(t), h0)      # (the whole figure does not turn: what turns are the bones)
    r_h = U(H0['middle_01_r'] - H0['hand_r']); r_s = H0['index_01_r'] - H0['pinky_01_r']; r_s = U(r_s - r_h * (r_s @ r_h))
    if not c.get('up'): a_, F_, H_ = racket(D, P, r_h, r_s, c, dt, U(D['spine_03'] @ np.array([0, 0, 1.0]) * np.array([1, 0, 1]))); D['lowerarm_r'] = F_ @ D['lowerarm_r']; D['hand_r'] = H_ @ D['hand_r']; 
    else: a_ = np.full(len(t), 1.1)
    Y = yrot(-th); E = {g: Y @ d for g, d in D.items()}; loc = lambda n: np.swapaxes(D[PA[n]], 1, 2) @ D[n]
    hip = (P['thigh_l'] + P['thigh_r']) / 2; i0 = int(np.argmin(abs(t - t0))); X = lambda v: np.stack([-v[..., 0], v[..., 1], v[..., 2]], -1)      # body space: x right, y up, d ahead
    root = X(np.einsum('nij,nj->ni', yrot(np.full(len(t), -h0)), (hip - hip[i0]) * [1, 0, 1])); root[:, 1] = hip[:, 1] - ank; root /= leg; legs = []; W2 = {}
    for s in 'rl':
        an = X(np.einsum('nij,nj->ni', Y, (P['foot_' + s] - hip) * [1, 0, 1])); an[:, 1] = P['foot_' + s][:, 1] - ank; toe = X(np.einsum('nij,nj->ni', Y, P['ball_' + s] - P['foot_' + s])); fy = np.unwrap(np.arctan2(toe[:, 0], toe[:, 2])); fy -= 2 * np.pi * np.round(np.median(fy) / 2 / np.pi); pi = np.arctan2(-toe[:, 1], np.hypot(toe[:, 0], toe[:, 2])); pi = pi - np.percentile(pi, 12)
        # a foot that stands does not slide
        fw = P['foot_' + s][:, [0, 2]]; bw = P['ball_' + s][:, [0, 2]]; mv = sm(np.minimum(np.linalg.norm(np.gradient(fw, dt, axis=0), axis=1), np.linalg.norm(np.gradient(bw, dt, axis=0), axis=1)), .03); lift = P['ball_' + s][:, 1] - np.percentile(P['ball_' + s][:, 1], 5); on = (mv < .22) & (lift < .03)
        cor = np.full((len(t), 3), np.nan); i = 0; w2 = P['foot_' + s] * 1.0
        while i < len(t):
            if on[i]:
                j = i
                while j < len(t) and on[j]: j += 1
                if (j - i) * dt > .1: m = slice(i + (j - i) // 4, j - (j - i) // 4); cor[i:j, 0] = w2[m, 0].mean() - w2[i:j, 0]; cor[i:j, 1] = w2[m, 2].mean() - w2[i:j, 2]; cor[i:j, 2] = fy[m].mean() - fy[i:j]
                i = j
            else: i += 1
        k = np.arange(len(t)); ok = ~np.isnan(cor[:, 0])
        if ok.any():
            cor = np.stack([np.interp(k, k[ok], cor[ok, q]) for q in range(3)], 1); cor = gf(cor, .035 / dt, axis=0, mode='nearest'); e = X(np.einsum('nij,nj->ni', Y, np.stack([cor[:, 0], 0 * cor[:, 0], cor[:, 1]], 1))); an += e; fy = fy + .7 * cor[:, 2] * (1 if c.get('still', 1) else 0)
        ax = P['foot_' + s] - P['thigh_' + s]; e = P['calf_' + s] - P['thigh_' + s]; e = e - ax * ((e * ax).sum(1) / (ax * ax).sum(1))[:, None]; w = np.clip((np.linalg.norm(e, axis=1) / leg * .89 - .02) / .05, 0, 1)[:, None]; kv = U(X(np.einsum('nij,nj->ni', Y, e))); hy = X(E['pelvis'] @ np.array([0, 0, 1.0])); hy = np.arctan2(hy[:, 0], hy[:, 2]); ky = hy + .55 * np.arctan2(np.sin(fy - hy), np.cos(fy - hy)); fk = np.stack([np.sin(ky), 0 * ky, np.cos(ky)], 1)
        legs += [an / leg, U(sm(fk * (1 - w) + kv * w, .03)), np.stack([fy, pi], 1)]
    loq = [quats(loc(n)) for n in UP]; V_ = lambda v: U(X(np.einsum('nij,nj->ni', Y, v))); ms = (P['upperarm_l'] + P['upperarm_r']) / 2; h_ = D['hand_r'] @ r_h; s_ = D['hand_r'] @ r_s; dirs = [V_(P['upperarm_r'] - P['upperarm_l']), V_(D['spine_03'] @ np.array([0, 1.0, 0])), V_(ms - hip), V_(P['head'] + D['head'] @ np.array([0, .09, .02]) - ms), V_(P['lowerarm_r'] - P['upperarm_r']), V_(P['hand_r'] - P['lowerarm_r']), V_(P['lowerarm_l'] - P['upperarm_l']), V_(P['hand_l'] - P['lowerarm_l']), V_(h_ * np.cos(a_)[:, None] + s_ * np.sin(a_)[:, None])]
    cols = np.concatenate([-(th - h0)[:, None], root, quats(E['pelvis'])] + loq + legs + dirs + [a_[:, None]], 1)
    sp_ = c.get('sp', 1) * lo; N_ = int(round((t1 - t0) * FPS / sp_)); g = np.arange(0, N_ + 1 + int(FD * FPS / sp_)) / FPS * sp_ + t0; rs = lambda v, g: np.stack([np.interp(g, t, v[:, i]) for i in range(v.shape[1])], 1); A = rs(cols, g); q = np.concatenate([quats(loc(n)) for n in FN], 1); gfi = np.arange(0, int(np.ceil((t1 - t0) * FF / sp_)) + 2) / FF * sp_ + t0; Fq = rs(gf(q, .04 / dt, axis=0, mode='nearest'), gfi)
    if FD:
        m_ = len(A) - N_ - 1; u = np.linspace(0, 1, m_ + 1)[:, None]; u = u * u * (3 - 2 * u); A[:m_ + 1] = A[N_:N_ + m_ + 1] * (1 - u) + A[:m_ + 1] * u; A = A[:N_ + 1]; A[N_] = A[0]; Fq = np.concatenate([Fq[:-2] * 0 + Fq[:-2].mean(0), Fq[:1] * 0 + Fq[:-2].mean(0)])[:2]
    SEG[name] = [off, len(A), foff, len(Fq), lo]; off += len(A); foff += len(Fq); rows.append(A); frows.append(Fq); print(f'{name:4s} {f} {t0}-{t1}s mir {mir} | {len(A)} frames, hips {root[:, 1].min():.2f}..{root[:, 1].max():.2f}, root end {A[-1, 1]:.2f} {A[-1, 3]:.2f}, yaw end {np.degrees(A[-1, 0]):.0f}, leg {leg:.3f}')
A = np.concatenate(rows); Fq = np.concatenate(frows); pack = lambda A, k: (lambda I: base64.b64encode(np.concatenate([I[:1], (I[1:].astype(np.int32) - I[:-1]).astype(np.int16)]).T.tobytes()).decode())(np.clip(np.round(A * k), -32768, 32767).astype(np.int16))
js = open(HERE + '/react.src.js').read(); js = js.replace('__SEG__', json.dumps(SEG)).replace('__W__', str(A.shape[1])).replace('__FPS__', str(FPS)).replace('__FF__', str(FF)).replace('__UP__', json.dumps(UP)).replace('__FN__', json.dumps(FN)).replace('__D__', pack(A, 4096)).replace('__F__', pack(Fq, 4096)); open(OUT, 'w').write(js); print('columns', A.shape[1], 'frames', len(A), 'fingers', len(Fq), 'file', len(js) // 1024, 'KB')
