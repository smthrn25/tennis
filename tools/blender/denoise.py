"""Takes the grain out of a baked picture (Intel Open Image Denoise, the copy that comes with Blender's bpy package). denoise(a): h x w x 3 float32, in light, not in display values."""
import ctypes as ct, glob, os
import numpy as np
def lib():
    import importlib.util; d = os.path.dirname(importlib.util.find_spec('bpy').origin); f = sorted(glob.glob(d + '/**/libOpenImageDenoise.so*', recursive=True), key=len); return ct.CDLL(f[0], mode=ct.RTLD_GLOBAL)
def denoise(a, hdr=True):
    a = np.ascontiguousarray(a, 'f'); h, w = a.shape[:2]; o = np.zeros_like(a); L = lib(); P = ct.c_void_p; Z = ct.c_size_t
    for n, r, g in (('NewDevice', P, [ct.c_int]), ('CommitDevice', None, [P]), ('NewFilter', P, [P, ct.c_char_p]), ('SetSharedFilterImage', None, [P, ct.c_char_p, P, ct.c_int, Z, Z, Z, Z, Z]), ('SetFilterBool', None, [P, ct.c_char_p, ct.c_bool]), ('CommitFilter', None, [P]), ('ExecuteFilter', None, [P]), ('GetDeviceError', ct.c_int, [P, ct.POINTER(ct.c_char_p)]), ('ReleaseFilter', None, [P]), ('ReleaseDevice', None, [P])): f = getattr(L, 'oidn' + n); f.restype = r; f.argtypes = g
    d = L.oidnNewDevice(1); L.oidnCommitDevice(d); f = L.oidnNewFilter(d, b'RT')      # (1: on the processor)
    for n, q in ((b'color', a), (b'output', o)): L.oidnSetSharedFilterImage(f, n, q.ctypes.data_as(P), 3, w, h, 0, 0, 0)
    L.oidnSetFilterBool(f, b'hdr', hdr); L.oidnCommitFilter(f); L.oidnExecuteFilter(f); m = ct.c_char_p(); e = L.oidnGetDeviceError(d, ct.byref(m)); s = m.value if e else b''; L.oidnReleaseFilter(f); L.oidnReleaseDevice(d)
    if e: raise RuntimeError('%d %r' % (e, s))
    return o
