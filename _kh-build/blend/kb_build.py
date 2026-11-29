# kb_build.py — Stuttgart Kıraathanesi sahnesi (Blender, bpy). Çıktı: blend/kh.blend
import sys
sys.path.insert(0, '/home/claude/khnew/blend')
from kb_lib import *
import bpy, math, json, random

R = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
A = json.load(open(ROOT + 'anchors.json'))

XL, XR, ZB, ZF, H, WIN0, WIN1, BWX, RWZ = -8.5, 8.5, -7.5, 7.5, 3.5, 0.95, 3.05, -3.2, 4.5
DX0, DX1, DH = 4.9, 6.7, 2.6
BX0, BX1, BZ0, BZ1, H2 = 0.6, 8.5, 7.5, 15.0, 3.3
WSC = 0.95          # lambri yüksekliği
LAMP_Y = 2.02       # sarkıt abajurun alt kenarı (masa üstü)
LAMP_COL = 0xffe2c0

CL = coll('LM')      # ışık haritalı sabitler
CN = coll('NOLM')    # cam, ampul (ışık haritası yok)
CLT = coll('LIGHTS')
CSUN = coll('SUN')

# ------------------------------------------------------------------ malzemeler
defmat('floor', tex='floor', sc=1.4, rough=0.32, nrm=True, orm=True, nrmS=0.6)
defmat('panel', tex='panel', sc=1.0, rough=0.45, nrm=True, orm=True)
defmat('plaster', tex='plaster', sc=2.2, rough=0.92, nrm=True, nrmS=0.5)
defmat('plaster2', tex='plaster2', sc=2.2, rough=0.92)
defmat('ceil', tex='ceil', sc=2.5, rough=0.95, nrm=True, nrmS=0.6)
defmat('beam', tex='beam', sc=1.6, rough=0.55, nrm=True, orm=True)
defmat('tablewood', tex='tablewood', sc=1.0, rough=0.4, nrm=True, orm=True)
defmat('felt', tex='felt', sc=0.6, rough=0.95)
defmat('clothred', tex='clothred', sc=0.42, rough=0.9, nrm=True)
defmat('clothgreen', tex='clothgreen', sc=0.42, rough=0.9, nrm=True)
defmat('chairwood', tex='chairwood', sc=0.6, rough=0.38, nrm=False, orm=False)
defmat('cane', tex='cane', sc=0.16, rough=0.7)
defmat('counter', tex='counter', sc=1.0, rough=0.28, nrm=True, orm=True)
defmat('parquet', tex='parquet', sc=2.0, rough=0.4, nrm=True, orm=True)
defmat('velvet', tex='velvet', sc=0.6, rough=0.85, nrm=True)
defmat('jacquard', tex='jacquard', sc=0.5, rough=0.85, nrm=True)
defmat('steel', color=0xd0d0d4, metal=1.0, rough=0.22)
defmat('brass', color=0xc29a58, metal=1.0, rough=0.3)
defmat('iron', color=0x1d1d20, metal=0.5, rough=0.5)
defmat('black', color=0x101012, rough=0.35)
defmat('white', color=0xefebe3, rough=0.35)
defmat('cream', color=0xe6dcc6, rough=0.45)          # radyatör boyası
defmat('shade_out', color=0x1e4634, rough=0.3)         # zümrüt emaye
defmat('shade_in', color=0xf2eee6, rough=0.35)
defmat('tvscreen', color=0x060708, rough=0.12)
defmat('glass', color=0xffffff, glass=True, rough=0.03, lm=False)
defmat('bulb', color=0xfff2dc, emit=0xffd9a8, emitI=25.0, lm=False)
for d in ('kilim_a', 'kilim_b', 'kilim_c', 'sign', 'menu', 'takvim', 'scarf_vfb', 'scarf_amed', 'gazete', 'tavla', 'caykutu', 'photos', 'portre', 'foto'):
    defmat(d, texpath=TEXD + d + ('.jpg' if d.startswith(('kilim', 'scarf')) else '_d.jpg'), rough=0.8)
MATS['portre']['rough'] = 0.5; MATS['foto']['rough'] = 0.5; MATS['photos']['rough'] = 0.5
defmat('mosaic', tex='mosaic', sc=0.3, rough=0.2, emit=0xffffff, emitI=2.5, emittex=True, lm=False)

