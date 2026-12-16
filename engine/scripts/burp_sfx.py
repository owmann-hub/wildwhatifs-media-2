# our own synthesized effects for the burp episode: burps (small -> huge), soda-can pssht, car alarm, jet roar, Christmas-light pops
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1616)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/burp_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
def burp(dur, f0, drop, rough, dist, sub):
    t = T(dur); f = f0 * (1 + 0.25 * np.exp(-t * 8)) - drop * t / dur + rough * 12 * lp(r.standard_normal(len(t)), 30) * 40
    ph = 2 * np.pi * np.cumsum(np.maximum(f, 25)) / SR
    src = (np.mod(ph, 2 * np.pi) / (2 * np.pi)) ** 3  # glottal-ish pulse train
    src = src - src.mean()
    src *= 1 + rough * lp(r.standard_normal(len(t)), 60) * 6  # croaky amplitude flutter
    x = bp(src, 250, 900) * 1.0 + bp(src, 900, 1700) * 0.6 + bp(src, 80, 250) * 0.8
    e = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / (dur * 0.35), 0, 1) ** 1.3
    x = x * e; x = np.tanh(x / (np.abs(x).max() + 1e-9) * dist)
    if sub: x = x + sub * np.sin(2 * np.pi * (55 - 25 * t / dur) * t) * np.clip(t / 0.02, 0, 1) * np.exp(-t * 2.2)
    if dur > 0.6:  # room/street reverb tail
        ir = r.standard_normal(int(0.9 * SR)) * np.exp(-np.arange(int(0.9 * SR)) / SR * 5); x = x + 0.25 * signal.fftconvolve(x, ir)[:len(x)] / 60
    return x
w('b1', burp(0.38, 115, 15, 0.3, 1.5, 0), 0.5)
w('b2', burp(0.45, 105, 20, 0.4, 2.0, 0), 0.55)
w('b4', burp(0.5, 95, 25, 0.5, 2.6, 0.2), 0.6)
w('b6', burp(0.55, 88, 25, 0.6, 3.2, 0.35), 0.65)
w('b7', burp(0.6, 82, 25, 0.7, 3.8, 0.5), 0.7)
w('b9', burp(0.62, 76, 25, 0.8, 4.5, 0.7), 0.75)
w('b13', burp(0.7, 70, 25, 0.9, 6.0, 1.0), 0.85)
w('b15', burp(0.8, 62, 25, 1.0, 8.0, 1.4), 0.95)
t = T(0.55); x = bp(r.standard_normal(len(t)), 2500, 9000) * np.exp(-t * 7) * np.clip(t / 0.01, 0, 1); x += 0.3 * bp(r.standard_normal(len(t)), 5000, 12000) * (np.sin(2 * np.pi * 30 * t) > 0.6) * np.exp(-t * 4); w('pssht', x, 0.5)
t = T(3.4); f = 900 + 500 * np.sin(2 * np.pi * 2.2 * t); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4; x = lp(x, 3500) * np.clip(t / 0.05, 0, 1) * np.clip((3.4 - t) / 0.3, 0, 1); w('alarm', x, 0.45)
t = T(3.0); f2 = 700 * (1 + 0.15 * np.sin(2 * np.pi * 1.3 * t)); x = np.sign(np.sin(2 * np.pi * np.cumsum(f2) / SR)) * (np.sin(2 * np.pi * 4 * t) > 0) * 0.4; x = lp(x, 3000) * np.clip(t / 0.05, 0, 1) * np.clip((3.0 - t) / 0.3, 0, 1); w('alarm2', x, 0.4)
t = T(4.0); x = lp(r.standard_normal(len(t)), 900) * 0.8 + bp(r.standard_normal(len(t)), 2000, 5000) * 0.25 * np.sin(np.pi * t / 4.0); x *= np.sin(np.pi * t / 4.0) ** 1.5; w('jet', x, 0.5)
t = T(0.9); x = np.zeros(len(t))
for k in range(14):
    i = int(r.uniform(0, 0.75) * SR); tt = t[: len(t) - i]; x[i:] += bp(r.standard_normal(len(tt)), 1500, 7000) * np.exp(-tt * 60) * r.uniform(0.4, 1)
w('pops', x, 0.5)
print('ok')
