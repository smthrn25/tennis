# Build a rigged tennis player from MakeHuman (MPFB2, CC0 assets) and export it as GLB.
# usage: python build.py m|f out.glb   (writes out.blend next to it; python = a Python with `bpy` and MPFB2)
import sys, os, bpy, bmesh, math
from mathutils import Vector
fig, out = sys.argv[1], sys.argv[2]
import addon_utils
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
D = '/root/.config/blender/5.3/extensions/.user/user_default/mpfb/data'

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
male = fig == 'm'
macro = TargetService.get_default_macro_info_dict()
macro.update({'gender': 1.0 if male else 0.0, 'age': 0.5, 'muscle': 0.68 if male else 0.6, 'weight': 0.42 if male else 0.4,
              'proportions': 1.0, 'height': 0.62 if male else 0.55, 'cupsize': 0.45, 'firmness': 0.6})
macro['race'] = {'asian': 0.34, 'caucasian': 0.33, 'african': 0.33}
body = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, scale=0.1, macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(body, 'game_engine')
def add(rel, kind='Clothes'):
    return HumanService.add_mhclo_asset(os.path.join(D, rel), body, asset_type=kind, subdiv_levels=0, material_type='MAKESKIN')
parts = {}
parts['eyes'] = add('eyes/low-poly/low-poly.mhclo', 'Eyes')
parts['brows'] = add('eyebrows/eyebrow001/eyebrow001.mhclo', 'Eyebrows')
parts['lashes'] = add('eyelashes/eyelashes01/eyelashes01.mhclo', 'Eyelashes')
# three hair styles, one shown at a time by the game: short, ponytail, and a braid for the "bun" choice
HAIRS = {'short': 'hair/short02/short02.mhclo' if male else 'hair/bob02/bob02.mhclo', 'pony': 'hair/ponytail01/ponytail01.mhclo', 'bun': 'hair/braid01/braid01.mhclo', 'swept': 'hair/short04/short04.mhclo'}
for k, rel in HAIRS.items():
    o = add(rel, 'Clothes'); o.name = 'hair_' + k; parts['hair_' + k] = o
parts['teeth'] = add('teeth/teeth_base/teeth_base.mhclo', 'Teeth')
parts['tongue'] = add('tongue/tongue01/tongue01.mhclo', 'Tongue')
parts['shoes'] = add('clothes/shoes05/shoes05.mhclo')
parts['suit'] = add('clothes/male_casualsuit06/male_casualsuit06.mhclo' if male else 'clothes/female_casualsuit02/female_casualsuit02.mhclo')
print('PARTS', {k: (v.name, len(v.data.vertices)) for k, v in parts.items()})
print('BODY', body.name, len(body.data.vertices), [m.type + ':' + m.name for m in body.modifiers])
print('BONES', len(rig.data.bones), [b.name for b in rig.data.bones])
bpy.ops.wm.save_as_mainfile(filepath=out.replace('.glb', '.blend'))
