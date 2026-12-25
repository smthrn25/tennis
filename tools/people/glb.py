# A small GLB writer: meshes given as arrays, one skeleton, morph targets, embedded pictures.
import json, struct
import numpy as np
def quat(m):      # rotation matrix -> x, y, z, w
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 1e-4: return np.array([m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], 4 * w * w]) / (4 * w)
    x = np.sqrt(max(0, 1 + m[0, 0] - m[1, 1] - m[2, 2])) / 2; y = np.sqrt(max(0, 1 - m[0, 0] + m[1, 1] - m[2, 2])) / 2; z = np.sqrt(max(0, 1 - m[0, 0] - m[1, 1] + m[2, 2])) / 2; return np.array([x, np.copysign(y, m[0, 1] + m[1, 0]), np.copysign(z, m[0, 2] + m[2, 0]), w])
class Glb:
    def __init__(s): s.bin = bytearray(); s.j = dict(asset=dict(version='2.0', generator='tools/people'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], materials=[], buffers=[{}])
    def view(s, b, target=None):
        while len(s.bin) % 4: s.bin.append(0)
        v = dict(buffer=0, byteOffset=len(s.bin), byteLength=len(b)); s.bin += b
        if target: v['target'] = target
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, typ, target=34962, mm=False, norm=False):
        a = np.ascontiguousarray(a); ct = {np.dtype('float32'): 5126, np.dtype('uint32'): 5125, np.dtype('uint16'): 5123, np.dtype('uint8'): 5121}[a.dtype]
        q = dict(bufferView=s.view(a.tobytes(), target), componentType=ct, count=len(a) if typ != 'SCALAR' else a.size, type=typ)
        if mm: q['min'] = [float(x) for x in np.atleast_1d(a.min(0))]; q['max'] = [float(x) for x in np.atleast_1d(a.max(0))]
        if norm: q['normalized'] = True
        s.j['accessors'].append(q); return len(s.j['accessors']) - 1
    def image(s, data, mime):
        s.j.setdefault('images', []).append(dict(bufferView=s.view(data), mimeType=mime)); s.j.setdefault('samplers', [dict(magFilter=9729, minFilter=9987)])
        t = dict(sampler=0, source=len(s.j['images']) - 1)
        if mime == 'image/webp': t = dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=len(s.j['images']) - 1))); s.j['extensionsUsed'] = sorted(set(s.j.get('extensionsUsed', []) + ['EXT_texture_webp']))
        s.j.setdefault('textures', []).append(t); return len(s.j['textures']) - 1
    def material(s, name, color=(1, 1, 1, 1), map=None, normal=None, **k):
        p = dict(baseColorFactor=list(color), metallicFactor=0, roughnessFactor=k.pop('rough', 0.8))
        if map is not None: p['baseColorTexture'] = dict(index=map)
        m = dict(name=name, pbrMetallicRoughness=p, **k)
        if normal is not None: m['normalTexture'] = dict(index=normal)
        s.j['materials'].append(m); return len(s.j['materials']) - 1
    # bones: list of (name, parent, bind position[, (rest rotation 3x3, rest position)]). The files can rest in another pose than the one the skin was made in
    def skeleton(s, bones):
        base = len(s.j['nodes']); s.bn = []; R = [np.array(b[3][0], float) if len(b) > 3 else np.eye(3) for b in bones]; X = [np.array(b[3][1] if len(b) > 3 else b[2], float) for b in bones]
        for i, b in enumerate(bones):
            p = b[1]; Rl = R[i] if p < 0 else R[p].T @ R[i]; o = X[i] if p < 0 else R[p].T @ (X[i] - X[p]); n = dict(name=b[0], translation=[float(x) for x in o]); q = quat(Rl)
            if abs(q[3]) < 1 - 1e-9: n['rotation'] = [float(x) for x in q]
            s.j['nodes'].append(n); s.bn.append(base + i)
        for i, b in enumerate(bones):
            if b[1] >= 0: s.j['nodes'][base + b[1]].setdefault('children', []).append(base + i)
            else: s.j['scenes'][0]['nodes'].append(base + i)
        inv = np.tile(np.eye(4, dtype=np.float32), (len(bones), 1, 1)); inv[:, 3, :3] = -np.array([b[2] for b in bones], np.float32)      # (column major)
        s.j['skins'] = [dict(joints=s.bn, inverseBindMatrices=s.acc(inv.reshape(-1, 16), 'MAT4', None), skeleton=s.bn[0])]
    # prims: list of dicts: V, N, F, uv, uv2, col, J, W, mat, morphs {name: dV}
    def mesh(s, name, prims, skin=True, extras=None):
        out = []; names = None
        for p in prims:
            a = dict(POSITION=s.acc(p['V'].astype(np.float32), 'VEC3', mm=True), NORMAL=s.acc(p['N'].astype(np.float32), 'VEC3'))
            if p.get('uv') is not None: a['TEXCOORD_0'] = s.acc(p['uv'].astype(np.float32), 'VEC2')
            if p.get('uv2') is not None: a['TEXCOORD_1'] = s.acc(p['uv2'].astype(np.float32), 'VEC2')
            if p.get('col') is not None: a['COLOR_0'] = s.acc((np.clip(p['col'], 0, 1) * 255).round().astype(np.uint8), 'VEC4', norm=True)
            if skin: a['JOINTS_0'] = s.acc(p['J'].astype(np.uint8), 'VEC4'); a['WEIGHTS_0'] = s.acc(p['W'].astype(np.float32), 'VEC4')
            q = dict(attributes=a, indices=s.acc(p['F'].astype(np.uint32).reshape(-1), 'SCALAR', 34963), material=p['mat'])
            if p.get('morphs'): names = list(p['morphs']); q['targets'] = [dict(POSITION=s.acc(d.astype(np.float32), 'VEC3', mm=True)) for d in p['morphs'].values()]
            out.append(q)
        m = dict(name=name, primitives=out)
        if names: m['extras'] = dict(targetNames=names); m['weights'] = [0.0] * len(names)
        s.j['meshes'].append(m); n = dict(name=name, mesh=len(s.j['meshes']) - 1)
        if skin: n['skin'] = 0
        if extras: n['extras'] = extras
        s.j['nodes'].append(n); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def save(s, path):
        while len(s.bin) % 4: s.bin.append(0)
        s.j['buffers'][0]['byteLength'] = len(s.bin); js = json.dumps(s.j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(s.bin)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(s.bin), b'BIN\0') + bytes(s.bin))
