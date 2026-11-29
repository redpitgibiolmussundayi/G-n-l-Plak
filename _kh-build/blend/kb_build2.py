# kb_build2.py — kb_build.py içinden exec ile çalışır (aynı isim alanı). Çay ocağı, duvar süsleri, TV, plak, kitaplık, perdeler.
defmat('books', texpath=TEXD + 'books_d.jpg', rough=0.7)
defmat('paper', color=0xeee6d2, rough=0.85)
defmat('leather', color=0x2a1a12, rough=0.45)
defmat('speaker', color=0x1a1714, rough=0.9)
defmat('wood2', tex='tablewood', sc=0.8, rough=0.45, color=0x9a7a62)      # koyu cila

FACE = {'+z': 0.0, '-z': math.pi, '+x': math.pi / 2, '-x': -math.pi / 2}

def decal(g, cx, cy, cz, w, h, facing, mat, uv=(0, 0, 1, 1)):
    n0 = len(g.V)
    u0, v0, u1, v1 = uv
    g.face([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], mat)
    g.tf(TRS(cx, cy, cz, ry=FACE[facing]), n0)

def frame(g, cx, cy, cz, w, h, facing, mat, bar=0.06, depth=0.04, inner=None):
    """Resim çerçevesi: yerel +z yönüne bakar; (cx,cy,cz) resim yüzeyinin merkezi (duvardan dışarı)."""
    M = TRS(cx, cy, cz, ry=FACE[facing])
    b = bar
    for (x0, y0, x1, y1) in ((-w / 2 - b, -h / 2 - b, w / 2 + b, -h / 2), (-w / 2 - b, h / 2, w / 2 + b, h / 2 + b), (-w / 2 - b, -h / 2, -w / 2, h / 2), (w / 2, -h / 2, w / 2 + b, h / 2)):
        g.box(x0, y0, -depth * 0.7, x1, y1, depth * 0.3, mat, sc=0.5, M=M)
    if inner:     # iç pah
        ib = b * 0.35
        for (x0, y0, x1, y1) in ((-w / 2, -h / 2, w / 2, -h / 2 + ib), (-w / 2, h / 2 - ib, w / 2, h / 2), (-w / 2, -h / 2 + ib, -w / 2 + ib, h / 2 - ib), (w / 2 - ib, -h / 2 + ib, w / 2, h / 2 - ib)):
            g.box(x0, y0, -0.004, x1, y1, 0.012, inner, sc=0.5, M=M)

# ================================================================== çay ocağı (tezgâh)
CX0, CZ0, CX1, CZ1 = -7.6, 3.3, -6.55, 7.45
TOPY = 1.045
gK = G()
gK.box(CX0 + 0.04, 0, CZ0 + 0.05, CX1 - 0.07, 0.1, CZ1, 'black', sc=1)                     # girintili kaide
gK.box(CX0, 0.1, CZ0, CX1 - 0.03, 1.0, CZ1, 'counter', sc=1.0, skip=('py',))
# ön yüz: pilastırlar + kabarık paneller
nP = 5
for i in range(nP + 1):
    z = CZ0 + (CZ1 - CZ0) * i / nP
    za, zb = max(CZ0, z - 0.04), min(CZ1, z + 0.04)
    gK.box(CX1 - 0.03, 0.1, za, CX1 + 0.005, 0.99, zb, 'beam', sc=1.0)
    if i < nP:
        z2 = CZ0 + (CZ1 - CZ0) * (i + 1) / nP
        gK.box(CX1 - 0.03, 0.22, z + 0.1, CX1 - 0.012, 0.88, z2 - 0.1, 'counter', sc=1.0)
        gK.box(CX1 - 0.03, 0.2, z + 0.08, CX1 - 0.02, 0.9, z2 - 0.08, 'beam', sc=1.0)
