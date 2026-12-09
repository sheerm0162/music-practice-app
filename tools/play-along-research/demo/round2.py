# Round 2 check (9 Dec) for every demo song, like better/barscope.py: put the 30 s preview on the song's bar grid and measure
#  - where the clip sits in our timeline + key shift + chord match score
#  - downbeat evidence per beat of our bar (kick / chord changes): is our bar line on the record's beat 1?
#  - plan vs heard chord per beat (agreement %, and the beats that differ)
#  - hits per 16th step per part, and which strum pattern is closest
#  - speed (onset repeat) again
# Saves numbers + chord names only (round2.json). The preview is deleted right after use.
import json, urllib.request, urllib.parse, subprocess, time, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'fable-audio'))
from importlib import import_module
L = import_module('fable-locate'); A = L.A; B = L.B; K = L.K
src = sys.argv[1] if len(sys.argv) > 1 else 'out.json'
out = json.load(open(os.path.join(HERE, src))); summ = json.load(open(os.path.join(HERE, 'summary.json')))
ST = json.load(open(os.path.join(HERE, 'strums.json')))['S']
only = sys.argv[2] if len(sys.argv) > 2 else None
MP3, WAV = os.path.join(HERE, 'r2.mp3'), os.path.join(HERE, 'r2.wav')
W = {'D': 1, 'U': .8, 'M': .7, 'x': .8, 'd': .5, 'u': .4}
def patvec(s):
    v = np.array([W.get(c, 0) for c in s], float)
    return v.reshape(-1, 16).mean(0) if len(v) % 16 == 0 else v[:16]
PV = {k: patvec(s) for k, s in ST.items()}
def get(url): return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
def tmpl(names, shift):
    T = np.array([np.roll(K.template({c: 1}), shift) for c in names]); T = T - T.mean(1, keepdims=True); return T / np.linalg.norm(T, axis=1, keepdims=True)
