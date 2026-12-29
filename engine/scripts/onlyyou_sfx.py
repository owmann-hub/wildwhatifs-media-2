# our own synthesized effects for "What if every human disappeared except you?" (all made in code: copyright-safe)
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2912)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/onlyyou_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def chirp(f0, f1, d): t = T(d); return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR)
# morning birds
x = np.zeros(int(10.5 * SR))
for b0 in np.sort(r.uniform(0, 10, 22)): i = int(b0 * SR); d = T(.12); fq = r.uniform(2800, 4400); x[i:i + len(d)] += np.sin(2 * np.pi * (fq + 900 * np.sin(2 * np.pi * 28 * d)) * d) * np.exp(-d * 22) * r.uniform(.4, 1)
w('birds', x, .28)
# traffic: engines passing (stops at the blink)
t = T(1.6); x = lp(N(t), 300) * 1.5 + np.sin(2 * np.pi * 52 * t) * 0.4 + bp(N(t), 800, 2500) * 0.15; w('traffic', fade(x, .3, .25), .4)
# the blink: soft reversed swell + bright pop
t = T(0.7); x = bp(N(t), 1500, 8000) * (t / 0.7) ** 3 * 0.8; x = np.concatenate([x, np.sin(2 * np.pi * 880 * T(.25)) * np.exp(-T(.25) * 18) * 0.6 + bp(N(T(.25)), 3000, 9000) * np.exp(-T(.25) * 30)]); w('blink', fade(x, .01, .05), .5)
# robot mower buzz
t = T(9.5); x = signal.sawtooth(2 * np.pi * 118 * t) * 0.3 + bp(N(t), 2000, 5000) * 0.1; x = bp(x, 90, 1600) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.6 * t)); w('mower', fade(x, .4, .6), .22)
# fender bender: crunch + glass tinkle
x = np.zeros(int(1.0 * SR)); d = T(.35); x[:len(d)] += lp(N(d), 1600) * np.exp(-d * 14) + np.sin(2 * np.pi * 70 * d) * np.exp(-d * 10)
for b0 in (0.06, 0.12, 0.2, 0.28): i = int(b0 * SR); dd = T(.1); x[i:i + len(dd)] += bp(N(dd), 4000, 9500) * np.exp(-dd * 40) * .4
w('bump', np.tanh(x * 1.4), .5)
# car alarm (two-tone whoop)
t = T(2.6); f = np.where((t * 2.5) % 1 < 0.5, 900, 1250); x = signal.square(2 * np.pi * np.cumsum(f) / SR) * 0.3; x = bp(x, 500, 3500); w('alarm', fade(x, .02, .3), .22)
# dogs: paw patter + barks
t = T(1.8); x = np.zeros(len(t))
for b0 in np.arange(0, 1.7, 0.055): i = int((b0 + r.uniform(0, .02)) * SR); d = T(.025); x[i:i + len(d)] += bp(N(d), 300, 2500) * np.exp(-d * 120) * r.uniform(.3, 1)
w('paws', x, .35)
for k, f0 in enumerate((520, 700, 380)):
    d = T(.22); env = np.exp(-d * 14) * np.minimum(1, d * 120); x = (signal.sawtooth(2 * np.pi * np.cumsum(f0 + 260 * np.exp(-d * 18)) / SR) * 0.6 + N(d) * 0.25) * env; x = bp(x, 250, 3000)
    x = np.concatenate([x, np.zeros(int(.12 * SR)), x * 0.8]); w(f'bark{k}', x, .45)
