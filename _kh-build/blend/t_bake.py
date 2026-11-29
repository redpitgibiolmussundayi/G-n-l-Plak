import bpy, time, math
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 64
# room
bpy.ops.mesh.primitive_cube_add(size=1); room = bpy.context.object; room.scale = (8, 6, 3); room.location = (0, 0, 1.5)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.flip_normals(); bpy.ops.object.mode_set(mode='OBJECT')
for i in range(6):
    bpy.ops.mesh.primitive_cube_add(size=0.8, location=(-3 + i * 1.2, 0, 0.4))
bpy.ops.object.light_add(type='POINT', location=(0, 0, 2.6)); bpy.context.object.data.energy = 300; bpy.context.object.data.shadow_soft_size = 0.05
for o in bpy.data.objects: o.select_set(o.type == 'MESH')
bpy.context.view_layer.objects.active = room; bpy.ops.object.join()
ob = bpy.context.object
mat = bpy.data.materials.new('m'); mat.use_nodes = True; ob.data.materials.append(mat)
ob.data.uv_layers.new(name='LM'); ob.data.uv_layers.active = ob.data.uv_layers['LM']
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(island_margin=0.01); bpy.ops.object.mode_set(mode='OBJECT')
img = bpy.data.images.new('lm', 1024, 1024, float_buffer=True)
nt = mat.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False; sc.render.bake.margin = 4
t = time.time(); bpy.ops.object.bake(type='DIFFUSE'); print('bake s', round(time.time() - t, 1))
img.filepath_raw = '/home/claude/khnew/blend/t_lm.exr'; img.file_format = 'OPEN_EXR'; img.save()
print('denoisers', [d.identifier for d in bpy.types.CyclesRenderSettings.bl_rna.properties['denoiser'].enum_items])
