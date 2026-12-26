# python3 tools/film/sound.py <super wav> <from s> <to s> <replay from s> <replay to s> <out wav> : the sound of the film
import sys, subprocess, numpy as np
SR = 44100; A = '/home/user/tennis/audio/'
def rd(f, ss=0, t=None): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ss), '-i', f] + (['-t', str(t)] if t else []) + ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).copy()
w, a, b, c, d, out = sys.argv[1], *map(float, sys.argv[2:6]), sys.argv[6]; T1 = 7.6; T2 = T1 + b - a; T3 = T2 + d - c; T4 = T3 + 3.2; n = int(T4 * SR); X = np.zeros((n, 2), np.float32); t = np.arange(n) / SR
def put(s, at, g=1., fi=0., fo=0.):
    s = s.copy(); m = len(s); k = np.arange(m) / SR; e = np.ones(m)
    if fi: e *= np.clip(k / fi, 0, 1)
    if fo: e *= np.clip((m / SR - k) / fo, 0, 1)
    i = int(at * SR); m = min(m, n - i); X[i:i + m] += s[:m] * e[:m, None] * g
rng = np.random.default_rng(3)
def thunk(g=1., f=62.):
    k = np.arange(int(1.4 * SR)) / SR; lo = np.sin(2 * np.pi * (f * k + 26 * (1 - np.exp(-k * 28)) / 28)) * np.exp(-k * 7); z = rng.normal(size=(len(k), 2)); ck = np.cumsum(z, 0); ck -= np.convolve(ck[:, 0], np.ones(200) / 200, 'same')[:, None]; ck = ck / np.abs(ck).max() * np.exp(-k * 60)[:, None]
    hum = (np.sin(2 * np.pi * 100 * k) + .4 * np.sin(2 * np.pi * 300 * k)) * np.exp(-k * 3.2) * np.clip(k * 30, 0, 1) * .10; r = z * np.exp(-k * 5.5)[:, None]; r = np.stack([np.convolve(r[:, i], np.ones(26) / 26, 'same') for i in (0, 1)], 1); return (lo[:, None] * .85 + ck * .6 + hum[:, None] + r * .30) * g
put(rd(A + 'murmur.mp3', 1, 8.2), 0, .55, .5, .6)
for i, s in enumerate((.75, 1.2, 1.65, 2.1)): put(thunk(.55 + .10 * i, 66 - 5 * i), s)
put(rd(A + 'cheer.mp3', 0, 5), 2.15, .38, .35, 2.5)
mu = rd(A + 'm_funk.mp3', 0, T4 - 2.1); g = np.ones(len(mu)); k = np.arange(len(mu)) / SR + 2.1; g *= np.where((k > T1) & (k < T3), .34, 1); g = np.convolve(g, np.ones(6000) / 6000, 'same'); put(mu * g[:, None], 2.1, .50, .02, 1.3)
put(rd(w, a, b - a), T1, 1.05, .05, .08); put(rd(w, c, d - c), T2, 1.05, .05, .10)
put(thunk(.9, 48), T3); put(rd(A + 'roar.mp3', .4, 4.5), T3 - .1, .50, .1, 1.8)
X = np.tanh(X * 1.05); X[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]; print('peak', np.abs(X).max().round(2), 'length', round(T4, 2), T1, round(T2, 2), round(T3, 2))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', out], input=X.astype(np.float32).tobytes())
