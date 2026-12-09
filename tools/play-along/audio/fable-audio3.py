import numpy as np, sys, wave
sys.path.insert(0, '.')
from importlib import import_module
A = import_module('fable-audio')
def flux_of(x, sr, hop=128):
    S = A.stft(x, 1024, hop); L = np.log1p(100 * S); fl = np.maximum(0, np.diff(L, axis=0)).sum(1); return np.maximum(fl - np.convolve(fl, np.ones(87) / 87, 'same'), 0), sr / hop
def acf_bpm(fl, fps, h):
    fl = fl - fl.mean(); best = []
    for nb in (8, 16, 24):  # lag of nb beats
        lags = np.arange(int(nb * 60 / (h * 1.04) * fps), int(nb * 60 / (h * 0.96) * fps))
        ac = [np.dot(fl[:-l], fl[l:]) / (len(fl) - l) for l in lags]; i = int(np.argmax(ac))
        # parabolic interpolation
        if 0 < i < len(ac) - 1: d = 0.5 * (ac[i - 1] - ac[i + 1]) / (ac[i - 1] - 2 * ac[i] + ac[i + 1])
        else: d = 0
        best.append(nb * 60 / ((lags[i] + d) / fps))
    return best
# synthetic check
if __name__ == "__main__":
    sr = 22050; x = np.zeros(sr * 30, dtype=np.float32); 
    for k in range(200):
        i = int(k * 60 / 102.18 / 2 * sr)
        if i + 200 < len(x): x[i:i + 200] += np.random.randn(200) * np.exp(-np.arange(200) / 40)
    fl, fps = flux_of(x, sr); print('synthetic 102.18 ->', ['%.2f' % b for b in acf_bpm(fl, fps, 102.18)])
    for n, h in {'wonderwall': 88.72, 'riptide': 102.18, 'letitbe': 72.44, 'standbyme': 120.04}.items():
        x, sr = A.load('dl/%s.wav' % n); fl, fps = flux_of(x, sr); print(n, 'hand', h, 'acf 8/16/24 beats:', ['%.2f' % b for b in acf_bpm(fl, fps, h)])
