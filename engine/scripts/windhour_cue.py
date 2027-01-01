import json
T = dict(l0=0.05, l1=2.3, l2=5.3, l3=8.1, l4=11.0, l5=14.05, l6=18.3, l7=22.55, l8=26.05, l9=30.3, l10=34.9); TOT = 38.4
ev = [{"type": "vo", "file": f"audio/windhour_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g, p=0: ev.append({"type": "file", "file": f"audio/windhour_{n}.wav", "t": t, "gain": g, "pan": p})
F('windbed', 0.0, .9); F('space', 0.0, .55); F('kite', 2.3, .45, .3); F('bins', 8.4, .6, .35); F('tree', 11.15, .85, .3)
F('city', 14.05, .6); F('thunder', 15.0, .7, -.3); F('rip', 15.4, .5, .4); F('rip', 16.0, .45, -.2); F('metal', 16.2, .6, .3); F('thunder', 17.1, .55, .3)
F('roof', 18.9, .95); F('thunder', 20.2, .6, -.2)
for i, t in enumerate((24.15, 24.35, 24.55, 24.8, 25.0, 25.25, 25.5, 25.75)): F('flyby', t, .55, (-1) ** i * .5)
F('sonic', 26.15, .95); F('glass', 26.5, .7, -.2); F('glass', 27.6, .6, .3); F('sonic', 27.1, .5); F('thunder', 27.4, .45); F('space', 30.3, .8)
for t in (2.25, 5.3, 8.1, 11.0, 14.05, 18.3, 22.55, 24.1, 26.05, 30.3): ev.append({"type": "whoosh", "t": t - .02, "gain": .45, "dur": .7})
for t in (6.4, 9.6, 12.2, 16.3, 29.0, 32.5, 36.0): ev.append({"type": "whoosh", "t": t, "gain": .28, "dur": .9})
ev += [{"type": "boom", "t": 0, "gain": .35}, {"type": "rewind", "t": 1.5, "dur": 0.7, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.2},
       {"type": "snapzoom", "t": 8.9, "gain": .55}, {"type": "impact", "t": 12.2, "gain": .25}, {"type": "boom", "t": 14.1, "gain": .3}, {"type": "boom", "t": 19.3, "gain": .35},
       {"type": "mute", "start": 21.0, "end": 22.45}, {"type": "impact", "t": 22.6, "gain": .25}, {"type": "riser", "t": 30.3, "dur": 1.6, "gain": .3}, {"type": "boom", "t": 30.35, "gain": .4}, {"type": "impact", "t": 34.9, "gain": .2}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 52, "bpm": 124, "ints": [[0, .95], [1.5, .4], [2.2, .45], [5.3, .6], [8.1, .75], [11.0, .8], [14.05, .9], [18.3, .85], [20.9, .1], [22.5, .2], [22.55, .85], [26.05, .95], [30.3, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/windhour_cue{sfx}.json", "w"))
print('cue ok')
