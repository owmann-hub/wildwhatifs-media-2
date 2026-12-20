# our own synthesized effects for the skateboard video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2012)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/skateboard_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.15, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
t = T(2.3); w('roll', fade(bp(N(t), 120, 900) * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * t)) + 0.25 * bp(N(t), 2000, 5000)))
t = T(0.3); w('push', bp(N(t), 500, 3500) * np.exp(-((t - .1) / .06) ** 2))
t = T(2.2); x = sum(bp(N(t), f, f * 1.5) * (0.6 + 0.4 * np.sin(2 * np.pi * m * t + p)) for f, m, p in ((500, 3, 0), (900, 4.3, 1), (1500, 5.1, 2))); w('cheer', fade(x, .3, .4))
x = np.zeros(int(.9 * SR))
for i in (0, .16, .42, .58): d = T(.3); k = int(i * SR); x[k:k + len(d)] += (np.sin(2 * np.pi * 2350 * d) + .5 * np.sin(2 * np.pi * 3720 * d)) * np.exp(-d * 14)
w('bell', x)
t = T(.35); c = bp(N(t), 1500, 8000); w('shutter', c * np.exp(-t * 70) + np.roll(c * np.exp(-t * 60), int(.11 * SR)) * .8 + .4 * np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 9))
t = T(6.4); g = 0.5 + 0.5 * np.sin(2 * np.pi * .7 * t) * np.sin(2 * np.pi * 1.9 * t); w('wind', fade(bp(N(t), 250, 1400) * (.7 + .3 * g), .6, .3))
t = T(.6); w('scrape', bp(N(t), 2200, 9000) * np.exp(-t * 7) + .5 * signal.sawtooth(ph(900 - 600 * t)) * np.exp(-t * 10))
x = np.zeros(int(1.2 * SR))
for k in range(7): d = T(.09); i = int(k / 6 * SR); x[i:i + len(d)] += bp(N(d), 1800, 8000) * np.exp(-d * 45)
w('taps', x)
t = T(2.6); e = np.exp(-((t - 1.2) / .75) ** 2); w('train', (bp(N(t), 150, 1200) + .35 * signal.sawtooth(ph(260 - 60 * np.tanh((t - 1.3) * 4)))) * e)
t = T(1.6); b = lambda t0: np.where(t >= t0, np.sin(ph(np.full(len(t), 46.)) ) * np.exp(-np.clip(t - t0, 0, 9) * 5) + bp(N(t), 60, 2500) * np.exp(-np.clip(t - t0, 0, 9) * 16), 0); w('sonic', np.tanh(2.2 * (b(0) + .9 * b(.11))), .95)
t = T(1.4); w('sand', bp(N(t), 1200, 7000) * np.exp(-t * 2.6) * np.minimum(t / .03, 1))
x = np.zeros(int(2.3 * SR))
for _ in range(95): i = int(min(2.2, abs(r.normal(0, .62)) + r.uniform(0, .3)) * SR); d = T(.05); s = np.sin(ph(r.uniform(500, 900) + 900 * np.exp(-d * 120))) * np.exp(-d * 110) + .5 * bp(N(d), 900, 6000) * np.exp(-d * 160); x[i:i + len(d)] += (s * r.uniform(.4, 1))[:len(x) - i]
w('pops', np.tanh(x))
t = T(1.2); w('ding', (np.sin(2 * np.pi * 1760 * t) + .4 * np.sin(2 * np.pi * 4400 * t) * np.exp(-t * 5)) * np.exp(-t * 4.5))
t = T(1.5); w('lift', (np.sin(ph(80 + 500 * t ** 2)) * .5 + bp(N(t), 300, 5000) * .6) * np.minimum(t / .4, 1) * np.exp(-((t - 1.0) / .45) ** 2))
t = T(.3); w('tap', np.sin(2 * np.pi * 620 * t) * np.exp(-t * 30) + .6 * np.sin(2 * np.pi * 1480 * t) * np.exp(-t * 40) + .3 * bp(N(t), 1000, 5000) * np.exp(-t * 120))
