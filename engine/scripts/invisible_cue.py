import json
T = dict(l0=0.05, l1=2.75, l2=6.85, l3=10.0, l4=13.6, l5=18.0, l6=21.8, l7=25.4, l8=28.5, l9=33.0); TOT = 35.6
ev = [{"type": "vo", "file": f"audio/invisible_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/invisible_{n}.wav", "t": t, "gain": g})
F('crowd', 0.0, .35); F('rain', 0.0, .25); F('brush', 2.75, .45); F('vanish', 4.1, .8); F('brush', 5.8, .45); F('crunch', 10.0, .7)
for t0 in (10.35, 11.35, 12.35): F('gulp', t0 + 0.65, .55)
F('thud', 16.0, .8); F('gasp', 16.45, .5); F('rain', 17.9, .55); F('rain', 21.6, .35); F('shutter', 22.6, .6); F('jingle', 25.4, .6)
F('crowd', 28.3, .55); F('drone', 28.3, .35); F('rain', 28.3, .3)
for t in (6.85, 9.9, 13.4, 17.8, 21.6, 25.4, 28.3): ev.append({"type": "whoosh", "t": t - .2, "gain": .25, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.2, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.7},
       {"type": "snapzoom", "t": 16.5, "gain": .6}, {"type": "mute", "start": 31.2, "end": 32.9}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 62, "bpm": 114, "ints": [[0, .9], [1.5, .4], [2.7, .55], [4.2, .7], [10.0, .75], [13.6, .8], [18.0, .7], [21.8, .85], [25.4, .9], [28.5, 1], [31.2, .3], [33.0, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/invisible_cue{sfx}.json", "w"))
