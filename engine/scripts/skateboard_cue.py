import json
T = dict(l0=0.05, l1=3.4, l2=5.3, l3=7.55, l4=10.55, l5=14.2, l5b=15.6, l6=17.0, l7=19.5, l8=23.6, l9=29.0, l10=33.05, l11=35.75); TOT = 37.6
ev = [{"type": "vo", "file": f"audio/skateboard_{k}.wav", "t": t, **({"gain": 1.5} if k == 'l5b' else {})} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/skateboard_{n}.wav", "t": t, "gain": g})
F('roll', 3.0, .3); F('push', 3.1, .5); F('push', 4.1, .5); F('cheer', 5.2, .35); F('bell', 5.6, .25); F('wind', 7.5, .25); F('shutter', 9.35, 1.0); F('wind', 10.5, .4); F('scrape', 15.62, 1.0); F('taps', 16.3, .6); F('train', 16.95, .6); F('wind', 19.4, .25)
F('sonic', 21.9, 1.3); F('sand', 21.95, .7); F('pops', 26.15, .9); F('ding', 27.0, .5); F('wind', 23.5, .25); F('lift', 28.95, .8)
for i, t in enumerate((34.35, 35.0, 35.5, 35.95, 36.4, 36.8, 37.2)): F('tap', t, .9 if i == 0 else .4)
for t in (5.3, 7.5, 10.5, 17.0, 19.45, 23.55, 30.2): ev.append({"type": "whoosh", "t": t, "gain": .25, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.45, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.95}, {"type": "snapzoom", "t": 15.64, "gain": .6}, {"type": "mute", "start": 15.5, "end": 16.3}, {"type": "mute", "start": 21.3, "end": 21.95}, {"type": "mute", "start": 27.55, "end": 28.9}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 60, "bpm": 126, "ints": [[0, .9], [1.5, .4], [3, .65], [5.3, .8], [10.5, .9], [14.2, .6], [16.3, .95], [21.3, 1], [22, .8], [23.6, .9], [27.5, .4], [28.9, .9], [30.3, .75], [34, .95], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/skateboard_cue{sfx}.json", "w"))
