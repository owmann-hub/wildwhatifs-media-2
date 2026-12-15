# our own synthesized effects for the nails episode: screen tap, error boop, curl 'sproing', chomp, cheer, bus horn, time-lapse whirr
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1515)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/nails_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.08); w('tap', bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 90) + 0.4 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 120), 0.6)
t = T(0.45); x = np.sign(np.sin(2 * np.pi * 220 * t)) * 0.4 * (t < 0.18) + np.sign(np.sin(2 * np.pi * 165 * t)) * 0.4 * (t >= 0.22) * (t < 0.42); w('boop', lp(x, 2500), 0.5)
t = T(0.6); f = 300 + 500 * np.sin(2 * np.pi * 3 * t) * np.exp(-t * 3); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4); w('sproing', x, 0.5)
t = T(0.35); x = bp(r.standard_normal(len(t)), 300, 3000) * (np.exp(-t * 25) + 0.6 * np.exp(-np.maximum(0, t - 0.15) * 25) * (t > 0.15)); w('chomp', x, 0.6)
t = T(2.2); x = sum(bp(r.standard_normal(len(t)), 400 + k * 300, 900 + k * 500) * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + k) * t + k)) for k in range(5)) * np.clip(t / 0.15, 0, 1) * np.clip((2.2 - t) / 0.8, 0, 1); w('cheer', x, 0.55)
t = T(1.0); x = (np.sign(np.sin(2 * np.pi * 330 * t)) + np.sign(np.sin(2 * np.pi * 415 * t))) * 0.3 * np.clip(t / 0.02, 0, 1) * np.clip((1.0 - t) / 0.1, 0, 1); w('honk', lp(x, 3000), 0.6)
t = T(0.7); f = 400 + 2400 * (t / 0.7) ** 2; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + bp(r.standard_normal(len(t)), 2000, 8000) * 0.2; w('whirr', x * np.sin(np.pi * t / 0.7), 0.4)
print('ok')
