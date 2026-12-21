# our own synthesized effects for the snowball-fight video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2112)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/snowfight_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
def fade(x, a=.15, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
t = T(.25); w('splat', bp(N(t), 150, 2500) * np.exp(-t * 28) + .6 * np.sin(2 * np.pi * 110 * t) * np.exp(-t * 30))
t = T(.3); w('toss', bp(N(t), 800, 5000) * np.sin(np.pi * t / .3) ** 2)
t = T(1.4); w('scrape', fade(bp(N(t), 900, 6000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 0.8 * t)))))
x = np.zeros(int(4 * SR))
for _ in range(60):
    i = int(r.uniform(0, 3.7) * SR); d = T(.22); s = bp(r.standard_normal(len(d)), 150, 2500) * np.exp(-d * 25); x[i:i + len(d)] += s * r.uniform(.3, 1)
w('volley', np.tanh(x * 1.5))
t = T(2.2); x = sum(bp(N(t), f, f * 1.6) * (0.6 + 0.4 * np.sin(2 * np.pi * m * t + p)) for f, m, p in ((450, 3, 0), (800, 4.1, 1), (1400, 5.3, 2))); w('cheer', fade(x, .25, .5))
t = T(3.0); eng = np.tanh(2 * (signal.sawtooth(ph(55 + 8 * np.sin(2 * np.pi * 0.7 * t))) + .6 * bp(N(t), 60, 500))); w('plow', fade(eng * np.minimum(1, t / .5), .3, .6), .6)
t = T(1.6); w('plowscrape', fade(bp(N(t), 300, 3000) * 0.8, .1, .4))
t = T(.35); w('clonk', np.sin(2 * np.pi * 520 * t) * np.exp(-t * 18) + .7 * np.sin(2 * np.pi * 1310 * t) * np.exp(-t * 25) + .3 * bp(N(t), 2000, 8000) * np.exp(-t * 60))
t = T(3.0); w('windnight', fade(bp(N(t), 200, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * .4 * t)), .5, .6))
t = T(1.4); x = np.zeros(len(t))
for k in range(6): d = T(.12); i = int(k * .22 * SR); x[i:i + len(d)] += bp(N(d), 3000, 9000) * np.exp(-d * 30)
w('crack', x)
t = T(.9); w('hey', fade(bp(N(t), 300, 3000) * np.exp(-t * 2)))
