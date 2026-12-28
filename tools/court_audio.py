# audio/court.bin (human edition): what is heard on the court itself - ball on strings, bounce, net, shoes, swings, the players' voices. All cut
# out of real recordings (freesound.org, all CC0; the list is in README), played by js/court.js.
#   python3 -I tools/court_audio.py <folder with the Freesound previews, <id>.mp3> audio/court.bin
# One file: a list first (name: [[from, length] .. in samples]), then the samples themselves (16 bit, 32 kHz, one channel). Not compressed: a
# compressed one begins a little late and with a smear before the blow, by a different amount in every browser - and a hit is all beginning.
import sys, json, struct, subprocess, numpy as np
from scipy import signal
SRC, OUT = sys.argv[1:3]; SR = 44100; R2 = 32000; rng = np.random.default_rng(3); mem = {}
def load(i):
    if i not in mem: mem[i] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SRC}/{i}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    return mem[i]
def hp(x, f, n=2): return signal.sosfilt(signal.butter(n, f, 'hp', fs=SR, output='sos'), x)
def lp(x, f, n=2): return signal.sosfilt(signal.butter(n, f, 'lp', fs=SR, output='sos'), x)
def rate(x, r): return signal.resample_poly(x, 1000, int(round(1000 * r)))
def ear(x): y = hp(x, 200); return y + 0.6 * hp(y, 1700, 1)      # (roughly what a phone's speaker gives and the ear hears of it)
def tail(x, T, r, a=0.0): n = int(T * SR); x = np.pad(x[:n], (0, max(0, n - len(x)))).copy(); m = int(r * SR); x[-m:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(m) / m); k = int(a * SR); x[:k] *= np.linspace(0, 1, k) if k else 1; return x
def level(x, db, W=0.04, top=0.97):      # the loudest W seconds at so many dB, tips rounded off
    y = ear(x); n = int(W * SR); c = np.cumsum(np.concatenate([[0], y * y])); e = (c[n:] - c[:-n]).max() / n if len(y) > n else np.mean(y * y); x = x * 10 ** (db / 20) / np.sqrt(e + 1e-12); k = 0.7 * top; a = np.abs(x)
    return np.where(a < k, x, np.sign(x) * (k + (top - k) * np.tanh((a - k) / (top - k))))
def blow(i, t, T=0.15, r=0.09, cut=70, pre=0.0012, look=0.03):      # a blow near second t: from just before its first edge
    x = hp(load(i), cut); a = max(0, int((t - look) * SR)); s = np.abs(x[a:a + int((look + 0.05) * SR)]); k = int(s.argmax()); w = np.where(s[:k + 1] > s[k] * 0.14)[0][0]; b = max(0, a + w - int(pre * SR)); return tail(x[b:b + int(T * SR)], T, r, pre)
def piece(i, t, T, a=0.01, r=0.06, cut=90): x = hp(load(i), cut); b = int(t * SR); return tail(x[b:b + int(T * SR)], T, r, a)
def soon(x, r=0.3, a=0.004): y = np.abs(hp(x, 300)); e = np.convolve(y, np.ones(220) / 220, 'same'); k = max(0, int(np.argmax(e > e.max() * r)) - int(a * SR)); m = int(a * SR); x = np.concatenate([x[k:], np.zeros(k)]); x[:m] *= np.linspace(0, 1, m); return x[:len(x) - k] if k else x      # (nothing in front of it)
P = {}
# ball on strings: forehands, serves, slices of one player, one microphone, outdoors, close (662256 .. 662270)
FH = [(662256, .100), (662256, .770), (662256, 1.629), (662263, .128), (662263, .679), (662263, 1.339), (662263, 1.983), (662263, 2.785)]
SV = [(662264, 5.990), (662264, 8.477), (662264, 11.660), (662266, .106), (662266, 1.069), (662266, 5.744), (662266, 7.674), (662266, 10.921)]
SL = [(662270, 1.968), (662270, 2.711), (662270, 4.521), (662269, .238), (662269, 1.590), (662269, 2.697), (662269, 4.036), (662268, 1.395), (662268, 3.966)]
P['fh'] = [level(blow(*q), -13) for q in FH]; P['sv'] = [level(blow(*q, T=0.17, r=0.1), -12) for q in SV]; P['sl'] = [level(blow(*q, T=0.12, r=0.07), -14) for q in SL]
# the weight of a hard one: the same blows at half the speed, without the top, pressed; and under them what only headphones give
def heavy(q):
    x = rate(blow(*q, T=0.13, r=0.06), 0.52); x = lp(x, 900); x = np.tanh(3.2 * x / np.abs(x).max()); x = tail(hp(lp(x, 1500), 110), 0.24, 0.19); n = len(x); t = np.arange(n) / SR; f = 62 + 80 * np.exp(-t / 0.03); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.055) * np.clip(t / 0.004, 0, 1); return level(x, -14) + 0.42 * s * np.clip((n / SR - t) / 0.05, 0, 1)
