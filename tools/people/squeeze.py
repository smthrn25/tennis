# The large picture of a face, as small as it may be: python3 -I tools/people/squeeze.py in.glb out.glb [kB]      (before packing; heads.py --hi writes it at quality 80)
import sys, json, struct, io
from PIL import Image
src, out, lim = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 390
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; V = j['bufferViews']; D = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in V]; q = 0
for im in j['images']:
    d = D[im['bufferView']]
    if len(d) < lim * 1024: continue
    p = Image.open(io.BytesIO(d))
    for q in (76, 70, 64, 58, 52, 46, 40):
        f = io.BytesIO(); p.save(f, 'WEBP', quality=q, method=5, exact=True, alpha_quality=80); D[im['bufferView']] = f.getvalue()
        if len(f.getvalue()) < lim * 1024: break
o = bytearray()
for v, d in zip(V, D): o += b'\0' * (-len(o) % 4); v['byteOffset'] = len(o); v['byteLength'] = len(d); o += d
o += b'\0' * (-len(o) % 4); j['buffers'][0]['byteLength'] = len(o); s = json.dumps(j).encode(); s += b' ' * (-len(s) % 4)
open(out, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(o)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(o), 0x004E4942) + bytes(o)); print(src[-7:-4], 'quality', q or 80, len(b) // 1024, '->', (28 + len(s) + len(o)) // 1024, 'KB')
