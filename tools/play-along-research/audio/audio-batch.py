# Step 3 (8 Dec): audio check for every automatic song – speed + key from the Deezer 30 s preview.
# Saves numbers only (audio_bpm, key shift, tuning, match score) in ../auto/cache/audio/<id>.json.
# The preview is deleted right after use. Resumable: songs already done are skipped. Good tier first.
import json, urllib.request, urllib.parse, subprocess, time, os, sys, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
L = import_module('fable-locate'); B = L.B; A = L.A
HERE = os.path.dirname(os.path.abspath(__file__)); AUTO = os.path.join(HERE, '..', 'auto')
OUT = os.path.join(AUTO, 'cache', 'audio'); os.makedirs(OUT, exist_ok=True)
TMP = os.path.join(HERE, 'dl', 'batch'); os.makedirs(TMP, exist_ok=True)
MP3, WAV = os.path.join(TMP, 'p.mp3'), os.path.join(TMP, 'p.wav')
songs = json.load(open(os.path.join(AUTO, 'play-along-auto.json')))['songs']
songs.sort(key=lambda s: s['tier'] != 'good')
def get(url):
    for a in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
        except Exception as e:
            if a == 3: raise
            time.sleep(10 * (a + 1))
def log(*x): print(time.strftime('%H:%M:%S'), *x, flush=True)
done = ok = 0
for n, s in enumerate(songs):
    k = hashlib.md5((s['title'] + '|' + s['artist']).encode()).hexdigest()[:16]
    f = os.path.join(OUT, k + '.json')
    if os.path.exists(f): continue
    row = {'tier': s['tier']}
    try:
        lrc = json.load(open(os.path.join(AUTO, 'cache', 'lrc', k + '.json')))
        r = get('https://api.deezer.com/search?q=' + urllib.parse.quote('artist:"%s" track:"%s"' % (s['artist'], s['title']))); time.sleep(1)
        same = lambda r: [x for x in r.get('data', []) if x.get('preview') and (not lrc.get('duration') or abs(x['duration'] - lrc['duration']) < 6)]
        hit = same(r)
        if not hit:  # looser search (other spelling of the title / artist)
            r = get('https://api.deezer.com/search?q=' + urllib.parse.quote(s['artist'] + ' ' + s['title'])); time.sleep(1); hit = same(r)
        if not hit: row['why'] = 'no preview of the same recording'
        else:
            urllib.request.urlretrieve(hit[0]['preview'], MP3)
            subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', MP3, WAV], check=True, capture_output=True)
            loc = L.locate(WAV, {'bpm': s['bpm'], 'tl': s['tl']}, None, 0.2)
            x, sr = A.load(WAV); fl, fps = B.flux_of(x, sr); ab = B.acf_bpm(fl, fps, s['bpm'])[0]
            row.update({'audio_bpm': round(float(ab), 2), 'bpm': s['bpm'], 'shift': int(loc['shift']), 'next': int(loc['next_shift']),
                        'score': round(float(loc['score']), 3), 'margin': round(float(loc['margin']), 3), 'tune': round(float(loc['tune']), 1)})
            ok += 1
    except Exception as e: row['why'] = 'error: ' + type(e).__name__ + ' ' + str(e)[:60]; errs = globals().get('errs', 0) + 1; globals()['errs'] = errs
    finally:
        for p in (MP3, WAV):
            if os.path.exists(p): os.remove(p)
    if 'error' in row.get('why', ''):  # not saved → tried again next run
        log(s['title'], row['why'])
        if globals().get('errs', 0) >= 20: log('STOP: too many errors (network?)'); break
        continue
    json.dump(row, open(f, 'w')); done += 1
    if done % 100 == 0: log('done', done, 'with audio', ok, 'at', n + 1, '/', len(songs))
log('ALLDONE', done, ok)
