# Fable experiment: find WHERE the 30 s preview sits in the song and in which key, by sliding the song's chord timeline
# over the preview's chroma. Then compare the audio's real beat phase with the timeline's grid at that place.
import numpy as np, sys, json, re
sys.path.insert(0, '.')
from importlib import import_module
A = import_module('fable-audio'); K = import_module('fable-key'); B = import_module('fable-audio3')
def chroma_frames(x, sr, n=8192, hop=2048):
    S = A.stft(x, n, hop); fr = np.fft.rfftfreq(n, 1 / sr); lo, hi = int(75 * n / sr), int(1000 * n / sr)
    M = S[:, lo:hi]; pk = (M > S[:, lo - 1:hi - 1]) & (M > S[:, lo + 1:hi + 1]); W = np.sqrt(M) * pk; f = fr[lo:hi]; semi = 12 * np.log2(f / 440)
    tot = W.sum(0); tune = max(np.arange(-50, 50, 2), key=lambda c: tot[np.abs(((semi - c / 100 + 0.5) % 1) - 0.5) < 0.15].sum())
    pc = (np.round(semi - tune / 100).astype(int) + 9) % 12; C = np.zeros((len(W), 12))
    for p in range(12): C[:, p] = W[:, pc == p].sum(1)
    C = C - C.mean(1, keepdims=True); C /= (np.linalg.norm(C, axis=1, keepdims=True) + 1e-9)
    return C, (np.arange(len(W)) * hop + n / 2) / sr, int(tune)
def locate(path, v, bpm=None, step=0.05):
    x, sr = A.load(path); C, ft, tune = chroma_frames(x, sr); bpm = bpm or v['bpm']; spb = 60 / bpm
    names = sorted(set(c for c, _ in v['tl'])); T = np.array([K.template({c: 1}) for c in names]); T = T - T.mean(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True)
    ends = np.cumsum([b for _, b in v['tl']]) * spb; idx = np.array([names.index(c) for c, _ in v['tl']]); total = ends[-1]
    best = None; per_k = []
    for k in range(12):
        Sm = C @ np.roll(T, k, axis=1).T  # frames x chords
        ps = np.arange(0, total - 30, step); sc = np.empty(len(ps))
        for i, p in enumerate(ps):
            j = np.searchsorted(ends, p + ft, side='right'); j = np.minimum(j, len(idx) - 1); sc[i] = Sm[np.arange(len(ft)), idx[j]].mean()
        i = int(np.argmax(sc)); per_k.append((float(sc[i]), k, float(ps[i])))
    per_k.sort(reverse=True); (s1, k1, p1), (s2, k2, _) = per_k[0], per_k[1]
    return {'shift': k1, 'score': round(s1, 3), 'next_shift': k2, 'margin': round(s1 - s2, 3), 'pos_in_timeline_s': round(p1, 2), 'tune': tune}
if __name__ == '__main__':
    D = json.load(open('four-tl.json')); F = {'Wonderwall': 'wonderwall', 'Riptide': 'riptide', 'Let It Be': 'letitbe', 'Stand by Me': 'standbyme'}
    AUD = {'Wonderwall': 87.25, 'Riptide': 101.15, 'Let It Be': 72.46, 'Stand by Me': 118.72}
    for t, d in D.items():
        for kind in ('hand', 'auto'):
            v = d[kind]
            for lab, bpm in (('own tempo', None), ('audio tempo', AUD[t])):
                r = locate('dl/%s.wav' % F[t], v, bpm); print(t.ljust(12), kind, lab.ljust(11), 'capo', v['capo'], '->', r, '| song time', round(r['pos_in_timeline_s'] + v['offset'], 1))
