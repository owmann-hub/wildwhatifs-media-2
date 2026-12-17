# our own synthesized effects for the lights episode: switch click, power-up hum swell, robin chirps, inflatable deflating, fanfare ding
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1717)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/lights_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.12); x = bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 90) + 0.5 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60); w('click', x, 0.6)
# power-up: electric hum rising + shimmer (each night x10)
t = T(0.9); f = 60 * (1 + 3 * t / 0.9); hum = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.4
sh = bp(r.standard_normal(len(t)), 4000, 11000) * (t / 0.9) ** 2
x = lp(hum, 2500) * np.clip(t / 0.05, 0, 1) * np.clip((0.9 - t) / 0.15, 0, 1) + 0.35 * sh * np.clip((0.9 - t) / 0.1, 0, 1); w('power', x, 0.5)
# robin chirps (falling whistles)
x = np.zeros(int(1.6 * SR))
for k in range(9):
    d = r.uniform(0.06, 0.14); tt = T(d); f0 = r.uniform(2800, 4200); f = f0 * (1 - 0.35 * tt / d) + 300 * np.sin(2 * np.pi * 25 * tt)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d); i = int(r.uniform(0, 1.45) * SR); x[i:i + len(s)] += s[:len(x) - i] * r.uniform(0.5, 1)
w('chirp', x, 0.5)
# deflating inflatable: hiss + falling flubber
t = T(1.8); x = bp(r.standard_normal(len(t)), 2000, 8000) * np.clip((1.8 - t) / 1.8, 0, 1) * 0.6
f = 140 * (1 - 0.6 * t / 1.8); x += 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 9 * t) > 0) * np.clip((1.8 - t) / 1.8, 0, 1); w('deflate', lp(x, 5000), 0.5)
# melting drip-sizzle is in mix.py (sizzle); win fanfare: three rising bells
x = np.zeros(int(1.6 * SR))
for k, fr in enumerate([784, 988, 1175, 1568]):
    tt = T(1.6 - k * 0.12); s = (np.sin(2 * np.pi * fr * tt) + 0.3 * np.sin(2 * np.pi * fr * 2.01 * tt)) * np.exp(-tt * 3); i = int(k * 0.12 * SR); x[i:i + len(s)] += s
w('fanfare', x, 0.5)
print('ok')
