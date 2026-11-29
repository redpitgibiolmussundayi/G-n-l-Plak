# Poly Haven dokularını telefona uygun boyuta getir, renk tonla, ORM paketle
from PIL import Image, ImageEnhance, ImageOps, ImageFilter
import numpy as np, os
S = '/home/claude/khnew/assets/tex/'; O = '/home/claude/khnew/tex_out/'
def load(n): return Image.open(S + n).convert('RGB')
def tint(im, mul=(1, 1, 1), add=(0, 0, 0), sat=1.0, gamma=1.0):
    a = np.asarray(im).astype(np.float32) / 255
    if sat != 1.0:
        g = a.mean(axis=2, keepdims=True); a = g + (a - g) * sat
    a = np.clip(a, 0, 1) ** gamma
    a = a * np.array(mul) + np.array(add)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
def save(im, name, size, q=88):
    im = im.resize((size, size), Image.LANCZOS); im.save(O + name, quality=q, optimize=True, progressive=True)
def orm(rough_name, size, rough_mul=1.0, rough_add=0.0, metal=0):
    r = Image.open(S + rough_name).convert('L').resize((size, size), Image.LANCZOS)
    ra = np.clip(np.asarray(r).astype(np.float32) / 255 * rough_mul + rough_add, 0, 1)
    out = np.stack([np.ones_like(ra), ra, np.full_like(ra, metal)], axis=2)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8))
def nor(name, size, strength=1.0):
    im = Image.open(S + name).convert('RGB').resize((size, size), Image.LANCZOS)
    if strength != 1.0:
        a = np.asarray(im).astype(np.float32) / 255 * 2 - 1
        a[..., :2] *= strength; a /= np.linalg.norm(a, axis=2, keepdims=True) + 1e-6
        im = Image.fromarray(((a * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8))
    return im
SETS = [
  # ad, kaynak, boyut, ton, normal gücü, pürüz çarpanı/ekle
  ('floor', 'floor_tiles_06', 1024, dict(mul=(1.04, 1.0, 0.94), sat=0.85), 0.8, (0.85, 0.0)),
  ('panel', 'wooden_panels', 1024, dict(mul=(0.92, 0.85, 0.8)), 1.0, (0.8, 0.0)),
  ('plaster', 'beige_wall_002', 1024, dict(mul=(1.55, 1.42, 1.22), sat=0.75), 0.5, (1.0, 0.1)),
  ('ceil', 'ceiling_interior', 512, dict(mul=(1.45, 1.38, 1.25), sat=0.6), 0.6, (1.0, 0.1)),
  ('beam', 'dark_wood', 1024, dict(mul=(0.75, 0.68, 0.62)), 0.8, (0.9, 0.0)),
  ('tablewood', 'wood_table_worn', 512, dict(mul=(0.95, 0.9, 0.85)), 1.0, (0.9, 0.0)),
  ('counter', 'lacquered_cherry_wood', 512, dict(mul=(1.15, 1.0, 0.92)), 0.8, (0.9, 0.0)),
  ('chairwood', 'walnut_veneer', 512, dict(mul=(0.5, 0.36, 0.26), sat=1.1), 0.6, (0.7, -0.05)),
  ('clothred', 'fabric_pattern_07', 512, dict(mul=(1.15, 1.08, 1.05)), 1.0, (1.0, 0.05)),
  ('clothgreen', 'gingham_check', 512, dict(mul=(1.0, 1.0, 1.0)), 1.0, (1.0, 0.05)),
  ('jacquard', 'quatrefoil_jacquard_fabric', 512, dict(mul=(1.0, 0.95, 0.95)), 1.0, (1.0, 0.0)),
  ('velvet', 'velour_velvet', 512, dict(mul=(0.85, 0.7, 0.72)), 1.0, (1.0, 0.0)),
  ('parquet', 'herringbone_parquet', 1024, dict(mul=(0.9, 0.82, 0.74)), 0.8, (0.85, 0.0)),
]
for name, src, size, tn, ns, (rm, ra) in SETS:
    dn = src + ('_col_1.jpg' if src == 'fabric_pattern_07' else '_diff.jpg')
    save(tint(load(dn), **tn), f'{name}_d.jpg', size)
    nsz = max(256, size // 2)
    save(nor(src + '_nor.jpg', nsz, ns), f'{name}_n.jpg', nsz, 92)
    save(orm(src + '_rough.jpg', nsz // 2 if nsz > 256 else 256, rm, ra), f'{name}_r.jpg', nsz // 2 if nsz > 256 else 256, 90)
    print(name)
# yeşil çuha (masa keçesi)
rng = np.random.default_rng(3); N = 512
base = np.array([0.09, 0.28, 0.16]); n = rng.normal(0, 1, (N, N)); n = Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
nn = np.asarray(n).astype(np.float32) / 255 - 0.5
big = Image.fromarray(((rng.normal(0, 1, (32, 32)) * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC)
bb = np.asarray(big).astype(np.float32) / 255 - 0.5
felt = np.clip(base[None, None, :] * (1 + nn[..., None] * 0.35 + bb[..., None] * 0.25), 0, 1)
Image.fromarray((felt * 255).astype(np.uint8)).save(O + 'felt_d.jpg', quality=90)
print('felt')
