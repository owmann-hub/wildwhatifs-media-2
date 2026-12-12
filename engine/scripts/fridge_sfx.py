# our own synthesized effects for the fridge episode: door open (seal pop + hum), door thunk, can pop, frost crackle, ice thunk, nail clink, drip
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1212)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/fridge_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.5); x = bp(r.standard_normal(len(t)), 200, 2500) * np.exp(-t * 18) + 0.5 * np.sin(2 * np.pi * 120 * t) * np.exp(-t * 4) * np.clip(t / 0.05, 0, 1); w('open', x, 0.55)
t = T(0.35); x = lp(r.standard_normal(len(t)), 600) * np.exp(-t * 25) + np.sin(2 * np.pi * 85 * t) * np.exp(-t * 20); w('close', x, 0.6)
t = T(0.45); x = bp(r.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 9) + 0.8 * np.sin(2 * np.pi * (900 * np.exp(-t * 8)) * t) * np.exp(-t * 30); w('pop', x, 0.75)
t = T(1.6); x = bp((r.random(len(t)) < 0.01) * r.standard_normal(len(t)) * 3, 2000, 9000) * np.clip(t / 0.2, 0, 1) * np.clip((1.6 - t) / 0.3, 0, 1); w('crackle', x, 0.45)
t = T(0.6); x = lp(r.standard_normal(len(t)), 900) * np.exp(-t * 16) + 0.9 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 9) + 0.3 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 25); w('thunk', x, 0.8)
t = T(0.4); x = (np.sin(2 * np.pi * 2400 * t) + 0.6 * np.sin(2 * np.pi * 3700 * t)) * np.exp(-t * 14) + bp(r.standard_normal(len(t)), 1000, 6000) * np.exp(-t * 60); w('clink', x, 0.5)
t = T(0.25); x = np.sin(2 * np.pi * (600 + 900 * t / 0.25) * t) * np.exp(-t * 22); w('drip', x, 0.35)
print('ok')
