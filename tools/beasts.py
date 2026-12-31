# The voices of the guardians that come down on the court: real recordings (CC0), cut into one short file per animal.
#   python3 tools/beasts.py <folder with the downloads> audio/
# audio/b-lion.mp3: 0.00 a long roar, 2.60 a short one for a blow, 3.90 a second long roar. Where each begins: BEAST in index.html.
# lion: freesound.org 69570 "Lion loud" by Bidone (CC0): a lion bellows; every call is slowed down a little, so that it sounds as big as ours is.
# audio/b-bull.mp3: 0.00 a bull bellows, 2.80 a deep snort, 4.10 a short one (the ram and the sea-goat, too).
# bull: freesound.org 827111 "Bovines - Cattle; Loud Bellow from Hereford Bull" by TheKingOfGeeks360 (CC0), snorts: 437111 "G38-16-Four Horse Snorts" by craigsmith (CC0).
import subprocess, sys, numpy as np
src, out = sys.argv[1:3]; SR = 44100
def load(f, a, b, rate):      # seconds a..b, played at this speed (deeper and longer below 1)
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', f, '-af', f'asetrate=44100*{rate},aresample={SR}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy(); return x
def shape(x, a, r, peak): n = len(x); t = np.arange(n) / SR; e = np.clip(t / a, 0, 1) * np.clip((n / SR - t) / r, 0, 1) ** 1.4; x = x * e; return x / (np.abs(x).max() + 1e-9) * peak
def lay(parts, T): y = np.zeros(int(T * SR), 'f4'); [y.__setitem__(slice(int(t * SR), int(t * SR) + len(x)), y[int(t * SR):int(t * SR) + len(x)] + x[:len(y) - int(t * SR)]) for t, x in parts]; return y
CUT = dict(lion=lambda d: lay([(0, shape(load(d + '69570.mp3', 16.02, 17.50, .70), .05, .7, .92)), (2.6, shape(load(d + '69570.mp3', 14.02, 15.35, 1.0)[:int(1.05 * SR)], .012, .5, .92)), (3.9, shape(load(d + '69570.mp3', 19.90, 21.35, .74), .05, .7, .92))], 6.1),
           bull=lambda d: lay([(0, shape(load(d + '827111.mp3', .72, 2.75, .80), .04, .6, .92)), (2.8, shape(load(d + '437111.mp3', 6.30, 7.00, .66), .03, .35, .85)), (4.1, shape(load(d + '437111.mp3', 9.18, 9.74, .88), .02, .25, .85))], 4.9))
for k, f in CUT.items():
    if len(sys.argv) > 3 and k not in sys.argv[3:]: continue
    y = np.tanh(f(src.rstrip('/') + '/') * 1.35) / np.tanh(1.35) * .92; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', f'{out.rstrip("/")}/b-{k}.mp3'], input=y.astype('f4').tobytes(), check=True)
