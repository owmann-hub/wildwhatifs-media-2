import json
T = dict(l0=0.05, l1=2.7, l2=5.4, l3=8.6, l4=11.6, l5=16.0, l6=19.6, l7=23.6, l8=29.0); TOT = 33.4
ev = [{"type": "vo", "file": f"audio/fly_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/fly_{n}.wav", "t": t, "gain": g})
F('space', 0.0, .5); F('windhi', 0.0, .35); F('birds', 2.6, .5); F('lift', 4.2, .9); F('wind', 4.6, .45); F('wind', 11.4, .5); F('cloud', 12.1, .8); F('crinkle', 16.8, .8)
F('windhi', 19.4, .55); F('ice', 20.2, .7); F('ice', 22.0, .5); F('jet', 23.0, .8); F('squawk', 25.6, .7); F('windhi', 26.0, .4); F('space', 28.8, .55); F('windhi', 28.8, .3)
for t in (11.4, 19.4, 28.8): ev.append({"type": "whoosh", "t": t - .05, "gain": .35, "dur": .7})
ev += [{"type": "boom", "t": 0, "gain": .3}, {"type": "rewind", "t": 1.5, "dur": 1.1, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.6},
       {"type": "snapzoom", "t": 15.25, "gain": .6}, {"type": "mute", "start": 27.35, "end": 28.75}, {"type": "boom", "t": 28.8, "gain": .4}, {"type": "riser", "t": 28.8, "dur": 1.4, "gain": .3}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 55, "bpm": 124, "ints": [[0, .9], [1.5, .4], [2.6, .5], [4.2, .75], [5.4, .8], [8.6, .85], [11.4, .9], [16.0, .9], [19.4, .8], [23.6, .9], [27.35, .3], [28.8, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/fly_cue{sfx}.json", "w"))
