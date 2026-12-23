import json
T = dict(l0=0.05, l1=2.7, l2=5.35, l3=8.0, l4=10.6, l5=13.9, l6=17.1, l7=19.8, l8=21.9, l9=25.0, l10=30.0); TOT = 33.6
ev = [{"type": "vo", "file": f"audio/tree_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/tree_{n}.wav", "t": t, "gain": g})
F('wind', 0.0, .5); F('pops', 0.2, .4); F('chime', 3.0, .5); F('pop', 6.3, .8); F('rustle', 8.1, .6); F('crack', 10.7, .6); F('rustle', 11.0, .6)
F('pop', 14.3, .5); F('rustle', 15.0, .5); F('rustle', 17.2, .8); F('rake', 17.6, .6); F('rustle', 19.9, .7); F('pops', 23.0, .8); F('gasp', 23.1, .6)
F('wind', 25.0, .7); F('pops', 25.5, .7); F('pops', 27.0, .6); F('wind', 30.2, .5); F('pops', 30.5, .5)
for t in (2.7, 8.0, 10.6, 17.1, 19.8, 21.9, 25.0): ev.append({"type": "whoosh", "t": t - .2, "gain": .25, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.2, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.7},
       {"type": "snapzoom", "t": 23.25, "gain": .6}, {"type": "mute", "start": 28.3, "end": 29.9}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 58, "bpm": 124, "ints": [[0, .9], [1.5, .4], [2.7, .55], [6.3, .75], [10.6, .8], [17.1, .7], [19.8, .85], [21.9, .9], [25.0, 1], [28.3, .3], [30.0, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/tree_cue{sfx}.json", "w"))
