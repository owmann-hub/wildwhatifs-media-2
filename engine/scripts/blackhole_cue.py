import json
T = dict(l0=0.05, l1=2.75, l2=5.55, l3=9.35, l4=13.6, l5=17.1, l6=20.5, l7=24.6, l8=29.0, l9=33.0); TOT = 35.2
ev = [{"type": "vo", "file": f"audio/blackhole_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/blackhole_{n}.wav", "t": t, "gain": g})
F('groan', 0.0, .5); F('pop', 3.1, .9); F('hum', 3.3, .45); F('suck', 4.6, .5); F('suck', 6.4, .5); F('suck', 7.8, .5); F('game', 9.6, .5); F('clatter', 9.9, .6); F('game', 11.6, .5); F('suck', 10.5, .5)
F('roar', 13.35, .7); F('clatter', 13.9, .6); F('suck', 14.6, .6); F('roar', 16.9, .6); F('suck', 17.8, .6); F('hum', 20.3, .4); F('radio', 22.4, .7); F('hum', 24.4, .45); F('suck', 26.0, .5); F('groan', 28.9, .8)
for t in (13.35, 16.9, 20.3, 24.4): ev.append({"type": "whoosh", "t": t - .1, "gain": .3, "dur": .6})
ev += [{"type": "boom", "t": 0, "gain": .3}, {"type": "rewind", "t": 1.55, "dur": 1.15, "gain": .6}, {"type": "mute", "start": 1.55, "end": 2.7},
       {"type": "snapzoom", "t": 12.75, "gain": .6}, {"type": "boom", "t": 29.0, "gain": .45}, {"type": "riser", "t": 29.0, "dur": 2.0, "gain": .3}, {"type": "mute", "start": 31.4, "end": 32.9}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 50, "bpm": 118, "ints": [[0, .9], [1.55, .4], [2.7, .55], [3.1, .7], [5.55, .75], [9.35, .8], [13.35, .9], [16.9, .9], [20.3, .75], [24.4, .85], [29.0, 1], [31.4, .3], [33.0, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/blackhole_cue{sfx}.json", "w"))
