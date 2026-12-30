import json
T = dict(l0=0.05, l1=2.6, l2=5.4, l3=9.7, l4=14.3, l5=18.75, l6=22.25, l7=26.7, l8=29.35, l9=32.35, l10=35.35); TOT = 37.0
ev = [{"type": "vo", "file": f"audio/fireworks_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g, p=0: ev.append({"type": "file", "file": f"audio/fireworks_{n}.wav", "t": t, "gain": g, "pan": p})
F('spaceh', 0.0, .45); F('chain', 0.0, .35)
F('night', 2.3, .5); F('sparkler', 3.05, .75, -.2); F('fuse', 5.9, .6, .4); F('launch', 6.35, .8, .3); F('burst', 8.15, .9)
F('night', 9.7, .35); F('street40', 10.05, .8); F('alarms', 10.4, .55, .2); F('alarms', 10.9, .35, -.5)
F('wind', 14.3, .5); F('cityshow', 15.0, .7); F('cheer', 15.3, .45, -.3); F('cityshow', 17.0, .5, .3)
F('boomwave', 19.5, .95); F('leaves', 19.7, .6, .3); F('wind', 19.6, .45)
F('rattle', 22.25, .8); F('alarms', 22.25, .25, .4); F('cityshow', 22.25, .3); F('birds', 24.4, .8, -.2); F('birds', 25.4, .55, .3)
F('space6', 26.7, .6); F('chain', 26.85, .8); F('chain', 33.2, .6); F('space4', 33.05, .55); [F('chain', t, .45) for t in (34.05, 34.75, 35.45, 36.15)]
for t in (2.3, 5.4, 9.7, 14.3, 22.25, 24.4, 26.7): ev.append({"type": "whoosh", "t": t - .02, "gain": .4, "dur": .7})
for t in (3.3, 6.4, 18.75, 29.4): ev.append({"type": "whoosh", "t": t, "gain": .28, "dur": .9})
ev += [{"type": "boom", "t": 0, "gain": .35}, {"type": "rewind", "t": 1.3, "dur": 1.0, "gain": .6}, {"type": "mute", "start": 1.3, "end": 2.3},
       {"type": "impact", "t": 3.05, "gain": .25}, {"type": "boom", "t": 8.15, "gain": .3}, {"type": "mute", "start": 12.95, "end": 14.2}, {"type": "mute", "start": 32.85, "end": 33.15},
       {"type": "boom", "t": 15.0, "gain": .25}, {"type": "snapzoom", "t": 19.55, "gain": .6}, {"type": "impact", "t": 22.25, "gain": .25},
       {"type": "boom", "t": 26.85, "gain": .35}, {"type": "boom", "t": 33.2, "gain": .3}, {"type": "riser", "t": 34.2, "dur": 1.4, "gain": .3}, {"type": "boom", "t": 36.95, "gain": .3}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 53, "bpm": 124, "ints": [[0, .9], [1.3, .4], [2.3, .55], [3.05, .75], [6.35, .85], [9.7, .95], [12.9, .2], [14.3, .7], [18.75, .85], [22.25, .8], [26.7, .9], [29.35, .95], [32.8, .0], [33.15, .0], [33.2, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .36, "events": ev + [song]}, open(f"scripts/fireworks_cue{sfx}.json", "w"))
