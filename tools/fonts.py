#!/usr/bin/env python3
"""The display type of the game (human edition): python3 tools/fonts.py
Latin and figures: Saira Black Italic. Chinese: Noto Sans TC Black, leaned over by the same angle. Both come from Google Fonts (SIL OFL 1.1) and
hold only the characters that occur in the game, so run this again when new words are written.
Writes fonts/duel-tc.woff2 (Chinese), fonts/duel.woff2 (Latin), and the four letters of the title into index.html (they have to be there at once)."""
import base64, glob, io, math, os, re, subprocess, sys, tempfile, urllib.parse
from fontTools import merge, subset
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); LEAN = 12
def curl(url): return subprocess.run(['curl', '-sS', '-m', '40', '-A', 'Mozilla/5.0', url], check=True, capture_output=True).stdout
def google(family, text):
    css = curl('https://fonts.googleapis.com/css2?family=' + family + '&text=' + urllib.parse.quote(text)).decode(); return curl(re.search(r'https://fonts\.gstatic\.com[^)]*', css)[0])
def chinese():
    t = ''.join(open(f, encoding='utf8').read() for f in [ROOT + '/index.html'] + sorted(glob.glob(ROOT + '/js/*.js')))
    return ''.join(sorted({c for c in t if '\u3001' <= c <= '\u9fff' or '\uff01' <= c <= '\uff5e'} | set('零一二三四五六七八九十百千萬')))
def lean(f, deg):
    k, gs, old = math.tan(math.radians(deg)), f.getGlyphSet(), f['glyf']; new = {}
    for n in f.getGlyphOrder():
        p = TTGlyphPen(None); gs[n].draw(TransformPen(p, (1, 0, k, 1, -k * 350, 0))); new[n] = p.glyph()
    for n, g in new.items(): old[n] = g; g.recalcBounds(old); f['hmtx'][n] = (f['hmtx'][n][0], getattr(g, 'xMin', 0) or 0)
def name(f, family):
    for r in list(f['name'].names):
        if r.nameID in (1, 3, 4, 6, 16, 17, 21, 22, 25): f['name'].removeNames(nameID=r.nameID)
    for i, s in ((1, family), (2, 'Regular'), (3, family + ' subset'), (4, family), (6, family.replace(' ', ''))): f['name'].setName(s, i, 3, 1, 0x409)
def cut(f, text, feats):
    o = subset.Options(); o.layout_features = feats; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]; o.notdef_outline = True; s = subset.Subsetter(o); s.populate(text=text); s.subset(f); return f
def save(f, path):
    f.flavor = 'woff2'; b = io.BytesIO(); f.save(b); b = b.getvalue()
    if path: open(os.path.join(ROOT, path), 'wb').write(b)
    print((path or 'title').ljust(24), len(b)); return b
def main():
    zh, d = chinese(), tempfile.mkdtemp(); print(len(zh), 'characters'); parts = []
    for i in range(0, len(zh), 260): p = f'{d}/{i}.ttf'; open(p, 'wb').write(google('Noto+Sans+TC:wght@900', zh[i:i + 260])); parts.append(p)
    f = merge.Merger(merge.Options(drop_tables=['GSUB', 'GPOS', 'GDEF', 'BASE', 'VORG', 'vhea', 'vmtx', 'STAT', 'gasp', 'DSIG'])).merge(parts); lean(f, LEAN); name(f, 'Duel Han'); have = set(f.getBestCmap()); print('missing', ''.join(c for c in zh if ord(c) not in have)); f.save(d + '/zh.ttf')
    latin = ''.join(map(chr, range(0x20, 0x7f))) + '·×–—…‘’“”°±→←↑↓▲▼▶◀●○★☆'; open(d + '/la.ttf', 'wb').write(google('Saira:ital,wdth,wght@1,100,900', latin)); la = TTFont(d + '/la.ttf'); name(la, 'Duel'); la.save(d + '/la.ttf')
    save(cut(TTFont(d + '/zh.ttf'), zh, []), 'fonts/duel-tc.woff2'); save(cut(TTFont(d + '/la.ttf'), latin, ['kern', 'tnum']), 'fonts/duel.woff2')
    a = save(cut(TTFont(d + '/zh.ttf'), '網球對決', []), None); b = save(cut(TTFont(d + '/la.ttf'), 'TENNISDUEL0123456789% ', ['tnum']), None)
    p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf8').read(); uri = lambda b: 'data:font/woff2;base64,' + base64.b64encode(b).decode()
    s, n = re.subn(r"/\*T1\*/.*?/\*T2\*/", lambda m: f"/*T1*/@font-face{{font-family:DuelT;src:url({uri(a)}) format('woff2');unicode-range:U+3000-9FFF}}@font-face{{font-family:DuelT;src:url({uri(b)}) format('woff2');unicode-range:U+20-7E}}/*T2*/", s, flags=re.S); print('title letters put into index.html:', n)
    if n: open(p, 'w', encoding='utf8').write(s)
main()
