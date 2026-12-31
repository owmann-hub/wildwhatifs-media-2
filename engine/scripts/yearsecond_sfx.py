# our own synthesized effects for "What if every year passed in one second?" (all made in code with numpy/scipy: copyright-safe)
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(3112)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/yearsecond_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# clock tick-tock (3 ticks before midnight)
t = T(2.6); x = np.zeros(len(t))
for k, c0 in enumerate(np.arange(0.05, 2.5, 0.5)): i = int(c0 * SR); d = T(.04); x[i:i + len(d)] += bp(N(d), 2500 if k % 2 else 3400, 7000) * np.exp(-d * 160)
w('tick', x, .6)
# midnight: party horn + cheer burst + a bell
t = T(1.6); f = 440 + 30 * np.sin(2 * np.pi * 6 * t); horn = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 1.2) * 0.4; horn = lp(horn, 2500)
bell = sum(np.sin(2 * np.pi * fr * t) * np.exp(-t * dc) * a for fr, dc, a in ((880, 2.5, .5), (1760, 4, .25), (2637, 6, .15)))
cheer = bp(N(t), 400, 3000) * (1 - np.exp(-t * 8)) * np.exp(-t * 1.5) * 0.8
w('midnight', fade(horn + bell + cheer, .01, .3), .7)
# seasons strobe: one gust of wind + snow hiss per second (a year a second)
t = T(9.5); g = 0.5 + 0.5 * np.sin(2 * np.pi * 1.0 * t - 1.5); x = bp(N(t), 250, 1800) * g ** 2 + hp(N(t), 5000) * 0.15 * (g > 0.85)
w('seasons', fade(x, .3, .6), .5)
# a car zooming off (doppler)
t = T(1.6); f = 180 * (1 + 0.25 * np.tanh((0.6 - t) * 6)); eng = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR); x = (lp(eng, 1200) + bp(N(t), 300, 2000) * 0.5) * np.exp(-((t - 0.55) ** 2) / 0.18)
w('zoom', x, .7)
# towers shooting up: low rumble + rising grind + glassy shimmer
t = T(3.6); x = lp(N(t), 120) * 2 * (1 - np.exp(-t * 3)) * np.exp(-np.maximum(0, t - 2.6) * 2) + (bp(N(t), 200, 900) * (1 - t / 3.6) + bp(N(t), 700, 2100) * (t / 3.6)) * 0.5 * np.sin(np.pi * t / 3.6)
x += sum(np.sin(2 * np.pi * fr * t) * 0.05 * np.sin(np.pi * t / 3.6) for fr in (1320, 1980, 2640))
w('towers', fade(np.tanh(x * 1.4), .05, .5), .8)
# tourist crowd murmur + camera shutters
t = T(3.0); x = bp(N(t), 300, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t) ** 2) * 0.5
for c0 in r.uniform(0, 2.9, 14): i = int(c0 * SR); d = T(.06); x[i:i + len(d)] += bp(N(d), 2000, 9000) * np.exp(-d * 90) * 1.6
w('crowd', fade(x, .2, .4), .55)
# night: soft wind + a sparkling twinkle (stars moving)
t = T(4.4); x = lp(N(t), 400) * 0.4
for c0 in np.arange(0.3, 3.8, 0.27): i = int(c0 * SR); d = T(.5); fr = r.choice([1568, 1760, 2093, 2349, 2637]); x[i:i + len(d)] += np.sin(2 * np.pi * fr * d) * np.exp(-d * 7) * 0.25
w('stars', fade(x, .3, .6), .5)
# ice age: deep creak + grinding + cracks
t = T(4.6); x = lp(N(t), 90) * 1.6 + bp(N(t), 60, 300) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.4 * t)) * 1.2
for c0 in (0.6, 1.3, 2.4, 3.1, 3.6, 4.1): i = int(c0 * SR); d = T(.35); x[i:i + len(d)] += bp(N(d), 800, 5000) * np.exp(-d * 14) * 2.2
creak = np.sin(2 * np.pi * np.cumsum(70 + 40 * np.sin(2 * np.pi * 0.7 * t)) / SR) * 0.3; x += lp(creak * (np.sin(2 * np.pi * 0.35 * t) > 0.3), 800)
w('ice', fade(np.tanh(x), .1, .5), .85)
# space: wide drone + a slow continental grind
t = T(8.2); x = sum(np.sin(2 * np.pi * fr * t + r.uniform(0, 6)) * a for fr, a in ((55, .5), (82.5, .35), (110, .25), (165, .12))) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t)); x += lp(N(t), 60) * 0.6 * np.exp(-((t - 3.2) ** 2) / 1.2)
w('space', fade(x, .4, .8), .6)
# time whoosh (a fast "years flying by" sweep)
t = T(1.0); x = bp(N(t), 300, 6000) * np.sin(np.pi * t) ** 2; x = np.convolve(x, np.ones(30) / 30, 'same')
w('timewhoosh', x, .6)
print('sfx ok')
