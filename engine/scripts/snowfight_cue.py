import json
T = dict(l0=0.05, l1=3.2, l2=5.7, l3=9.0, l4=12.5, l5=15.7, l5b=17.35, l6=18.6, l7=22.0, l8=26.3, l9=29.2, l10=33.3, l11=35.3); TOT = 37.6
ev = [{"type": "vo", "file": f"audio/snowfight_{k}.wav", "t": t, **({"gain": 1.5} if k == 'l5b' else {})} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/snowfight_{n}.wav", "t": t, "gain": g})
F('volley', 0.0, .4); F('scrape', 3.3, .4); F('scrape', 4.6, .3); F('toss', 5.1, .4); F('splat', 6.1, 1.0); F('cheer', 7.5, .35); F('toss', 7.7, .4)
F('volley', 9.0, .45); F('volley', 12.5, .5); F('cheer', 12.6, .3); F('volley', 14.4, .45); F('plow', 15.3, .55); F('plowscrape', 15.9, .45); F('cheer', 16.6, .35)
F('volley', 18.0, .35); F('scrape', 22.1, .45); F('scrape', 23.3, .4); F('crack', 26.9, .5); F('windnight', 26.2, .35); F('volley', 26.3, .3); F('clonk', 27.35, 1.0); F('volley', 29.3, .5); F('volley', 33.0, .4); F('volley', 34.9, .45)
for t in (3.0, 6.25, 9.0, 12.45, 18.5, 21.9, 26.2, 29.1, 33.2, 35.2): ev.append({"type": "whoosh", "t": t - .2, "gain": .25, "dur": .5})
ev += [{"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.45, "gain": .6}, {"type": "mute", "start": 1.5, "end": 2.95}, {"type": "snapzoom", "t": 17.3, "gain": .6}, {"type": "mute", "start": 17.25, "end": 17.95}, {"type": "mute", "start": 24.5, "end": 26.15}, {"type": "impact", "t": 6.1, "gain": .5}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 52, "bpm": 132, "ints": [[0, .9], [1.5, .4], [3, .55], [5.7, .75], [9, .85], [12.5, .9], [15.7, 1], [17.3, .5], [18, .9], [22, .85], [24.5, .3], [26.2, .6], [29.1, .95], [33.3, .8], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/snowfight_cue{sfx}.json", "w"))
