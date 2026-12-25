import json
T = dict(l0=0.05, l1=2.75, l2=5.4, l3=8.6, l4=12.0, l5=15.15, l6=17.5, l7=21.1, l7b=23.35, l8=25.7, l9=28.1, l10=33.0); TOT = 35.3
ev = [{"type": "vo", "file": f"audio/snow_{k}.wav", "t": t, **({"gain": 1.6} if k == "l7b" else {})} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/snow_{n}.wav", "t": t, "gain": g})
F('room', 0.0, .3); F('bells', 0.1, .4); F('magic', 4.0, .8); F('poof', 6.2, .5); F('poof', 7.1, .5)
F('crunch', 8.7, .6); F('poof', 12.6, .5); F('poof', 13.3, .55); F('room', 14.0, .3)
F('sled', 15.2, .8); F('poof', 17.0, .6); F('bells', 17.5, .35); F('street', 20.95, .5)
F('avalanche', 23.25, 1.0); F('gasp', 23.6, .6); F('crunch', 25.6, .6); F('fridge', 27.0, .6); F('room', 28.0, .3); F('bells', 33.0, .4)
for t in (5.4, 8.6, 12.0, 15.0, 17.35, 20.95, 25.55, 27.95): ev.append({"type": "whoosh", "t": t - .2, "gain": .25, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.2, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.7},
       {"type": "boom", "t": 23.3, "gain": .5}, {"type": "snapzoom", "t": 24.55, "gain": .6}, {"type": "mute", "start": 31.35, "end": 32.85}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 55, "bpm": 124, "ints": [[0, .9], [1.5, .4], [2.7, .55], [4.0, .7], [8.6, .75], [12.0, .8], [15.15, .9], [17.5, .75], [21.1, .85], [23.35, 1], [25.7, .8], [28.1, 1], [31.35, .3], [33.0, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/snow_cue{sfx}.json", "w"))
