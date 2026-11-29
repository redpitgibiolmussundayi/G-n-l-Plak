import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/g-n-l-plak/kh-av.glb')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
print('armature', arm.name, len(arm.data.bones))
print([b.name for b in arm.data.bones])
for o in bpy.data.objects:
    if o.type == 'MESH': print(o.name, len(o.data.polygons), [m.name for m in o.data.materials], o.data.shape_keys and len(o.data.shape_keys.key_blocks))
import mathutils
print('height', max((o.matrix_world @ mathutils.Vector(c))[2] for o in bpy.data.objects if o.type=='MESH' for c in o.bound_box))
