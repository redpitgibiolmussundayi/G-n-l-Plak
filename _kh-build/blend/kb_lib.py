# kb_lib.py — Kıraathane sahnesini Blender'da kurmak için yardımcılar.
# Bütün kurucu fonksiyonlar three.js koordinatı alır (x, y yukarı, z). Blender'a (x, -z, y) olarak çevrilir.
import bpy, bmesh, math, os, json, glob, random
from mathutils import Vector, Matrix, Euler, Quaternion

ROOT = '/home/claude/khnew/'
TEXD = ROOT + 'tex_out/'
CFG = {'nrm': True}          # önizlemede normal haritası açık, fırınlamada kapalı

def tb(p):
    return Vector((p[0], -p[2], p[1]))

def srgb2lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hexrgb(h):
    if isinstance(h, (tuple, list)):
        return tuple(h)
    return ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)

def lin(h):
    return tuple(srgb2lin(c) for c in hexrgb(h))

# ------------------------------------------------------------------ malzemeler
MATS = {}

def defmat(name, **kw):
    """tex: tex_out/<tex>_d.jpg (+_n, _r), texpath: tam yol, color: çarpan/düz renk, rough, metal,
    nrm: normal haritası, orm: pürüz haritası, emit: renk, emitI: güç, lm: ışık haritası (varsayılan True),
    glass: cam, alpha, sc: dünya UV ölçeği (m), dens: ışık haritası yoğunluk çarpanı"""
    kw.setdefault('lm', True)
    MATS[name] = kw
    return name

_img = {}
def img(path, noncolor=False):
    key = (path, noncolor)
    if key in _img:
        return _img[key]
    im = bpy.data.images.load(path, check_existing=False)
    if noncolor:
        im.colorspace_settings.name = 'Non-Color'
    _img[key] = im
    return im

def _sock(node, name, typ=None, out=False):
    for s in (node.outputs if out else node.inputs):
        if s.name == name and (typ is None or s.type == typ):
            return s
    raise KeyError(name)

_bm = {}
def bmat(name):
    if name in _bm:
        return _bm[name]
    spec = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    bs = N.get('Principled BSDF')
    uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'UV0'
    tex = spec.get('texpath') or (TEXD + spec['tex'] + '_d.jpg' if spec.get('tex') else None)
    if tex:
        t = N.new('ShaderNodeTexImage'); t.image = img(tex); t.name = 'albedo'
        L.new(uvn.outputs['UV'], t.inputs['Vector'])
        if 'color' in spec:
            mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
            mx.inputs['Factor'].default_value = 1.0
            L.new(t.outputs['Color'], _sock(mx, 'A', 'RGBA'))
            _sock(mx, 'B', 'RGBA').default_value = (*lin(spec['color']), 1)
            L.new(_sock(mx, 'Result', 'RGBA', True), bs.inputs['Base Color'])
        else:
            L.new(t.outputs['Color'], bs.inputs['Base Color'])
        if spec.get('alphatex'):
            L.new(t.outputs['Alpha'], bs.inputs['Alpha'])
    else:
        bs.inputs['Base Color'].default_value = (*lin(spec.get('color', 0xcccccc)), 1)
    bs.inputs['Roughness'].default_value = spec.get('rough', 0.6)
    bs.inputs['Metallic'].default_value = spec.get('metal', 0.0)
    if spec.get('orm') and spec.get('tex'):
        p = TEXD + spec['tex'] + '_r.jpg'
        if os.path.exists(p):
            r = N.new('ShaderNodeTexImage'); r.image = img(p, True)
            L.new(uvn.outputs['UV'], r.inputs['Vector'])
            sp = N.new('ShaderNodeSeparateColor')
            L.new(r.outputs['Color'], sp.inputs['Color'])
            L.new(sp.outputs['Green'], bs.inputs['Roughness'])
    if spec.get('nrm') and spec.get('tex'):
        p = TEXD + spec['tex'] + '_n.jpg'
        if os.path.exists(p):
            r = N.new('ShaderNodeTexImage'); r.image = img(p, True); r.name = 'normal'
            L.new(uvn.outputs['UV'], r.inputs['Vector'])
            nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'UV0'; nm.name = 'nmap'
            nm.inputs['Strength'].default_value = spec.get('nrmS', 1.0)
            L.new(r.outputs['Color'], nm.inputs['Color'])
            L.new(nm.outputs['Normal'], bs.inputs['Normal'])
    if spec.get('emit') is not None:
        bs.inputs['Emission Color'].default_value = (*lin(spec['emit']), 1)
        bs.inputs['Emission Strength'].default_value = spec.get('emitI', 1.0)
        if spec.get('emittex'):
            # dokulu ışık (mozaik lamba): renk dokusu ışığa da gider
            L.new(N['albedo'].outputs['Color'], bs.inputs['Emission Color'])
    if spec.get('glass'):
        bs.inputs['Transmission Weight'].default_value = 1.0
        bs.inputs['Roughness'].default_value = spec.get('rough', 0.02)
        bs.inputs['IOR'].default_value = 1.45
    if spec.get('alpha') is not None and spec.get('alpha') < 1:
        bs.inputs['Alpha'].default_value = spec['alpha']
    if spec.get('spec') is not None:
        bs.inputs['Specular IOR Level'].default_value = spec['spec']
    _bm[name] = m
    return m

