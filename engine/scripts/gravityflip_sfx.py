# our own synthesized effects for the gravity-flip episode: electric school bell, body thud, splash, duct-tape rip, shoe plip
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1210)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/gravityflip_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.9); strike = (np.sin(2 * np.pi * 28 * t) > 0).astype(float); x = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(1400, 1), (2780, 0.5), (4100, 0.3)]) * (0.4 + 0.6 * strike) * np.clip(t / 0.01, 0, 1) * np.clip((0.9 - t) / 0.15, 0, 1); w('bell', x, 0.5)
t = T(0.45); x = lp(r.standard_normal(len(t)), 300) * np.exp(-t * 14) + 0.8 * np.sin(2 * np.pi * (90 * np.exp(-t * 4)) * t) * np.exp(-t * 10); w('thud', x, 0.8)
t = T(1.2); x = bp(r.standard_normal(len(t)), 300, 5000) * (np.clip(t / 0.03, 0, 1) * np.exp(-t * 3.5)); x += 0.5 * lp(r.standard_normal(len(t)), 300) * np.exp(-t * 4); w('splash', x, 0.7)
t = T(0.6); env = np.clip(t / 0.02, 0, 1) * np.clip((0.6 - t) / 0.1, 0, 1); crk = (r.random(len(t)) < 0.06).astype(float); x = bp(r.standard_normal(len(t)) * 0.4 + crk * 3, 800, 7000) * env; w('rip', x, 0.6)
t = T(0.2); f = 900 + 1200 * np.exp(-t * 25); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 20); w('plip', x, 0.5)
print('ok')
