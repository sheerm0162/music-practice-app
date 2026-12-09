# bpm scan (chord match score vs speed) + overall closest triads, from the 30 s preview (deleted after use). Numbers only.
import json, urllib.request, urllib.parse, subprocess, time, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'fable-audio'))
from importlib import import_module
L = import_module('fable-locate'); A = L.A; K = L.K
C = json.load(open(os.path.join(HERE, 'cur.json'))); summ = json.load(open(os.path.join(HERE, 'summary.json')))
MP3, WAV = os.path.join(HERE, 's.mp3'), os.path.join(HERE, 's.wav')
def get(url): return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
NN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
for key in sys.argv[1:]:
    key = [k for k in C if key in k][0]; s = C[key]; title, artist = key.split('|'); title = title.split(' (')[0]; dur = summ.get(key, {}).get('lrcDur')
    try:
        hit = []
        for q in ('artist:"%s" track:"%s"' % (artist, title), artist.split(' &')[0] + ' ' + title):
            r = get('https://api.deezer.com/search?q=' + urllib.parse.quote(q)); time.sleep(1)
            hit = [x for x in r.get('data', []) if x.get('preview') and (not dur or abs(x['duration'] - dur) < 8)] or [x for x in r.get('data', []) if x.get('preview')][:1]
            if hit: break
        urllib.request.urlretrieve(hit[0]['preview'], MP3)
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', MP3, WAV], check=True, capture_output=True)
        tl = [[c, b] for c, b, *_ in s['tl']]
        sc = []
        for f in np.arange(0.94, 1.061, 0.01):
            l = L.locate(WAV, {'tl': tl}, s['bpm'] * f, 0.05); sc.append((round(s['bpm'] * f, 1), l['score'], l['shift']))
        x, sr = A.load(WAV); Cc, ft, tune = L.chroma_frames(x, sr); tot = np.clip(Cc, 0, None).sum(0)
        T = []; names = []
        for r_ in range(12):
            for q, iv in (('', (0, 4, 7)), ('m', (0, 3, 7))):
                v = np.zeros(12); v[[(r_ + i) % 12 for i in iv]] = 1; v -= v.mean(); T.append(v / np.linalg.norm(v)); names.append(NN[r_] + q)
        T = np.array(T); o = sorted(range(24), key=lambda i: -(T[i] @ (tot - tot.mean())))[:5]
        best = max(sc, key=lambda z: z[1])
        print(key, '| now', s['bpm'], 'best', best, '| tune', tune, '| triads', [names[i] for i in o]); print('   ', ' '.join(f'{b}:{v:.2f}' for b, v, _ in sc))
    except Exception as e: print(key, 'error', e)
    finally:
        for f in (MP3, WAV):
            if os.path.exists(f): os.remove(f)
