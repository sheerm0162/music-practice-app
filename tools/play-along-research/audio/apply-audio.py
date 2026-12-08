# Step 3 apply (8 Dec): merge the audio check into play-along-auto.json (numbers only).
import json, os, hashlib
J = json.load(open('play-along-auto.json')); S = J['songs']; why = {}
for s in S:
    k = hashlib.md5((s['title'] + '|' + s['artist']).encode()).hexdigest()[:16]; f = 'cache/audio/' + k + '.json'
    a = json.load(open(f)) if os.path.exists(f) else {}
    s.pop('audio', None); s.pop('keyShift', None)
    if 'lyricBpm' in s: s['bpm'] = s.pop('lyricBpm')
    import math
    if 'audio_bpm' not in a or any(isinstance(a.get(x), float) and math.isnan(a[x]) for x in ('score', 'margin', 'audio_bpm')): s['audioPass'] = False; w = 'no preview'; why[w] = why.get(w, 0) + 1; continue
    d = a['audio_bpm'] / a['bpm'] - 1
    sure = a['margin'] >= 0.08
    fret = a['shift'] if a['shift'] <= 6 else a['shift'] - 12
    s['audio'] = {'bpm': a['audio_bpm'], 'shift': fret, 'score': a['score'], 'margin': a['margin'], 'tune': a['tune']}
    if abs(d) <= 0.04: s['lyricBpm'] = s.get('lyricBpm', s['bpm']); s['bpm'] = a['audio_bpm']
    keyFix = sure and abs(fret) == 1
    if keyFix: s['keyShift'] = fret
    keyBad = sure and fret != 0 and abs(fret) != 1
    w = 'speed differs >4%' if abs(d) > 0.04 else 'chords match audio weakly' if a['score'] < 0.3 else 'key unclear' if keyBad else 'passed'
    s['audioPass'] = w == 'passed'; why[w] = why.get(w, 0) + 1
json.dump(J, open('play-along-auto.json', 'w'), allow_nan=False)
for t in ('good', 'maybe (several parts)'):
    T = [s for s in S if s['tier'] == t]; print(t, len(T), 'passed', sum(s['audioPass'] for s in T), 'key moved 1 fret', sum('keyShift' in s for s in T))
print(why)
