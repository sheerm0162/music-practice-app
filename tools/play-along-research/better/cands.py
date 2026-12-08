# Slides candidate chord timelines over the preview's chroma (at the record's speed); higher score = closer to the record.
import sys, json
sys.path.insert(0, sys.argv[1]); from importlib import import_module
L = import_module('fable-locate')
C = json.load(open(sys.argv[3])); bpm = float(sys.argv[4])
for name, tl in C.items():
    r = L.locate(sys.argv[2], {'tl': tl}, bpm, 0.05)
    print(f"{name:34s} score {r['score']:.3f} key shift {r['shift']} (next {r['next_shift']}, margin {r['margin']:.3f}) at {r['pos_in_timeline_s']} s")
