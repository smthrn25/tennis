#!/usr/bin/env python3
"""The type of the game (human edition): python3 tools/fonts.py
Thin and tall: Noto Sans TC (Chinese) with Jost (Latin and figures) in two weights - 200/300 for the big words, 500 for the small ones, so that these
stay readable on a picture and on the ground of the court. Both from Google Fonts (SIL OFL 1.1). The files hold only the characters that occur in the
game, so run this again when new words are written.
Writes fonts/sans-200.woff2, sans-500.woff2 (Chinese), jost-300.woff2, jost-500.woff2, and the letters of the title into index.html (they have to be
there at once)."""
import base64, glob, io, os, re, subprocess, tempfile, urllib.parse
from fontTools import merge, subset
from fontTools.ttLib import TTFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); TITLE = '網球對決'
def curl(url): return subprocess.run(['curl', '-sS', '-m', '40', '-A', 'Mozilla/5.0', url], check=True, capture_output=True).stdout
def google(family, text):
    css = curl('https://fonts.googleapis.com/css2?family=' + family + '&text=' + urllib.parse.quote(text)).decode(); return curl(re.search(r'https://fonts\.gstatic\.com[^)]*', css)[0])
def chinese():
    t = ''.join(open(f, encoding='utf8').read() for f in [ROOT + '/index.html'] + sorted(glob.glob(ROOT + '/js/*.js')))
    return ''.join(sorted({c for c in t if '\u3001' <= c <= '\u9fff' or '\uff01' <= c <= '\uff5e'} | set('零一二三四五六七八九十百千萬')))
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
def han(family, zh, d, tag):
    parts = []
    for i in range(0, len(zh), 260): p = f'{d}/{tag}{i}.ttf'; open(p, 'wb').write(google(family, zh[i:i + 260])); parts.append(p)
    f = merge.Merger(merge.Options(drop_tables=['GSUB', 'GPOS', 'GDEF', 'BASE', 'VORG', 'vhea', 'vmtx', 'STAT', 'gasp', 'DSIG'])).merge(parts) if len(parts) > 1 else TTFont(parts[0])
    have = set(f.getBestCmap()); print(tag, len(zh), 'characters, missing:', ''.join(c for c in zh if ord(c) not in have)); f.save(f'{d}/{tag}.ttf'); return f'{d}/{tag}.ttf'
def main():
    zh, d = chinese(), tempfile.mkdtemp()
    latin = ''.join(map(chr, range(0x20, 0x7f))) + '·×–—…‘’“”°±→←↑↓'
    for wt, jw in ((200, 300), (500, 500)):
        f = TTFont(han(f'Noto+Sans+TC:wght@{wt}', zh, d, f'sans{wt}')); name(f, f'Game Sans {wt}'); f.save(f'{d}/z{wt}.ttf'); save(cut(TTFont(f'{d}/z{wt}.ttf'), zh, []), f'fonts/sans-{wt}.woff2')
        open(f'{d}/j{jw}.ttf', 'wb').write(google(f'Jost:wght@{jw}', latin)); la = TTFont(f'{d}/j{jw}.ttf'); name(la, f'Game Jost {jw}'); la.save(f'{d}/j{jw}.ttf'); save(cut(TTFont(f'{d}/j{jw}.ttf'), latin, ['kern', 'tnum']), f'fonts/jost-{jw}.woff2')
    a = save(cut(TTFont(d + '/z200.ttf'), TITLE, []), None); b = save(cut(TTFont(d + '/j300.ttf'), 'TENNIS DUEL0123456789% ', ['tnum']), None)
    p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf8').read(); uri = lambda b: 'data:font/woff2;base64,' + base64.b64encode(b).decode()
    s, n = re.subn(r"/\*T1\*/.*?/\*T2\*/", lambda m: f"/*T1*/@font-face{{font-family:SansT;font-weight:200;src:url({uri(a)}) format('woff2');unicode-range:U+3000-9FFF}}@font-face{{font-family:SansT;font-weight:200;src:url({uri(b)}) format('woff2');unicode-range:U+20-7E}}/*T2*/", s, flags=re.S); print('title letters put into index.html:', n)
    if n: open(p, 'w', encoding='utf8').write(s)
main()