# ------------------------------------------------------------------ duvar kurucu
def wall(g, ax, az, bx, bz, nx, nz, top, holes=(), up='plaster', low='panel', wsc=WSC):
    """A→B doğrusunda duvar; (nx,nz) odaya bakan yön. holes: [(t0,t1,y0,y1)] (t: A'dan uzaklık)."""
    dx, dz = bx - ax, bz - az
    if (-dz) * nx + dx * nz < 0:            # yüz normali içeri bakmalı
        ax, az, bx, bz = bx, bz, ax, az
        dx, dz = -dx, -dz
        Lw = math.hypot(dx, dz)
        holes = [(Lw - t1, Lw - t0, y0, y1) for (t0, t1, y0, y1) in holes]
    Lw = math.hypot(dx, dz); ux, uz = dx / Lw, dz / Lw
    ts = sorted(set([0.0, Lw] + [h[0] for h in holes] + [h[1] for h in holes]))
    ys = sorted(set([0.0, wsc, top] + [h[2] for h in holes] + [h[3] for h in holes]))
    ys = [y for y in ys if y <= top]
    for i in range(len(ts) - 1):
        for j in range(len(ys) - 1):
            t0, t1, y0, y1 = ts[i], ts[i + 1], ys[j], ys[j + 1]
            if t1 - t0 < 1e-4 or y1 - y0 < 1e-4:
                continue
            tm, ym = (t0 + t1) / 2, (y0 + y1) / 2
            if any(h[0] <= tm <= h[1] and h[2] <= ym <= h[3] for h in holes):
                continue
            m = low if ym < wsc else up
            sc = MATS[m]['sc']
            o = 0.0 if m == up else 0.0
            p = lambda t, y: (ax + ux * t, y, az + uz * t)
            # dünya-tutarlı UV: duvar boyunca t, yukarı y (köşe dikişleri için A'nın konumu eklenir)
            base = ax * abs(uz) + az * abs(ux)
            uv = lambda t, y: ((base + t) / sc, y / sc)
            g.face([p(t0, y0), p(t1, y0), p(t1, y1), p(t0, y1)], [uv(t0, y0), uv(t1, y0), uv(t1, y1), uv(t0, y1)], m)
    return (ax, az, ux, uz, Lw)

def strip(g, ax, az, bx, bz, nx, nz, prof, mat, sc=0.5, caps=True):
    """Duvar boyunca profil çekimi (süpürgelik, korniş, kuşak). prof: [(d, y)] — d duvardan içeri."""
    Lw = math.hypot(bx - ax, bz - az)
    if Lw < 1e-3:
        return
    P, UV = [], []
    acc = 0.0
    for k, (d, y) in enumerate(prof):
        if k:
            acc += math.hypot(d - prof[k - 1][0], y - prof[k - 1][1])
        P.append([(ax + nx * d, y, az + nz * d), (bx + nx * d, y, bz + nz * d)])
        UV.append([(0, acc / sc), (Lw / sc, acc / sc)])
    # yön: normal dışa (odaya) baksın
    e1 = Vector((bx - ax, 0, bz - az)); e2 = Vector((nx * (prof[1][0] - prof[0][0]), prof[1][1] - prof[0][1], nz * (prof[1][0] - prof[0][0])))
    nrm = e1.cross(e2)
    mid = Vector((nx, 0, nz))
    flip = False
    # profil dıştan bakıldığında: yükselen profil için normal odaya (n) ya da yukarı bakmalı
    test = Vector((nx * 0.7, 0.7, nz * 0.7)) if abs(prof[1][1] - prof[0][1]) > 1e-6 else Vector((0, 1, 0))
    if nrm.dot(Vector((nx, 0, nz))) < -1e-9 or (abs(nrm.dot(Vector((nx, 0, nz)))) < 1e-9 and nrm.y < 0):
        flip = True
    if flip:
        P = [r[::-1] for r in P]; UV = [r[::-1] for r in UV]
    g.grid(P, UV, mat, smooth=False)
    if caps:
        for (cx, cz), s_ in (((ax, az), 1), ((bx, bz), -1)):
            pts = [(cx + nx * d, y, cz + nz * d) for d, y in prof] + [(cx, prof[-1][1], cz), (cx, prof[0][1], cz)]
            # basit kapak (konveks varsayım)
            cen = Vector((sum(p[0] for p in pts), sum(p[1] for p in pts), sum(p[2] for p in pts))) / len(pts)
            n = len(pts)
            for k in range(n):
                a, b = pts[k], pts[(k + 1) % n]
                tri = [tuple(cen), a, b]
                nn = (Vector(a) - cen).cross(Vector(b) - cen)
                want = Vector((bx - ax, 0, bz - az)).normalized() * (-s_)
                if nn.length > 1e-9:
                    if nn.dot(want) < 0:
                        tri = [tuple(cen), b, a]
                    g.face(tri, [(0, 0), (1, 0), (0, 1)], mat)

