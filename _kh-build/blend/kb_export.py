# kb_export.py — kh_lm.blend → world.glb (geometri + UV0 + LM) ve world.json (malzemeler)
import sys, os, json
sys.path.insert(0, '/home/claude/khnew/blend')
import bpy
OUT = '/home/claude/khnew/out/'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath='/home/claude/khnew/blend/kh_lm.blend')
for o in list(bpy.data.objects):
    if o.type not in ('MESH',):
        bpy.data.objects.remove(o, do_unlink=True)
# NOLM nesneleri: tek UV
for o in bpy.data.objects:
    me = o.data
    names = [u.name for u in me.uv_layers]
    if o.name == 'WORLD':
        # sıra: UV0, LM
        assert names[:2] == ['UV0', 'LM'], names
    else:
        for n in names[1:]:
            me.uv_layers.remove(me.uv_layers[n])
# malzeme görüntülerini dışa aktarma (dokular ayrı dosya)
mats = sorted({s.material.name for o in bpy.data.objects for s in o.material_slots if s.material})
bpy.ops.export_scene.gltf(filepath=OUT + 'world_raw.glb', export_format='GLB', use_selection=False,
                          export_texcoords=True, export_normals=True, export_tangents=False,
                          export_materials='EXPORT', export_image_format='NONE', export_yup=True,
                          export_apply=True, export_extras=True, export_cameras=False, export_lights=False)
print('exported', mats)
json.dump({'materials': mats}, open(OUT + 'world_mats.json', 'w'))
