# audio/ump_en.bin, audio/ump_zh.bin (the chair umpire): python3 -I tools/umpire.py <models> <out folder> [en|zh] [speak <part> <of> | pack]
# <models>: en/kokoro-v1.0.onnx, en/voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx, "model-files-v1.0") and zh/ (sherpa-onnx, "kokoro-multi-lang-v1_1").
# The voice is made by Kokoro (open weights, Apache 2.0); needs kokoro-onnx, sherpa-onnx, numpy, scipy, ffmpeg. Every line is spoken once, cut
# out and made to sound like the loudspeakers of a stadium. The lines lie one behind the other in audio/ump_<lang>.bin (a list of names and places first), js/umpire.js unpacks one when it is needed.
import sys, os, json, subprocess, numpy as np
from scipy import signal
from scipy.io import wavfile
MOD, OUT = sys.argv[1:3]; LANG = sys.argv[3:4] or ['en', 'zh']; ONLY = sys.argv[4:]; SR = 24000
P = ['love', 'fifteen', 'thirty', 'forty']; Z = ['零', '十五', '三十', '四十']; ID = ['0', '15', '30', '40']
NUM = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split()
ZN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十']
WHO = dict(pip=('Harlow', '皮普'), bo=('Tanner', '阿寶'), mei=('Arlen', '小梅'), rico=('Vane', '里可'), ines=('Corval', '伊內絲'), otto=('Kranz', '奧托'), suki=('Lorne', '蘇琪'), dario=('Fenn', '達里歐'),
           greta=('Holm', '葛蕾塔'), kaz=('Mirren', '卡茲'), nadia=('Rosk', '娜迪亞'), silas=('Grey', '賽拉斯'), juno=('Adeba', '朱諾'), leon=('Straud', '里昂'), vera=('Quill', '薇拉'), zed=('Arkwright', '澤德'))
def lines(l):      # name: (what is said, how fast, who: u the umpire, j the line judge)
    e = l == 'en'; L = {}
    for a in range(4):
        for b in range(4):
            if a != b: L[f'p{ID[a]}_{ID[b]}'] = (f'{P[a].capitalize()} {P[b]}.' if e else f'{Z[a]}比{Z[b]}。', 1, 'u')
    for a in (1, 2): L[f'all{ID[a]}'] = (f'{P[a].capitalize()}, all.' if e else f'{Z[a]}平。', 1, 'u')
    T = dict(deuce=('Deuce.', '平分。'), advsrv=('Advantage, server.', '發球方，占先。'), advrcv=('Advantage, receiver.', '接球方，占先。'), game=('Game.', '這局結束。'), set=('Game, and set.', '這盤結束。'), match=('Game, set, and match.', '比賽結束。'),
             gamesrv=('Game.', '發球方，贏得這局。'), gamercv=('Game.', '接球方，贏得這局。'), double=('Double fault.', '雙發失誤。'), let1=('Let. First service.', '擦網，第一發重發。'), let2=('Let. Second service.', '擦網，第二發重發。'),
             chal=('The player is challenging the call.', '選手提出挑戰。'), was=('The ball was out.', '維持原判，出界。'), goods=('Correction. The ball was good. Replay the point.', '改判界內，重發。'), goodp=('Correction. The ball was good. Replay the point.', '改判界內，這分重打。'),
             cv1=('Code violation, racket abuse. Warning.', '違反行為準則，摔拍，警告。'), cv2=('Code violation, racket abuse. Point penalty.', '違反行為準則，摔拍，罰一分。'), cv3=('Code violation, racket abuse. Game penalty.', '違反行為準則，摔拍，罰一局。'), cv4=('Code violation, racket abuse. Default.', '違反行為準則，摔拍，取消比賽資格。'))
    for k, v in T.items():
        if e and k in ('gamesrv', 'gamercv'): continue
        L[k] = (v[0 if e else 1], 1, 'u')
    L['out'] = ('Out!' if e else '出界！', 1, 'j'); L['fault'] = ('Fault!' if e else '發球失誤！', 1, 'j')
    for k, v in WHO.items():      # with the name of an opponent
        L['adv_' + k] = (f'Advantage, {v[0]}.' if e else f'{v[1]}，占先。', 1, 'u'); L['game_' + k] = (f'Game, {v[0]}.' if e else f'{v[1]}，贏得這局。', 1, 'u')
        L['set_' + k] = (f'Game, and set, {v[0]}.' if e else f'{v[1]}，拿下這盤。', 1, 'u'); L['match_' + k] = (f'Game, set, and match, {v[0]}.' if e else f'比賽結束，{v[1]}獲勝。', 1, 'u')
    for a in range(16):      # the tie-break
        for b in range(16):
            if a != b and (max(a, b) <= 6 or abs(a - b) == 1): L[f't{a}_{b}'] = (f'{NUM[a].capitalize()}, {NUM[b]}.' if e else f'{ZN[a]}比{ZN[b]}。', 1, 'u')
        if a: L[f't{a}_{a}'] = (f'{NUM[a].capitalize()}, all.' if e else f'{ZN[a]}平。', 1, 'u')
    return L