# yan yüz (z = CZ0)
gK.box(CX0, 0.1, CZ0 - 0.035, CX0 + 0.08, 0.99, CZ0, 'beam')
gK.box(CX1 - 0.11, 0.1, CZ0 - 0.035, CX1 + 0.005, 0.99, CZ0, 'beam')
gK.box(CX0 + 0.14, 0.22, CZ0 - 0.02, CX1 - 0.17, 0.88, CZ0, 'counter')
gK.box(CX0, 0.95, CZ0 - 0.04, CX1 + 0.01, 1.0, CZ1, 'beam', sc=1.0, skip=('nx',))     # tepe kuşağı
# paslanmaz tezgâh üstü
gK.box(CX0 - 0.03, 1.0, CZ0 - 0.05, CX1 + 0.045, TOPY, CZ1, 'steel', sc=1.0)
gK.box(CX0 - 0.03, TOPY, CZ0 - 0.05, CX0 + 0.01, TOPY + 0.07, CZ1, 'steel', sc=1.0)
# ocak gözleri + çaydanlıklar
KET = [(-7.05, 6.6), (-7.05, 5.5), (-7.05, 4.3)]
LOW = [(0.0, 0.0), (0.112, 0.0), (0.128, 0.008), (0.138, 0.035), (0.142, 0.1), (0.137, 0.15), (0.118, 0.185), (0.085, 0.208), (0.07, 0.215), (0.07, 0.228), (0.0, 0.228)]
TOPP = [(0.0, 0.0), (0.052, 0.0), (0.066, 0.014), (0.082, 0.048), (0.083, 0.088), (0.072, 0.115), (0.052, 0.13), (0.046, 0.14), (0.0, 0.14)]
KNOB = [(0.0, 0.0), (0.03, 0.0), (0.03, 0.006), (0.014, 0.014), (0.011, 0.03), (0.017, 0.038), (0.014, 0.048), (0.0, 0.05)]
for i, (kx, kz) in enumerate(KET):
    M = TRS(kx, TOPY, kz, ry=0.25 * (i - 1))
    gK.lathe([(0.12, 0.0), (0.122, 0.006), (0.1, 0.011), (0.085, 0.006), (0.085, 0.0)], 'iron', n=20, M=M)   # ocak halkası
    for a in range(4):
        gK.box(-0.008, 0.0, 0.07, 0.008, 0.016, 0.125, 'iron', M=M @ TRS(ry=a * math.pi / 2 + math.pi / 4))
    Mk = M @ TRS(0, 0.012, 0)
    gK.lathe(LOW, 'steel', n=28, sc=0.4, M=Mk)
    gK.tube([(0.13, 0.07, 0.0), (0.175, 0.12, 0.0), (0.205, 0.19, 0.0)], [0.016, 0.011, 0.007], 'steel', n=8, M=Mk)
    gK.tube([(-0.13, 0.17, 0.0), (-0.19, 0.19, 0.0), (-0.205, 0.12, 0.0), (-0.15, 0.055, 0.0)], 0.011, 'black', n=7, M=Mk)
    Mt = Mk @ TRS(0, 0.228, 0)
    gK.lathe(TOPP, 'steel', n=24, sc=0.4, M=Mt)
    gK.lathe(KNOB, 'black', n=12, M=Mt @ TRS(0, 0.14, 0))
    gK.tube([(0.075, 0.04, 0.0), (0.105, 0.075, 0.0), (0.128, 0.115, 0.0)], [0.01, 0.007, 0.005], 'steel', n=7, M=Mt)
    gK.tube([(-0.07, 0.1, 0.0), (-0.115, 0.11, 0.0), (-0.12, 0.05, 0.0), (-0.078, 0.025, 0.0)], 0.008, 'black', n=6, M=Mt)
# semaver (sıcak su kazanı) — ön duvar köşesinde
Ms = TRS(-7.15, TOPY, 7.02)
gK.lathe([(0.0, 0.0), (0.12, 0.0), (0.12, 0.03), (0.16, 0.06), (0.17, 0.1), (0.17, 0.48), (0.16, 0.52), (0.12, 0.55), (0.0, 0.56)], 'steel', n=28, sc=0.5, M=Ms)
gK.lathe([(0.0, 0.56), (0.04, 0.56), (0.035, 0.6), (0.02, 0.62), (0.0, 0.63)], 'black', n=12, M=Ms)
gK.tube([(0.16, 0.16, 0.0), (0.22, 0.16, 0.0), (0.24, 0.13, 0.0)], 0.014, 'brass', n=8, M=Ms)
gK.box(0.2, 0.17, -0.012, 0.226, 0.21, 0.012, 'black', M=Ms)
for sx in (-1, 1):
    gK.tube([(0, 0.44, sx * 0.17), (0, 0.5, sx * 0.21), (0, 0.38, sx * 0.21), (0, 0.4, sx * 0.17)], 0.008, 'black', n=6, M=Ms)
