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
    im.save(os.path.join(out, f'skin_{k}.jpg'), quality=93); print(k, 'ref', ref.round(3))
    Image.open(os.path.join(B, n)).convert('RGB').save(os.path.join(out, f'skin_{k}_n.jpg'), quality=92)
Image.open(os.path.join(B, 'T_Eye_Brown.png')).convert('RGB').save(os.path.join(out, 'eye.png'))