BASE = [(0.0, 0.0), (0.018, 0.0), (0.018, 0.1), (0.012, 0.115), (0.012, 0.125), (0.0, 0.125)]
RAIL = [(0.0, WSC - 0.02), (0.02, WSC - 0.02), (0.03, WSC), (0.03, WSC + 0.035), (0.0, WSC + 0.045)]
def CROWN(top):
    return [(0.0, top - 0.16), (0.012, top - 0.155), (0.03, top - 0.12), (0.06, top - 0.07), (0.1, top - 0.03), (0.12, top - 0.01), (0.12, top)]

# ------------------------------------------------------------------ ana salon mimarisi
gA = G()
# zemin (iki ayrı ada: büyük salon + kapı eşiği)
gA.face([(XL, 0, ZF), (XR, 0, ZF), (XR, 0, ZB), (XL, 0, ZB)], [(XL / 1.4, -ZF / 1.4), (XR / 1.4, -ZF / 1.4), (XR / 1.4, -ZB / 1.4), (XL / 1.4, -ZB / 1.4)], 'floor')
gA.obj('hall_floor', CL, room='hall', dens=1.0)
gC = G()
gC.face([(XL, H, ZB), (XR, H, ZB), (XR, H, ZF), (XL, H, ZF)], [(XL / 2.5, ZB / 2.5), (XR / 2.5, ZB / 2.5), (XR / 2.5, ZF / 2.5), (XL / 2.5, ZF / 2.5)], 'ceil')
gC.obj('hall_ceil', CL, room='hall', dens=0.6)

gW = G()
wall(gW, XL, ZB, XL, ZF, 1, 0, H)                                                  # sol
wall(gW, XL, ZB, XR, ZB, 0, 1, H, holes=[(BWX - XL, XR - XL, WIN0, WIN1)])        # arka (pencereli)
wall(gW, XR, ZB, XR, ZF, -1, 0, H, holes=[(0, RWZ - ZB, WIN0, WIN1)])             # sağ (pencereli)
wall(gW, XL, ZF, XR, ZF, 0, -1, H, holes=[(DX0 - XL, DX1 - XL, 0, DH)])           # ön (kapı)
gW.obj('hall_walls', CL, weld=True, room='hall', dens=0.85)

# süpürgelik, kuşak, korniş
gT = G()
segs = [  # (ax,az,bx,bz,nx,nz, süpürgelik?, kuşak?)
    (XL, ZB, XL, ZF, 1, 0),
    (XL, ZB, BWX, ZB, 0, 1),
    (XR, RWZ, XR, ZF, -1, 0),
    (XL, ZF, DX0, ZF, 0, -1), (DX1, ZF, XR, ZF, 0, -1),
]
for ax, az, bx, bz, nx, nz in segs:
    strip(gT, ax, az, bx, bz, nx, nz, BASE, 'beam', caps=True)
    strip(gT, ax, az, bx, bz, nx, nz, RAIL, 'beam', caps=True)
# pencere altı süpürgelik (pencere bandının altı da lambri)
strip(gT, BWX, ZB, XR, ZB, 0, 1, BASE, 'beam')
strip(gT, XR, ZB, XR, RWZ, -1, 0, BASE, 'beam')
for ax, az, bx, bz, nx, nz in [(XL, ZB, XL, ZF, 1, 0), (XL, ZB, XR, ZB, 0, 1), (XR, ZB, XR, ZF, -1, 0), (XL, ZF, XR, ZF, 0, -1)]:
    strip(gT, ax, az, bx, bz, nx, nz, CROWN(H), 'beam', caps=False)
