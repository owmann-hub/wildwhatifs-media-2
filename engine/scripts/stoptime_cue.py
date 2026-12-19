import json
T = dict(l0=0.05, l1=2.72, l2=5.1, l3=8.5, l4=11.85, l5=15.95, l6=20.3, l7=23.85, l8=29.0, l9=31.35, l10=33.22); ST = 10.4; CL = 4.3; PL = 30.0; CL2 = 33.35; TOT = 35.6
ev = [{"type": "vo", "file": f"audio/stoptime_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/stoptime_{n}.wav", "t": t, "gain": g})
F('rain', 2.75, .22); F('splash', 3.8, .5); F('rain', PL, .22)
for c in (CL, CL2): F('click', c, .9); F('brake', c + .03, .7)
F('click', PL, .9); F('go', PL, .5); F('splash', PL + .25, .9); F('cake', PL + .5, .9); F('splash', CL2 - .5, .6); F('boxes', 12.05, .5); F('steps', 16.0, .5); F('steps', 18.0, .35); F('spark', 21.8, .45); F('pop', 27.0, .4); F('pop', 8.5, .3)
for t in (T['l4'], T['l5'], T['l6'], T['l7'], T['l8']): ev.append({"type": "whoosh", "t": t, "gain": .2, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.2, "gain": .7}, {"type": "mute", "start": 1.5, "end": 2.7}, {"type": "snapzoom", "t": ST, "gain": .5}, {"type": "mute", "start": ST - .02, "end": 11.7},
  {"type": "amb", "kind": "city", "start": 2.75, "end": CL, "gain": .04}, {"type": "amb", "kind": "city", "start": PL, "end": CL2, "gain": .04}, {"type": "amb", "kind": "wind", "start": 15.9, "end": 20.2, "gain": .03}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 57, "bpm": 120, "ints": [[0, .9], [1.5, .3], [2.75, .6], [4.25, .75], [4.35, .5], [5.1, .65], [8.4, .55], [10.4, .15], [11.8, .85], [15.9, .9], [20.2, .95], [23.8, .8], [29, .9], [30, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/stoptime_cue{sfx}.json", "w"))
