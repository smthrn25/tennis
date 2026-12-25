# The people beside the court (umpire, line judges, ball kids, photographers, coaches): Rocketbox avatars, each held still in a moment of one of
# Rocketbox' own animations, dressed alike by dyeing their clothes, thinned out (staff.mjs), all in one picture.
# usage: python staff.py <out.glb> <avatars npz folders, comma> <rest+animation npz folders, comma> <picture folders, comma>
import sys, glob, io, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from glb import Glb
from rig import rot
out = sys.argv[1]; NP, AN, TG = (a.split(',') for a in sys.argv[2:5]); find = lambda ds, f: next(p for d in ds for p in sorted(glob.glob(f'{d}/{f}')))
NAVY, SHORT, PALE, KID = (30, 41, 66), (28, 36, 52), (143, 166, 190), (214, 218, 224)
# name: avatar, animation, second, origin (hips | feet), how the clothes are dyed: list of (how to find the cloth, colour, how much of the folds stays), turns of single bones [bone, axis, degrees], camera
W = {
 'ump': ('Business_Male_02', 'm_sit_chair_idle_neutral_01', 2.0, 'hips', [('all', None, 0)], [('Head', (1, 0, 0), 9)], 0),
 'judge': ('Male_Adult_08', 'm_idle_neutral_02', 1.0, 'feet', [], [], 0),
 'judge2': ('Female_Adult_15', 'f_idle_neutral_03', 3.0, 'feet', [((.80, 1.55), PALE, .8, 'blue')], [], 0),
 'judge3': ('Business_Male_06', 'm_idle_neutral_04', 8.0, 'feet', [((.99, 1.60), PALE, .8)], [], 0),
 'kid': ('Male_Child_02', 'm_crouch_idle', 1.0, 'feet', [((.62, 1.30), KID, 0), ((.34, .64), SHORT, .9)], [('Neck', (1, 0, 0), -10), ('Head', (1, 0, 0), -14)], 0),
 'kid2': ('Female_Child_01', 'f_idle_neutral_01', 2.0, 'feet', [((.60, 1.22), KID, 0, 'tee'), ((.06, .86), SHORT, .9, 'jeans')], [], 0),
 'kid3': ('Male_Child_01', 'm_idle_neutral_06', 1.0, 'feet', [((.70, 1.26), KID, 0), ((.06, .72), SHORT, .9)], [], 0),
 'photo': ('Male_Adult_05', 'm_take_picture', 2.7, 'feet', [], [], 1),
 'photo2': ('Male_Adult_12', 'm_take_picture', 4.2, 'feet', [], [], 1),
 'coach': ('Male_Adult_10', 'm_sit_chair_idle_neutral_01', 14.0, 'hips', [((.96, 1.60), NAVY, .9)], [], 0),
 'coach2': ('Female_Adult_12', 'f_sit_chair_idle_relaxed_01', 20.0, 'hips', [((.90, 1.45), (52, 60, 78), .9)], [], 0),
}
B, Hd, COLS = 384, 224, 6; rows = -(-len(W) // COLS); AW, AH = COLS * B, rows * (B + Hd); atlas = Image.new('RGB', (AW, AH), (90, 90, 90)); g = Glb(); prims = {}
lum = lambda a: a @ np.array([.30, .59, .11])
def tga(n, k):
    f = [p for d in TG for p in glob.glob(f'{d}/{n}__*_{k}_color*.tga')]; return Image.open(sorted(f, key=len)[0]).convert('RGB') if f else None
def dye(im, V, F, uv, sel, col, keep, px=None):      # the triangles in sel get the colour; light and folds stay, prints and patterns go
    S = 1024; im = im.resize((S, S), Image.LANCZOS); m = Image.new('L', (S, S)); d = ImageDraw.Draw(m)
    for t in uv[sel]: q = [((u % 1) * S, (1 - v % 1) * S) for u, v in t]; d.polygon(q, fill=255, outline=255)
    a = np.asarray(im).astype(float); w = np.asarray(m) / 255.0
    if px: t = (a[..., 2] > a[..., 0] * 1.12) & (a.sum(-1) > 90) if px == 'blue' else a[..., 0] > a[..., 1] * 1.35; w = w * (~t if px == 'jeans' else t)
    L = lum(a); W0 = gaussian_filter(w, 3) + 1e-3; lo = gaussian_filter(L * w, 3) / W0; med = np.median(L[w > .5]); W1 = gaussian_filter(w, 40) + 1e-3; far = gaussian_filter(L * w, 40) / W1; f = np.clip(1 + keep * (lo / np.maximum(far, 8) - 1), .55, 1.35) * np.clip(1 + (.35 if keep else .06) * (L / np.maximum(lo, 6) - 1), .8, 1.2)
    o = np.array(col, float)[None, None] * f[..., None]; e = gaussian_filter(w, 1.0)[..., None]; e = np.where(w[..., None] > .5, 1, e); return Image.fromarray(np.clip(a * (1 - e) + o * e, 0, 255).astype(np.uint8))
def box(c, h):      # a box: corners, faces, normals
    P, N, F = [], [], []
    for ax in range(3):
        for s in (-1, 1):
            n = np.zeros(3); n[ax] = s; u = np.zeros(3); u[(ax + 1) % 3] = 1; v = np.cross(n, u); b = len(P)
            for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(np.array(c) + (n + u * a + v * e) * np.array(h)); N.append(n)
            F += [[b, b + 1, b + 2], [b, b + 2, b + 3]]
    return np.array(P), np.array(N), np.array(F)
def tube(c, r0, r1, z0, z1, k=14):
    P, N, F = [], [], []
    for i in range(k + 1): t = i / k * 2 * np.pi; n = np.array([np.cos(t), np.sin(t), 0]); P += [np.array(c) + n * r0 + [0, 0, z0], np.array(c) + n * r1 + [0, 0, z1]]; N += [n, n]
    for i in range(k): a = 2 * i; F += [[a, a + 2, a + 1], [a + 1, a + 2, a + 3]]
    b = len(P); P.append(np.array(c) + [0, 0, z1]); N.append(np.array([0, 0, 1.0]))
    for i in range(k + 1): t = i / k * 2 * np.pi; P.append(np.array(c) + np.array([np.cos(t), np.sin(t), 0]) * r1 + [0, 0, z1]); N.append(np.array([0, 0, 1.0]))
    F += [[b, b + 1 + i, b + 2 + i] for i in range(k)]; return np.array(P), np.array(N), np.array(F)
for i, (name, (av, an, t, org, dyes, turns, cam)) in enumerate(W.items()):
    a = np.load(find(NP, av + '.npz')); r = np.load(find(AN, av + '_rest.npz')); z = np.load(find(AN, an + '.npz')); V, F, uv, N, Wt = a['V'].astype(float), a['F'], a['uv'].astype(float), a['N'].astype(float), a['W'].astype(float); mats = [str(m) for m in a['mats']]; bones = [str(b) for b in a['bones']]
    rb, ab = [str(b) for b in r['bones']], [str(b) for b in z['bones']]; R0 = r['T'][[rb.index(b) for b in bones]].astype(float); T = z['T'][min(len(z['T']) - 1, int(t * float(z['fps'])))].astype(float); par = a['par']
    A0 = np.load(find(AN, ('Sports_Female_01' if an[0] == 'f' else 'Sports_Male_02') + '_rest.npz')); arb = [str(b) for b in A0['bones']]      # (the animations belong to the grown-ups' skeleton: only the turns are taken over, the lengths stay the avatar's own)
    G = np.tile(np.eye(4), (len(bones), 1, 1)); D = {}
    for j, b in enumerate(bones):
        q = b if b in ab else None; D[j] = T[ab.index(b), :3, :3] @ (A0['T'][arb.index(b), :3, :3].T if b in arb else np.eye(3)) if q else D[par[j]]
        for n, ax, deg in turns:
            c = j
            while c >= 0 and bones[c] != 'Bip01 ' + n and bones[c] != n: c = par[c]
            if c >= 0: D[j] = rot(ax, np.radians(deg)) @ D[j]
        G[j, :3, :3] = D[j]; p = par[j]; G[j, :3, 3] = (G[p, :3, 3] + D[p] @ (R0[j, :3, 3] - R0[p, :3, 3])) if p >= 0 else R0[j, :3, 3]
    M = np.zeros((len(bones), 4, 4)); M[:] = np.eye(4); M[:, :3, :3] = G[:, :3, :3]; M[:, :3, 3] = G[:, :3, 3] - np.einsum('bij,bj->bi', G[:, :3, :3], R0[:, :3, 3])
    P = np.einsum('vb,bij,vj->vi', Wt, M, np.concatenate([V, np.ones((len(V), 1))], 1), optimize=True)[:, :3]; Rv = np.einsum('vb,bij->vij', Wt, M[:, :3, :3], optimize=True); Nc = np.einsum('fcij,fcj->fci', Rv[F], N); Nc /= np.linalg.norm(Nc, axis=2, keepdims=True) + 1e-9
    hip = (G[[j for j, b in enumerate(bones) if b.endswith('L Thigh')][0], :3, 3] + G[[j for j, b in enumerate(bones) if b.endswith('R Thigh')][0], :3, 3]) / 2; keep = np.array([m in ('body', 'head') for m in mats])[a['mat']]; lowest = np.percentile(P[F[keep]].reshape(-1, 3)[:, 1], .2)
    ft = P[P[:, 1] < lowest + .12]; o = np.array([hip[0], hip[1], hip[2]]) if org == 'hips' else np.array([(ft[:, 0].min() + ft[:, 0].max()) / 2, lowest, (ft[:, 2].min() + ft[:, 2].max()) / 2]); P -= o
    # pictures
    hb = [j for j, b in enumerate(bones) if b.endswith(' Head')][0]; bd = a['mat'] == mats.index('body'); C = V[F].mean(1); armw = Wt[:, [j for j, b in enumerate(bones) if 'Hand' in b or 'Finger' in b]].sum(1)[F].mean(1)
    im = tga(av, 'body'); src = np.asarray(im.resize((512, 512))).astype(float); cu = (uv.mean(1) % 1 * 511).astype(int); px = src[511 - cu[:, 1], cu[:, 0]]; isskin = (px[:, 0] > px[:, 1] * 1.16) & (px[:, 1] > px[:, 2] * 1.05) & (px[:, 0] - px[:, 2] > 26)
    for how, col, k, *px_ in dyes:
        if col is None: continue
        fa = np.abs(C[:, 0]); sel = bd & (armw < .5) & ((C[:, 1] > how[0]) | (fa > .24) & (how[1] > 1)) & (C[:, 1] < how[1])
        if av == 'Male_Child_02': fr = px / (px.sum(1, keepdims=True) + 1); sel &= (~isskin) | ((fa < .15)) | (px[:, 0] > 120)
        im = dye(im, V, F, uv, sel, col, k, *px_)
    x, y = i % COLS * B, i // COLS * (B + Hd); atlas.paste(im.resize((B, B), Image.LANCZOS), (x, y)); hd = tga(av, 'head'); atlas.paste(hd.resize((Hd, Hd), Image.LANCZOS), (x, y + B)); atlas.paste((24, 25, 28), (x + Hd + 20, y + B, x + Hd + 90, y + B + 70))
    u = uv % 1.0; u = np.where((uv == 1.0), 1.0, u); pad = .002; is_h = a['mat'] == mats.index('head'); Uv = np.zeros_like(u); U = u[..., 0].clip(pad, 1 - pad); Y = (1 - u[..., 1]).clip(pad, 1 - pad)
    Uv[..., 0] = np.where(is_h[:, None], x + U * Hd, x + U * B) / AW; Uv[..., 1] = np.where(is_h[:, None], y + B + Y * Hd, y + Y * B) / AH
    fc = np.nonzero(keep)[0]; k = np.concatenate([P[F[fc]].reshape(-1, 3), Nc[fc].reshape(-1, 3), Uv[fc].reshape(-1, 2)], 1); q, ix = np.unique(np.round(k, 5), axis=0, return_inverse=True); vv, nn, tt, ff = q[:, :3], q[:, 3:6], q[:, 6:], ix.reshape(-1, 3)
    if cam:      # the camera between the hands, in front of the eye
        L, R = [G[[j for j, b in enumerate(bones) if b.endswith(s + ' Hand')][0], :3, 3] - o for s in 'LR']; he = G[hb, :3, 3] - o; c = np.array([(L[0] + R[0]) / 2, he[1] + .10, max(he[2] + .19, (L[2] + R[2]) / 2 + .03)]); dk = np.array([(x + Hd + 55) / AW, (y + B + 35) / AH])
        for a_, b_, c_ in (box(c, (.075, .052, .038)), box(c + [0, .062, 0], (.028, .02, .03)), tube(c, .040, .046, .03, .20)): ff = np.concatenate([ff, c_ + len(vv)]); vv = np.concatenate([vv, a_]); nn = np.concatenate([nn, b_]); tt = np.concatenate([tt, np.tile(dk, (len(a_), 1))])
    prims[name] = dict(V=vv, N=nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9), F=ff, uv=tt); print(name, av, len(ff), 'hips', round(float(hip[1] - lowest), 3), 'height', round(float(np.ptp(P[:, 1])), 2))
b = io.BytesIO(); atlas.save(b, 'JPEG', quality=84); atlas.save(out.replace('.glb', '.png')); m = g.material('staff', map=g.image(b.getvalue(), 'image/jpeg'))
for n, p in prims.items(): p['mat'] = m; g.mesh(n, [p], skin=False)
g.save(out); print(AW, AH, 'picture', len(b.getvalue()) // 1024, 'KB')