# çay tepsisi (bardaklar cam), şeker kâsesi, kaşıklık, tabak yığını
gK.lathe([(0.0, 0.0), (0.2, 0.0), (0.205, 0.012), (0.198, 0.014), (0.192, 0.004), (0.0, 0.004)], 'steel', n=28, M=TRS(-6.95, TOPY, 3.8))
gK.lathe([(0.0, 0.0), (0.045, 0.0), (0.07, 0.04), (0.075, 0.07), (0.062, 0.075), (0.0, 0.08)], 'white', n=20, M=TRS(-6.82, TOPY, 4.95))
gK.lathe([(0.0, 0.075), (0.066, 0.074), (0.05, 0.09), (0.012, 0.097), (0.014, 0.11), (0.0, 0.115)], 'white', n=20, M=TRS(-6.82, TOPY, 4.95))
for k in range(9):
    gK.lathe([(0.0, 0.0), (0.045, 0.0), (0.06, 0.006), (0.062, 0.009), (0.04, 0.004), (0.0, 0.004)], 'white', n=18, M=TRS(-6.88, TOPY + k * 0.0065, 6.0))
# kasa (hazır model, sonra)
# tezgâh içi (çaycı tarafı): raflar
for y in (0.35, 0.65):
    gK.box(CX0 - 0.002, y, CZ0 + 0.1, CX0 + 0.02, y + 0.02, CZ1 - 0.05, 'beam')
gK.obj('counter', CL, room='hall', dens=1.3)

# tezgâh arkası duvar rafları (sol duvar)
gS = G()
for (z0, z1) in ((3.42, 4.42), (6.2, 7.36)):
    for y in (1.5, 1.92, 2.34):
        gS.box(XL, y, z0, XL + 0.27, y + 0.03, z1, 'beam', sc=1.0)
        for z in (z0 + 0.08, z1 - 0.08):
            gS.box(XL, y - 0.16, z - 0.012, XL + 0.02, y, z + 0.012, 'iron')
            gS.tube([(XL + 0.01, y - 0.15, z), (XL + 0.2, y - 0.005, z)], 0.006, 'iron', n=5)
# çay kutuları (RİZE ÇAYI)
for (z0, z1) in ((3.42, 4.42), (6.2, 7.36)):
    z = z0 + 0.08
    while z < z1 - 0.18:
        w = 0.15
        M = TRS(XL + 0.14, 1.53, z + w / 2, ry=math.pi / 2 + R.uniform(-0.08, 0.08))
        n0 = len(gS.V)
        gS.box(-w / 2, 0, -0.05, w / 2, 0.2, 0.05, 'caykutu', sc=1.0)
        # ön yüze 0..1 UV
        gS.UV[-5] = [(0, 0), (1, 0), (1, 1), (0, 1)]       # 'pz' (ön) yüzü sıra: nz,pz,nx,px,ny,py → -5 = pz
        gS.UV[-6] = [(1, 0), (0, 0), (0, 1), (1, 1)]
        gS.tf(M, n0)
        z += w + 0.03
gS.obj('shelves', CL, room='hall', dens=1.0)

