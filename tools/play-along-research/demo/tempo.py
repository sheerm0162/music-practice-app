import json, urllib.request, urllib.parse, subprocess, time, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'fable-audio'))
from importlib import import_module
L = import_module('fable-locate'); A = L.A; B = L.B
C = json.load(open(os.path.join(HERE, 'cur.json'))); summ = json.load(open(os.path.join(HERE, 'summary.json')))
MP3, WAV = os.path.join(HERE, 't.mp3'), os.path.join(HERE, 't.wav')
def get(url): return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
for key in sys.argv[1:]:
    key = [k for k in C if key in k][0]; s = C[key]; title, artist = key.split('|'); title = title.split(' (')[0]; dur = summ.get(key, {}).get('lrcDur')
    try:
        for q in ('artist:"%s" track:"%s"' % (artist, title), artist.split(' &')[0] + ' ' + title):
            r = get('https://api.deezer.com/search?q=' + urllib.parse.quote(q)); time.sleep(1)
            hit = [x for x in r.get('data', []) if x.get('preview') and (not dur or abs(x['duration'] - dur) < 8)] or [x for x in r.get('data', []) if x.get('preview')][:1]
            if hit: break
        urllib.request.urlretrieve(hit[0]['preview'], MP3); subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', MP3, WAV], check=True, capture_output=True)
        x, sr = A.load(WAV); fl, fps = B.flux_of(x, sr); f = fl - fl.mean(); ac = np.correlate(f, f, 'full')[len(f) - 1:]; ac /= ac[0]
        out = []
        for bpm in np.arange(55, 185, 0.25):
            lag = 60 / bpm * fps; i = int(lag); fr = lag - i
            v = sum((ac[int(k * lag)] if int(k * lag) < len(ac) else 0) for k in (1, 2, 4)) / 3
            out.append((v, bpm))
        out.sort(reverse=True); top = []
        for v, b in out:
            if all(abs(b - t) > 2 for _, t in top): top.append((round(v, 3), b))
            if len(top) == 6: break
        print(key, 'now', s['bpm'], 'top', top, 'acf_near_now', round(float(B.acf_bpm(fl, fps, s['bpm'])[0]), 2))
    finally:
        for p in (MP3, WAV):
            if os.path.exists(p): os.remove(p)
