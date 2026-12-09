# Measures a 30 s clip of the record against a draft play-along timeline. Numbers only, printed as JSON.
# usage: python3 measure.py <clip.wav> <draft.json>      draft = {"bpm": 117.2, "tl": [["G", 4, "Verse"], ...]}
# Gives: the record's speed, where the clip sits in the timeline, key shift, how well the chords fit, the chord and
# bass note heard on every beat, and the average hits per 16th step for every part (for the strum).
import sys, os, json, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio'))
from importlib import import_module
A = import_module('fable-audio'); B = import_module('fable-audio3'); L = import_module('fable-locate'); K = import_module('fable-key')
wav = sys.argv[1]; D = json.load(open(sys.argv[2])); tl = [[c, b, (p[0] if p else '')] for c, b, *p in D['tl']]; hint = D['bpm']
x, sr = A.load(wav); out = {}
# --- speed: free search + near the draft's speed
fl, fps = B.flux_of(x, sr); near = B.acf_bpm(fl, fps, hint); out['bpm_near'] = round(float(np.median(near)), 2); out['bpm_near_spread'] = round(float(max(near) - min(near)), 2)
fz = fl - fl.mean(); ac = np.correlate(fz, fz, 'full')[len(fz) - 1:]; ac /= ac[0]
def bar_strength(bpm):  # how strongly the hits repeat every 2 and 4 beats at this speed
    return float(np.mean([ac[int(round(n * 60 / bpm * fps))] for n in (2, 4, 8)]))
cands = {}
for name, r in (('draft', 1), ('7/8', 7 / 8), ('8/7', 8 / 7), ('3/4', 3 / 4), ('4/3', 4 / 3), ('2/3', 2 / 3), ('3/2', 3 / 2)):
    b = hint * r
    if 50 <= b <= 190: bb = float(np.median(B.acf_bpm(fl, fps, b))); cands[name] = [round(bb, 2), round(bar_strength(bb), 3)]
out['speed_candidates'] = cands
bpm = out['bpm_near'] if abs(out['bpm_near'] / hint - 1) < 0.04 and out['bpm_near_spread'] < 1.5 else hint
out['bpm_used'] = bpm; spb = 60 / bpm; six = spb / 4
# --- where the clip sits + key
total = sum(b for _, b, _ in tl) * spb
if total < 40: print(json.dumps({'error': 'timeline shorter than the clip'})); sys.exit()
loc = L.locate(wav, {'tl': [[c, b] for c, b, _ in tl]}, bpm, 0.05); out.update({'key_shift': int(loc['shift']), 'score': float(loc['score']), 'margin': float(loc['margin']), 'tune_cents': int(loc['tune'])})
# --- hits (low / mid / high), fine phase on the 16th grid
n, hop = 1024, 128; M = A.stft(x, n, hop); fr = np.fft.rfftfreq(n, 1 / sr); ft = (np.arange(len(M)) * hop + n / 2) / sr
def env(lo, hi): Lg = np.log1p(100 * M[:, (fr >= lo) & (fr < hi)]); return np.r_[0, np.maximum(0, np.diff(Lg, axis=0)).sum(1)]
E = {'low': env(30, 160), 'mid': env(160, 2000), 'high': env(4000, 11000)}; tot = sum(v / v.max() for v in E.values())
def grid_score(p):
    near = np.minimum(((ft + p) / six) % 1, 1 - ((ft + p) / six) % 1) * six < 0.02; st = np.round((ft + p) / six).astype(int) % 4
    return (tot * near * np.where(st == 0, 1.5, np.where(st == 2, 1.0, 0.6))).sum()
p0 = loc['pos_in_timeline_s']; cs = np.arange(-0.3, 0.3, 0.005); p = p0 + cs[int(np.argmax([grid_score(p0 + c) for c in cs]))]
out['clip_at_timeline_s'] = round(float(p), 2)
ends = np.cumsum([b for _, b, _ in tl]) * spb
def at(t): return tl[min(int(np.searchsorted(ends, t, side='right')), len(tl) - 1)]
# --- chord + bass heard per beat
C, ct, _ = L.chroma_frames(x, sr, n=4096, hop=512)
N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; names, T = [], []
for r in range(12):
    for q in ('', 'm'): names.append(N[r] + q); T.append(K.template({N[r].replace('Eb', 'D#').replace('Ab', 'G#').replace('Bb', 'A#') + q: 1}))
