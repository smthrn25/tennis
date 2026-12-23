#!/usr/bin/env python3
"""The display type of the game (human edition): python3 tools/fonts.py
Everything stands upright. Chinese: Noto Sans TC Black. Latin and figures: Archivo Black, a little wide. What is painted on the court, and the name of
the game: Dela Gothic One. All three come from Google Fonts (SIL OFL 1.1) and hold only the characters that occur in the game, so run this again when
new words are written (words for the court: PAINT below, or WORDS in js/paint.js).
Writes fonts/duel-tc.woff2 (Chinese), fonts/duel.woff2 (Latin), fonts/paint.woff2 (the paint), and the letters of the title into index.html (they have
to be there at once)."""
import base64, glob, io, os, re, subprocess, tempfile, urllib.parse
from fontTools import merge, subset
from fontTools.ttLib import TTFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); TITLE = '網球對決'; EN = 'TENNIS DUEL'
PAINT = TITLE + '得分失出界掛網雙發誤致勝球罰一破保拿下這局盤利贏比賽超級重擊決末點壓線開打對冠軍精彩好完美改判過關敗直落逆轉穿越高吊小殺截反正拍搶七十暫停始再來第手跳胯撲救'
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
    zh, d = chinese(), tempfile.mkdtemp(); f = TTFont(han('Noto+Sans+TC:wght@900', zh, d, 'zh')); name(f, 'Duel Han'); f.save(d + '/zh.ttf')
    latin = ''.join(map(chr, range(0x20, 0x7f))) + '·×–—…‘’“”°±→←↑↓▲▼▶◀●○★☆'; open(d + '/la.ttf', 'wb').write(google('Archivo:wdth,wght@118,900', latin)); la = TTFont(d + '/la.ttf'); name(la, 'Duel'); la.save(d + '/la.ttf')
    w = open(ROOT + '/js/paint.js', encoding='utf8').read() if os.path.exists(ROOT + '/js/paint.js') else ''; w = re.search(r'WORDS = \{.*?\}', w, re.S); pt = ''.join(sorted(set(PAINT) | {c for c in (w[0] if w else '') if '\u4e00' <= c <= '\u9fff'}))
    f = TTFont(han('Dela+Gothic+One', pt, d, 'pt')); name(f, 'Duel Paint'); f.save(d + '/pt.ttf')
    save(cut(TTFont(d + '/zh.ttf'), zh, []), 'fonts/duel-tc.woff2'); save(cut(TTFont(d + '/la.ttf'), latin, ['kern', 'tnum']), 'fonts/duel.woff2'); save(cut(TTFont(d + '/pt.ttf'), pt, []), 'fonts/paint.woff2')
    a = save(cut(TTFont(d + '/pt.ttf'), TITLE, []), None); b = save(cut(TTFont(d + '/la.ttf'), EN + '0123456789% ', ['tnum']), None)
    p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf8').read(); uri = lambda b: 'data:font/woff2;base64,' + base64.b64encode(b).decode()
    s, n = re.subn(r"/\*T1\*/.*?/\*T2\*/", lambda m: f"/*T1*/@font-face{{font-family:DuelT;font-weight:900;src:url({uri(a)}) format('woff2');unicode-range:U+3000-9FFF}}@font-face{{font-family:DuelT;font-weight:900;src:url({uri(b)}) format('woff2');unicode-range:U+20-7E}}/*T2*/", s, flags=re.S); print('title letters put into index.html:', n)
    if n: open(p, 'w', encoding='utf8').write(s)
main()
