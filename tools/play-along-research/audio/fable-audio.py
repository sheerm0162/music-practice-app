# Fable experiment: tempo / beat phase / key / 16th-profile from a 30 s preview, numpy only.
import numpy as np, wave, sys, json, time
def load(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768; return x, w.getframerate()
def stft(x, n=2048, hop=256):
    win = np.hanning(n); k = 1 + (len(x) - n) // hop
    idx = np.arange(n)[None, :] + hop * np.arange(k)[:, None]
    return np.abs(np.fft.rfft(x[idx] * win, axis=1))
def analyse(path, hand=None):
    x, sr = load(path); hop = 256; S = stft(x, 2048, hop); fps = sr / hop
    L = np.log1p(100 * S); flux = np.maximum(0, np.diff(L, axis=0)).sum(1); flux = flux - np.convolve(flux, np.ones(43) / 43, 'same'); flux = np.maximum(flux, 0)
    t = (np.arange(len(flux)) + 1) * hop / sr + 1024 / sr
    # tempo: strength of the beat frequency and its 2nd/4th harmonics in the onset envelope
    bpms = np.arange(50, 180, 0.02); sc = np.zeros(len(bpms)); ph = np.zeros(len(bpms))
    for i, b in enumerate(bpms):
        f = b / 60; z = [np.sum(flux * np.exp(-2j * np.pi * h * f * t)) for h in (1, 2, 4)]
        sc[i] = abs(z[0]) + 0.5 * abs(z[1]) + 0.25 * abs(z[2]); ph[i] = (-np.angle(z[0]) / (2 * np.pi)) % 1
    best = bpms[np.argmax(sc)]
    out = {'bpm_free': round(float(best), 2)}
    if hand:
        m = (bpms > hand * 0.96) & (bpms < hand * 1.04); j = np.argmax(np.where(m, sc, 0)); out['bpm_near'] = round(float(bpms[j]), 2); out['phase'] = round(float(ph[j]), 3); bb = bpms[j]
    else: bb = best; out['phase'] = round(float(ph[np.argmax(sc)]), 3)
    # 16-step profile of one bar (bar phase unknown: start at the beat), and swing: where the off-8th sits
    spb = 60 / bb; pos = ((t / spb - out['phase']) % 1); prof = np.array([flux[(np.round(pos * 24) % 24) == k].mean() for k in range(24)]); prof /= prof.max()
    out['beat24'] = [round(float(v), 2) for v in prof]
    # chroma
    freqs = np.fft.rfftfreq(2048, 1 / sr); ok = (freqs > 80) & (freqs < 2000); pc = (np.round(12 * np.log2(freqs[ok] / 440)) + 9).astype(int) % 12
    ch = np.zeros(12); P = (S[:, ok] ** 2).sum(0); np.add.at(ch, pc, P); out['chroma'] = [round(float(v), 3) for v in ch / ch.max()]
    return out
if __name__ == '__main__':
    hand = {'wonderwall': 88.72, 'riptide': 102.18, 'letitbe': 72.44, 'standbyme': 120.04}
    res = {}
    for n, h in hand.items():
        t0 = time.time(); r = analyse('dl/%s.wav' % n, h); r['sec'] = round(time.time() - t0, 2); res[n] = r; print(n, 'hand', h, r)
    json.dump(res, open('fable-audio-out.json', 'w'))
