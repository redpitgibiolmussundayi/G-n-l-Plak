# Işık haritası son işlem: OIDN (RTLightmap) → ada dışını doldur → ölçek → 8 bit JPEG
# python lmpost.py <in.npy> <out.jpg> [scale|auto] [size]
import sys, numpy as np, oidn, ctypes, json
from PIL import Image
from scipy import ndimage

def denoise_lm(rgb):
    h, w, _ = rgb.shape
    rgb = np.ascontiguousarray(rgb.astype(np.float32)); out = np.zeros_like(rgb)
    d = oidn.NewDevice(); oidn.CommitDevice(d)
    f = oidn.NewFilter(d, 'RTLightmap')
    oidn.SetSharedFilterImage(f, 'color', rgb, oidn.FORMAT_FLOAT3, w, h)
    oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, w, h)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f)
    oidn.ReleaseFilter(f); oidn.ReleaseDevice(d)
    return out

def dilate(rgb, mask, iters=64):
    """Kapsanmayan pikselleri en yakın kapsanan pikselin rengiyle doldur."""
    if mask.all():
        return rgb
    idx = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return rgb[idx[0], idx[1]]

def process(arr, size=None, scale='auto', den=True):
    rgb = arr[..., :3].astype(np.float32); a = arr[..., 3] > 0.5
    rgb = np.maximum(rgb, 0)
    rgb = dilate(rgb, a)
    if den:
        rgb = denoise_lm(rgb)
        rgb = np.maximum(rgb, 0)
    rgb = dilate(rgb, a)
    if size and size != rgb.shape[0]:
        im = Image.fromarray(rgb.astype(np.float32)[..., 0], mode='F')
        rgb = np.stack([np.asarray(Image.fromarray(rgb[..., c], mode='F').resize((size, size), Image.BILINEAR)) for c in range(3)], -1)
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722])
    if scale == 'auto':
        S = float(np.percentile(lum[a] if a.shape == lum.shape else lum, 99.7)) * 1.1
    else:
        S = float(scale)
    enc = np.clip(rgb / S, 0, 1) ** (1 / 2.2)
    return enc, S

if __name__ == '__main__':
    arr = np.load(sys.argv[1])[::-1]          # Blender: alt satır önce → üstten başlat
    sc = sys.argv[3] if len(sys.argv) > 3 else 'auto'
    size = int(sys.argv[4]) if len(sys.argv) > 4 else None
    enc, S = process(arr, size, sc)
    Image.fromarray((enc * 255 + 0.5).astype(np.uint8)).save(sys.argv[2], quality=92, subsampling=0, optimize=True)
    print(json.dumps({'file': sys.argv[2], 'scale': S}))
