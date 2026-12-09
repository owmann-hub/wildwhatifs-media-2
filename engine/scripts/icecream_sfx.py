# our own synthesized effects for the ice cream episode: drip plip, water splash/surge, underwater church bell, bubbles, nom (bite)
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1209)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/icecream_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.25); f = 600 + 1400 * np.exp(-t * 30); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22); w('plip', x, 0.5)
t = T(1.4); x = bp(r.standard_normal(len(t)), 300, 4000) * (np.clip(t / 0.08, 0, 1) * np.exp(-t * 2.5)); x += 0.4 * lp(r.standard_normal(len(t)), 250) * np.exp(-t * 2); w('splash', x, 0.6)
t = T(3.0); x = sum(a * np.sin(2 * np.pi * fr * t) * np.exp(-t * d) for fr, a, d in [(196, 1, 1.0), (392, 0.5, 1.4), (466, 0.35, 1.8), (588, 0.25, 2.2)]); x = lp(x, 700) * (1 + 0.25 * np.sin(2 * np.pi * 5 * t))
for k in range(14): s0 = int((0.1 + r.random() * 1.8) * SR); m = int(0.06 * SR); tt = np.arange(m) / SR; fq = 500 + r.random() * 900; x[s0:s0 + m] += 0.25 * np.sin(2 * np.pi * (fq + 3000 * tt) * tt) * np.exp(-tt * 50)
w('bell', x, 0.7)
t = T(1.0); x = np.zeros(len(t))
for k in range(10): s0 = int(r.random() * 0.8 * SR); m = int(0.07 * SR); tt = np.arange(m) / SR; fq = 400 + r.random() * 800; x[s0:s0 + m] += np.sin(2 * np.pi * (fq + 4000 * tt) * tt) * np.exp(-tt * 45)
w('bubbles', x, 0.5)
t = T(0.18); x = bp(r.standard_normal(len(t)), 500, 3000) * np.exp(-t * 30) + 0.5 * np.sin(2 * np.pi * 140 * t) * np.exp(-t * 25); w('nom', x, 0.5)
print('ok')
