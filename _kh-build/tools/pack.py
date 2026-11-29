# Çalışma zamanı paketi: dokuları yeniden adlandır/boyutlandır, ışık haritalarını kodla, kh-world.json yaz.
# ./opy pack.py <dest_dir> [lm: night sky sun] ...
import sys, os, json, shutil, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import lmpost

K = '/home/claude/khnew/'
DEST = sys.argv[1]
os.makedirs(DEST, exist_ok=True)
MATS = json.load(open(K + 'out/mats.json'))
USED = json.load(open(K + 'out/world_mats.json'))['materials']
BIG = {'floor': 1024, 'panel': 1024, 'plaster': 1024, 'beam': 1024, 'parquet': 1024, 'plaster2': 1024, 'counter': 512,
       'sign': 1024, 'menu': 512, 'kilim_a': 512, 'kilim_b': 512, 'kilim_c': 512, 'gazete': 512, 'books': 1024, 'photos': 1024, 'portre': 512, 'foto': 512}

def put(src, name, size=None, q=86, srgb=True):
    out = DEST + name
    im = Image.open(src).convert('RGB')
    if size and max(im.size) > size:
        r = size / max(im.size)
        im = im.resize((max(1, round(im.size[0] * r)), max(1, round(im.size[1] * r))), Image.LANCZOS)
    im.save(out, quality=q, optimize=True)
    return name

def hexs(h):
    return '#%06x' % h if isinstance(h, int) else h

runtime = {}
done = {}
for m in USED:
    s = MATS.get(m, {})
    r = {'rough': s.get('rough', 0.6), 'metal': s.get('metal', 0.0)}
    if 'color' in s:
        r['color'] = hexs(s['color'])
    tex = s.get('tex'); tp = s.get('texpath')
    key = tex or (os.path.splitext(os.path.basename(tp))[0].replace('_d', '') if tp else None)
    if key:
        src = tp or (K + 'tex_out/' + tex + '_d.jpg')
        if key not in done:
            sz = BIG.get(key, 512)
            done[key] = put(src, f'kh-t-{key}.jpg', sz)
            n = K + 'tex_out/' + (tex or '') + '_n.jpg'
            if tex and s.get('nrm') and os.path.exists(n):
                put(n, f'kh-t-{key}-n.jpg', min(512, sz), 90)
            o = K + 'tex_out/' + (tex or '') + '_r.jpg'
            if tex and s.get('orm') and os.path.exists(o):
                put(o, f'kh-t-{key}-r.jpg', 256, 90)
        r['map'] = done[key]
        if tex and s.get('nrm') and os.path.exists(DEST + f'kh-t-{key}-n.jpg'):
            r['nrm'] = f'kh-t-{key}-n.jpg'; r['nrmS'] = s.get('nrmS', 1.0)
        if tex and s.get('orm') and os.path.exists(DEST + f'kh-t-{key}-r.jpg'):
            r['orm'] = f'kh-t-{key}-r.jpg'
    if s.get('emit') is not None:
        r['emit'] = hexs(s['emit']); r['emitI'] = s.get('emitI', 1.0)
    if s.get('glass'):
        r['glass'] = 1
    r['lm'] = 1 if s.get('lm', True) else 0
    runtime[m] = r

# ışık haritaları
lm = {}
sets = sys.argv[2:] or ['night']
for st in sets:
    p = K + f'bake/lm_{st}.npy'
    if not os.path.exists(p):
        continue
    arr = np.load(p)[::-1]
    rgb = arr[..., :3].astype(np.float32); a = arr[..., 3] > 0.5
    rgb = np.maximum(rgb, 0); rgb = lmpost.dilate(rgb, a)
    rgb = np.maximum(lmpost.denoise_lm(rgb), 0); rgb = lmpost.dilate(rgb, a)
    lm[st] = (rgb, a)
info = {}
def enc(x, S):
    e = np.clip(x / S, 0, 1) ** (1 / 3)
    e = e + (np.random.default_rng(0).random(e.shape) - 0.5) / 255
    return (np.clip(e, 0, 1) * 255 + 0.5).astype(np.uint8)
if 'night' in lm:
    rgb, a = lm['night']
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722])
    S = float(np.percentile(lum[a], 99.6)) * 1.2
    Image.fromarray(enc(rgb, S)).save(DEST + 'kh-lm-a.jpg', quality=90, subsampling=0, optimize=True)
    info['A'] = {'file': 'kh-lm-a.jpg', 'scale': S}
if 'sky' in lm or 'sun' in lm:
    h, w = next(iter(lm.values()))[0].shape[:2]
    ch = []; scales = []
    for st in ('sky', 'sun'):
        if st in lm:
            l = lm[st][0] @ np.array([0.2126, 0.7152, 0.0722]); a = lm[st][1]
            S = float(np.percentile(l[a], 99.6)) * 1.2
        else:
            l = np.zeros((h, w), np.float32); S = 1.0
        ch.append(l); scales.append(S)
    b = np.stack([ch[0] / scales[0], ch[1] / scales[1], np.zeros_like(ch[0])], -1)
    Image.fromarray(enc(b, 1.0)).resize((1024, 1024), Image.BILINEAR).save(DEST + 'kh-lm-b.jpg', quality=90, subsampling=0, optimize=True)
    info['B'] = {'file': 'kh-lm-b.jpg', 'sky': scales[0], 'sun': scales[1]}

anch = json.load(open(K + 'anchors.json'))
extra = json.load(open(K + 'out/extra.json')) if os.path.exists(K + 'out/extra.json') else {}
world = {'v': 1, 'mats': runtime, 'lm': info, 'tables': anch['tables'], 'seats': anch['seats']}
world.update(extra)
json.dump(world, open(DEST + 'kh-world.json', 'w'), separators=(',', ':'))
shutil.copy(K + 'out/world.glb', DEST + 'kh-world.glb')
print(json.dumps(info), len(runtime), 'mats')