# echo of HELLO off the empty street: made later from the voice line in the cue (delayed copies)
# night crickets
t = T(4.2); x = np.zeros(len(t))
for c in range(3): f = 4200 + 300 * c; gate = (np.sin(2 * np.pi * (14 + c * 2) * t) > 0.3) * (np.sin(2 * np.pi * (0.7 + 0.2 * c) * t + c) > -0.2); x += np.sin(2 * np.pi * f * t) * gate * 0.3
w('crickets', fade(lp(x, 7000), .4, .5), .18)
# light switching off: relay clunk + hum cut
t = T(.35); x = lp(N(t), 900) * np.exp(-t * 40) + np.sin(2 * np.pi * 95 * t) * np.exp(-t * 25) * 0.8; w('clunk', x, .5)
t = T(1.4); f = 120 * np.exp(-t * 2.2) + 20; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.2) + signal.sawtooth(2 * np.pi * np.cumsum(f * 2) / SR) * 0.2 * np.exp(-t * 2); w('powerdown', fade(x, .01, .3), .55)
# distant power-down thumps for the city
x = np.zeros(int(2.2 * SR))
for b0 in (0.0, 0.38, 0.76, 1.14, 1.52): i = int(b0 * SR); d = T(.6); x[i:i + len(d)] += (np.sin(2 * np.pi * (60 * np.exp(-d * 5) + 30) * d) * np.exp(-d * 6) + lp(N(d), 400) * np.exp(-d * 9) * 0.5) * (1 - b0 * 0.2)
w('citythumps', x, .55)
# night wind
t = T(3.4); x = bp(N(t), 200, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.3 * t) ** 2); w('wind', fade(x, .5, .6), .2)
# paint roller squelch
t = T(2.6); x = bp(N(t), 600, 3500) * (np.abs(np.sin(2 * np.pi * 3 * t)) ** 2) * 0.8; w('roller', fade(x, .1, .3), .25)
# highway breeze + far crows
t = T(3.2); x = bp(N(t), 150, 900) * 0.6; i = int(1.2 * SR); d = T(.3); x[i:i + len(d)] += bp(signal.sawtooth(2 * np.pi * 620 * d) * np.exp(-d * 6), 400, 2500) * 0.6; w('breeze', fade(x, .4, .5), .18)
# hospital generator hum (fades, then a final clunk)
t = T(3.4); x = (signal.sawtooth(2 * np.pi * 50 * t) * 0.4 + np.sin(2 * np.pi * 100 * t) * 0.4) * (1 + 0.1 * np.sin(2 * np.pi * 7 * t)); x = lp(x, 600); x *= np.clip((3.15 - t) * 3, 0, 1); w('generator', fade(x, .5, .1), .2)
# coyotes: low growls + a far howl
t = T(2.8); x = bp(N(t), 90, 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.5 * t) ** 2); w('growl', fade(x, .3, .4), .3)
d = 1.6; t = T(d); f = 600 + 500 * np.sin(np.pi * t / d) - 150 * t; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) * np.sin(np.pi * t / d); w('howl', fade(x, .05, .3), .3)
# dog whine
t = T(.7); x = np.sin(2 * np.pi * np.cumsum(900 + 300 * np.sin(np.pi * t / .7)) / SR) * np.sin(np.pi * t / .7); w('whine', x, .22)
# match strike + fire whoomp + crackle
t = T(.5); x = bp(N(t), 2000, 9000) * np.exp(-t * 10) * (t < .3); w('match', x, .4)
t = T(1.2); x = lp(N(t), 500) * np.sin(np.pi * np.minimum(t / 1.2, 1)) ** 0.5 * np.exp(-t * 1.5) + np.sin(2 * np.pi * 45 * t) * np.exp(-t * 3) * 0.6; w('whoomp', fade(x, .02, .3), .5)
t = T(3.2); x = lp(N(t), 250) * 0.6
for b0 in np.sort(r.uniform(0, 3.1, 70)): i = int(b0 * SR); d = T(.02); x[i:i + len(d)] += bp(N(d), 1500, 7000) * np.exp(-d * 200) * r.uniform(.5, 2)
w('fire', fade(x, .2, .4), .35)
# space: soft airy hum
t = T(4.2); x = np.sin(2 * np.pi * 55 * t) * 0.4 + np.sin(2 * np.pi * 82.4 * t) * 0.25 + bp(N(t), 2000, 6000) * 0.08; w('space', fade(x, .6, 1.0), .4)
print('sfx ok')
