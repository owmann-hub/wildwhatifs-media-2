# our own synthesized effects for the phone episode: notification ping, wood snap, car crunch, bus air brakes, asphalt crack
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1208)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/phoneheavy_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.45); x = np.sin(2 * np.pi * 1318 * t) * np.exp(-t * 14) * (t < 0.12) + np.sin(2 * np.pi * 1760 * t) * np.exp(-(t - 0.1).clip(0) * 10) * (t >= 0.1); w('ping', x, 0.5)
t = T(0.6); x = hp(r.standard_normal(len(t)), 800) * np.exp(-t * 30); x += 0.6 * bp(r.standard_normal(len(t)), 150, 900) * np.exp(-(t - 0.05).clip(0) * 12) * (t > 0.05); x += 0.5 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 15); w('snap', x, 0.7)
t = T(0.9); x = bp(r.standard_normal(len(t)), 200, 3000) * np.exp(-t * 7); x += 0.7 * np.sin(2 * np.pi * (80 - 30 * t) * t) * np.exp(-t * 10)
for k in range(20): s0 = int(r.random() * 0.4 * SR); m = int(0.03 * SR); tt = np.arange(m) / SR; x[s0:s0 + m] += 0.3 * np.sin(2 * np.pi * (2000 + r.random() * 3000) * tt) * np.exp(-tt * 80)
w('crunch', x, 0.7)
t = T(1.4); x = hp(r.standard_normal(len(t)), 2500) * np.clip(t / 0.05, 0, 1) * np.exp(-(t - 0.4).clip(0) * 4) * 0.7 + 0.3 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 3); w('brakes', x, 0.45)
t = T(1.6); x = lp(r.standard_normal(len(t)), 300) * np.exp(-t * 2) * 2
for k in range(40): s0 = int(r.random() * 1.0 * SR); m = int(0.02 * SR); tt = np.arange(m) / SR; x[s0:s0 + m] += 0.6 * hp(r.standard_normal(m), 1500) * np.exp(-tt * 120)
w('crack', x, 0.7)
print('ok')
