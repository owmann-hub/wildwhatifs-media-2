# our own synthesized effects for the Moon-gravity street: floaty slide-up, rim clang, shoe-slide squeak, fruit tumble, pigeon coo, trampoline boing, clock tick
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1818)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/moonstreet_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
t = T(1.6); f = 260 * 2 ** (1.3 * np.sin(np.pi / 2 * t / 1.6)) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t)); w('float', (np.sin(ph(f)) + 0.3 * np.sin(2 * ph(f))) * np.clip(t / 0.03, 0, 1) * np.exp(-t * 1.6))
t = T(1.0); w('rim', sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in [(420, 1, 7), (1130, .6, 9), (1890, .4, 12), (2710, .3, 16)]))
t = T(2.3); f = 900 + 250 * np.sin(2 * np.pi * 1.3 * t) + 60 * r.standard_normal(len(t)); w('slide', (0.4 * np.sign(np.sin(ph(f))) * 0.3 + bp(r.standard_normal(len(t)), 700, 3500)) * np.clip(t / 0.1, 0, 1) * np.clip((2.3 - t) / 0.2, 0, 1) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t)))
x = np.zeros(int(1.6 * SR))
for k in range(34):
    d = T(0.12); f0 = r.uniform(180, 520); s = np.sin(2 * np.pi * f0 * d * (1 - d)) * np.exp(-d * 45); i = int(r.uniform(0, 1.4) ** 1.2 * SR * 0.9); x[i:i + len(s)] += s * r.uniform(.4, 1)
w('fruit', x)
x = []
for d, f0 in [(0.18, 430), (0.45, 520), (0.25, 440)]:
    t = T(d); f = f0 * (1 + 0.12 * np.sin(np.pi * t / d)); x += [np.sin(ph(f)) * (0.7 + 0.3 * np.sin(2 * np.pi * 28 * t)) * np.sin(np.pi * t / d), np.zeros(int(.05 * SR))]
w('coo', np.concatenate(x))
t = T(1.1); f = 120 + 260 * np.exp(-t * 3) * (1 + 0.5 * np.sin(2 * np.pi * 14 * t)) + 120 * t; w('boing', (np.sin(ph(f)) + 0.5 * np.sin(2 * ph(f))) * np.exp(-t * 3.5))
t = T(0.5); w('hump', np.sin(2 * np.pi * (90 - 60 * t) * t) * np.exp(-t * 9) + 0.5 * bp(r.standard_normal(len(t)), 200, 2000) * np.exp(-t * 18))
t = T(1.2); w('horn', (np.sign(np.sin(2 * np.pi * 311 * t)) + np.sign(np.sin(2 * np.pi * 392 * t))) * 0.3 * np.clip(t / .02, 0, 1) * np.clip((0.5 - t) / .05, 0, 1))