P['hv'] = [heavy(q) for q in SV[3:7]]
# a clean one: the snap of it, from the top of a serve
P['sn'] = [level(tail(np.tanh(2 * hp(blow(*q), 2200, 3) / np.abs(hp(blow(*q), 2200, 3)).max()), 0.06, 0.045), -13, 0.02) for q in SV[4:8]]
# the frame: a racket against a post, short
P['fr'] = [level(tail(rate(blow(585747, 1.349, T=0.2, r=0.1), r), 0.13, 0.1), -13) for r in (0.94, 1.02, 1.1)]
# the bounce: a hard court; grass; clay (the grass one, duller, and the grit that jumps)
P['bh'] = [level(blow(788264, t, T=0.09, r=0.06), -14) for t in (.131, 1.212)] + [level(lp(blow(533410, t, T=0.1, r=0.075), 6000), -14) for t in (.729, 2.564, 4.574, 6.517)]
GR = [13.534, 15.134, 16.747, 23.736, 31.274, 33.895, 36.072]; P['bg'] = [level(blow(662258, t, T=0.1, r=0.07), -14.5) for t in GR]
def clay(k): b = level(lp(blow(662258, GR[k], T=0.14, r=0.1), 1500), -15); g = hp(piece(319225, (3.88, 5.2, 8.73)[k % 3], 0.14, 0.002, 0.12), 700); return level(b + level(g, -23), -14.5)
P['bc'] = [clay(k) for k in range(6)]
# steps: sneakers running on concrete, on dirt, on grass
def feet(i, a, b, n, T, lo=90, hi=None, db=-20, gap=0.17):      # the n clearest steps between a and b
    x = hp(load(i), lo); e = np.sqrt(np.convolve(x ** 2, np.ones(660) / 660, 'same')); q = []; h = int(gap * SR)
    for p in signal.find_peaks(e[:int(b * SR)], distance=h)[0]:
        if p > a * SR: s = e[max(0, p - int(.09 * SR)):max(1, p - int(.04 * SR))].mean(); q.append((e[p] / (s + 1e-6), p / SR))
    q = sorted(q, reverse=True)[:n]; return [level(lp(blow(i, t, T=T, r=T * 0.75, cut=lo, look=0.02), hi or 12000), db, 0.03) for _, t in q]
P['ph'] = feet(470126, 5.9, 23.5, 9, 0.085); P['pc'] = feet(319224, 0.3, 10.3, 9, 0.15); P['pg'] = [level(lp(blow(i, .15, T=0.2, r=0.14, look=0.14), 5000), -20, 0.03) for i in (151228, 151229, 151230, 151235)]
# rubber on a hard court; a foot that slides on clay, scrapes on a hard court
P['sq'] = [level(soon(piece(i, t, T, 0.004, T * 0.5, 700)), -21, 0.03) for i, t, T in ((68247, 14.24, .15), (68247, 16.29, .16), (68247, 19.93, .12), (68247, 20.75, .14), (68247, 23.28, .16), (88502, 3.37, .14), (88502, 6.96, .15))]
P['dc'] = [level(piece(i, t, T, 0.03, T * 0.5, 160), -21, 0.06) for i, t, T in ((319210, 4.62, .40), (319204, 7.32, .34), (319205, .20, .38), (319205, 8.92, .38), (319204, 9.30, .34))]
P['dh'] = [level(lp(piece(712789, t, T, 0.02, T * 0.6, 200), 7000), -21, 0.06) for t, T in ((8.68, .3), (12.05, .26), (13.70, .28), (15.52, .28))]
# the net: the ball runs into it; it clips the tape
P['nt'] = [level(blow(788265, t, T=0.3, r=0.2, cut=90), -16) for t in (.659, 2.008, 3.529)]; P['tp'] = [level(tail(hp(rate(blow(788265, .659, T=0.12, r=0.08), r), 500), 0.08, 0.05), -17, 0.03) for r in (1.12, 1.24, 1.36)]
# a racket through the air, starting 0.12 s before it is fastest; a body that goes down
P['wh'] = [level(piece(662267, t - .10, .24, 0.07, 0.1, 260), -23, 0.05) for t in (1.97, 5.43, 9.13, 10.97, 14.51)]
P['fl'] = [level(soon(lp(piece(i, t, .5, .004, .3, 60), 5000), .4), -16, 0.06)[:int(.36 * SR)] for i, t in ((395331, .02), (504617, .05), (346695, .02))]
# voices: short ones for a hard blow (1), long ones for all there is (2); breath without a voice
def voice(i, t, T, r=1.0, cut=110, a=0.008): return level(rate(lp(piece(i, t, T, a, min(.14, T * .4), cut), 9000), r), -17, 0.08)
P['m1'] = [voice(803168, 3.02, .26, .92), voice(803168, .14, .32, .94), voice(803168, 8.72, .28, .9), voice(803168, 7.35, .28, .92), voice(464485, .20, .40, .92)]
P['m2'] = [voice(803168, 5.58, .56, .92), voice(803168, 10.10, .44, .92), voice(803168, 11.63, .46, .9)]
P['f1'] = [voice(218908, 4.87, .33), voice(218908, 12.29, .26), voice(218908, 8.56, .24), voice(218908, 3.21, .20), voice(218908, 1.28, .19)]
P['f2'] = [voice(482814, 15.80, .52, 1, 170), voice(482814, 16.82, .40, 1, 170), voice(482814, 21.92, .44, 1, 170)]
P['br'] = [level(tail(lp(piece(218908, t, T, 0.03, T * .6, 250), 7000), T, T * .6, .03), -26, 0.06) for t, T in ((5.98, .24), (13.0, .22), (14.70, .22))]
H = {}; pcm = []; at = 0
for k, L in P.items():
    H[k] = []
    for x in L:
        y = signal.resample_poly(x, 320, 441); y = np.clip(y, -1, 1); y = (y * 32767 + rng.random(len(y)) - 0.5).round().astype('<i2'); H[k].append([at, len(y)]); pcm.append(y); at += len(y)
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); open(OUT, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(y.tobytes() for y in pcm)); print({k: len(v) for k, v in H.items()}, round(at / R2, 1), 's', (at * 2 + len(h)) // 1024, 'KB')
