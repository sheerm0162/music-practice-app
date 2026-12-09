# Audio check for the demo best versions (same as audio-batch.py): speed + key from the Deezer 30 s preview.
# Saves numbers only in demo-audio.json; the preview is deleted right after use.
import json, urllib.request, urllib.parse, subprocess, time, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); FA = os.path.join(HERE, '..', 'fable-audio')
sys.path.insert(0, FA)
from importlib import import_module
L = import_module('fable-locate'); B = L.B; A = L.A
out = json.load(open(os.path.join(HERE, 'out.json'))); summ = json.load(open(os.path.join(HERE, 'summary.json')))
MP3, WAV = os.path.join(HERE, 'p.mp3'), os.path.join(HERE, 'p.wav')
def get(url): return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
res = {}
for key, s in out.items():
    title, artist = key.split('|'); title = title.split(' (')[0]
    dur = summ.get(key, {}).get('lrcDur')
    row = {}
    try:
        r = get('https://api.deezer.com/search?q=' + urllib.parse.quote('artist:"%s" track:"%s"' % (artist, title))); time.sleep(1)
        hit = [x for x in r.get('data', []) if x.get('preview') and (not dur or abs(x['duration'] - dur) < 8)] or [x for x in r.get('data', []) if x.get('preview')][:1]
        if not hit: row['why'] = 'no preview'
        else:
            urllib.request.urlretrieve(hit[0]['preview'], MP3)
            subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', MP3, WAV], check=True, capture_output=True)
            tl = [[c, b] for c, b, *_ in s['tl']]
            loc = L.locate(WAV, {'bpm': s['bpm'], 'tl': tl}, None, 0.2)
            x, sr = A.load(WAV); fl, fps = B.flux_of(x, sr); ab = B.acf_bpm(fl, fps, s['bpm'])[0]
            row = {'audio_bpm': round(float(ab), 2), 'bpm': s['bpm'], 'shift': int(loc['shift']), 'next': int(loc['next_shift']), 'score': round(float(loc['score']), 3), 'margin': round(float(loc['margin']), 3), 'dz_duration': hit[0]['duration']}
    except Exception as e: row['why'] = 'error ' + type(e).__name__ + ' ' + str(e)[:60]
    finally:
        for p in (MP3, WAV):
            if os.path.exists(p): os.remove(p)
    res[key] = row; print(key, row, flush=True)
json.dump(res, open(os.path.join(HERE, 'demo-audio.json'), 'w'), indent=1)
print('ALLDONE', len(res))
