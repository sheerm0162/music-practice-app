# "Bar microscope": puts a 30 s clip on the song's bar grid and prints, bar by bar, what the record does:
# where the hits fall on the 16 steps (low / mid / high sounds), the chord heard per beat and the bass note per beat.
# usage: barscope.py <audio tools dir> <clip.wav> <songs.json> <song key> [bpm]
import sys, json, numpy as np
sys.path.insert(0, sys.argv[1]); from importlib import import_module
A = import_module('fable-audio'); L = import_module('fable-locate'); K = import_module('fable-key')
S = json.load(open(sys.argv[3]))[sys.argv[4]]; tl = S['tl']; bpm = float(sys.argv[5]) if len(sys.argv) > 5 else S['bpm']
x, sr = A.load(sys.argv[2]); spb = 60 / bpm; six = spb / 4
loc = L.locate(sys.argv[2], {'tl': [[c, b] for c, b, *_ in tl]}, bpm, 0.05)
# band onset envelopes
n, hop = 1024, 128; M = A.stft(x, n, hop); fr = np.fft.rfftfreq(n, 1 / sr); ft = (np.arange(len(M)) * hop + n / 2) / sr
def env(lo, hi):
    Lg = np.log1p(100 * M[:, (fr >= lo) & (fr < hi)]); f = np.maximum(0, np.diff(Lg, axis=0)).sum(1); return np.r_[0, f]
E = {'low': env(30, 160), 'mid': env(160, 2000), 'high': env(4000, 11000)}; tot = E['low'] / E['low'].max() + E['mid'] / E['mid'].max() + E['high'] / E['high'].max()
# fine phase: shift (within ± half a 16th... up to ±0.3 s) that puts most onset energy on the 16th grid, weighting beats
p0 = loc['pos_in_timeline_s']
def grid_score(p):
    ph = ((ft + p) / six) % 1; near = np.minimum(ph, 1 - ph) * six < 0.02; st = np.round((ft + p) / six).astype(int) % 4
    return (tot * near * np.where(st == 0, 1.5, np.where(st == 2, 1.0, 0.6))).sum()
cands = np.arange(-0.3, 0.3, 0.005); p = p0 + cands[int(np.argmax([grid_score(p0 + c) for c in cands]))]
print(f"clip sits at {p:.2f} s of the timeline (coarse {p0}); key shift {loc['shift']} score {loc['score']} margin {loc['margin']}")
# timeline lookup
ends = np.cumsum([b for _, b, *_ in tl]) * spb
def at(t):
    j = int(np.searchsorted(ends, t, side='right')); j = min(j, len(tl) - 1); return tl[j]
# chroma per beat
C, ct, _ = L.chroma_frames(x, sr, n=4096, hop=512)
names = sorted(set(c for c, *_ in tl) | set(sys.argv[6].split(',') if len(sys.argv) > 6 else []))
T = np.array([K.template({c: 1}) for c in names]); T = T - T.mean(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True)
# bass: pitch class of the strongest low peak
nb = 8192; MB = A.stft(x, nb, 1024); fb = np.fft.rfftfreq(nb, 1 / sr); bt = (np.arange(len(MB)) * 1024 + nb / 2) / sr; lowm = (fb > 60) & (fb < 260)
NN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
def bass(t0, t1):
    m = (bt >= t0) & (bt < t1)
    if not m.any(): return '?'
    sp = MB[m][:, lowm].mean(0); f = fb[lowm]; pc = (np.round(12 * np.log2(f / 440)).astype(int) + 9) % 12; e = np.zeros(12); np.add.at(e, pc, sp ** 2); return NN[int(np.argmax(e))]
def dig(e, t):
    m = (ft >= t - 0.035) & (ft < t + 0.035); return e[m].max() if m.any() else 0
bar0 = int(np.ceil(p / (4 * spb))); prof = {}
mx = {k: np.percentile(v, 99.5) for k, v in E.items()}
k = bar0
while (k + 1) * 4 * spb - p <= ft[-1]:
    t0 = k * 4 * spb - p; sec = at(k * 4 * spb + 0.01)[2]
    rows = {b: ''.join(str(min(9, int(9 * dig(E[b], t0 + s * six) / mx[b]))) for s in range(16)) for b in E}
    for b in E: prof.setdefault(sec, {}).setdefault(b, []).append([dig(E[b], t0 + s * six) / mx[b] for s in range(16)])
    heard, exp, bs = [], [], []
    for be in range(4):
        a, z = t0 + be * spb, t0 + (be + 1) * spb; m = (ct >= a) & (ct < z); c = C[m].mean(0) if m.any() else np.zeros(12)
        heard.append(names[int(np.argmax(T @ c))]); exp.append(at(k * 4 * spb + be * spb + 0.01)[0]); bs.append(bass(a, z))
    print(f"bar {k:3d} {t0:5.1f}s {sec[:14]:14s} low {rows['low']} mid {rows['mid']} high {rows['high']} | plan {' '.join(exp):22s} heard {' '.join(heard):22s} bass {' '.join(bs)}")
    k += 1
print('average hits per 16th step (1e&a 2e&a 3e&a 4e&a), by part:')
for sec, d in prof.items():
    for b in d:
        a = np.mean(d[b], 0); a = a / a.max(); print(f"  {sec[:14]:14s} {b:4s} " + ' '.join(''.join(str(int(9 * v)) for v in a[i:i + 4]) for i in range(0, 16, 4)), f"({len(d[b])} bars)")
