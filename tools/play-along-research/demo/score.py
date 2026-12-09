# Score every loop variant against the record's 30 s preview (chord-vs-audio match, fable-locate method), key fixed.
import json, urllib.request, urllib.parse, subprocess, time, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'fable-audio'))
from importlib import import_module
L = import_module('fable-locate'); A = L.A; K = L.K
V = json.load(open(os.path.join(HERE, 'variants.json'))); summ = json.load(open(os.path.join(HERE, 'summary.json')))
WD = os.path.join(HERE, 'wavcache'); os.makedirs(WD, exist_ok=True)
def get(url): return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
def scores(C, ft, tl, bpm, step=0.1, ks=range(12)):
    spb = 60 / bpm; names = sorted(set(c for c, _ in tl)); T = np.array([K.template({c: 1}) for c in names]); T = T - T.mean(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True)
    ends = np.cumsum([b for _, b in tl]) * spb; idx = np.array([names.index(c) for c, _ in tl]); total = ends[-1]; out = []
    for k in ks:
        Sm = C @ np.roll(T, k, axis=1).T; best = -1
        for p in np.arange(0, max(0.1, total - 30), step):
            j = np.minimum(np.searchsorted(ends, p + ft, side='right'), len(idx) - 1); best = max(best, Sm[np.arange(len(ft)), idx[j]].mean())
        out.append(float(best))
    return out
res = {}
for key, vs in V.items():
    title, artist = key.split('|'); title = title.split(' (')[0]; dur = summ.get(key, {}).get('lrcDur')
    wav = os.path.join(WD, str(abs(hash(key)) % 10**8) + '.wav'); mp3 = wav[:-4] + '.mp3'
    try:
        if not os.path.exists(wav):
            r = get('https://api.deezer.com/search?q=' + urllib.parse.quote('artist:"%s" track:"%s"' % (artist, title))); time.sleep(1)
            hit = [x for x in r.get('data', []) if x.get('preview') and (not dur or abs(x['duration'] - dur) < 8)] or [x for x in r.get('data', []) if x.get('preview')][:1]
            if not hit:
                r = get('https://api.deezer.com/search?q=' + urllib.parse.quote(artist + ' ' + title)); time.sleep(1)
                hit = [x for x in r.get('data', []) if x.get('preview')][:1]
            if not hit: res[key] = {'why': 'no preview'}; print(key, 'no preview', flush=True); continue
            urllib.request.urlretrieve(hit[0]['preview'], mp3)
            subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', mp3, wav], check=True, capture_output=True); os.remove(mp3)
        x, sr = A.load(wav); C, ft, tune = L.chroma_frames(x, sr)
        base = scores(C, ft, vs[0]['tl'], vs[0]['bpm']); k = int(np.argmax(base)); k_exp = vs[0]['capo'] % 12
        kk = k_exp if base[k_exp] >= base[k] - 0.03 else k  # the key we play in, unless the audio clearly says another
        row = {'key_best': k, 'key_used': kk, 'vars': {}}
        for v in vs: row['vars'][v['v']] = round(scores(C, ft, v['tl'], v['bpm'], ks=[kk])[0], 3)
        res[key] = row; print(key, row, flush=True)
    except Exception as e: res[key] = {'why': 'error ' + str(e)[:80]}; print(key, res[key], flush=True)
json.dump(res, open(os.path.join(HERE, 'scores.json'), 'w'), indent=1)
print('ALLDONE')
