# OIDN lightmap denoise: in.npy (H,W,4 float, alpha=coverage) -> out.npy
import sys, numpy as np, oidn
def denoise(rgb, lightmap=True):
    h, w, _ = rgb.shape
    rgb = np.ascontiguousarray(rgb.astype(np.float32)); out = np.zeros_like(rgb)
    dev = oidn.NewDevice(); oidn.CommitDevice(dev)
    f = oidn.NewFilter(dev, 'RTLightmap' if lightmap else 'RT')
    oidn.SetSharedFilterImage(f, 'color', rgb, oidn.FORMAT_FLOAT3, w, h)
    oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, w, h)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f)
    err = oidn.GetDeviceError(dev); oidn.ReleaseFilter(f); oidn.ReleaseDevice(dev)
    return out, err
if __name__ == '__main__':
    a = np.load(sys.argv[1]); o, e = denoise(a[..., :3]); print('oidn', e)
    np.save(sys.argv[2], np.concatenate([o, a[..., 3:4]], -1))
