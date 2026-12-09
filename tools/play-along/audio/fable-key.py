# Fable experiment: does the chord page's key (+capo) match the record? 30 s preview -> chroma -> best shift (0..11 frets)
# of the song's own chords. Usage: python3 fable-key.py name.wav '{"Am":2,"G":2,"C":4}'  (chord -> beats)
import numpy as np, sys, json, re
sys.path.insert(0, '.')
from importlib import import_module
A = import_module('fable-audio')
N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']; FL = {'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#', 'Cb': 'B', 'Fb': 'E', 'E#': 'F', 'B#': 'C'}
def template(ch):
    v = np.zeros(12)
    for c, w in ch.items():
        m = re.match(r'^([A-G][#b]?)(m(?!aj))?', c)
        if not m: continue
        r = N.index(FL.get(m.group(1), m.group(1))); third = 3 if m.group(2) else 4
        if re.search(r'sus4|(?<![a-z0-9])4', c[len(m.group(0)):]): third = 5
        v[r] += w; v[(r + third) % 12] += 0.7 * w; v[(r + 7) % 12] += 0.8 * w
    return v
def keycheck(path, chords, tmpl=None):
    x, sr = A.load(path); n = 16384; S = A.stft(x, n, 4096); fr = np.fft.rfftfreq(n, 1 / sr)
    lo, hi = int(75 * n / sr), int(1000 * n / sr)
    # peaks only (a note = a local top of the spectrum), per frame, soft-compressed
    M = S[:, lo:hi]; pk = (M > S[:, lo - 1:hi - 1]) & (M > S[:, lo + 1:hi + 1]); W = (np.sqrt(M) * pk).sum(0); f = fr[lo:hi]
    semi = 12 * np.log2(f / 440)
    tune = max(np.arange(-50, 50, 2), key=lambda c: W[np.abs(((semi - c / 100 + 0.5) % 1) - 0.5) < 0.15].sum())
    pc = (np.round(semi - tune / 100).astype(int) + 9) % 12
    ch = np.zeros(12); np.add.at(ch, pc, W)
    t = tmpl if tmpl is not None else template(chords); sc = [float(np.corrcoef(ch, np.roll(t, k))[0, 1]) for k in range(12)]
    order = np.argsort(sc)[::-1]
    return {'shift': int(order[0]), 'score': round(sc[order[0]], 2), 'second': int(order[1]), 'margin': round(sc[order[0]] - sc[order[1]], 2), 'tune_cents': int(tune)}
if __name__ == '__main__':
    print(json.dumps(keycheck(sys.argv[1], json.loads(sys.argv[2]))))
