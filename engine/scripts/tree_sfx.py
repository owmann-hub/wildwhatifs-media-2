# our own synthesized effects for the tree-in-bedroom video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2312)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/tree_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# leaf rustle
t = T(1.4); w('rustle', fade(bp(N(t), 2000, 8000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 3.3 * t)) * np.exp(-t * 1.2)), .1, .4))
# cartoon pop (sprout)
t = T(0.18); f = 300 + 900 * np.exp(-t * 30); w('pop', fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18), .002, .05), .5)
# sparkle chime (the seed)
t = T(1.2); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) * 6) * (t > d) for f, d in ((1568, 0), (2093, .12), (2637, .24), (3136, .36))); w('chime', fade(x, .005, .3), .4)
# pot crack
t = T(0.5); x = np.zeros(len(t))
for k in range(5): d = T(.06); i = int((k * 0.05 + r.uniform(0, .02)) * SR); x[i:i + len(d)] += bp(N(d), 800, 5000) * np.exp(-d * 60)
x += np.sin(2 * np.pi * 180 * t) * np.exp(-t * 25) * 0.5; w('crack', x)
# rake scratches
t = T(2.2); x = bp(N(t), 1500, 6000) * np.clip(np.sin(2 * np.pi * 1.4 * t), 0, 1) ** 2; w('rake', fade(x, .05, .3), .4)
# many sprout pops in a row
x = np.zeros(int(2.8 * SR))
for k in range(26): d = T(.15); f = (250 + r.uniform(0, 500)) + 800 * np.exp(-d * 30); i = int(r.uniform(0, 2.6) * SR); x[i:i + len(d)] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-d * 20) * r.uniform(.4, 1)
w('pops', x, .5)
# wind gust (seeds)
t = T(3.0); w('wind', fade(bp(N(t), 300, 2500) * (0.5 + 0.5 * np.sin(np.pi * t / 3)), .5, 1.0), .45)
# gasp
t = T(0.7); w('gasp', fade(bp(N(t), 600, 4000) * np.exp(-((t - .15) * 6) ** 2), .02, .3))
