# our own synthesized effects for the black-hole-in-your-room video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2612)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/blackhole_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# black hole hum: deep wobbling drone + airy swirl
t = T(12.0); x = np.sin(2 * np.pi * 42 * t + 2 * np.sin(2 * np.pi * 0.7 * t)) * 0.8 + np.sin(2 * np.pi * 63 * t) * 0.3 + bp(N(t), 300, 2500) * (0.3 + 0.2 * np.sin(2 * np.pi * 0.9 * t)); w('hum', fade(x, .6, 1.0), .5)
# pop: black hole appears (implosion thump + reversed shimmer)
t = T(0.9); x = np.sin(2 * np.pi * (180 * np.exp(-t * 9) + 40) * t) * np.exp(-t * 5) + bp(N(t), 2000, 9000) * np.exp(-t * 14) * 0.5; w('pop', fade(x, .002, .3), .6)
# suck: rising noise sweep into the hole
t = T(1.4); env = np.sin(np.pi * t / 1.4) ** 1.2; x = np.zeros(len(t))
for k in range(0, len(t), 2205): f = 400 + 3000 * (k / len(t)); seg = slice(k, k + 2205); x[seg] = bp(N(t[seg]), f * 0.6, min(f * 1.8, 16000))
w('suck', fade(x * env, .05, .2), .5)
# clatter: furniture sliding / bumping
x = np.zeros(int(2.5 * SR))
for b0 in np.arange(0.05, 2.3, 0.17):
    d = T(.1); i = int((b0 + r.uniform(0, .05)) * SR); x[i:i + len(d)] += bp(N(d), 150, 2500) * np.exp(-d * 35) * r.uniform(.5, 1)
w('clatter', x, .5)
# game beeps (brother's game)
t = T(2.0); x = np.zeros(len(t))
for k, f in enumerate([660, 880, 990, 1320, 990, 880, 1320, 1760]): i = int(k * 0.22 * SR); d = T(.12); x[i:i + len(d)] += np.sign(np.sin(2 * np.pi * f * d)) * np.exp(-d * 18) * 0.4
w('game', x, .3)
# wind / pull roar outdoors
t = T(4.0); x = bp(N(t), 150, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * t)) + lp(N(t), 90) * 1.5; w('roar', fade(x, .4, .6), .55)
# radio beep (space station)
t = T(1.2); x = np.zeros(len(t)); d = T(.18); x[:len(d)] = np.sin(2 * np.pi * 1200 * d); x[int(.3 * SR):int(.3 * SR) + len(d)] = np.sin(2 * np.pi * 1200 * d); x += bp(N(t), 800, 3000) * 0.15; w('radio', fade(x, .005, .2), .35)
# planet groan: huge low rumble
t = T(6.0); x = lp(N(t), 70) * 2 + np.sin(2 * np.pi * (30 + 8 * t) * t) * 0.5; x *= np.minimum(1, t / 1.5); w('groan', fade(x, .1, .8), .6)
