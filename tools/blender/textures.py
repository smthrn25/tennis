# Prepare tintable textures: each colour map is divided by its own average so that the game can multiply
# it by the player's chosen colour (skin tone, shirt, shorts, hair) and keep the detail (pores, folds, strands).
# The clothes' ambient-occlusion map is baked into the albedo for fold shading.
import sys, os
from PIL import Image, ImageChops
import numpy as np
fig, out = sys.argv[1], sys.argv[2]
male = fig == 'm'
D = '/root/.config/blender/5.3/extensions/.user/user_default/mpfb/data'
os.makedirs(out, exist_ok=True)
def norm(path, size, level=0.82, alpha=False, mask=None, ao=None, keep=False):
    im = Image.open(path).convert('RGBA'); im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3]
    if ao is not None:
        aoi = np.asarray(Image.open(ao).convert('L').resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
        rgb = rgb * (0.35 + 0.65 * aoi[..., None])
    if not keep:
        lum = rgb.mean(axis=2)
        sel = (al > 0.5) if mask is None else mask
        ref = np.median(lum[sel]) if sel.any() else lum.mean()
        g = lum / max(ref, 1e-3) * level            # detail only, no hue: the game supplies the colour
        rgb = np.repeat(np.clip(g, 0, 1)[..., None], 3, axis=2)
    a2 = np.concatenate([rgb, al[..., None]], axis=2)
    return Image.fromarray((np.clip(a2, 0, 1) * 255).astype(np.uint8), 'RGBA')
skin = 'skins/young_caucasian_male/young_lightskinned_male_diffuse.png' if male else 'skins/young_caucasian_female/young_lightskinned_female_diffuse.png'
# skin keeps a little of its hue (lips, cheeks are redder) but is levelled to neutral brightness
im = Image.open(os.path.join(D, skin)).convert('RGB').resize((1024, 1024), Image.LANCZOS)
a = np.asarray(im).astype(np.float32) / 255
mean = np.median(a.reshape(-1, 3), axis=0)
a = a / mean * 0.8
lum = a.mean(axis=2, keepdims=True)
a = lum + (a - lum) * 1.2             # keep the relative redness of lips/cheeks
Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'skin.jpg'), quality=88)
# skin micro-relief: the system skins have no normal map, so one is derived from the colour map - the fine detail
# (pores, creases, stubble) is taken as height (high-pass of the luminance) and turned into normals
from PIL import ImageFilter
L0 = Image.open(os.path.join(D, skin)).convert('L').resize((1024, 1024), Image.LANCZOS)
h = np.asarray(L0).astype(np.float32) / 255
lo = np.asarray(L0.filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255
hp = np.clip(h - lo, -0.12, 0.12)
gx = np.zeros_like(hp); gy = np.zeros_like(hp)
gx[:, 1:-1] = (hp[:, 2:] - hp[:, :-2]) * 0.5; gy[1:-1, :] = (hp[2:, :] - hp[:-2, :]) * 0.5
k = 6.0
n = np.stack([-gx * k, gy * k, np.ones_like(hp)], axis=2); n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).save(os.path.join(out, 'skin_n.jpg'), quality=90)
suitn = 'male_casualsuit06' if male else 'female_casualsuit02'
sd = os.path.join(D, 'clothes', suitn)
base = os.path.join(sd, suitn + '_diffuse.png'); ao = os.path.join(sd, suitn + '_ao.png')
# shirt and shorts share one UV atlas: level each by its own region (shirt = brighter, less blue)
src = np.asarray(Image.open(base).convert('RGB').resize((1024, 1024))).astype(np.float32) / 255
blue = (src[..., 2] - src[..., 0]) > 0.12
lum = src.mean(axis=2)
shirt_mask = (~blue) & (lum > 0.15) if male else (lum > 0.05)
shorts_mask = blue & (lum > 0.05)
# plain fabric: no printed logo, no faded denim - the shading comes from the ambient-occlusion map (folds,
# seams) and the normal map; the game tints it with the team colour
aoi = np.asarray(Image.open(ao).convert('L').resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255
for name, lv in (('shirt', 0.9), ('shorts', 0.86)):
    g = lv * (0.4 + 0.6 * aoi)
    Image.fromarray((np.clip(np.repeat(g[..., None], 3, axis=2), 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, name + '.jpg'), quality=85)
Image.open(os.path.join(sd, suitn + '_normal.png')).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(out, 'suit_n.jpg'), quality=90)
for k, h in {'short': 'hair/short02/short02_diffuse.png' if male else 'hair/bob02/bob02_diffuse.png', 'pony': 'hair/ponytail01/ponytail01_diffuse.png', 'bun': 'hair/braid01/braid01_diffuse.png', 'swept': 'hair/short04/short04_diffuse.png'}.items():
    norm(os.path.join(D, h), 512, 0.8).save(os.path.join(out, 'hair_' + k + '.png'))
Image.open(os.path.join(D, 'teeth/teeth_base/teeth.png')).convert('RGB').resize((256, 256)).save(os.path.join(out, 'teeth.jpg'), quality=85)
Image.open(os.path.join(D, 'tongue/tongue01/tongue01_diffuse.png')).convert('RGB').resize((256, 256)).save(os.path.join(out, 'tongue.jpg'), quality=85)
norm(os.path.join(D, 'eyebrows/eyebrow001/eyebrow001.png'), 256, 0.8).save(os.path.join(out, 'brows.png'))
la = [f for f in os.listdir(os.path.join(D, 'eyelashes/eyelashes01')) if f.endswith('.png')][0]
norm(os.path.join(D, 'eyelashes/eyelashes01', la), 256, 0.5).save(os.path.join(out, 'lashes.png'))
Image.open(os.path.join(D, 'eyes/materials/brown_eye.png')).convert('RGB').resize((256, 256)).save(os.path.join(out, 'eyes.jpg'), quality=88)
Image.open(os.path.join(D, 'clothes/shoes05/shoes05_diffuse.png')).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(out, 'shoes.jpg'), quality=85)
print(sorted(os.listdir(out)))
