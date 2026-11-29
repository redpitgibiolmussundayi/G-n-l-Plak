# npy (HDR, H×W×4) → OIDN → ACES (three.js) → PNG
import sys, numpy as np, oidn
from PIL import Image
def den(rgb):
    h, w, _ = rgb.shape; rgb = np.ascontiguousarray(rgb.astype(np.float32)); out = np.zeros_like(rgb)
    d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RT')
    oidn.SetSharedFilterImage(f, 'color', rgb, oidn.FORMAT_FLOAT3, w, h); oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, w, h)
    lib = getattr(oidn, '__lib_oidn'); import ctypes
    fn = lib.oidnSetFilter1b; fn.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_bool]; fn.restype = None; fn(f, b'hdr', True)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); oidn.ReleaseFilter(f); oidn.ReleaseDevice(d); return out
MI = np.array([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]])
MO = np.array([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]])
def aces(c, exp=1.0):
    c = c * exp / 0.6; c = c @ MI.T; a = c * (c + 0.0245786) - 0.000090537; b = c * (0.983729 * c + 0.4329510) + 0.238081
    c = (a / b) @ MO.T; return np.clip(c, 0, 1)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.clip(c, 0.0031308, None), 1 / 2.4) - 0.055)
if __name__ == '__main__':
    exp = float(sys.argv[1]); outs = []
    for p in sys.argv[2:]:
        a = np.load(p)[..., :3]
        a = den(a)
        im = (srgb(aces(a, exp)) * 255 + 0.5).astype(np.uint8)
        Image.fromarray(im).save(p.replace('.npy', '.png')); outs.append(p.replace('.npy', '.png'))
    print('\n'.join(outs))
