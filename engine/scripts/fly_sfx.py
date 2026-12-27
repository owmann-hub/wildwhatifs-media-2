# our own synthesized effects for the "What if you could fly?" video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2712)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/fly_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# liftoff: upward whoosh + soft thump
t = T(1.6); env = np.sin(np.pi * np.clip(t / 1.6, 0, 1)) ** 1.5; x = np.zeros(len(t))
for k in range(0, len(t), 2205): f = 300 + 2500 * (k / len(t)); s = slice(k, k + 2205); x[s] = bp(N(t[s]), f * 0.5, min(f * 2, 15000))
x = x * env + np.sin(2 * np.pi * (90 * np.exp(-t * 8) + 40) * t) * np.exp(-t * 6) * 0.8; w('lift', fade(x, .005, .3), .6)
# flight wind (loopable bed, pitch rises with speed)
t = T(8.0); x = bp(N(t), 200, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.31 * t)) + lp(N(t), 120) * 1.2; w('wind', fade(x, .8, 1.0), .5)
# high wind: thinner, hissier
t = T(8.0); x = hp(N(t), 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.23 * t) ** 2) * 0.7 + lp(N(t), 90) * 0.6; w('windhi', fade(x, .8, 1.0), .45)
# cloud: muffled wet rush + drips
t = T(2.2); x = lp(N(t), 900) * np.sin(np.pi * t / 2.2) ** 0.8
for b0 in np.arange(0.9, 2.05, 0.13): i = int((b0 + r.uniform(0, .05)) * SR); d = T(.05); f = r.uniform(900, 1700); x[i:i + len(d)] += np.sin(2 * np.pi * f * (1 + 2 * d) * d) * np.exp(-d * 70) * 1.6
w('cloud', fade(x, .1, .3), .55)
# chips bag crinkle + puff
t = T(1.8); x = np.zeros(len(t))
for b0 in np.arange(0.0, 1.7, 0.05): i = int((b0 + r.uniform(0, .03)) * SR); d = T(.03); x[i:i + len(d)] += hp(N(d), 2500) * np.exp(-d * 90) * r.uniform(.3, 1)
x += np.sin(2 * np.pi * (60 + 140 * np.clip(t / 1.6, 0, 1)) * t) * 0.25 * np.clip(t / 1.6, 0, 1); w('crinkle', fade(x, .01, .2), .5)
# ice crackle
x = np.zeros(int(2.0 * SR))
for b0 in np.arange(0.0, 1.9, 0.045): i = int((b0 + r.uniform(0, .03)) * SR); d = T(.04); x[i:i + len(d)] += bp(N(d), 3000, 12000) * np.exp(-d * 120) * r.uniform(.2, 1)
w('ice', x, .45)
# jet engine passing: rumble + whine with a doppler sweep
t = T(5.0); u = t / 5.0; pr = np.exp(-((u - 0.45) / 0.22) ** 2); f = 2800 * (1.1 - 0.25 * np.tanh((u - 0.45) * 6))
x = lp(N(t), 300) * 1.6 * pr + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.18 * pr + bp(N(t), 500, 4000) * 0.6 * pr; w('jet', fade(x, .3, .6), .6)
# vulture squawk (low raspy hiss-croak)
t = T(0.7); f0 = 230 * (1 - 0.3 * t); x = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t)); x = bp(x, 300, 3000) + bp(N(t), 1500, 5000) * 0.4; x *= np.sin(np.pi * t / 0.7) ** 0.6; w('squawk', x, .45)
# space: soft airy hum
t = T(6.0); x = np.sin(2 * np.pi * 55 * t) * 0.4 + np.sin(2 * np.pi * 82.4 * t) * 0.25 + bp(N(t), 2000, 6000) * 0.08; w('space', fade(x, .6, 1.0), .4)
# birds at the bus stop
x = np.zeros(int(3.0 * SR))
for b0 in (0.2, 0.5, 1.4, 1.6, 2.3): i = int(b0 * SR); d = T(.12); f = r.uniform(3000, 4200); x[i:i + len(d)] += np.sin(2 * np.pi * (f + 900 * np.sin(2 * np.pi * 30 * d)) * d) * np.exp(-d * 25)
w('birds', x, .3)
print('sfx ok')
