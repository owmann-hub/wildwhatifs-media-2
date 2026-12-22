import json
T = dict(l0=0.05, l1=2.75, l2=5.6, l3=8.6, l4=12.3, l5=16.0, l5w=18.0, l5c=19.8, l6=21.9, l7=25.2, l8=30.5, l9=34.6); TOT = 37.0
ev = [{"type": "vo", "file": f"audio/voice_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/voice_{n}.wav", "t": t, "gain": g})
F('choir', 0.0, .5); F('rattle', 6.1, .7); F('gasp', 6.15, .5); F('cheer', 6.7, .25); F('ring', 12.5, .5); F('gasp', 15.05, .5)
F('books', 19.9, .9); F('gasp', 19.85, .6); F('dogs', 22.2, .7); F('dogs', 23.4, .5); F('brakes', 26.3, .5); F('horns', 26.5, .6); F('horns', 27.7, .45)
F('choir', 31.6, .6); F('cheer', 32.6, .3); F('choir', 33.3, .6); F('choir', 34.8, .55)
for t in (2.7, 6.35, 8.5, 12.2, 14.0, 15.9, 21.7, 25.1, 30.4, 32.9): ev.append({"type": "whoosh", "t": t - .2, "gain": .25, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.2, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.7},
       {"type": "mute", "start": 17.95, "end": 19.75}, {"type": "snapzoom", "t": 19.8, "gain": .6}, {"type": "impact", "t": 6.05, "gain": .5}, {"type": "impact", "t": 25.95, "gain": .4},
       {"type": "mute", "start": 28.8, "end": 30.4}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 55, "bpm": 118, "ints": [[0, .9], [1.5, .4], [2.7, .55], [5.6, .75], [8.6, .8], [12.3, .85], [16, .7], [18, .25], [19.8, .9], [21.9, .9], [25.2, .95], [28.8, .3], [30.5, 1], [34.6, .9], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/voice_cue{sfx}.json", "w"))
