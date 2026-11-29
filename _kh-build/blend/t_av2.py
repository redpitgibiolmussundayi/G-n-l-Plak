import bpy, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/g-n-l-plak/kh-av.glb')
for o in bpy.data.objects:
    if o.type=='MESH' and o.name in ('Icosphere',): o.hide_render=True
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.render.resolution_x=480; sc.render.resolution_y=640
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0.6
bpy.ops.object.light_add(type='AREA', location=(1.5,-2,2.5)); L=bpy.context.object; L.data.energy=400; L.data.size=1.5; L.rotation_euler=(0.9,0,0.5)
bpy.ops.object.camera_add(location=(0,-3.2,1.1)); cam=bpy.context.object; cam.rotation_euler=(math.radians(88),0,0); sc.camera=cam; cam.data.lens=45
sc.render.filepath='/tmp/claude-0/-home-claude/645fd327-2733-5cbd-81fe-2901e892ed16/scratchpad/kh/av_prev.png'
bpy.ops.render.render(write_still=True)
