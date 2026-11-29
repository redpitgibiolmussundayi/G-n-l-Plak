# kb_bake.py — ışık haritası UV'leri, fırınlama ve 360° ortam görüntüsü.
#   python kb_bake.py uv                       → kh.blend → kh_lm.blend (WORLD nesnesi, LM UV)
#   python kb_bake.py bake <set> <res> <spp>   → lm_<set>.npy
#   python kb_bake.py env <set> <w> <spp>      → env_<set>.npy
import sys, os, math, time
sys.path.insert(0, '/home/claude/khnew/blend')
import bpy, bmesh
import numpy as np
from mathutils import Vector
OUT = '/home/claude/khnew/bake/'
os.makedirs(OUT, exist_ok=True)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
cmd = argv[0]

def uv_area(me, layer):
    uvs = me.uv_layers[layer].data
    a = 0.0
    for p in me.polygons:
        pts = [uvs[i].uv for i in p.loop_indices]
        s = 0.0
        for i in range(len(pts)):
            x0, y0 = pts[i]; x1, y1 = pts[(i + 1) % len(pts)]
            s += x0 * y1 - x1 * y0
        a += abs(s) / 2
    return a

def lm_from_uv0(o, dens):
    """LM UV = UV0 adaları, her ada gerçek alanına (m²) ölçeklenir. Dejenere adalar yüz düzlemine izdüşer."""
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    uv0 = bm.loops.layers.uv['UV0']
    lm = bm.loops.layers.uv.get('LM') or bm.loops.layers.uv.new('LM')
    bm.faces.ensure_lookup_table()
    nF = len(bm.faces)
    parent = list(range(nF))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]; i = parent[i]
        return i
    for e in bm.edges:
        lf = list(e.link_loops)
        if len(lf) != 2:
            continue
        la, lb = lf
        if la.face.normal.dot(lb.face.normal) < -0.5:
            continue
        a1 = la[uv0].uv; a2 = la.link_loop_next[uv0].uv; b1 = lb[uv0].uv; b2 = lb.link_loop_next[uv0].uv
        if (a1 - b2).length < 1e-5 and (a2 - b1).length < 1e-5:
            ra, rb = find(la.face.index), find(lb.face.index)
            if ra != rb:
                parent[ra] = rb
    isl = {}
    for f in bm.faces:
        isl.setdefault(find(f.index), []).append(f)
    nI = 0
    for faces in isl.values():
        a3 = sum(f.calc_area() for f in faces)
        au = 0.0
        for f in faces:
            pts = [l[uv0].uv for l in f.loops]
            s_ = 0.0
            for i in range(len(pts)):
                x0, y0 = pts[i]; x1, y1 = pts[(i + 1) % len(pts)]
                s_ += x0 * y1 - x1 * y0
            au += abs(s_) / 2
        if a3 < 1e-10:
            for f in faces:
                for l in f.loops:
                    l[lm].uv = (0, 0)
            continue
        if au < a3 * 1e-6:
            for f in faces:                       # yüz düzlemine izdüşüm (her yüz ayrı ada)
                n = f.normal; v0 = f.loops[0].vert.co
                ax = (f.loops[1].vert.co - v0); ax = ax.normalized() if ax.length > 1e-9 else Vector((1, 0, 0))
                ay = n.cross(ax)
                for l in f.loops:
                    d = l.vert.co - v0
                    l[lm].uv = (d.dot(ax) * dens, d.dot(ay) * dens)
                nI += 1
            continue
        k = math.sqrt(a3 / au) * dens
        for f in faces:
            for l in f.loops:
                u = l[uv0].uv
                l[lm].uv = (u.x * k, u.y * k)
        nI += 1
    bm.to_mesh(me); bm.free()
    return nI

def prep_uv():
    bpy.ops.wm.open_mainfile(filepath='/home/claude/khnew/blend/kh.blend')
    objs = [o for o in bpy.data.collections['LM'].all_objects if o.type == 'MESH']
    t0 = time.time(); tot = 0
    for o in objs:
        bpy.context.view_layer.objects.active = o
        if o.matrix_world != o.matrix_world.Identity(4):
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        n = lm_from_uv0(o, float(o.get('dens', 1.0)))
        tot += n
        print(f'  uv {o.name:18s} faces {len(o.data.polygons):6d} islands {n:6d}')
    print('islands', tot, round(time.time() - t0, 1), 's')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    W = bpy.context.view_layer.objects.active; W.name = 'WORLD'
    me = W.data
    me.uv_layers.active = me.uv_layers['LM']
    t0 = time.time()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='ANY', scale=True, merge_overlap=False,
                            margin_method='FRACTION', margin=0.0016, pin=False, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    print('pack', round(time.time() - t0, 1), 's', 'faces', len(me.polygons))
    me.uv_layers['UV0'].active_render = True
    bpy.ops.wm.save_as_mainfile(filepath='/home/claude/khnew/blend/kh_lm.blend')

