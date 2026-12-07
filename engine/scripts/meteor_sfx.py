# our own synthesized effects for the meteor episode: tink, splosh, car alarm, ka-ching, fire roar, jet; + the SHOUT line processed
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1207)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/meteor_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.8); w('tink', sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((2900, 1, 9), (4630, 0.6, 12), (6900, 0.3, 16))) + 0.3 * hp(r.standard_normal(len(t)), 3000) * np.exp(-t * 80), 0.6)
t = T(1.0); x = bp(r.standard_normal(len(t)), 300, 5000) * np.exp(-t * 5) + 0.6 * np.sin(2 * np.pi * (120 - 60 * t) * t) * np.exp(-t * 9)
for k in range(30): s0 = int(r.random() * 0.6 * SR); m = int(0.04 * SR); tt = np.arange(m) / SR; f = 800 + r.random() * 1500; x[s0:s0 + m] += 0.25 * np.sin(2 * np.pi * f * (1 + 3 * tt) * tt) * np.exp(-tt * 60)
w('splosh', x, 0.6)
t = T(4.0); f = np.where((t % 0.8) < 0.4, 900, 700); w('alarm', signal.square(2 * np.pi * np.cumsum(f) / SR) * 0.5 * np.clip(t / 0.05, 0, 1), 0.35)
t = T(1.0); x = 0.5 * hp(r.standard_normal(len(t)), 2000) * np.exp(-t * 40); x += sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - 0.12).clip(0) * 4) * (t > 0.12) for f in (1568, 2093)) * 0.5; w('kaching', x, 0.5)
t = T(7.0); x = lp(r.standard_normal(len(t)), 500) * 2 + 0.4 * bp(r.standard_normal(len(t)), 500, 2500); x *= np.clip(t / 1.5, 0, 1) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.6 * t)); w('roar', x, 0.6)
t = T(4.0); x = lp(r.standard_normal(len(t)), 800) * 0.8 + 0.2 * bp(r.standard_normal(len(t)), 2000, 4500); x *= np.sin(np.pi * t / 4.0); w('jet', x, 0.5)
# SHOUT (★.11): +6 dB, light saturation
y, sr = sf.read('audio/meteor_w4s.wav'); y = np.tanh(y / (np.abs(y).max() + 1e-9) * 2.2) ; sf.write('audio/meteor_w4s.wav', y / np.abs(y).max() * 0.98, sr)
print('ok')