# tavan kirişleri
for x in [-7.2 + 2.4 * k for k in range(7)]:
    gT.box(x - 0.11, H - 0.27, ZB, x + 0.11, H, ZF, 'beam', sc=1.6, skip=('py',))
for z in (-5.0, -1.6, 1.8, 5.2):
    gT.box(XL, H - 0.47, z - 0.09, XR, H - 0.27, z + 0.09, 'beam', sc=1.6, skip=('py',))
# kapı kasası (iki odayı bağlar): pervazlar + kalınlık
for sgn in (-1, 1):
    zf = ZF + sgn * 0.0
    gT.box(DX0 - 0.11, 0, ZF - 0.09, DX0, DH + 0.11, ZF + 0.09, 'beam', sc=1.2)
    gT.box(DX1, 0, ZF - 0.09, DX1 + 0.11, DH + 0.11, ZF + 0.09, 'beam', sc=1.2)
gT.box(DX0 - 0.11, DH, ZF - 0.09, DX1 + 0.11, DH + 0.13, ZF + 0.09, 'beam', sc=1.2)
gT.box(DX0 - 0.02, -0.002, ZF - 0.09, DX1 + 0.02, 0.012, ZF + 0.09, 'beam', sc=1.2)        # eşik
gT.obj('hall_trim', CL, room='hall', dens=0.8)

# pencereler (çerçeve, kayıt, denizlik) + camlar
gF = G()
def winband_x(z, x0, x1, inward):
    """z sabit duvar: x0..x1 pencere bandı, inward: +1 (içerisi +z)."""
    n = 6
    zi = z + inward * 0.12
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        w = 0.09 if 0 < i < n else 0.13
        xa, xb = (x - w / 2, x + w / 2) if 0 < i < n else ((x, x + w) if i == 0 else (x - w, x))
        gF.box(xa, WIN0, min(z - 0.04 * inward, zi), xb, WIN1, max(z - 0.04 * inward, zi), 'beam', sc=1.0)
    gF.box(x0, 2.6, min(z, z + inward * 0.09), x1, 2.67, max(z, z + inward * 0.09), 'beam', sc=1.0)     # vasistas kaydı
    gF.box(x0, WIN1 - 0.09, min(z, zi), x1, WIN1, max(z, zi), 'beam', sc=1.0)                              # üst kasa
    gF.box(x0 - 0.04, WIN0 - 0.035, min(z, z + inward * 0.24), x1 + 0.04, WIN0 + 0.02, max(z, z + inward * 0.24), 'beam', sc=1.0)  # denizlik
def winband_z(x, z0, z1, inward):
    n = 6
    xi = x + inward * 0.12
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        w = 0.09 if 0 < i < n else 0.13
        za, zb = (z - w / 2, z + w / 2) if 0 < i < n else ((z, z + w) if i == 0 else (z - w, z))
        gF.box(min(x - 0.04 * inward, xi), WIN0, za, max(x - 0.04 * inward, xi), WIN1, zb, 'beam', sc=1.0)
    gF.box(min(x, x + inward * 0.09), 2.6, z0, max(x, x + inward * 0.09), 2.67, z1, 'beam', sc=1.0)
    gF.box(min(x, xi), WIN1 - 0.09, z0, max(x, xi), WIN1, z1, 'beam', sc=1.0)
    gF.box(min(x, x + inward * 0.24), WIN0 - 0.035, z0 - 0.04, max(x, x + inward * 0.24), WIN0 + 0.02, z1 + 0.04, 'beam', sc=1.0)
