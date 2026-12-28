# our own synthesized effects for "What if the Earth stopped spinning?"
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2812)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/earthstops_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# jolt: deep thud + clatter of the bowl and spoon
t = T(1.0); x = np.sin(2 * np.pi * (70 * np.exp(-t * 6) + 35) * t) * np.exp(-t * 7) * 1.2
for b0 in (0.05, 0.12, 0.2, 0.31, 0.45): i = int(b0 * SR); d = T(.08); x[i:i + len(d)] += bp(N(d), 2500, 9000) * np.exp(-d * 60) * r.uniform(.4, .9)
w('jolt', fade(x, .002, .2), .6)
# winds: breeze, gale, hurricane, roar
for name, dur, lo, hi, g in (('breeze', 4, 300, 1500, .25), ('gale', 4, 250, 2500, .4), ('storm', 8, 150, 3500, .5), ('roar', 10, 80, 4000, .55)):
    t = T(dur); x = bp(N(t), lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.37 * t) ** 2) + lp(N(t), 120) * (1.4 if name in ('storm', 'roar') else 0.5)
    if name == 'storm': x += bp(N(t), 600, 900) * 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * t))  # howl
    w(name, fade(x, .6, .8), g)
# flapping laundry
t = T(3.0); x = bp(N(t), 300, 3000) * (np.abs(np.sin(2 * np.pi * 7 * t)) ** 3); w('flap', fade(x, .1, .3), .35)
# metal clank + trampoline twang
t = T(1.2); x = (np.sin(2 * np.pi * 180 * t) + 0.6 * np.sin(2 * np.pi * 523 * t) + 0.4 * np.sin(2 * np.pi * 1187 * t)) * np.exp(-t * 4) + bp(N(t), 2000, 8000) * np.exp(-t * 30)
w('clank', x, .45)
# car tumble: crunches
x = np.zeros(int(2.2 * SR))
for b0 in (0.0, 0.45, 0.8, 1.3, 1.7): i = int(b0 * SR); d = T(.35); x[i:i + len(d)] += (lp(N(d), 1800) * np.exp(-d * 12) + np.sin(2 * np.pi * 60 * d) * np.exp(-d * 9)) * r.uniform(.6, 1)
w('crunch', np.tanh(x * 1.5), .55)
# house creak + rip
t = T(2.0); f = 90 + 40 * np.sin(2 * np.pi * 0.7 * t); x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 11 * t))); x = bp(x, 100, 1200) * np.sin(np.pi * t / 2) + bp(N(t), 300, 3000) * np.clip((t - 0.9) * 3, 0, 1) * np.exp(-np.clip(t - 1.2, 0, 9) * 3)
w('creak', fade(x, .05, .3), .5)
# birds in the garden
x = np.zeros(int(3.5 * SR))
for b0 in (0.2, 0.5, 1.3, 1.5, 2.4, 2.9): i = int(b0 * SR); d = T(.12); fq = r.uniform(3000, 4200); x[i:i + len(d)] += np.sin(2 * np.pi * (fq + 900 * np.sin(2 * np.pi * 30 * d)) * d) * np.exp(-d * 25)
w('birds', x, .3)
# space: soft airy hum
t = T(6.0); x = np.sin(2 * np.pi * 55 * t) * 0.4 + np.sin(2 * np.pi * 82.4 * t) * 0.25 + bp(N(t), 2000, 6000) * 0.08; w('space', fade(x, .6, 1.0), .4)
# water rush for the oceans
t = T(3.2); x = lp(N(t), 1400) * np.sin(np.pi * t / 3.2) ** 0.7 + bp(N(t), 2500, 7000) * 0.3 * np.sin(np.pi * t / 3.2); w('rush', fade(x, .2, .4), .5)
print('sfx ok')
