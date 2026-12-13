# our own synthesized effects for the vacuum episode: motor whir bed, suck/gulp, plaster crumble, wall crash, car crunch, house crunch, road crack
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1313)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/vacuum_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(6.0); x = bp(r.standard_normal(len(t)), 300, 3000) * 0.5 + 0.4 * np.sin(2 * np.pi * 180 * t + 0.3 * np.sin(2 * np.pi * 3 * t)) + 0.2 * np.sin(2 * np.pi * 360 * t); x *= np.clip(t / 0.3, 0, 1) * np.clip((6 - t) / 0.3, 0, 1); w('whir', x, 0.4)
t = T(0.7); f = 400 + 1800 * (t / 0.7) ** 2; x = bp(r.standard_normal(len(t)), 500, 5000) * np.sin(np.pi * t / 0.7) + 0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t - 0.55) / 0.12) ** 2); w('suck', x, 0.6)
t = T(0.35); x = np.sin(2 * np.pi * (220 * np.exp(-t * 6)) * t) * np.exp(-t * 10) + lp(r.standard_normal(len(t)), 800) * np.exp(-t * 20) * 0.4; w('gulp', x, 0.7)
t = T(1.4); x = bp((r.random(len(t)) < 0.02) * r.standard_normal(len(t)) * 3, 300, 5000) * np.exp(-t * 2) + lp(r.standard_normal(len(t)), 300) * np.exp(-t * 4) * 0.5; w('crumble', x, 0.6)
t = T(1.2); x = lp(r.standard_normal(len(t)), 1800) * np.exp(-t * 4) + 0.8 * np.sin(2 * np.pi * 55 * t) * np.exp(-t * 5) + bp((r.random(len(t)) < 0.03) * r.standard_normal(len(t)) * 2, 1500, 7000) * np.exp(-t * 3); w('crash', x, 0.85)
t = T(0.9); x = bp(r.standard_normal(len(t)), 600, 6000) * np.exp(-t * 6) * (1 + 0.6 * np.sin(2 * np.pi * 37 * t)) + 0.5 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 7); w('crunch', x, 0.75)
t = T(1.0); x = lp(r.standard_normal(len(t)), 900) * np.exp(-t * 3) * (np.random.default_rng(3).random(len(t)) < 0.3) + 0.9 * np.sin(2 * np.pi * 40 * t) * np.exp(-t * 3); w('crack', x, 0.8)
print('ok')