# ------------------------------------------------------------------ geometri
class G:
    """Basit mesh biriktirici. Noktalar three koordinatında."""
    def __init__(s):
        s.V = []; s.F = []; s.UV = []; s.M = []; s.S = []; s.mats = []

    def mi(s, name):
        if name not in s.mats:
            s.mats.append(name)
        return s.mats.index(name)

    def face(s, pts, uvs, mat, smooth=False):
        b = len(s.V)
        s.V.extend([Vector(p) for p in pts])
        s.F.append(tuple(range(b, b + len(pts))))
        s.UV.append([tuple(u) for u in uvs]); s.M.append(s.mi(mat)); s.S.append(smooth)

    def grid(s, P, UV, mat, smooth=True, closeu=False):
        """P[satır][sütun] → dörtgenler (ortak köşeler)."""
        R, C = len(P), len(P[0])
        b = len(s.V)
        for row in P:
            s.V.extend([Vector(p) for p in row])
        mi = s.mi(mat)
        for r in range(R - 1):
            for c in range(C - 1):
                a = b + r * C + c
                s.F.append((a, a + 1, a + C + 1, a + C))
                s.UV.append([UV[r][c], UV[r][c + 1], UV[r + 1][c + 1], UV[r + 1][c]])
                s.M.append(mi); s.S.append(smooth)

    def tf(s, M, start=0):
        """start'tan itibaren eklenen noktaları dönüştür."""
        for i in range(start, len(s.V)):
            s.V[i] = M @ s.V[i]

    def add(s, o, M=None):
        b = len(s.V)
        for v in o.V:
            s.V.append(M @ v if M is not None else v.copy())
        for f, uv, mi, sm in zip(o.F, o.UV, o.M, o.S):
            s.F.append(tuple(i + b for i in f)); s.UV.append(list(uv)); s.M.append(s.mi(o.mats[mi])); s.S.append(sm)

    # -------- kutu (yerel eksenler, isteğe bağlı M ile dönüştürülür)
    def box(s, x0, y0, z0, x1, y1, z1, mat, sc=1.0, M=None, skip=(), uvo=(0, 0)):
        n0 = len(s.V)
        c = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        F = {
            'nz': ((1, 0, 3, 2), 'xy'), 'pz': ((4, 5, 6, 7), 'xy'),
            'nx': ((0, 4, 7, 3), 'zy'), 'px': ((5, 1, 2, 6), 'zy'),
            'ny': ((0, 1, 5, 4), 'xz'), 'py': ((3, 7, 6, 2), 'xz'),
        }
        for k, (idx, ax) in F.items():
            if k in skip:
                continue
            pts = [c[i] for i in idx]
            uvs = [_proj(p, ax, sc, uvo) for p in pts]
            s.face(pts, uvs, mat)
        if M is not None:
            s.tf(M, n0)

    def lathe(s, prof, mat, n=24, sc=1.0, M=None, smooth=True, a0=0.0, a1=2 * math.pi, uvr=None):
        """prof: [(r, y), ...] alttan üste; Y ekseni etrafında."""
        n0 = len(s.V)
        L = [0.0]
        for i in range(1, len(prof)):
            L.append(L[-1] + math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]))
        rmax = uvr or max(p[0] for p in prof) or 0.1
        P, UV = [], []
        for (r, y), l in zip(prof, L):
            row, urow = [], []
            for k in range(n + 1):
                a = a0 + (a1 - a0) * k / n
                row.append((r * math.sin(a), y, r * math.cos(a)))
                urow.append(((a - a0) * rmax / sc, l / sc))
            P.append(row); UV.append(urow)
        s.grid(P, UV, mat, smooth)
        if M is not None:
            s.tf(M, n0)

    def tube(s, path, r, mat, n=8, sc=1.0, M=None, caps=True, closed=False):
        n0 = len(s.V)
        pts = [Vector(p) for p in path]
        m = len(pts)
        T = []
        for i in range(m):
            if closed:
                a = pts[(i + 1) % m] - pts[i - 1]
            else:
                a = pts[min(i + 1, m - 1)] - pts[max(i - 1, 0)]
            T.append(a.normalized())
        ref = Vector((0, 1, 0)) if abs(T[0].y) < 0.9 else Vector((1, 0, 0))
        Ns = [T[0].cross(ref).normalized()]
        for i in range(1, m):
            b = T[i - 1].cross(T[i])
            if b.length < 1e-7:
                Ns.append(Ns[-1].copy())
            else:
                ang = math.acos(max(-1.0, min(1.0, T[i - 1].dot(T[i]))))
                Ns.append((Matrix.Rotation(ang, 3, b.normalized()) @ Ns[-1]).normalized())
        if closed:
            pts.append(pts[0]); T.append(T[0]); Ns.append(Ns[0])
        P, UV = [], []
        Lc = 0.0
        for i in range(len(pts)):
            if i:
                Lc += (pts[i] - pts[i - 1]).length
            ri = r[min(i, len(r) - 1)] if isinstance(r, (list, tuple)) else r
            B = T[i].cross(Ns[i])
            row, urow = [], []
            for k in range(n + 1):
                a = 2 * math.pi * k / n
                row.append(tuple(pts[i] + (Ns[i] * math.cos(a) + B * math.sin(a)) * ri))
                urow.append((k / n * 2 * math.pi * ri / sc, Lc / sc))
            P.append(row); UV.append(urow)
        s.grid(P, UV, mat, True)
        if caps and not closed:
            cu = [(0.5 + 0.5 * math.cos(2 * math.pi * k / n), 0.5 + 0.5 * math.sin(2 * math.pi * k / n)) for k in range(n)]
            s.face(P[0][:-1][::-1], cu[::-1], mat)      # başlangıç: -T yönüne bakar
            s.face(P[-1][:-1], cu, mat)                 # bitiş: +T yönüne bakar
        if M is not None:
            s.tf(M, n0)

    def quad(s, p0, p1, p2, p3, mat, uvs=None, sc=1.0):
        pts = [p0, p1, p2, p3]
        if uvs is None:
            n = (Vector(p1) - Vector(p0)).cross(Vector(p3) - Vector(p0))
            ax = 'zy' if abs(n.x) >= max(abs(n.y), abs(n.z)) else ('xz' if abs(n.y) >= abs(n.z) else 'xy')
            uvs = [_proj(p, ax, sc) for p in pts]
        s.face(pts, uvs, mat)

    def obj(s, name, coll=None, weld=False, **props):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tb(v) for v in s.V], [], s.F)
        uvl = me.uv_layers.new(name='UV0')
        flat = [c for uvs in s.UV for uv in uvs for c in uv]
        uvl.data.foreach_set('uv', flat)
        me.polygons.foreach_set('material_index', s.M)
        me.polygons.foreach_set('use_smooth', s.S)
        for mn in s.mats:
            me.materials.append(bmat(mn))
        me.validate(); me.update()
        ob = bpy.data.objects.new(name, me)
        (coll or bpy.context.scene.collection).objects.link(ob)
        if weld:
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            bm.to_mesh(me); bm.free()
        for k, v in props.items():
            ob[k] = v
        return ob


