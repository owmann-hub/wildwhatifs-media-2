# our own synthesized effects for the chocolate episode: poof (turns to chocolate), snap, coffee pour, gloopy melt, bike crunch
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1414)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/chocolate_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.7); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-((t - k * 0.06) / 0.05) ** 2 * 0.5) * (t > k * 0.06) for k, f in enumerate([1318, 1568, 1976, 2637])) * np.exp(-t * 4) + bp(r.standard_normal(len(t)), 2000, 8000) * np.exp(-t * 8) * 0.3; w('poof', x, 0.5)
t = T(0.3); x = bp(r.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 40) + 0.5 * np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60); w('snap', x, 0.8)
t = T(2.2); x = bp(r.standard_normal(len(t)), 400, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)) * np.clip(t / 0.1, 0, 1) * np.clip((2.2 - t) / 0.4, 0, 1); w('pour', x, 0.5)
t = T(1.4); g = np.zeros(len(t))
for k in range(9):
    st = int((0.05 + k * 0.14 + r.random() * 0.05) * SR); n = int(0.12 * SR); tt = np.arange(n) / SR; f = 180 + 260 * tt / 0.12 + r.random() * 60
    g[st:st + n] += np.sin(2 * np.pi * np.cumsum(f) / SR)[: len(g[st:st + n])] * np.sin(np.pi * tt / 0.12)[: len(g[st:st + n])]
x = g + lp(r.standard_normal(len(t)), 300) * 0.4 * np.exp(-t * 1.5); w('gloop', x, 0.6)
t = T(0.8); x = bp(r.standard_normal(len(t)), 500, 5000) * np.exp(-t * 7) * (1 + 0.7 * np.sin(2 * np.pi * 31 * t)) + 0.5 * np.sin(2 * np.pi * 80 * t) * np.exp(-t * 8); w('crunch', x, 0.75)
print('ok')
