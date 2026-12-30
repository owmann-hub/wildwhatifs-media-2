# our own synthesized effects for "What if fireworks were 1,000 times stronger?" (all made in code with numpy/scipy: copyright-safe)
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(3012)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/fireworks_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def crackle(d, n, f1=1800, f2=8000, k=180):
    x = np.zeros(int(d * SR))
    for b0 in np.sort(r.uniform(0, d - .03, n)): i = int(b0 * SR); dd = T(.025); x[i:i + len(dd)] += bp(N(dd), f1, f2) * np.exp(-dd * k) * r.uniform(.3, 1.4)
    return x
def bang(d=1.8, f0=60, bright=0.5):
    t = T(d); x = lp(N(t), 900) * np.exp(-t * 6) * 1.2 + np.sin(2 * np.pi * np.cumsum(f0 * np.exp(-t * 1.5) + 22) / SR) * np.exp(-t * 3) * 1.0 + bp(N(t), 1500, 6000) * np.exp(-t * 18) * bright
    return np.tanh(x * 1.5)
# street night ambience: crickets + far party murmur
t = T(9.0); x = np.zeros(len(t))
for c0 in np.arange(0, 8.8, 0.33): i = int((c0 + r.uniform(0, .05)) * SR); d = T(.06); x[i:i + len(d)] += np.sin(2 * np.pi * 4300 * d) * (np.sin(2 * np.pi * 45 * d) > 0) * np.exp(-d * 30) * 0.4
x += bp(N(t), 250, 1400) * 0.25 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * t)); w('night', fade(x, .4, .6), .25)
# sparkler: fizzing hiss + fast crackle (2.4 s)
t = T(2.5); x = bp(N(t), 3000, 11000) * 0.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 13 * t)) + crackle(2.5, 260, 2500, 10000, 260) * 1.2; w('sparkler', fade(x, .05, .4), .45)
# fuse hiss
t = T(0.6); x = bp(N(t), 2500, 9000) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * t)); w('fuse', fade(x, .02, .1), .3)
# rocket launch: thump + rising whistle
t = T(1.9); f = 900 + 1800 * (t / 1.9) ** 0.7; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 * np.minimum(1, t * 8) * np.exp(-t * 0.4) + bp(N(t), 2000, 7000) * 0.3 * np.exp(-t * 1.0)
th = T(.2); x[:len(th)] += lp(N(th), 400) * np.exp(-th * 25) * 1.5; w('launch', fade(x, .005, .3), .45)
# the big burst above the clouds: bang + long crackle tail
x = np.concatenate([bang(1.2, 55, .8), np.zeros(int(1.6 * SR))]); x[int(.3 * SR):int(.3 * SR) + int(2.4 * SR)] += crackle(2.4, 420) * 0.6; w('burst', x, .7)
# the street's 40 rockets: many thumps + whistles + pops over 2.8 s
x = np.zeros(int(3.4 * SR))
for k in range(40):
    i = int((k * 0.065 + r.uniform(0, .2)) * SR); d = T(.12); x[i:i + len(d)] += lp(N(d), 500) * np.exp(-d * 30) * 0.8
    j = i + int(0.7 * SR); b = bang(0.5, 70 + r.uniform(0, 40), .6) * r.uniform(.4, .9); x[j:j + len(b)] += b[:len(x) - j]