def speak(l, todo, out):      # the voices as they come: one wav per line
    if l == 'en':
        from kokoro_onnx import Kokoro
        k = Kokoro(MOD + '/en/kokoro-v1.0.onnx', MOD + '/en/voices-v1.0.bin'); V = dict(u=('bf_isabella', 1.04), j=('bm_fable', 0.95))
        f = lambda t, sp, w: k.create(t, voice=V[w][0], speed=V[w][1] * sp, lang='en-gb')[0]
    else:
        import sherpa_onnx as so
        D = MOD + '/zh/'; c = so.OfflineTtsKokoroModelConfig(model=D + 'model.onnx', voices=D + 'voices.bin', tokens=D + 'tokens.txt', data_dir=D + 'espeak-ng-data', dict_dir=D + 'dict', lexicon=D + 'lexicon-gb-en.txt,' + D + 'lexicon-zh.txt')
        k = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=c, num_threads=1))); V = dict(u=(38, 1.12), j=(92, 1.0)); f = lambda t, sp, w: np.array(k.generate(t, sid=V[w][0], speed=V[w][1] * sp).samples)
    for n, (t, sp, w) in todo.items():
        if os.path.exists(f'{out}/{l}_{n}.wav'): continue      # (made already: delete it to have it spoken again)
        wavfile.write(f'{out}/{l}_{n}.wav', SR, (np.clip(f(t, sp, w), -1, 1) * 32767).astype(np.int16))
def pa(x, w):      # through the loudspeakers: no deep bass, no air, a little too loud, and twice again from further away
    x = x - x.mean(); g = np.abs(signal.sosfilt(signal.butter(2, 90, 'hp', fs=SR, output='sos'), x)); e = np.convolve(g, np.ones(240) / 240, 'same'); i = np.where(e > 0.012 * e.max())[0]; x = x[max(0, i[0] - 700):i[-1] + 1900]      # (an f or an s at the beginning is very quiet)
    n = int(0.008 * SR); x[:n] *= np.linspace(0, 1, n); m = int(0.045 * SR); x[-m:] *= np.linspace(1, 0, m) ** 1.5
    x = signal.sosfilt(signal.butter(2, 170 if w == 'u' else 120, 'hp', fs=SR, output='sos'), x); x = signal.sosfilt(signal.butter(2, 8000 if w == 'u' else 9500, 'lp', fs=SR, output='sos'), x)
    p = signal.sosfilt(signal.butter(1, [1500, 3600], 'bp', fs=SR, output='sos'), x); x = x + 0.7 * p      # (what words are made of)
    e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same') + 1e-9); t = 0.30 * e.max(); x = x * np.where(e > t, (e / t) ** -0.45, 1)      # (a compressor)
    x = x / np.abs(x).max(); x = np.tanh(1.5 * x) / np.tanh(1.5)
    if w == 'u':
        y = np.concatenate([x, np.zeros(int(0.2 * SR))])
        for d, a, h in ((0.071, 0.24, 3200), (0.128, 0.13, 2300)): k = int(d * SR); y[k:k + len(x)] += a * signal.sosfilt(signal.butter(1, h, 'lp', fs=SR, output='sos'), x)
        x = y
    q = signal.sosfilt(signal.butter(2, 120, 'hp', fs=SR, output='sos'), x); q = q + 0.6 * signal.sosfilt(signal.butter(1, 1700, 'hp', fs=SR, output='sos'), q); h = int(0.3 * SR); c = np.cumsum(np.concatenate([[0], q * q])); r = np.sqrt((c[h:] - c[:-h]).max() / h) if len(q) > h else np.sqrt((q * q).mean())
    x = x * 0.2 / r; k = 0.48; a = np.abs(x); return np.where(a < k, x, np.sign(x) * (k + 0.17 * np.tanh((a - k) / 0.17)))
def pack(l, src, out):
    H = {}; body = b''
    for n, (t, sp, w) in lines(l).items():
        sr, x = wavfile.read(f'{src}/{l}_{n}.wav'); y = pa(x.astype(np.float64) / 32768, w); wavfile.write(f'{src}/pa_{l}_{n}.wav', SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))
        t = f'{src}/pa_{l}_{n}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{src}/pa_{l}_{n}.wav', '-c:a', 'libmp3lame', '-b:a', '40k', '-ac', '1', '-map_metadata', '-1', t], check=True); m = open(t, 'rb').read()      # (an ordinary mp3 with its headers: every phone knows it)
        H[n] = [len(body), len(m)]; body += m
    j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{out}/ump_{l}.bin', 'wb').write(len(j).to_bytes(4, 'little') + j + body); print(l, len(H), 'lines', 4 + len(j) + len(body), 'bytes')
if __name__ == '__main__':      # speak <part> <of>: one part of the lines (several can run side by side); pack: when all are there
    RAW = os.environ.get('RAW', OUT); job = ONLY[:1] or ['all']
    for l in ([LANG] if isinstance(LANG, str) else LANG):
        L = lines(l)
        if job[0] == 'speak': i, n = map(int, ONLY[1:3]); speak(l, {k: v for q, (k, v) in enumerate(L.items()) if q % n == i}, RAW)
        elif job[0] == 'pack': pack(l, RAW, OUT)
        else: speak(l, L, RAW); pack(l, RAW, OUT)
