# kb_prev.py — kh.blend'den önizleme render'ı (Cycles) → EXR. Kullanım:
# python kb_prev.py <set: night|day> <samples> <w> <h> <out_prefix> <x,y,z,yaw,pitch,fov> [...]
import sys
sys.path.insert(0, '/home/claude/khnew/blend')
import bpy, math
from mathutils import Euler, Vector
from kb_lib import tb, lin

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
SET, SAMPLES, W, Hh, OUT = argv[0], int(argv[1]), int(argv[2]), int(argv[3]), argv[4]
VIEWS = [list(map(float, a.split(','))) for a in argv[5:]]

bpy.ops.wm.open_mainfile(filepath='/home/claude/khnew/blend/kh.blend')
import kb_world
kb_world.setup(SET)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = False
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 4
sc.cycles.sample_clamp_indirect = 8.0
sc.render.resolution_x = W; sc.render.resolution_y = Hh; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
sc.view_settings.view_transform = 'Standard'
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cd.sensor_fit = 'VERTICAL'; cd.clip_start = 0.04; cd.clip_end = 200
for i, (x, y, z, yaw, pitch, fov) in enumerate(VIEWS):
    cam.location = tb((x, y, z)); cam.rotation_euler = Euler((math.pi / 2 + pitch, 0, yaw), 'XYZ')
    cd.angle = math.radians(fov)
    sc.render.filepath = f'{OUT}_{i}.exr'
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(sc.render.filepath); w_, h_ = im.size
    import numpy as np
    a = np.empty(w_ * h_ * 4, np.float32); im.pixels.foreach_get(a)
    np.save(f'{OUT}_{i}.npy', a.reshape(h_, w_, 4)[::-1]); bpy.data.images.remove(im)
    print('rendered', sc.render.filepath)