res = json.load(open(os.path.join(HERE, 'round2.json'))) if os.path.exists(os.path.join(HERE, 'round2.json')) and only else {}
for key, s in out.items():
    if only and only not in key: continue
    title, artist = key.split('|'); title = title.split(' (')[0]; dur = summ.get(key, {}).get('lrcDur')
    row = {}
    try:
        r = get('https://api.deezer.com/search?q=' + urllib.parse.quote('artist:"%s" track:"%s"' % (artist, title))); time.sleep(1)
        hit = [x for x in r.get('data', []) if x.get('preview') and (not dur or abs(x['duration'] - dur) < 8)] or [x for x in r.get('data', []) if x.get('preview')][:1]
        if not hit:
            r = get('https://api.deezer.com/search?q=' + urllib.parse.quote(artist.split(' &')[0] + ' ' + title)); time.sleep(1)
            hit = [x for x in r.get('data', []) if x.get('preview') and (not dur or abs(x['duration'] - dur) < 8)] or [x for x in r.get('data', []) if x.get('preview')][:1]
        if not hit: res[key] = {'why': 'no preview'}; print(key, 'no preview'); continue
        urllib.request.urlretrieve(hit[0]['preview'], MP3)
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', MP3, WAV], check=True, capture_output=True)
        tl = s['tl']; bpm = s['bpm']; spb = 60 / bpm; six = spb / 4
        loc = L.locate(WAV, {'tl': [[c, b] for c, b, *_ in tl]}, bpm, 0.05); sh = int(loc['shift'])
        x, sr = A.load(WAV)
        fl, fps = B.flux_of(x, sr); ab = float(B.acf_bpm(fl, fps, bpm)[0])
        n, hop = 1024, 128; M = A.stft(x, n, hop); fr = np.fft.rfftfreq(n, 1 / sr); ft = (np.arange(len(M)) * hop + n / 2) / sr
        def env(lo, hi):
            Lg = np.log1p(100 * M[:, (fr >= lo) & (fr < hi)]); return np.r_[0, np.maximum(0, np.diff(Lg, axis=0)).sum(1)]
        E = {'low': env(30, 160), 'mid': env(160, 2000), 'high': env(4000, 11000)}
        tot = sum(v / (np.percentile(v, 99.5) + 1e-9) for v in E.values())
        p0 = loc['pos_in_timeline_s']
        def grid_score(p):
            ph = ((ft + p) / six) % 1; near = np.minimum(ph, 1 - ph) * six < 0.02; st = np.round((ft + p) / six).astype(int) % 4
            return (tot * near * np.where(st == 0, 1.5, np.where(st == 2, 1.0, 0.6))).sum()
        cands = np.arange(-0.3, 0.3, 0.005); p = p0 + cands[int(np.argmax([grid_score(p0 + c) for c in cands]))]
        ends = np.cumsum([b for _, b, *_ in tl]) * spb
        def at(t):
            j = min(int(np.searchsorted(ends, t, side='right')), len(tl) - 1); return tl[j]
        C, ct, _ = L.chroma_frames(x, sr, n=4096, hop=512)
        names = sorted(set(c for c, *_ in tl)); T = tmpl(names, sh)
        def dig(e, t):
            m = (ft >= t - 0.035) & (ft < t + 0.035); return e[m].max() if m.any() else 0
        mx = {k: np.percentile(v, 99.5) + 1e-9 for k, v in E.items()}
        # beats in the clip: timeline beat index b, clip time = b*spb - p
        b0 = int(np.ceil(p / spb)); b1 = int((p + ct[-1]) / spb) - 1
        chroma_b, kick, prof, plan, heard = {}, np.zeros(4), {}, [], []
        cnt = np.zeros(4)
        for b in range(b0, b1):
            t = b * spb - p; m = (ct >= t) & (ct < t + spb)
            chroma_b[b] = C[m].mean(0) if m.any() else np.zeros(12)
            kick[b % 4] += dig(E['low'], t) / mx['low']; cnt[b % 4] += 1
            plan.append(at(b * spb + 0.01)[0]); heard.append(names[int(np.argmax(T @ chroma_b[b]))])
        NN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; TRI = [NN[(r - sh) % 12] + q for r in range(12) for q in ('', 'm')]
        T24 = tmpl([NN[r] + q for r in range(12) for q in ('', 'm')], 0)
        bars = []
        for b in range(b0 - b0 % 4 + 4, b1 - 3, 4):
            bars.append([b, ' '.join(at(b * spb + j * spb + 0.01)[0] for j in range(4)), ' '.join(TRI[int(np.argmax(T24 @ chroma_b[b + j]))] for j in range(4))])
        nov = np.zeros(4); cn = np.zeros(4)
        for b in range(b0 + 2, b1 - 2):
            a = chroma_b[b - 2] + chroma_b[b - 1]; z = chroma_b[b] + chroma_b[b + 1]
            nov[b % 4] += 1 - (a @ z) / (np.linalg.norm(a) * np.linalg.norm(z) + 1e-9); cn[b % 4] += 1
        # hits per 16th step, per part (whole bars only)
        for bar in range(int(np.ceil(p / (4 * spb))), int((p + ft[-1]) / (4 * spb))):
            t0 = bar * 4 * spb - p; sec = at(bar * 4 * spb + 0.01)[2]
            v = np.array([dig(E['mid'], t0 + k * six) / mx['mid'] + dig(E['high'], t0 + k * six) / mx['high'] for k in range(16)])
            lo = np.array([dig(E['low'], t0 + k * six) / mx['low'] for k in range(16)])
            prof.setdefault(sec, []).append((v, lo))
        parts = {}
        for sec, rows in prof.items():
            v = np.mean([a for a, _ in rows], 0); lo = np.mean([b for _, b in rows], 0); v = v / (v.max() + 1e-9)
            cor = sorted(((float(np.corrcoef(v, pv)[0, 1]) if pv.std() > 0 else -1, k) for k, pv in PV.items()), reverse=True)
            cur = (s.get('patBy') or {}).get(sec) or s['strum']
            parts[sec] = {'bars': len(rows), 'hits': ' '.join(''.join(str(min(9, int(9 * q))) for q in v[i:i + 4]) for i in range(0, 16, 4)),
                          'low': ' '.join(''.join(str(min(9, int(9 * q / (lo.max() + 1e-9)))) for q in lo[i:i + 4]) for i in range(0, 16, 4)),
                          'cur': cur, 'cur_r': round(float(np.corrcoef(v, PV[cur])[0, 1]), 2), 'best': [(k, round(c, 2)) for c, k in cor[:3]],
                          'sixteenths': round(float(v[1::2].mean() / (v[0::2].mean() + 1e-9)), 2)}
        agree = round(float(np.mean([a == b for a, b in zip(plan, heard)])), 2) if plan else None
        diffs = [f"{b0 + i}:{a}>{h}" for i, (a, h) in enumerate(zip(plan, heard)) if a != h]
        row = {'bpm': bpm, 'audio_bpm': round(ab, 2), 'shift': sh, 'score': loc['score'], 'margin': loc['margin'], 'clip_at_beat': round(p / spb, 2),
               'kick_by_beat': [round(float(q), 2) for q in kick / np.maximum(cnt, 1)], 'change_by_beat': [round(float(q), 2) for q in nov / np.maximum(cn, 1)],
               'agree': agree, 'bars': bars, 'diffs': diffs[:40], 'parts': parts}
    except Exception as e: row = {'why': 'error ' + type(e).__name__ + ' ' + str(e)[:80]}
    finally:
        for f in (MP3, WAV):
            if os.path.exists(f): os.remove(f)
    res[key] = row; print(key, json.dumps({k: v for k, v in row.items() if k not in ('parts', 'diffs')}), flush=True)
json.dump(res, open(os.path.join(HERE, 'round2.json'), 'w'), indent=1, ensure_ascii=False)
print('ALLDONE', len(res))
