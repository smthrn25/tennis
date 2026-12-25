# Read Rocketbox animations (FBX) into plain arrays (npz): for every frame where each bone is and how it is turned.
# metres, y up, facing +z, x = the person's left; T = 4x4 per frame and bone, fps, bones
# usage: python anim.py <folder with the fbx files> <out folder> <name> [<name> ...]     ("rest:<avatar>" = the resting bones of an avatar, from <name>__<name>_facial.fbx)
import bpy, sys, os
import numpy as np
D, O = sys.argv[1], sys.argv[2]
C = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.0]])
def met(M):      # a metre scale in the matrix is taken out
    M = C @ M; s = np.linalg.norm(M[:3, 0]); M = M.copy(); M[:3, :3] /= s; return M
for n in sys.argv[3:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if n.startswith('rest:'):
        n = n[5:]; bpy.ops.import_scene.fbx(filepath=f'{D}/{n}__{n}_facial.fbx'); arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; A = np.array(arm.matrix_world)
        np.savez_compressed(f'{O}/{n}_rest.npz', T=np.array([met(A @ np.array(b.matrix_local)) for b in arm.data.bones], np.float32), bones=np.array([b.name for b in arm.data.bones])); print(n, 'rest'); continue
    bpy.ops.import_scene.fbx(filepath=f'{D}/{n}.fbx', use_anim=True); arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; sc = bpy.context.scene
    for o in list(bpy.data.objects):
        if o.type == 'MESH': bpy.data.objects.remove(o)
    acts = [a for a in bpy.data.actions]; f0, f1 = int(min(a.frame_range[0] for a in acts)), int(round(max(a.frame_range[1] for a in acts))); fps = sc.render.fps / sc.render.fps_base; B = [b.name for b in arm.pose.bones]; T = []
    for f in range(f0, f1 + 1):
        sc.frame_set(f); A = np.array(arm.matrix_world); T.append([met(A @ np.array(pb.matrix)) for pb in arm.pose.bones])
    np.savez_compressed(f'{O}/{n}.npz', T=np.array(T, np.float32), bones=np.array(B), fps=fps); print(n, len(T), 'frames', round(fps, 2), 'fps', len(B), 'bones', flush=True)
