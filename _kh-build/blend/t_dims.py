import bpy, os, glob
from mathutils import Vector
R = '/home/claude/khnew/assets/models/'
for d in sorted(os.listdir(R)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    f = glob.glob(R + d + '/*.gltf')[0]
    bpy.ops.import_scene.gltf(filepath=f)
    mn = Vector((1e9,)*3); mx = Vector((-1e9,)*3); tris = 0; mats = set(); imgs = set()
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
        tris += sum(len(p.vertices) - 2 for p in o.data.polygons); mats |= {m.name for m in o.data.materials}
    for im in bpy.data.images: imgs.add(im.size[0])
    s = mx - mn
    print(f'{d:28s} size x{s.x:.2f} y{s.y:.2f} z{s.z:.2f}  min z {mn.z:.2f} tris {tris} mats {len(mats)} imgs {len(bpy.data.images)}')
