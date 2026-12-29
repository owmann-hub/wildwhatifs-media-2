import json
T = dict(l0=0.05, l1=2.3, l2=4.9, l3a=7.8, l3b=8.65, l3c=9.4, l4=12.5, l5=16.35, l6=19.3, l7=22.45, l8=26.4, l9=29.75, l10=31.7, l11=34.25); TOT = 36.0
ev = [{"type": "vo", "file": f"audio/onlyyou_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g, p=0: ev.append({"type": "file", "file": f"audio/onlyyou_{n}.wav", "t": t, "gain": g, "pan": p})
F('space', 0.0, .5); F('birds', 2.3, .5); F('traffic', 2.3, .6, -.3); F('mower', 2.3, .45, .4); F('blink', 3.0, .8)
F('bump', 6.0, .8, .3); F('alarm', 6.05, .5, .3); F('bump', 7.0, .55, -.5); F('bump', 8.6, .6, .5)
for d, g in ((0.45, .32), (0.95, .17), (1.5, .08)): F('l3b', T['l3b'] + d, g, (-.4 if d < 1 else .4))
F('paws', 9.5, .7); F('bark0', 9.8, .6, -.3); F('bark1', 10.3, .55, .3); F('bark2', 10.8, .5, -.1)
F('crickets', 12.5, .55); F('wind', 12.5, .4)
for i in range(10): F('clunk', 14.45 + i * 0.25, .35 + .02 * i, (i % 3 - 1) * .4)
F('clunk', 15.2, .6); F('powerdown', 15.85, .75)
F('wind', 16.35, .5); F('citythumps', 17.3, .8)
F('breeze', 19.3, .6); F('roller', 19.4, .7, .2)
F('wind', 22.45, .45); F('generator', 22.45, .7, .3); F('clunk', 25.6, .8); F('powerdown', 25.6, .6)
F('crickets', 26.4, .45); F('growl', 26.5, .7, -.3); F('howl', 27.6, .45, .5); F('whine', 28.6, .5); F('growl', 28.9, .5, .3)
F('match', 29.75, .7); F('whoomp', 30.0, .8); F('fire', 30.1, .7); F('wind', 30.0, .2)
F('space', 33.1, .6); F('blink', 32.3, .3)
for t in (12.5, 16.35, 19.3, 22.45, 26.4, 29.75, 32.3): ev.append({"type": "whoosh", "t": t - .02, "gain": .4, "dur": .7})
for t in (4.9, 9.45, 31.0): ev.append({"type": "whoosh", "t": t, "gain": .25, "dur": .9})
ev += [{"type": "boom", "t": 0, "gain": .35}, {"type": "rewind", "t": 1.3, "dur": 1.0, "gain": .6}, {"type": "mute", "start": 1.3, "end": 2.3},
       {"type": "boom", "t": 3.55, "gain": .22}, {"type": "impact", "t": 8.65, "gain": .3}, {"type": "mute", "start": 11.15, "end": 12.35},
       {"type": "boom", "t": 17.35, "gain": .3}, {"type": "snapzoom", "t": 21.7, "gain": .6}, {"type": "boom", "t": 25.6, "gain": .3},
       {"type": "riser", "t": 32.3, "dur": 1.3, "gain": .3}, {"type": "mute", "start": 32.1, "end": 33.1}, {"type": "boom", "t": 33.1, "gain": .45}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 50, "bpm": 116, "ints": [[0, .9], [1.3, .4], [2.3, .5], [3.55, .75], [8.6, .85], [11.15, .2], [12.4, .6], [16.35, .75], [19.3, .8], [22.45, .7], [26.4, .85], [29.75, .9], [32.3, .3], [33.1, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .34, "events": ev + [song]}, open(f"scripts/onlyyou_cue{sfx}.json", "w"))
