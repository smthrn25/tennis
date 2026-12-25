# Read one Rocketbox avatar (FBX with facial shapes) into plain arrays (npz): metres, y up, facing +z, x = the person's left.
# usage: python extract.py <folder with the fbx files> <out folder> <name> [<name> ...]
import bpy, sys, os
import numpy as np
D, O = sys.argv[1], sys.argv[2]
SHAPES = ['BrowDownLeft','BrowDownRight','BrowInnerUp','BrowOuterUpLeft','BrowOuterUpRight','CheekPuff','CheekSquintLeft','CheekSquintRight','EyeBlinkLeft','EyeBlinkRight','EyeSquintLeft','EyeSquintRight','EyeWideLeft','EyeWideRight','JawForward','JawOpen','MouthClose','MouthDimpleLeft','MouthDimpleRight','MouthFrownLeft','MouthFrownRight','MouthFunnel','MouthLowerDownLeft','MouthLowerDownRight','MouthPressLeft','MouthPressRight','MouthPucker','MouthRollLower','MouthRollUpper','MouthShrugLower','MouthShrugUpper','MouthSmileLeft','MouthSmileRight','MouthStretchLeft','MouthStretchRight','MouthUpperUpLeft','MouthUpperUpRight','NoseSneerLeft','NoseSneerRight']
gl = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
for n in sys.argv[3:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f'{D}/{n}__{n}_facial.fbx')
    o = [o for o in bpy.data.objects if o.type == 'MESH'][0]; arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; me = o.data; M = np.array(o.matrix_world)
    nv = len(me.vertices); co = np.empty(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); V = gl(co @ M[:3, :3].T + M[:3, 3])
    nl = len(me.loops); li = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', li); uv = np.empty(nl * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    cn = np.empty(nl * 3); me.corner_normals.foreach_get('vector', cn); R = np.linalg.inv(M[:3, :3]).T; cn = gl(cn.reshape(-1, 3) @ R.T); cn /= np.linalg.norm(cn, axis=1, keepdims=True) + 1e-12
    assert all(p.loop_total == 3 for p in me.polygons), n; F = li.reshape(-1, 3); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    mats = [m.name.split('_', 1)[1].split('.')[0] for m in me.materials]
    bones = [b.name for b in arm.data.bones]; A = np.array(arm.matrix_world); H = np.array([(A @ np.append(np.array(b.head_local), 1))[:3] for b in arm.data.bones]); H = gl(H); par = [bones.index(b.parent.name) if b.parent else -1 for b in arm.data.bones]
    gi = {g.index: bones.index(g.name) for g in o.vertex_groups if g.name in bones}; W = np.zeros((nv, len(bones)), np.float32)
    for v in me.vertices:
        for g in v.groups:
            if g.group in gi: W[v.index, gi[g.group]] += g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    sk = {}
    if me.shape_keys:
        for k in me.shape_keys.key_blocks:
            q = k.name.split('_', 2)
            if q[0] == 'AK' and q[2] in SHAPES: c = np.empty(nv * 3); k.data.foreach_get('co', c); sk['K_' + q[2]] = gl((c.reshape(-1, 3) - co) @ M[:3, :3].T).astype(np.float32)
    np.savez_compressed(f'{O}/{n}.npz', V=V, F=F, uv=uv.reshape(-1, 3, 2), N=cn.reshape(-1, 3, 3), mat=mi, mats=np.array(mats), bones=np.array(bones), H=H, par=np.array(par), W=W, **sk)
    print(n, nv, len(F), mats, len(sk))