T = np.array(T); T = T - T.mean(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True)
import re
def simple(c):  # chord name → sounding triad name at the record's key
    m = re.match(r'^([A-G][#b]?)(m(?!aj))?', c);
    if not m: return c
    r = (K.N.index(K.FL.get(m.group(1), m.group(1))) + out['key_shift']) % 12; return N[r] + (m.group(2) or '')
nb = 8192; MB = A.stft(x, nb, 1024); fb = np.fft.rfftfreq(nb, 1 / sr); bt = (np.arange(len(MB)) * 1024 + nb / 2) / sr; lowm = (fb > 60) & (fb < 260)
def bass(t0, t1):
    m = (bt >= t0) & (bt < t1)
    if not m.any(): return '?'
    sp = MB[m][:, lowm].mean(0); pc = (np.round(12 * np.log2(fb[lowm] / 440)).astype(int) + 9) % 12; e = np.zeros(12); np.add.at(e, pc, sp ** 2); return N[int(np.argmax(e))]
def dig(e, t): m = (ft >= t - 0.035) & (ft < t + 0.035); return float(e[m].max()) if m.any() else 0.0
mx = {k: np.percentile(v, 99.5) for k, v in E.items()}
bars, prof, agree, nbeat, loud = [], {}, 0, 0, {}
# plan shifted by -1 / 0 / +1 beat against what is heard: a better fit at ±1 means chord changes sit a beat off inside the parts
sh = {-1: 0, 0: 0, 1: 0}
k = int(np.ceil(p / (4 * spb)))
while (k + 1) * 4 * spb - p <= ft[-1]:
    t0 = k * 4 * spb - p; sec = at(k * 4 * spb + 0.01)[2]; heard, plan, bs = [], [], []
    for b in E: prof.setdefault(sec, {}).setdefault(b, []).append([dig(E[b], t0 + s * six) / mx[b] for s in range(16)])
    seg = x[int(max(0, t0) * sr):int((t0 + 4 * spb) * sr)]; loud.setdefault(sec, []).append(float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0)
    for be in range(4):
        a, z = t0 + be * spb, t0 + (be + 1) * spb; m = (ct >= a) & (ct < z); c = C[m].mean(0) if m.any() else np.zeros(12)
        h = names[int(np.argmax(T @ c))]; heard.append(h); plan.append(simple(at(k * 4 * spb + be * spb + 0.01)[0])); bs.append(bass(a, z)); nbeat += 1
        for d in sh: sh[d] += h == simple(at(k * 4 * spb + (be + d) * spb + 0.01)[0])
    bars.append({'bar': k, 't': round(t0, 2), 'part': sec, 'plan': plan, 'heard': heard, 'bass': bs}); k += 1
out['beats_checked'] = nbeat; out['chords_agree'] = round(sh[0] / max(1, nbeat), 2); out['agree_if_plan_1_beat_later'] = round(sh[-1] / max(1, nbeat), 2); out['agree_if_plan_1_beat_earlier'] = round(sh[1] / max(1, nbeat), 2)
# which beat of the bar carries the strongest low hits (kick / bass): should be beat 1
lowb = np.zeros(4)
for sec in prof:
    for row in prof[sec]['low']: lowb += np.array(row)[[0, 4, 8, 12]]
out['low_hits_per_beat'] = [round(float(v), 2) for v in lowb / max(lowb.max(), 1e-9)]
out['parts'] = {}
for sec, d in prof.items():
    hits = np.mean(d['mid'], 0) + np.mean(d['high'], 0); hits = hits / max(hits.max(), 1e-9)
    out['parts'][sec] = {'bars': len(d['mid']), 'hits16': [round(float(v), 2) for v in hits], 'low16': [round(float(v), 2) for v in np.mean(d['low'], 0) / max(np.mean(d['low'], 0).max(), 1e-9)], 'loud': round(float(np.mean(loud[sec])), 4),
                         'high_share': round(float(np.mean(d['high']) / max(np.mean(d['mid']) + np.mean(d['high']), 1e-9)), 2)}
out['bars'] = bars
print(json.dumps(out, ensure_ascii=False))
