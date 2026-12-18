import json
T = dict(l0=0.05, l1=2.95, l2=5.65, l3=8.1, l4=11.25, l5=14.55, l6=18.45, l7=22.85, l8=28.2, l9=30.9, l10=35.3); ST = 26.8; TOT = 37.0
HOP = 5.2; DUNK = 8.35; BRAKE = 15.6; CRASH = 17.45; BUMP = 19.8; LANDT = 22.2; CAT0 = 23.6; CAT1 = 25.6; LAUNCH = 35 - (2 * 23 / 1.62) ** .5
ev = [{"type": "vo", "file": f"audio/moonstreet_{k}.wav", "t": t} for k, t in T.items()]
F = lambda n, t, g: ev.append({"type": "file", "file": f"audio/moonstreet_{n}.wav", "t": t, "gain": g})
F('float', HOP, .6); F('float', DUNK, .55); F('rim', DUNK + 1.5, .6); F('rim', DUNK + 2.3, .35); F('hump', 13.5, .5); F('horn', 14.7, .35); F('slide', BRAKE, .5); F('fruit', CRASH, .9); F('hump', BUMP, .9); F('float', BUMP + .1, .45); F('hump', LANDT, 1.0); F('float', CAT0, .6); F('coo', CAT1 + .15, .7); F('coo', 27.5, .25); F('boing', LAUNCH, .9); F('float', LAUNCH + .2, .5)
for k in range(5): ev.append({"type": "tick", "t": 32.0 + k, "gain": .5, "f": 1500})
for t in (T['l3'], T['l4'], T['l5'], T['l6'], T['l7'], T['l8']): ev.append({"type": "whoosh", "t": t, "gain": .2, "dur": .5})
ev += [{"type": "impact", "t": CRASH, "gain": .4}, {"type": "boom", "t": 0, "gain": .25}, {"type": "rewind", "t": 1.5, "dur": 1.4, "gain": .7}, {"type": "mute", "start": 1.5, "end": 2.9}, {"type": "snapzoom", "t": ST, "gain": .5}, {"type": "mute", "start": ST - .02, "end": T['l8'] - .1},
  {"type": "amb", "kind": "city", "start": 2.9, "end": TOT, "gain": .025}]
for gain, sfx in ((.3, ''), (0, '_nomusic')):
    song = {"type": "song", "start": 0, "end": TOT, "key": 55, "bpm": 112, "ints": [[0, .9], [1.5, .3], [2.95, .55], [5.2, .7], [8.1, .75], [11.2, .75], [14.5, .9], [18.4, .9], [22.8, .9], [26.8, .15], [28.2, .8], [30, 1], [TOT, 1]]}
    json.dump({"total": TOT, "music_gain": gain, "sfx_gain": .4, "events": ev + [song]}, open(f"scripts/moonstreet_cue{sfx}.json", "w"))
