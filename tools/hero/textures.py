# Tintable textures from the pack: skin divided by its typical colour (so the game can multiply any skin tone),
# painted underwear filled with plain skin; normal maps as JPG; the eye as is.
# usage: python3 textures.py <pack dir> <out dir>       (needs Pillow + numpy)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
pack, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
B = os.path.join(pack, "Base Characters")
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.clip(a, 0, None), 1 / 2.4) - 0.055)
for k, f, n in (('m', 'T_Superhero_Male_Dark.png', 'T_Superhero_Male_Normal.png'), ('f', 'T_Superhero_Female_Dark_BaseColor.png', 'T_Superhero_Female_Normal.png')):
    a = np.asarray(Image.open(os.path.join(B, f)).convert('RGB')).astype(float) / 255
    sat = a.max(2) - a.min(2); cloth = (sat < 0.09) & (a.max(2) < 0.38)
    m = np.asarray(Image.fromarray((cloth * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
    l = lin(a); ref = np.median(l[~m & (sat > 0.2)], axis=0); r = l / ref; r[m] = 1.0
    r = 1 + (r - 1) * 0.68                                   # softer than painted: even, healthy skin
    lum = r.mean(2, keepdims=True); blue = np.clip((r[..., 2:] - r[..., :1]) * 2.2, 0, 1); r = r * (1 - 0.6 * blue) + (0.35 * lum + 0.65) * 0.6 * blue      # no blue stubble or eye shadow
    im = Image.fromarray((srgb(np.clip(r * 0.6, 0, 1)) * 255).round().astype('uint8'))
    mk = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(4)); im = Image.composite(im.filter(ImageFilter.GaussianBlur(4)), im, mk)
    # inside of the mouth: dark, it lies right behind the closed lips. (The lips themselves: without the painted shine)
    p = np.asarray(im).astype(float); H_, W_ = p.shape[:2]; bx = (0.098, 0.660, 0.167, 0.710) if k == 'm' else (0.111, 0.615, 0.183, 0.668); X0, Y0, X1, Y1 = [int(q * z) for q, z in zip(bx, (W_, H_, W_, H_))]
    reg = p[Y0:Y1, X0:X1]; pink = (reg[..., 0] - reg[..., 1] > 7) | (reg.mean(2) < 165); yy, xx = np.nonzero(pink); fill = np.zeros(pink.shape, bool)
    for q in range(yy.min(), yy.max() + 1): t = xx[yy == q]; fill[q, t.min():t.max() + 1] = True
    fill = np.asarray(Image.fromarray((fill * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0; reg[fill] = (70, 22, 24)
    lx = (0.150, 0.256, 0.222, 0.280) if k == 'm' else (0.150, 0.255, 0.218, 0.281); X0, Y0, X1, Y1 = [int(q * z) for q, z in zip(lx, (W_, H_, W_, H_))]; soft = np.asarray(im.filter(ImageFilter.GaussianBlur(3.5))).astype(float); lip = p[Y0:Y1, X0:X1]; so = soft[Y0:Y1, X0:X1]; w = np.clip((so[..., :1] - so[..., 1:2] - 6) / 10, 0, 1); lip[...] = lip * (1 - w) + np.minimum(so, np.percentile(so.reshape(-1, 3), 60, axis=0)) * w
    im = Image.fromarray(p.round().clip(0, 255).astype('uint8'))
    im.save(os.path.join(out, f'skin_{k}.jpg'), quality=93); print(k, 'ref', ref.round(3))
    Image.open(os.path.join(B, n)).convert('RGB').save(os.path.join(out, f'skin_{k}_n.jpg'), quality=92)
# the eye, drawn here: red = brightness, green = iris (else the white), blue = distance from the pupil. The game gives it its colour
N = 512; y, x = np.mgrid[0:N, 0:N]; dx = (x + 0.5) / N - 0.4975; dy = (y + 0.5) / N - 0.5; r = np.hypot(dx, dy) / 0.1045; a = np.arctan2(dy, dx); rng = np.random.default_rng(5); v = np.zeros((N, N))
for k, amp in ((23, 0.10), (41, 0.12), (67, 0.12), (97, 0.10)): v += amp * np.sin(a * k + rng.uniform(0, 6.28) + np.sin(r * 5 + rng.uniform(0, 6)) * 1.3)
S = lambda e0, e1, t: (lambda q: q * q * (3 - 2 * q))(np.clip((t - e0) / (e1 - e0), 0, 1))
iris = (0.52 + 0.30 * S(0.40, 0.55, r) * (1 - S(0.60, 0.95, r)) + v * S(0.38, 0.5, r)) * (1 - 0.80 * S(0.80, 0.98, r)) * S(0.36, 0.42, r) + 0.02
white = 0.86 - 0.10 * S(1.0, 2.6, r); m = 1 - S(0.97, 1.05, r); out_ = np.stack([iris * m + white * (1 - m), m, np.clip(r, 0, 1)], 2)
Image.fromarray((np.clip(out_, 0, 1) * 255).round().astype('uint8')).save(os.path.join(out, 'eye.png'), optimize=True)
