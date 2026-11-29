# Kıraathane için özel dokular: kilim, tabela, menü, atkılar, gazete, tavla, çay kutusu, fotoğraflar
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageOps
import numpy as np, math, random, os
O = '/home/claude/khnew/tex_out/'
F = '/home/claude/khnew/fonts/'
def font(name, size, wght=None):
    f = ImageFont.truetype(F + name, size)
    if wght is not None:
        try: f.set_variation_by_axes([wght])
        except Exception: pass
    return f
rng = np.random.default_rng(7); random.seed(7)

# ---------------------------------------------------------------- kilim
def kilim(W, H, pal, seed, path, motif='göz'):
    random.seed(seed); r = np.random.default_rng(seed)
    im = Image.new('RGB', (W, H), pal['field']); d = ImageDraw.Draw(im)
    B = int(W * 0.11)  # kenar
    d.rectangle([0, 0, W, H], fill=pal['border'])
    d.rectangle([B, B, W - B, H - B], fill=pal['field'])
    # kenar motifi: sıra sıra küçük baklava + "koşan köpek"
    s = B // 3
    for y in range(0, H, s):
        for x0 in (B // 3, W - B + B // 3 - s // 2):
            c = pal['gold'] if (y // s) % 2 else pal['cream']
            cx = x0 + s // 4 + s // 2 - s // 4; cy = y + s // 2
            d.polygon([(cx, cy - s // 2 + 2), (cx + s // 2 - 2, cy), (cx, cy + s // 2 - 2), (cx - s // 2 + 2, cy)], fill=c)
    for x in range(0, W, s):
        for y0 in (B // 3, H - B + B // 3 - s // 2):
            c = pal['gold'] if (x // s) % 2 else pal['cream']
            cx = x + s // 2; cy = y0 + s // 2 - s // 4 + s // 4
            d.polygon([(cx, cy - s // 2 + 2), (cx + s // 2 - 2, cy), (cx, cy + s // 2 - 2), (cx - s // 2 + 2, cy)], fill=c)
    # iç çizgiler
    for k, c in ((0, pal['dark']), (6, pal['gold']), (12, pal['dark'])):
        d.rectangle([B - 4 + k, B - 4 + k, W - B + 4 - k, H - B + 4 - k], outline=c, width=4)
    # merkez madalyonlar (basamaklı baklava)
    n = 3; cx = W / 2
    for i in range(n):
        cy = B + (H - 2 * B) * (i + 0.5) / n; R = (W - 2 * B) * 0.36
        for j, c in enumerate([pal['dark'], pal['gold'], pal['field2'], pal['cream'], pal['dark'], pal['gold']]):
            rr = R * (1 - j * 0.16)
            if rr <= 4: break
            pts = []
            for a in range(4):
                ang = a * math.pi / 2
                pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr * 1.25))
            # basamaklı kenar: çokgeni küçük adımlarla çiz
            steps = 7; poly = []
            for a in range(4):
                p0 = pts[a]; p1 = pts[(a + 1) % 4]
                for t in range(steps):
                    u = t / steps; x = p0[0] + (p1[0] - p0[0]) * u; y = p0[1] + (p1[1] - p0[1]) * u
                    poly.append((x, y)); poly.append((x + (p1[0] - p0[0]) / steps, y))
            d.polygon(poly, fill=c)
        # elibelinde kolları
        for sx in (-1, 1):
            for sy in (-1, 1):
                x = cx + sx * R * 0.95; y = cy + sy * R * 0.55
                d.polygon([(x, y - 18), (x + 16 * sx, y), (x, y + 18), (x - 6 * sx, y)], fill=pal['cream'])
        # ara motif: küçük "göz"ler
        for k in range(8):
            ang = k / 8 * math.tau; x = cx + math.cos(ang) * R * 1.12; y = cy + math.sin(ang) * R * 1.25 * 1.05
            d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=pal['gold']); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=pal['dark'])
    a = np.asarray(im).astype(np.float32) / 255
    # dokuma: yatay atkı çizgileri + iplik gürültüsü + solma
    yy = np.arange(H)[:, None]; weave = 0.92 + 0.08 * (np.sin(yy * math.pi / 2.2) ** 2)
    noise = r.normal(0, 0.05, (H, W))[..., None]
    blot = np.asarray(Image.fromarray(((r.normal(0, 1, (H // 64, W // 64)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    a = a * weave[..., None] * (1 + noise) * (0.9 + 0.2 * blot[..., None])
    # saçaklar (uçlarda)
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    im.save(path, quality=88)

kilim(1024, 2048, dict(field=(128, 24, 26), field2=(150, 40, 30), border=(34, 36, 66), gold=(204, 150, 70), cream=(232, 214, 170), dark=(46, 18, 16)), 1, O + 'kilim_a.jpg')
kilim(1024, 2048, dict(field=(104, 30, 40), field2=(140, 50, 36), border=(70, 22, 20), gold=(214, 166, 84), cream=(236, 222, 180), dark=(30, 26, 44)), 2, O + 'kilim_b.jpg')
kilim(1024, 1024, dict(field=(140, 36, 24), field2=(170, 70, 30), border=(30, 46, 70), gold=(220, 170, 80), cream=(238, 226, 190), dark=(40, 20, 16)), 3, O + 'kilim_c.jpg')

# ---------------------------------------------------------------- tabela (oyma yaldızlı tahta)
def sign():
    W, H = 2048, 512
    wood = Image.open('/home/claude/khnew/tex_out/beam_d.jpg').convert('RGB').resize((W, W)).crop((0, 0, W, H))
    wood = ImageEnhance.Brightness(wood).enhance(0.55)
    d = ImageDraw.Draw(wood)
    d.rectangle([14, 14, W - 15, H - 15], outline=(196, 150, 74), width=10)
    d.rectangle([34, 34, W - 35, H - 35], outline=(120, 84, 36), width=4)
    f1 = font('PlayfairDisplay[wght].ttf', 190, 800); f2 = font('PlayfairDisplay[wght].ttf', 64, 500)
    t1 = 'Stuttgart Kıraathanesi'; t2 = '— çay · sohbet · okey · tavla —'
    for t, f, y in ((t1, f1, 70), (t2, f2, 330)):
        w = d.textlength(t, font=f); x = (W - w) / 2
        d.text((x + 4, y + 6), t, font=f, fill=(20, 10, 4))          # oyuk gölgesi
        d.text((x, y), t, font=f, fill=(222, 176, 92))
        d.text((x - 1, y - 1), t, font=f, fill=(250, 214, 140))
    wood.save(O + 'sign_d.jpg', quality=90)
sign()

# ---------------------------------------------------------------- menü (kara tahta, tebeşir)
def menu():
    W, H = 768, 1024
    a = np.full((H, W, 3), [26, 30, 28], np.float32) + rng.normal(0, 5, (H, W, 1))
    smear = np.asarray(Image.fromarray(((rng.normal(0, 1, (16, 12)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
    a += (smear[..., None] - 0.5) * 30
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    ch = (236, 232, 220)
    f0 = font('Kalam-Bold.ttf', 86); f1 = font('Caveat[wght].ttf', 66, 600); f2 = font('Caveat[wght].ttf', 50, 500)
    d.text((W / 2 - d.textlength('Çay Ocağı', font=f0) / 2, 40), 'Çay Ocağı', font=f0, fill=ch)
    d.line([(90, 160), (W - 90, 160)], fill=(200, 196, 186), width=3)
    items = [('Çay', '1,00 €'), ('Duble çay', '1,80 €'), ('Türk kahvesi', '2,50 €'), ('Oralet', '1,20 €'), ('Ayran', '1,50 €'), ('Gazoz', '2,00 €'), ('Kaşarlı tost', '3,50 €'), ('Simit', '1,50 €')]
    y = 190
    for n, p in items:
        d.text((80, y), n, font=f1, fill=ch); d.text((W - 80 - d.textlength(p, font=f1), y), p, font=f1, fill=(244, 214, 140)); y += 88
    t = 'Okey masası: 1 saat 2 €'
    d.text((W / 2 - d.textlength(t, font=f2) / 2, H - 100), t, font=f2, fill=(200, 230, 210))
    im = im.filter(ImageFilter.GaussianBlur(0.7))
    im.save(O + 'menu_d.jpg', quality=88)
menu()

# ---------------------------------------------------------------- taraftar atkıları (logosuz, sadece renk + yazı)
def scarf(path, cols, text, tc):
    W, H = 2048, 256
    im = Image.new('RGB', (W, H), cols[0]); d = ImageDraw.Draw(im)
    for i in range(0, W, 140): d.rectangle([i, 0, i + 70, 34], fill=cols[1]); d.rectangle([i, H - 34, i + 70, H], fill=cols[1])
    d.rectangle([0, 40, W, 50], fill=cols[1]); d.rectangle([0, H - 50, W, H - 40], fill=cols[1])
    f = font('Anton-Regular.ttf', 120)
    for k in range(2):
        x0 = 120 + k * 1000; d.text((x0, 64), text, font=f, fill=tc)
    a = np.asarray(im).astype(np.float32)
    yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]
    knit = 0.88 + 0.12 * (np.sin(xx * 1.4) * np.sin(yy * 1.1) * 0.5 + 0.5)
    a = a * knit[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)).save(path, quality=88)
scarf(O + 'scarf_vfb.jpg', [(228, 26, 36), (244, 244, 244)], 'VfB STUTTGART', (250, 250, 250))
scarf(O + 'scarf_amed.jpg', [(18, 118, 58), (210, 30, 40)], 'AMEDSPOR', (250, 240, 230))

# ---------------------------------------------------------------- gazete
def gazete():
    W, H = 1024, 768
    im = Image.new('RGB', (W, H), (232, 226, 210)); d = ImageDraw.Draw(im)
    f0 = font('OldStandard-Bold.ttf', 96); f1 = font('Oswald[wght].ttf', 56, 700); f2 = font('Oswald[wght].ttf', 26, 400)
    t = 'GURBET POSTASI'; d.text((W / 2 - d.textlength(t, font=f0) / 2, 18), t, font=f0, fill=(20, 18, 16))
    d.rectangle([30, 128, W - 30, 132], fill=(20, 18, 16)); d.text((34, 136), '29 Kasım 2026  ·  Stuttgart baskısı  ·  1 €', font=f2, fill=(60, 56, 50))
    d.rectangle([30, 172, W - 30, 174], fill=(20, 18, 16))
    d.text((34, 186), 'VfB Avrupa yolunda: Neckar coştu', font=f1, fill=(180, 20, 24))
    d.rectangle([34, 262, 520, 560], fill=(120, 112, 100))
    ph = Image.open('/home/claude/g-n-l-plak/kh-foto.webp').convert('L').resize((486, 298)); ph = ImageOps.colorize(ph, (30, 28, 26), (220, 214, 200))
    im.paste(ph, (34, 262))
    for x0, x1 in ((540, W - 34), (34, 520)):
        y = 262 if x0 == 540 else 580
        while y < H - 30:
            w = (x1 - x0) * (0.6 + 0.4 * random.random()); d.rectangle([x0, y, x0 + w, y + 7], fill=(88, 84, 78)); y += 16
    im.filter(ImageFilter.GaussianBlur(0.5)).save(O + 'gazete_d.jpg', quality=86)
gazete()

# ---------------------------------------------------------------- tavla (açık tavla tahtası üstten)
def tavla():
    W, H = 1024, 720
    wood = Image.open('/home/claude/khnew/tex_out/counter_d.jpg').convert('RGB').resize((W, W)).crop((0, 0, W, H))
    d = ImageDraw.Draw(wood)
    d.rectangle([40, 40, W - 40, H - 40], fill=(216, 196, 150)); d.rectangle([W // 2 - 20, 40, W // 2 + 20, H - 40], fill=(90, 48, 24))
    for side in (0, 1):
        x0 = 40 if side == 0 else W // 2 + 20; w = (W // 2 - 60) / 6
        for i in range(6):
            for top in (0, 1):
                c = (128, 22, 26) if (i + top) % 2 else (24, 40, 30)
                x = x0 + i * w
                if top: d.polygon([(x, 40), (x + w, 40), (x + w / 2, 40 + (H - 80) * 0.42)], fill=c)
                else: d.polygon([(x, H - 40), (x + w, H - 40), (x + w / 2, H - 40 - (H - 80) * 0.42)], fill=c)
    wood.save(O + 'tavla_d.jpg', quality=88)
tavla()

# ---------------------------------------------------------------- çay kutusu etiketi
def caykutu():
    W, H = 512, 512
    im = Image.new('RGB', (W, H), (176, 28, 30)); d = ImageDraw.Draw(im)
    d.rectangle([20, 20, W - 20, H - 20], outline=(232, 196, 96), width=8)
    f = font('Anton-Regular.ttf', 120); f2 = font('Oswald[wght].ttf', 52, 500)
    for t, ff, y, c in (('RİZE', f, 90, (246, 236, 210)), ('ÇAYI', f, 230, (246, 236, 210)), ('1000 g · siyah çay', f2, 400, (232, 196, 96))):
        d.text((W / 2 - d.textlength(t, font=ff) / 2, y), t, font=ff, fill=c)
    d.ellipse([W / 2 - 40, 30, W / 2 + 40, 80], fill=(40, 110, 50))
    im.save(O + 'caykutu_d.jpg', quality=86)
caykutu()

# ---------------------------------------------------------------- fotoğraf varyantları (sepya, siyah-beyaz)
def photos():
    src = Image.open('/home/claude/g-n-l-plak/kh-foto.webp').convert('RGB')
    w, h = src.size; out = []
    crops = [(0, 0, w, h), (0, 0, w * 0.7, h * 0.6), (w * 0.3, h * 0.2, w, h * 0.9), (0, h * 0.3, w * 0.8, h), (w * 0.1, 0, w * 0.9, h * 0.7), (w * 0.4, 0, w, h * 0.6)]
    sheet = Image.new('RGB', (1024, 512), (0, 0, 0))
    for i, c in enumerate(crops):
        p = src.crop(tuple(int(v) for v in c)).resize((340, 256))
        g = ImageOps.grayscale(p); p = ImageOps.colorize(g, (34, 26, 18), (236, 220, 190)) if i % 2 == 0 else ImageOps.colorize(g, (20, 20, 22), (230, 230, 226))
        sheet.paste(p, ((i % 3) * 341, (i // 3) * 256))
    sheet.save(O + 'photos_d.jpg', quality=86)
photos()

# portre ve fotoğraf: olduğu gibi kopyala (jpg)
Image.open('/home/claude/g-n-l-plak/kh-portre.webp').convert('RGB').save(O + 'portre_d.jpg', quality=90)
Image.open('/home/claude/g-n-l-plak/kh-foto.webp').convert('RGB').save(O + 'foto_d.jpg', quality=90)

# ---------------------------------------------------------------- takvim
def takvim():
    W, H = 512, 768
    im = Image.new('RGB', (W, H), (240, 236, 226)); d = ImageDraw.Draw(im)
    ph = Image.open('/home/claude/g-n-l-plak/pano-sonbahar-gunduz.webp').convert('RGB'); pw, phh = ph.size
    ph = ph.crop((int(pw * 0.3), 0, int(pw * 0.3) + phh, phh)).resize((W - 40, 330)); im.paste(ph, (20, 20))
    f0 = font('Oswald[wght].ttf', 54, 700); f1 = font('Oswald[wght].ttf', 26, 500); f2 = font('Oswald[wght].ttf', 30, 400)
    d.text((24, 360), 'KASIM 2026', font=f0, fill=(170, 24, 28)); d.text((290, 380), 'Stuttgart', font=f1, fill=(90, 80, 70))
    days = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pa']
    for i, t in enumerate(days): d.text((30 + i * 66, 440), t, font=f1, fill=(120, 110, 100))
    n = 1; row = 0; col = 6
    while n <= 30:
        d.text((34 + col * 66, 482 + row * 44), str(n), font=f2, fill=(176, 24, 28) if col == 6 else (40, 36, 32)); n += 1; col += 1
        if col > 6: col = 0; row += 1
    im.save(O + 'takvim_d.jpg', quality=86)
takvim()
print('decals ok', sorted(os.listdir(O)))