x = x[:int(2.9 * SR)]; x[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR)); w('street40', np.tanh(x * 0.8), .7)
# car alarms: three different alarm patterns (two-tone, siren sweep, chirp) layered
t = T(2.5); a1 = signal.square(2 * np.pi * np.cumsum(np.where((t * 2.5) % 1 < .5, 900, 1250)) / SR); a2 = np.sin(2 * np.pi * np.cumsum(700 + 500 * np.abs(signal.sawtooth(2 * np.pi * 1.4 * t, .5))) / SR); a3 = signal.square(2 * np.pi * 1600 * t) * ((t * 8) % 1 < .5)
x = bp(a1 * .3 + a2 * .35 + a3 * .15, 500, 4000); w('alarms', fade(x, .05, .5), .3)
# hill: wind + far city show (distant thuds + crackle), crowd cheers
t = T(4.6); x = bp(N(t), 150, 800) * 0.4; w('wind', fade(x, .5, .5), .2)
x = np.zeros(int(4.6 * SR))
for k in range(28): i = int(r.uniform(0, 4.2) * SR); b = lp(bang(0.6, 60, .2), 600) * r.uniform(.3, .8); x[i:i + len(b)] += b[:len(x) - i]
x += crackle(4.6, 500, 1500, 6000, 120) * 0.25; w('cityshow', fade(x, .3, .4), .45)
t = T(3.0); x = bp(N(t), 400, 2500) * (0.5 + 0.5 * np.sin(np.pi * np.minimum(t / 3, 1))) * (1 + 0.3 * np.sin(2 * np.pi * 6 * t)); w('cheer', fade(x, .4, .8), .2)
# THE BOOM: deep pressure wave + rumble + debris rustle
t = T(3.2); x = np.sin(2 * np.pi * np.cumsum(38 * np.exp(-t * 0.5) + 14) / SR) * np.exp(-t * 1.0) * 1.2 + lp(N(t), 220) * np.exp(-t * 0.9) * 1.0 + bp(N(t), 1000, 5000) * np.exp(-t * 2.5) * 0.25
w('boomwave', np.tanh(x * 1.8), .8)
t = T(2.4); x = bp(N(t), 2000, 7000) * np.exp(-t * 1.2) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)); w('leaves', fade(x, .05, .5), .3)
# window rattle: many small glassy buzzes
x = np.zeros(int(2.3 * SR)); tt = T(2.3)
for k in range(9): f = r.uniform(25, 45); x += bp(N(tt), 2500 + k * 300, 3200 + k * 300) * (np.sin(2 * np.pi * f * tt + k) > 0.6) * np.exp(-tt * 0.6) * 0.4
x += np.sin(2 * np.pi * 31 * tt) * np.exp(-tt * 1.0) * 0.3; w('rattle', fade(x, .02, .4), .4)
# birds: dawn chorus at midnight (several chirpy songbirds)
x = np.zeros(int(2.6 * SR))
for b0 in np.sort(r.uniform(0, 2.4, 34)): i = int(b0 * SR); d = T(r.uniform(.06, .16)); fq = r.uniform(2600, 4800); x[i:i + len(d)] += np.sin(2 * np.pi * np.cumsum(fq + 1200 * np.sin(2 * np.pi * r.uniform(15, 35) * d)) / SR) * np.exp(-d * 14) * r.uniform(.4, 1)
w('birds', fade(x, .05, .3), .3)
# space: airy hum + shimmering distant crackle for the blooms
t = T(10.5); x = np.sin(2 * np.pi * 55 * t) * 0.35 + np.sin(2 * np.pi * 82.4 * t) * 0.22 + bp(N(t), 2000, 6000) * 0.05 + crackle(10.5, 900, 4000, 11000, 400) * 0.18; w('space', fade(x, .6, 1.0), .4)
# soft "thump-chain" when every city goes off at once (low, distant)
x = np.zeros(int(2.0 * SR))
for k in range(18): i = int(k * 0.06 * SR); b = lp(bang(0.8, 50, .1), 300) * (1 - k / 22); x[i:i + len(b)] += b[:len(x) - i]
w('chain', fade(x, .005, .4), .55)
t = T(5.9); x = np.sin(2 * np.pi * 55 * t) * 0.35 + np.sin(2 * np.pi * 82.4 * t) * 0.22 + bp(N(t), 2000, 6000) * 0.05 + crackle(5.9, 500, 4000, 11000, 400) * 0.18; w('space6', fade(x, .5, .5), .4)
t = T(1.7); x = np.sin(2 * np.pi * 55 * t) * 0.35 + np.sin(2 * np.pi * 82.4 * t) * 0.22 + crackle(1.7, 150, 4000, 11000, 400) * 0.18; w('spaceh', fade(x, .02, .4), .4)
t = T(4.0); x = np.sin(2 * np.pi * 55 * t) * 0.35 + np.sin(2 * np.pi * 82.4 * t) * 0.22 + bp(N(t), 2000, 6000) * 0.05 + crackle(4.0, 400, 4000, 11000, 400) * 0.18; w('space4', fade(x, .3, .05), .4)
print('sfx ok')
