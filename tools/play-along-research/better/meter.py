# Onset + chroma-change autocorrelation of a preview: strongest repeat periods (beat, bar, phrase).
import sys, numpy as np
sys.path.insert(0, sys.argv[1]); from importlib import import_module
A = import_module('fable-audio'); B = import_module('fable-audio3'); L = import_module('fable-locate')
x, sr = A.load(sys.argv[2]); fl, fps = B.flux_of(x, sr); fl = fl - fl.mean()
ac = np.correlate(fl, fl, 'full')[len(fl)-1:]; ac /= ac[0]
C, ft, _ = L.chroma_frames(x, sr, n=4096, hop=512); fpsc = 1/(ft[1]-ft[0])
def peaks(a, f, lo, hi, n=8):
    i0, i1 = int(lo*f), int(hi*f); seg = a[i0:i1]; p = [i for i in range(1, len(seg)-1) if seg[i] > seg[i-1] and seg[i] >= seg[i+1]]
    p.sort(key=lambda i: -seg[i]); return [(round((i+i0)/f, 3), round(float(seg[i]), 3)) for i in p[:n]]
print('onset repeats (s, strength):', peaks(ac, fps, 0.3, 6))
S = C @ C.T; n = len(C); rep = np.array([np.mean(np.diag(S, k)) for k in range(1, min(n, int(12*fpsc)))])
print('harmony repeats (s, strength):', peaks(np.r_[1, rep], fpsc, 1, 12))