def _proj(p, ax, sc, uvo=(0, 0)):
    x, y, z = p
    if ax == 'xy':
        return (x / sc + uvo[0], y / sc + uvo[1])
    if ax == 'zy':
        return (z / sc + uvo[0], y / sc + uvo[1])
    return (x / sc + uvo[0], z / sc + uvo[1])


def TRS(x=0, y=0, z=0, ry=0.0, rx=0.0, rz=0.0, s=1.0):
    """three koordinatında dönüşüm (önce ölçek, sonra X,Y,Z dönme sırası: R = Ry @ Rx @ Rz)."""
    R = Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
    S = Matrix.Diagonal((s, s, s, 1)) if not isinstance(s, (tuple, list)) else Matrix.Diagonal((s[0], s[1], s[2], 1))
    return Matrix.Translation((x, y, z)) @ R @ S


# ------------------------------------------------------------------ koleksiyonlar
def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


# ------------------------------------------------------------------ hazır modeller (Poly Haven glTF)
def import_model(name, x, y, z, ry=0.0, s=1.0, coll_=None, decimate=None, anchor='bottom', rx=0.0, dims=None, **props):
    f = glob.glob(ROOT + 'assets/models/' + name + '/*.gltf')[0]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    bpy.context.view_layer.update()
    # dünya matrislerini uygula, ebeveynleri kaldır
    for o in meshes:
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
    for o in new:
        if o.type != 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = 'M_' + name
    if decimate:
        md = ob.modifiers.new('dec', 'DECIMATE'); md.ratio = decimate
        bpy.ops.object.modifier_apply(modifier='dec')
    # sınır kutusu (Blender koordinatı; Z yukarı)
    bb = [Vector(c) for c in ob.bound_box]
    mn = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    mx = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    ctr = (mn + mx) / 2
    if anchor == 'bottom':
        piv = Vector((ctr.x, ctr.y, mn.z))
    elif anchor == 'top':
        piv = Vector((ctr.x, ctr.y, mx.z))
    elif anchor == 'back':      # arka yüz (Blender +Y = three -Z), duvara asılanlar için
        piv = Vector((ctr.x, mx.y, ctr.z))
    else:
        piv = ctr
    me = ob.data
    me.transform(Matrix.Translation(-piv))
    if dims:
        sx = dims / max(mx.x - mn.x, mx.y - mn.y)
        s = s * sx
    # UV0 adı
    if me.uv_layers:
        me.uv_layers[0].name = 'UV0'
    ob.location = tb((x, y, z))
    ob.rotation_euler = Euler((rx, 0, ry), 'XYZ')
    ob.scale = (s, s, s)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if coll_:
        for c in ob.users_collection:
            c.objects.unlink(ob)
        coll_.objects.link(ob)
    for k, v in props.items():
        ob[k] = v
    ob['model'] = name
    # malzemeleri çalışma zamanı kaydına ekle
    drop = []
    for i, slot in enumerate(ob.material_slots):
        m = slot.material
        if not m:
            continue
        if m.name in MATS:
            continue
        spec = {'lm': True, 'model': name}
        bs = m.node_tree.nodes.get('Principled BSDF')
        def src_img(sock):
            if not sock.is_linked:
                return None
            n = sock.links[0].from_node
            for _ in range(4):
                if n.type == 'TEX_IMAGE':
                    return bpy.path.abspath(n.image.filepath) if n.image else None
                ins = [x for x in n.inputs if x.is_linked]
                if not ins:
                    return None
                n = ins[0].links[0].from_node
            return None
        if bs:
            spec['texpath'] = src_img(bs.inputs['Base Color'])
            if not spec['texpath']:
                c = bs.inputs['Base Color'].default_value
                spec['color'] = '#%02x%02x%02x' % tuple(int(max(0, min(1, (v ** (1 / 2.2)))) * 255) for v in c[:3])
            spec['nrmpath'] = src_img(bs.inputs['Normal'])
            spec['roughpath'] = src_img(bs.inputs['Roughness'])
            spec['rough'] = bs.inputs['Roughness'].default_value if not bs.inputs['Roughness'].is_linked else 0.6
            spec['metal'] = bs.inputs['Metallic'].default_value if not bs.inputs['Metallic'].is_linked else 0.0
            if bs.inputs['Metallic'].is_linked:
                spec['metal'] = 0.5
            e = src_img(bs.inputs['Emission Color'])
            if e:
                spec['emitpath'] = e
            if bs.inputs['Alpha'].is_linked:
                spec['alphaTest'] = 0.5
                if m.blend_method == 'BLEND' or 'glass' in m.name.lower():
                    drop.append(i)
        spec['dropped'] = i in drop
        MATS[m.name] = spec
    if drop:
        # cam/opak olmayan parçaları kaldır
        bm = bmesh.new(); bm.from_mesh(ob.data)
        rm = [f for f in bm.faces if f.material_index in drop]
        bmesh.ops.delete(bm, geom=rm, context='FACES')
        bm.to_mesh(ob.data); bm.free()
    return ob


def dup(ob, x, y, z, ry=0.0, name=None):
    o2 = ob.copy(); o2.data = ob.data.copy()
    o2.location = tb((x, y, z)); o2.rotation_euler = Euler((0, 0, ry), 'XYZ')
    for c in ob.users_collection:
        c.objects.link(o2)
    if name:
        o2.name = name
    return o2


# ------------------------------------------------------------------ ışıklar
def point_light(name, x, y, z, power, color=0xffc078, radius=0.04, coll_=None, kind='lamp'):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = power; ld.color = lin(color); ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    ob.location = tb((x, y, z))
    (coll_ or bpy.context.scene.collection).objects.link(ob)
    ob['kind'] = kind
    return ob


def area_light(name, x, y, z, power, size, color=0xffffff, rot=(0, 0, 0), coll_=None, kind='lamp'):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = power; ld.color = lin(color); ld.size = size
    ob = bpy.data.objects.new(name, ld)
    ob.location = tb((x, y, z)); ob.rotation_euler = rot
    (coll_ or bpy.context.scene.collection).objects.link(ob)
    ob['kind'] = kind
    return ob
