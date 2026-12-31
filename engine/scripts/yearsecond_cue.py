import json
T = dict(l0=0.05, l1=2.7, l2=4.9, l3=8.25, l4=11.3, l5=14.05, l6=17.7, l7=21.9, l8=26.05, l9=30.45, l10=35.0); TOT = 38.4
ev = [{"type": "vo", "file": f"audio/yearsecond_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g, p=0: ev.append({"type": "file", "file": f"audio/yearsecond_{n}.wav", "t": t, "gain": g, "pan": p})
F('space', 0.0, .45); F('tick', 2.6, .6, .2); F('midnight', 5.25, .75); F('seasons', 5.3, .55); F('timewhoosh', 8.3, .5); F('zoom', 9.95, .75, .4)
F('timewhoosh', 11.35, .5); F('towers', 14.15, .9); F('crowd', 17.6, .6); F('timewhoosh', 21.9, .45); F('stars', 21.95, .6); F('timewhoosh', 26.05, .5); F('ice', 26.1, .9)
F('timewhoosh', 30.45, .55); F('space', 30.5, .7); F('timewhoosh', 32.0, .35)
for t in (2.6, 5.25, 8.25, 11.3, 14.05, 17.7, 21.9, 26.05, 30.45): ev.append({"type": "whoosh", "t": t - .02, "gain": .4, "dur": .7})
for t in (6.5, 13.0, 15.5, 23.5, 33.5): ev.append({"type": "whoosh", "t": t, "gain": .25, "dur": .9})
ev += [{"type": "boom", "t": 0, "gain": .35}, {"type": "rewind", "t": 1.9, "dur": 0.75, "gain": .6}, {"type": "mute", "start": 1.9, "end": 2.6},
       {"type": "impact", "t": 5.25, "gain": .3}, {"type": "boom", "t": 14.15, "gain": .35}, {"type": "mute", "start": 20.35, "end": 21.8}, {"type": "snapzoom", "t": 13.0, "gain": .55},
       {"type": "impact", "t": 17.7, "gain": .2}, {"type": "boom", "t": 26.2, "gain": .3}, {"type": "boom", "t": 28.0, "gain": .35}, {"type": "riser", "t": 30.6, "dur": 1.4, "gain": .3}, {"type": "boom", "t": 32.0, "gain": .35}, {"type": "impact", "t": 35.0, "gain": .2}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 57, "bpm": 118, "ints": [[0, .9], [1.9, .4], [2.6, .5], [5.25, .8], [8.25, .85], [11.3, .85], [14.05, .95], [17.7, .8], [20.3, .1], [21.8, .2], [21.9, .75], [26.05, .9], [30.45, .95], [32.0, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .36, "events": ev + [song]}, open(f"scripts/yearsecond_cue{sfx}.json", "w"))
print('cue ok')