# menü panosu (ön duvar, tezgâhın üstü) + tabela (tezgâh önünde asılı)
gD = G()
frame(gD, -7.55, 2.2, ZF - 0.012, 0.78, 1.04, '-z', 'beam', bar=0.05, depth=0.03)
decal(gD, -7.55, 2.2, ZF - 0.008, 0.78, 1.04, '-z', 'menu')
# tabela: kalın ahşap levha, iki yüzü de tabela
Msg = TRS(-6.45, 2.78, 5.35, ry=math.pi / 2)
gD.box(-0.98, -0.25, -0.03, 0.98, 0.25, 0.03, 'beam', sc=1.0, M=Msg)
n0 = len(gD.V)
gD.face([(-0.95, -0.235, 0.031), (0.95, -0.235, 0.031), (0.95, 0.235, 0.031), (-0.95, 0.235, 0.031)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'sign')
gD.face([(0.95, -0.235, -0.031), (-0.95, -0.235, -0.031), (-0.95, 0.235, -0.031), (0.95, 0.235, -0.031)], [(0, 0), (1, 0), (1, 1), (0, 1)], 'sign')
gD.tf(Msg, n0)
for sz in (-0.75, 0.75):
    p0 = Msg @ Vector((sz, 0.25, 0)); gD.tube([tuple(p0), (p0.x, H - 0.47, p0.z)], 0.005, 'brass', n=5)
# portre (Müslüm Baba) + resim lambası
frame(gD, -5.9, 1.95, ZB + 0.045, 1.0, 1.86, '+z', 'brass', bar=0.1, depth=0.07, inner='beam')
decal(gD, -5.9, 1.95, ZB + 0.03, 1.0, 1.86, '+z', 'portre')
Mpl = TRS(-5.9, 3.02, ZB)
gD.box(-0.04, -0.05, 0.0, 0.04, 0.05, 0.03, 'brass', M=Mpl)
gD.tube([(0, -0.0, 0.03), (0, 0.02, 0.16), (0, -0.04, 0.24)], 0.008, 'brass', n=6, M=Mpl)
gD.lathe([(0.03, -0.03), (0.035, 0.0), (0.03, 0.02)], 'brass', n=10, M=Mpl @ TRS(-0.27, -0.06, 0.25, rz=math.pi / 2))
gD.box(-0.27, -0.1, 0.2, 0.27, -0.04, 0.29, 'brass', M=Mpl)
point_light('L_pic', -5.9, 2.9, ZB + 0.27, 6.0, 0xfff0d8, 0.02, CLT)
# fotoğraf duvarları (siyah çerçeve, beyaz paspartu)
def photo(cx, cy, cz, facing, cell, w=0.34, h=0.26):
    frame(gD, cx, cy, cz + (0.0), w, h, facing, 'black', bar=0.022, depth=0.025)
    decal(gD, cx, cy, cz - 0.004 * (1 if facing == '+z' else -1) if facing in ('+z', '-z') else cz, w, h, facing, 'white')
    c, r = cell % 3, cell // 3
    if facing in ('+z', '-z'):
        decal(gD, cx, cy, cz + (0.001 if facing == '+z' else -0.001), w - 0.07, h - 0.07, facing, 'photos', uv=(c / 3, r / 2, (c + 1) / 3, (r + 1) / 2))
    else:
        decal(gD, cx + (0.001 if facing == '+x' else -0.001), cy, cz, w - 0.07, h - 0.07, facing, 'photos', uv=(c / 3, r / 2, (c + 1) / 3, (r + 1) / 2))
k = 0
for c in range(2):
    for r in range(4):
        photo(-4.55 + c * 0.5, 2.6 - r * 0.4, ZB + 0.02, '+z', (k * 5 + 1) % 6); k += 1
for c in range(2):
    for r in range(3):
        photo(-7.7 + c * 0.5, 2.45 - r * 0.4, ZB + 0.02, '+z', (k * 5 + 2) % 6); k += 1
# büyük fotoğraf (sol duvar, tezgâhın üstünde)
frame(gD, XL + 0.04, 2.32, 5.3, 1.45, 1.78, '+x', 'beam', bar=0.07, depth=0.05)
decal(gD, XL + 0.025, 2.32, 5.3, 1.45, 1.78, '+x', 'white')
decal(gD, XL + 0.027, 2.32, 5.3, 1.29, 1.62, '+x', 'foto')
# takvim (sağ duvarın dolu kısmı)
decal(gD, XR - 0.006, 1.62, 5.6, 0.42, 0.63, '-x', 'takvim')
gD.tube([(XR - 0.004, 1.95, 5.6), (XR - 0.03, 1.99, 5.6)], 0.004, 'iron', n=4)
gD.obj('decor', CL, room='hall', dens=1.6)

# ================================================================== TV duvarı
gV = G()
TVX, TVY, TVW, TVH = 0.9, 2.15, 1.8, 1.0125
gV.box(TVX - TVW / 2 - 0.035, TVY - TVH / 2 - 0.035, ZF - 0.06, TVX + TVW / 2 + 0.035, TVY + TVH / 2 + 0.05, ZF - 0.012, 'black', sc=1.0)
decal(gV, TVX, TVY, ZF - 0.0605, TVW, TVH, '-z', 'tvscreen')
gV.box(TVX - 0.25, TVY - 0.2, ZF - 0.012, TVX + 0.25, TVY + 0.2, ZF, 'iron')
gV.box(TVX - 0.06, TVY - TVH / 2 - 0.035, ZF - 0.064, TVX + 0.06, TVY - TVH / 2 - 0.015, ZF - 0.058, 'steel')   # logo şeridi
# TV dolabı
Mtv = TRS(TVX, 0, ZF - 0.23)
gV.box(-1.1, 0.06, -0.225, 1.1, 0.5, 0.225, 'wood2', sc=1.0, M=Mtv)
gV.box(-1.08, 0.0, -0.2, 1.08, 0.06, 0.2, 'black', M=Mtv)
for i in range(3):
    x0 = -1.06 + i * 0.71
    gV.box(x0 + 0.02, 0.09, -0.232, x0 + 0.69, 0.47, -0.225, 'wood2', sc=0.8, M=Mtv)
    gV.box(x0 + 0.06, 0.13, -0.236, x0 + 0.65, 0.43, -0.231, 'beam', sc=0.8, M=Mtv)
    gV.tube([(x0 + 0.35 - 0.06, 0.4, -0.245), (x0 + 0.35 + 0.06, 0.4, -0.245)], 0.006, 'brass', n=5, M=Mtv)
gV.box(-1.12, 0.5, -0.24, 1.12, 0.53, 0.235, 'beam', sc=1.0, M=Mtv)
gV.box(-0.62, 0.53, -0.15, -0.2, 0.59, 0.12, 'black', M=Mtv)                      # uydu alıcısı
gV.box(-0.6, 0.548, -0.152, -0.52, 0.56, -0.15, 'steel', M=Mtv)
gV.box(0.3, 0.53, -0.18, 0.48, 0.545, -0.13, 'black', M=Mtv)                     # kumanda
# atkılar (TV'nin üstünde, hafif sarkık)
def scarf(x0, x1, y, z, mat, sag=0.08, w=0.19):
    n = 16
    P = [[], []]; UV = [[], []]
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; s_ = sag * math.sin(math.pi * t)
        P[0].append((x, y - s_ - w, z)); P[1].append((x, y - s_, z))
        UV[0].append((1 - t, 0)); UV[1].append((1 - t, 1))
    gV.grid(P, UV, mat, smooth=True)
scarf(-0.05, 0.92, 2.98, ZF - 0.02, 'scarf_vfb')
scarf(0.88, 1.85, 2.98, ZF - 0.025, 'scarf_amed')
gV.obj('tvwall', CL, room='hall', dens=1.3)

# ================================================================== plak dolabı + hoparlörler
gP = G()
PX, PZ = -2.2, ZF - 0.32
Mp = TRS(PX, 0, PZ)
gP.box(-0.65, 0.07, -0.25, 0.65, 0.78, 0.25, 'wood2', sc=1.0, M=Mp)
gP.box(-0.63, 0.0, -0.22, 0.63, 0.07, 0.22, 'black', M=Mp)
gP.box(-0.6, 0.1, -0.252, -0.05, 0.7, -0.245, 'black', M=Mp)                    # açık bölme (plak kılıfları)
cols = ['black', 'white', 'clothred', 'beam', 'felt', 'counter', 'speaker', 'paper', 'leather']
for i in range(14):
    x = -0.57 + i * 0.037
    gP.box(x, 0.12, -0.24 + R.uniform(0, 0.02), x + 0.008, 0.43 + R.uniform(-0.02, 0.0), 0.08, cols[i % len(cols)], sc=0.4, M=Mp @ TRS(rz=R.uniform(-0.05, 0.08)))
gP.box(0.0, 0.1, -0.252, 0.6, 0.7, -0.245, 'wood2', sc=0.8, M=Mp)
gP.tube([(0.07, 0.4, -0.265), (0.07, 0.5, -0.265)], 0.006, 'brass', n=5, M=Mp)
gP.box(-0.67, 0.78, -0.27, 0.67, 0.81, 0.26, 'beam', M=Mp)
# pikap gövdesi (döner tabla ve kol oyunda hareketli)
gP.box(0.01, 0.81, -0.19, 0.49, 0.875, 0.19, 'wood2', sc=0.6, M=Mp)
gP.box(0.02, 0.875, -0.18, 0.48, 0.878, 0.18, 'iron', M=Mp)
for xk in (0.08, 0.13):
    gP.lathe([(0.0, 0.0), (0.012, 0.0), (0.012, 0.012), (0.0, 0.014)], 'steel', n=10, M=Mp @ TRS(xk + 0.33, 0.878, 0.14))
# hoparlörler
for sx in (-1, 1):
    Mh = Mp @ TRS(sx * 0.5 - (0.08 if sx > 0 else 0.0) + (0.25 if sx > 0 else 0.0), 0.81, 0.02)
    if sx > 0:
        continue
    gP.box(-0.13, 0.0, -0.11, 0.13, 0.36, 0.11, 'wood2', sc=0.5, M=Mh)
    gP.box(-0.11, 0.03, -0.112, 0.11, 0.33, -0.11, 'speaker', M=Mh)
gP.obj('recordplayer', CL, room='hall', dens=1.6)

# ================================================================== kitaplık (sol duvar, z -6.9..-4.2)
gBk = G()
bx0, bx1, bz0, bz1, bh = XL, XL + 0.4, -6.9, -4.2, 2.45
gBk.box(bx0, 0, bz0, bx1, bh, bz0 + 0.035, 'wood2', sc=1.0)
gBk.box(bx0, 0, bz1 - 0.035, bx1, bh, bz1, 'wood2', sc=1.0)
gBk.box(bx0, bh - 0.04, bz0, bx1 + 0.02, bh, bz1, 'wood2', sc=1.0)
gBk.box(bx0, bh, bz0 - 0.02, bx1 + 0.04, bh + 0.08, bz1 + 0.02, 'beam', sc=1.0)
gBk.box(bx0, 0, bz0, bx0 + 0.015, bh, bz1, 'beam', sc=1.0)
for y in (0.0, 0.5, 0.95, 1.4, 1.85):
    gBk.box(bx0, y, bz0 + 0.035, bx1, y + 0.03, bz1 - 0.035, 'wood2', sc=1.0)
gBk.box(bx1 - 0.02, 0.03, bz0 + 0.035, bx1, 0.5, bz1 - 0.035, 'wood2', sc=1.0)       # alt kapaklar
for z in (bz0 + 0.68, bz0 + 1.35, bz0 + 2.02):
    gBk.box(bx1 - 0.002, 0.05, z - 0.004, bx1 + 0.004, 0.48, z + 0.004, 'beam')
    gBk.tube([(bx1 + 0.015, 0.33, z - 0.04), (bx1 + 0.015, 0.33, z + 0.04)], 0.005, 'brass', n=5)
for li, ly in enumerate((0.53, 0.98, 1.43, 1.88)):
    z = bz0 + 0.05
    while z < bz1 - 0.08:
        w = R.uniform(0.025, 0.06); hh = R.uniform(0.22, 0.34); d = R.uniform(0.18, 0.26)
        if R.random() < 0.06:
            z += R.uniform(0.08, 0.18); continue
        tilt = R.uniform(0.15, 0.3) if R.random() < 0.05 else 0.0
        cell = R.randrange(16); cu, cv = (cell % 8) / 8, (cell // 8) / 2
        M = TRS(bx0 + 0.02 + d / 2 + R.uniform(0, 0.08), ly + 0.03, z + w / 2, rx=tilt)
        n0 = len(gBk.V)
        gBk.box(-d / 2, 0, -w / 2, d / 2, hh, w / 2, 'paper', sc=0.3)
        # sırt (+x yönü): atlas hücresi
        gBk.M[-3] = gBk.mi('books'); gBk.UV[-3] = [(cu + 0.01, cv + 0.01), (cu + 1 / 8 - 0.01, cv + 0.01), (cu + 1 / 8 - 0.01, cv + 0.49), (cu + 0.01, cv + 0.49)]
        # yan yüzler kapak rengi (atlas hücresinin ortası)
        for fi in (-6, -5):
            gBk.M[fi] = gBk.mi('books'); gBk.UV[fi] = [(cu + 0.06, cv + 0.2)] * 4
        gBk.tf(M, n0)
        z += w + 0.004
gBk.obj('bookshelf', CL, room='hall', dens=1.2)

# ================================================================== perdeler + korniş
gCu = G()
def drape(x0, z0, x1, z1, nx, nz, y0=0.03, y1=3.22, folds=5, amp=0.045, tie=None):
    n = folds * 6
    P, UV = [], []
    rows = 14
    for r in range(rows + 1):
        y = y0 + (y1 - y0) * r / rows
        row, urow = [], []
        for k in range(n + 1):
            t = k / n
            # toplanmış perde: ortada daralır (bağlı)
            pinch = 1.0
            if tie:
                g_ = math.exp(-((y - tie) / 0.35) ** 2)
                pinch = 1 - 0.45 * g_
            x = x0 + (x1 - x0) * (0.5 + (t - 0.5) * pinch); z = z0 + (z1 - z0) * (0.5 + (t - 0.5) * pinch)
            d = amp * (0.5 + 0.5 * math.sin(t * folds * 2 * math.pi)) * (1.2 - 0.4 * pinch)
            row.append((x + nx * (0.06 + d), y, z + nz * (0.06 + d)))
            urow.append((t * (math.hypot(x1 - x0, z1 - z0) * 2.2) / 0.6, y / 0.6))
        P.append(row); UV.append(urow)
    # yön: normal odaya baksın → satır sırası (aşağıdan yukarı), sütun yönü kontrol
    e1 = Vector(P[0][1]) - Vector(P[0][0]); e2 = Vector(P[1][0]) - Vector(P[0][0]); nn = e1.cross(e2)
    if nn.dot(Vector((nx, 0, nz))) < 0:
        P = [r[::-1] for r in P]; UV = [r[::-1] for r in UV]
    gCu.grid(P, UV, 'velvet', smooth=True)
drape(BWX + 0.02, ZB, BWX + 0.62, ZB, 0, 1, tie=1.15)
drape(XR - 0.62, ZB, XR - 0.04, ZB, 0, 1, tie=1.15)
drape(XR, ZB + 0.04, XR, ZB + 0.62, -1, 0, tie=1.15)
drape(XR, RWZ - 0.62, XR, RWZ - 0.02, -1, 0, tie=1.15)
# korniş çubuğu
gCu.tube([(BWX - 0.05, 3.26, ZB + 0.11), (XR - 0.11, 3.26, ZB + 0.11), (XR - 0.11, 3.26, RWZ + 0.05)], 0.016, 'brass', n=8)
for p in ((BWX - 0.07, 3.26, ZB + 0.11), (XR - 0.11, 3.26, RWZ + 0.07)):
    gCu.lathe([(0.0, -0.03), (0.025, -0.02), (0.03, 0.0), (0.025, 0.02), (0.0, 0.03)], 'brass', n=10, M=TRS(*p))
gCu.obj('curtains', CL, room='hall', dens=0.9)

# ================================================================== portmanto (kapının yanında, Thonet askılık)
gCr = G()
Mc = TRS(8.05, 0, 6.95)
gCr.lathe([(0.026, 0.0), (0.024, 0.6), (0.021, 1.6), (0.018, 1.82), (0.03, 1.86), (0.0, 1.9)], 'chairwood', n=10, M=Mc)
for a in range(3):
    ang = a * 2 * math.pi / 3
    pts = [(0.0, 0.32, 0.0), (0.18 * math.sin(ang), 0.12, 0.18 * math.cos(ang)), (0.3 * math.sin(ang), 0.0, 0.3 * math.cos(ang))]
    gCr.tube(pts, 0.014, 'chairwood', n=6, M=Mc)
for a in range(6):
    ang = a * math.pi / 3 + 0.3
    y = 1.72 if a % 2 else 1.55
    pts = [(0.0, y - 0.05, 0.0), (0.12 * math.sin(ang), y + 0.02, 0.12 * math.cos(ang)), (0.16 * math.sin(ang), y + 0.12, 0.16 * math.cos(ang))]
    gCr.tube(pts, 0.011, 'chairwood', n=6, M=Mc)
# kasket ve atkı
gCr.lathe([(0.0, 0.0), (0.105, 0.0), (0.11, 0.02), (0.1, 0.05), (0.06, 0.075), (0.0, 0.08)], 'leather', n=16, M=Mc @ TRS(0.13, 1.83, 0.05, rx=-0.5))
gCr.obj('coatrack', CL, room='hall', dens=1.0)