winband_x(ZB, BWX, XR, 1)
winband_z(XR, ZB, RWZ, -1)
gF.obj('hall_windows', CL, room='hall', dens=0.7)
gG = G()
gG.face([(BWX, WIN0, ZB - 0.01), (XR, WIN0, ZB - 0.01), (XR, WIN1, ZB - 0.01), (BWX, WIN1, ZB - 0.01)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'glass')
gG.face([(XR + 0.01, WIN0, ZB), (XR + 0.01, WIN0, RWZ), (XR + 0.01, WIN1, RWZ), (XR + 0.01, WIN1, ZB)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'glass')
gG.obj('win_glass', CN, room='hall', glass=1)

# radyatörler (pencere altında, krem boyalı dökme demir)
gR = G()
def radiator(x, z, ry, n=16):
    M = TRS(x, 0, z, ry=ry)
    w = n * 0.06
    for i in range(n):
        x0 = -w / 2 + i * 0.06 + 0.008
        gR.box(x0, 0.16, -0.045, x0 + 0.044, 0.74, 0.045, 'cream', sc=0.5, M=M)
    gR.box(-w / 2, 0.2, -0.012, w / 2, 0.24, 0.012, 'cream', M=M)
    gR.box(-w / 2, 0.66, -0.012, w / 2, 0.7, 0.012, 'cream', M=M)
    for sx in (-w / 2 - 0.03, w / 2 + 0.01):
        gR.box(sx, 0.08, -0.015, sx + 0.02, 0.2, 0.015, 'iron', M=M)
for i in (1, 3, 5):
    x = BWX + (XR - BWX) * (i + 0.5) / 6
    radiator(x, ZB + 0.16, 0.0)
for i in (1, 4):
    z = ZB + (RWZ - ZB) * (i + 0.5) / 6
    radiator(XR - 0.16, z, math.pi / 2)
gR.obj('hall_radiators', CL, room='hall', dens=0.8)

# ------------------------------------------------------------------ masalar
TAB = A.get('tables') or []
OKEY_T = 13
VARIANT = {0: 'felt', 1: 'red', 2: 'felt', 3: 'green', 4: 'felt', 5: 'wood', 6: 'red', 7: 'felt', 8: 'felt', 9: 'green', 10: 'felt', 11: 'red', 12: 'felt', 13: 'okey'}
gTb = G()
def table(ti, x, z, ry, kind):
    M = TRS(x, 0, z, ry=ry)
    s = 0.55 if kind == 'okey' else 0.45          # yarı genişlik
    top = 0.79 if kind == 'okey' else 0.775
    th = 0.035
    gTb.box(-s, top - th, -s, s, top, s, 'tablewood', sc=1.0, M=M)
    # etek tahtaları
    e = s - 0.04
    for a, b, c, d in ((-e, -e, e, -e + 0.022), (-e, e - 0.022, e, e), (-e, -e, -e + 0.022, e), (e - 0.022, -e, e, e)):
        gTb.box(a, top - th - 0.075, b, c, top - th, d, 'tablewood', sc=1.0, M=M)
    # ayaklar (hafif incelen)
    for sx in (-1, 1):
        for sz in (-1, 1):
            lx, lz = sx * (s - 0.07), sz * (s - 0.07)
            prof = [(0.03, 0.0), (0.03, 0.02), (0.024, 0.05), (0.026, top - th - 0.08), (0.03, top - th - 0.01), (0.03, top - th)]
            gTb.lathe(prof, 'tablewood', n=8, sc=0.6, M=M @ TRS(lx, 0, lz))
    if kind in ('felt', 'okey'):
        fs = s - 0.055
        gTb.face([(-fs, top + 0.001, fs), (fs, top + 0.001, fs), (fs, top + 0.001, -fs), (-fs, top + 0.001, -fs)], [(0, 0), (fs * 2 / 0.6, 0), (fs * 2 / 0.6, fs * 2 / 0.6), (0, fs * 2 / 0.6)], 'felt')
        gTb.tf(M, len(gTb.V) - 4)
        for a, b, c, d in ((-s, -s, s, -fs), (-s, fs, s, s), (-s, -fs, -fs, fs), (fs, -fs, s, fs)):
            gTb.box(a, top, b, c, top + 0.012, d, 'tablewood', sc=1.0, M=M)
    elif kind in ('red', 'green'):
        cm = 'clothred' if kind == 'red' else 'clothgreen'
        cs = s + 0.08
        # örtü üstü
        gTb.face([(-cs, top + 0.003, cs), (cs, top + 0.003, cs), (cs, top + 0.003, -cs), (-cs, top + 0.003, -cs)], [(-cs / 0.42, -cs / 0.42), (cs / 0.42, -cs / 0.42), (cs / 0.42, cs / 0.42), (-cs / 0.42, cs / 0.42)], cm)
        gTb.tf(M, len(gTb.V) - 4)
        # sarkan etek: kenar boyunca dalgalı
        per = []
        nseg = 14
        corners = [(-cs, cs), (cs, cs), (cs, -cs), (-cs, -cs)]
        for k in range(4):
            (ax, az), (bx, bz) = corners[k], corners[(k + 1) % 4]
            for j in range(nseg):
                t = j / nseg
                per.append((ax + (bx - ax) * t, az + (bz - az) * t, t, k))
        per.append(per[0])
        P, UV = [], []
        drop = 0.24
        acc = 0.0
        rowT, rowB, uT, uB = [], [], [], []
        for idx, (px, pz, t, k) in enumerate(per):
            if idx:
                acc += math.hypot(px - per[idx - 1][0], pz - per[idx - 1][1])
            corner = min(t, 1 - t) < 1e-6
            wave = 0.018 * math.sin(acc * 21.0 + ti) + (0.05 if corner else 0.0)
            ln = math.hypot(px, pz); ox, oz = px / ln, pz / ln
            rowT.append((px, top + 0.003, pz))
            rowB.append((px + ox * (0.035 + abs(wave) * 0.6), top + 0.003 - drop - (0.07 if corner else 0.0) - wave * 0.5, pz + oz * (0.035 + abs(wave) * 0.6)))
            uT.append((acc / 0.42, 0.0)); uB.append((acc / 0.42, -drop / 0.42))
        P = [rowB, rowT]; UV = [uB, uT]
        n0 = len(gTb.V)
        gTb.grid(P, UV, cm, smooth=True)
        gTb.tf(M, n0)
        # alt yüz için (içten görünmesin diye) ikinci kat, ters yönlü
        n0 = len(gTb.V)
        gTb.grid([rowT, rowB], [uT, uB], cm, smooth=True)
        gTb.tf(M, n0)
    elif kind == 'wood':
        pass
for ti, t in enumerate(TAB):
    table(ti, t['x'], t['z'], t['ry'], VARIANT.get(ti, 'felt'))
gTb.obj('tables', CL, room='hall', dens=1.3)

# ------------------------------------------------------------------ Thonet sandalye şablonu (yerel: ön +z, arka -z)
def chair_geo():
    g = G()
    sy = 0.455          # oturak üstü
    # oturak çemberi + hasır
    ring = [(0.205 * math.sin(a), sy - 0.015, 0.205 * math.cos(a)) for a in [2 * math.pi * k / 20 for k in range(20)]]
    g.tube(ring, 0.017, 'chairwood', n=5, sc=0.5, closed=True)
    rr = 0.192
    P = [[(0.0, sy - 0.004, 0.0)] * 21, [(rr * math.sin(2 * math.pi * k / 20), sy - 0.004, rr * math.cos(2 * math.pi * k / 20)) for k in range(21)]]
    UV = [[(0.0, 0.0)] * 21, [(rr * math.sin(2 * math.pi * k / 20) / 0.16, rr * math.cos(2 * math.pi * k / 20) / 0.16) for k in range(21)]]
    g.grid(P[::-1], UV[::-1], 'cane', smooth=False)      # yukarı bakan disk
    P2 = [[(x, y - 0.012, z) for (x, y, z) in row] for row in P]
    g.grid(P2, UV, 'chairwood', smooth=False)            # alt yüz
    # ön ayaklar
    for sx in (-1, 1):
        g.tube([(sx * 0.16, sy - 0.03, 0.12), (sx * 0.175, 0.22, 0.15), (sx * 0.19, 0.0, 0.175)], [0.017, 0.016, 0.013], 'chairwood', n=6, sc=0.5)
    # arka ayaklar + sırt (tek parça bükme)
    def back_leg(sx):
        return [(sx * 0.165, 0.0, -0.2), (sx * 0.152, sy - 0.03, -0.15), (sx * 0.15, 0.62, -0.175), (sx * 0.146, 0.78, -0.22), (sx * 0.143, 0.85, -0.235)]
    L = back_leg(-1); Rr = back_leg(1)
    arc = []
    for k in range(1, 8):
        a = math.pi * k / 8
        arc.append((-0.143 * math.cos(a), 0.85 + 0.075 * math.sin(a), -0.235 - 0.01 * math.sin(a)))
    path = L + arc + Rr[::-1]
    rad = [0.016, 0.016, 0.015, 0.0145, 0.014] + [0.014] * len(arc) + [0.014, 0.0145, 0.015, 0.016, 0.016]
    g.tube(path, rad, 'chairwood', n=6, sc=0.5)
    # iç halka (sırt içi)
    inner = []
    for k in range(0, 9):
        a = math.pi * k / 8
        inner.append((-0.105 * math.cos(a), 0.52 + 0.21 * math.sin(a) ** 0.8, -0.165 - 0.05 * math.sin(a)))
    g.tube(inner, 0.011, 'chairwood', n=5, sc=0.5)
    # ayak çemberi
    lr = [(0.172 * math.sin(a), 0.22, 0.172 * math.cos(a) - 0.01) for a in [2 * math.pi * k / 16 for k in range(16)]]
    g.tube(lr, 0.0095, 'chairwood', n=4, sc=0.5, closed=True)
    return g
CH = chair_geo()
gCh = G()
for s in A['seats']:
    if s.get('sedir'):
        continue
    jit = R.uniform(-0.04, 0.04)
    gCh.add(CH, TRS(s['x'], 0, s['z'], ry=s['yaw'] + jit))
gCh.obj('chairs', CL, room='hall', dens=1.0)

# ------------------------------------------------------------------ sarkıt lambalar (17)
TABXZ = [(t['x'], t['z']) for t in TAB]
LAMPS = TABXZ + [(-1.6, 0.9), (3.0, 1.0), (-6.6, 5.5)]
gL = G(); gB = G()
SHADE = [(0.262, 0.0), (0.258, 0.012), (0.235, 0.05), (0.19, 0.105), (0.13, 0.15), (0.075, 0.18), (0.042, 0.2), (0.036, 0.215)]
for i, (x, z) in enumerate(LAMPS):
    y = LAMP_Y if i < 14 else 2.42
    M = TRS(x, y, z)
    gL.lathe(SHADE, 'shade_out', n=28, sc=0.5, M=M)
    inner = [(r - 0.004, yy + 0.002) for r, yy in SHADE[::-1]]
    gL.lathe(inner, 'shade_in', n=28, sc=0.5, M=M)
    gL.lathe([(0.262, 0.0), (0.268, -0.004), (0.262, -0.008), (0.254, -0.004), (0.254, 0.0)], 'brass', n=28, M=M)   # ağız halkası
    gL.lathe([(0.0, 0.2), (0.04, 0.2), (0.045, 0.24), (0.03, 0.29), (0.012, 0.31), (0.0, 0.31)], 'brass', n=12, M=M)
    gL.lathe([(0.022, 0.06), (0.024, 0.13), (0.03, 0.2)], 'black', n=10, M=M)                                     # duy
    gL.tube([(x, y + 0.31, z), (x, H - 0.02, z)], 0.0045, 'black', n=5, sc=0.5)                                   # kordon
    gL.lathe([(0.0, H - 0.05), (0.06, H - 0.05), (0.065, H - 0.02), (0.065, H), (0.0, H)], 'brass', n=16, M=TRS(x, 0, z))   # tavan göbeği
    gB.lathe([(0.0, 0.0), (0.03, 0.006), (0.045, 0.03), (0.04, 0.06), (0.018, 0.08), (0.014, 0.1)], 'bulb', n=14, M=TRS(x, y - 0.01, z))
    point_light(f'L_lamp{i}', x, y + 0.03, z, 55.0, LAMP_COL, 0.035, CLT)
gL.obj('lamps', CL, room='hall', dens=1.2)
ob_b = gB.obj('bulbs', CN, room='hall', bulb=1); ob_b.visible_shadow = False

exec(open(ROOT + 'blend/kb_build2.py').read())
bpy.ops.wm.save_as_mainfile(filepath=ROOT + 'blend/kh.blend')
print('saved', len(bpy.data.objects))
import os as _os
_os.makedirs(ROOT + 'out', exist_ok=True)
json.dump(MATS, open(ROOT + 'out/mats.json', 'w'), indent=0)
