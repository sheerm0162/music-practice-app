# Lists the chord heard in each short window of a 30 s preview (major/minor triads), to see key + chord change rate.
import sys, numpy as np
sys.path.insert(0, sys.argv[1]); from importlib import import_module
A = import_module('fable-audio'); L = import_module('fable-locate')
x, sr = A.load(sys.argv[2]); bpm = float(sys.argv[3]); C, ft, tune = L.chroma_frames(x, sr, n=8192, hop=1024)
N = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
T, names = [], []
for r in range(12):
    for q, iv in (('', (0,4,7)), ('m', (0,3,7))):
        v = np.zeros(12); v[[(r+i)%12 for i in iv]] = 1; v[r] += .5; v -= v.mean(); T.append(v/np.linalg.norm(v)); names.append(N[r]+q)
T = np.array(T); spb = 60/bpm; win = spb*float(sys.argv[4]) if len(sys.argv)>4 else spb*2
print('tune', tune, 'cents; window', round(win,2), 's')
tot = np.zeros(12); out = []
t = 0
while t + win <= ft[-1]:
    m = (ft >= t) & (ft < t+win); c = C[m].mean(0); s = T @ c; i = int(np.argmax(s)); out.append(f'{t:5.1f} {names[i]:4s}'); tot += np.clip(c,0,None); t += win
print('  '.join(out))
k = sorted(range(24), key=lambda i: -(T[i] @ (tot - tot.mean())))[:4]; print('overall closest triads:', [names[i] for i in k])
