import json
T = dict(l0=0.05, l1=2.65, l2=6.65, l3=9.12, l4=12.4, l5=16.1, l6=20.05, l7=22.3, l8=27.45, l9=31.3, l10=33.5); TOT = 36.5
ev = [{"type": "vo", "file": f"audio/earthstops_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/earthstops_{n}.wav", "t": t, "gain": g})
F('space', 0.0, .5); F('birds', 2.6, .5); F('jolt', 5.7, .9); F('breeze', 6.0, .4); F('gale', 9.4, .5); F('flap', 9.8, .5); F('storm', 12.3, .55); F('clank', 14.1, .6)
F('roar', 16.3, .5); F('crunch', 17.0, .7); F('creak', 23.6, .8); F('roar', 23.0, .45); F('roar', 27.4, .6); F("space", 33.4, .55); F('rush', 33.4, .7)
for t in (12.3, 27.4, 33.45): ev.append({"type": "whoosh", "t": t - .05, "gain": .35, "dur": .7})
ev += [{"type": "boom", "t": 0, "gain": .3}, {"type": "rewind", "t": 1.5, "dur": 1.1, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.6},
       {"type": "snapzoom", "t": 21.4, "gain": .6}, {"type": "mute", "start": 26.0, "end": 27.35}, {"type": "boom", "t": 33.5, "gain": .4}, {"type": "riser", "t": 33.5, "dur": 2.8, "gain": .3}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 52, "bpm": 120, "ints": [[0, .9], [1.5, .4], [2.6, .5], [5.7, .75], [9.1, .8], [12.3, .9], [16.1, .9], [20.0, .85], [22.3, .9], [26.0, .3], [27.4, 1], [31.3, .9], [33.5, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .34, "events": ev + [song]}, open(f"scripts/earthstops_cue{sfx}.json", "w"))