def bake_prep(res, name):
    """Malzemeleri fırın için hazırla: metal→0, normal haritası kapalı, hedef görüntü düğümü."""
    img = bpy.data.images.new(name, res, res, float_buffer=True, alpha=True)
    img.generated_color = (0, 0, 0, 0)
    W = bpy.data.objects['WORLD']
    for slot in W.material_slots:
        m = slot.material
        nt = m.node_tree; N = nt.nodes
        bs = N.get('Principled BSDF')
        if bs:
            bs.inputs['Metallic'].default_value = 0.0
            if bs.inputs['Metallic'].is_linked:
                nt.links.remove(bs.inputs['Metallic'].links[0])
            bs.inputs['Transmission Weight'].default_value = 0.0
        nm = N.get('nmap')
        if nm:
            nm.inputs['Strength'].default_value = 0.0
        t = N.get('BAKE') or N.new('ShaderNodeTexImage')
        t.name = 'BAKE'; t.image = img
        uvn = N.get('BAKEUV') or N.new('ShaderNodeUVMap'); uvn.name = 'BAKEUV'; uvn.uv_map = 'LM'
        if not t.inputs['Vector'].is_linked:
            nt.links.new(uvn.outputs['UV'], t.inputs['Vector'])
        N.active = t
    return img

def save_npy(img, path):
    w, h = img.size
    a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a)
    np.save(path, a.reshape(h, w, 4))

def do_bake(which, res, spp):
    bpy.ops.wm.open_mainfile(filepath='/home/claude/khnew/blend/kh_lm.blend')
    import kb_world
    kb_world.setup(which)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 1; sc.cycles.transmission_bounces = 2
    sc.cycles.sample_clamp_indirect = 6.0
    for o in bpy.data.objects:
        if o.get('glass'):
            o.hide_render = True
    img = bake_prep(res, 'lm_' + which)
    W = bpy.data.objects['WORLD']
    bpy.ops.object.select_all(action='DESELECT'); W.select_set(True); bpy.context.view_layer.objects.active = W
    W.data.uv_layers.active = W.data.uv_layers['LM']
    bk = sc.render.bake
    bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.use_pass_color = False
    bk.margin = 6 if res >= 2048 else 4; bk.margin_type = 'EXTEND'; bk.target = 'IMAGE_TEXTURES'; bk.use_clear = True
    t0 = time.time()
    bpy.ops.object.bake(type='DIFFUSE')
    print('bake', which, res, spp, round(time.time() - t0, 1), 's')
    save_npy(img, OUT + f'lm_{which}.npy')
    # kapsama maskesi (adalar) için ayrıca: aynı UV ile beyaz emisyon fırını yerine UV rasterı python'da yapılır

def do_env(which, w, spp):
    bpy.ops.wm.open_mainfile(filepath='/home/claude/khnew/blend/kh_lm.blend')
    import kb_world
    from kb_lib import tb
    kb_world.setup(which)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4
    sc.render.resolution_x = w; sc.render.resolution_y = w // 2; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    sc.view_settings.view_transform = 'Standard'
    cd = bpy.data.cameras.new('pano'); cd.type = 'PANO'
    try:
        cd.panorama_type = 'EQUIRECTANGULAR'
    except Exception:
        cd.cycles.panorama_type = 'EQUIRECTANGULAR'
    cam = bpy.data.objects.new('pano', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = tb((0.0, 1.6, 0.5))
    # Cycles equirect: kamera -Z bakar, X ekseni etrafında 90°: ufuk ortada
    cam.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    sc.render.filepath = OUT + f'env_{which}.exr'
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(sc.render.filepath); ww, hh = im.size
    a = np.empty(ww * hh * 4, np.float32); im.pixels.foreach_get(a)
    np.save(OUT + f'env_{which}.npy', a.reshape(hh, ww, 4))
    print('env', which)

if cmd == 'uv':
    prep_uv()
elif cmd == 'bake':
    do_bake(argv[1], int(argv[2]), int(argv[3]))
elif cmd == 'env':
    do_env(argv[1], int(argv[2]), int(argv[3]))
