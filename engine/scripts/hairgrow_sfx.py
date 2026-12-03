# our own synthesized effects for the hairgrow episode: hair whoomp, scissor snip, poof, car engine, drag, tyre squeal, sparkle, yank
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1203)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/hairgrow_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
# hair whoomp (0.6 s): soft swish down + low swell
n = int(0.6 * SR); t = np.arange(n) / SR; e = np.sin(np.pi * t / 0.6) ** 1.5
x = bp(r.standard_normal(n), 400, 3500) * e * (1 - t / 0.6) + 0.8 * np.sin(2 * np.pi * np.cumsum(120 - 60 * t / 0.6) / SR) * e; w('whoomp', x, 0.7)
# scissor snip (0.12 s): two metallic clicks
n = int(0.12 * SR); t = np.arange(n) / SR; x = np.zeros(n)
for d in (0.0, 0.035): i = int(d * SR); L = n - i; tt = np.arange(L) / SR; x[i:] += (np.sin(2 * np.pi * 5200 * tt) * 0.5 + bp(r.standard_normal(L), 3000, 9000)) * np.exp(-tt * 140)
w('snip', x, 0.6)
# poof (0.5 s): airy burst
n = int(0.5 * SR); t = np.arange(n) / SR; x = bp(r.standard_normal(n), 300, 2500) * np.exp(-t * 9) + 0.5 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 12); w('poof', x, 0.7)
# car engine start + drive (3.6 s): rising rumble with harmonics
n = int(3.6 * SR); t = np.arange(n) / SR; f = 38 + 30 * np.clip(t / 2.5, 0, 1); ph = 2 * np.pi * np.cumsum(f) / SR
x = (signal.sawtooth(ph) + 0.5 * signal.sawtooth(2 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)); x = lp(x, 900) * np.clip(t / 0.25, 0, 1) * np.clip((3.6 - t) / 0.6, 0, 1); w('engine', x, 0.6)
# drag (2.8 s): rough scraping noise (you sliding on the cobbles)
n = int(2.8 * SR); t = np.arange(n) / SR; x = bp(r.standard_normal(n), 200, 1800) * (0.6 + 0.4 * (r.random(n) > 0.97)) * (0.7 + 0.3 * np.sin(2 * np.pi * 13 * t)); x *= np.clip(t / 0.1, 0, 1) * np.clip((2.8 - t) / 0.4, 0, 1); w('drag', x, 0.5)
# tyre squeal (0.8 s)
n = int(0.8 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(1500 + 120 * np.sin(2 * np.pi * 23 * t)) / SR) * np.sin(np.pi * t / 0.8) + 0.3 * bp(r.standard_normal(n), 1000, 3000); w('squeal', x, 0.5)
# yank (0.4 s): taut 'twang'
n = int(0.4 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(220 - 120 * t / 0.4) / SR) * np.exp(-t * 7) + 0.3 * lp(r.standard_normal(n), 600) * np.exp(-t * 15); w('yank', x, 0.7)
# sparkle 'ting' (0.9 s)
n = int(0.9 * SR); t = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((2637, 5), (3951, 7), (5274, 9))); w('ting', x, 0.5)
# rising hair sea (2.4 s): deep rustle swell
n = int(2.4 * SR); t = np.arange(n) / SR; x = (bp(r.standard_normal(n), 150, 1200) + 0.6 * lp(r.standard_normal(n), 120)) * np.sin(np.pi * np.clip(t / 2.4, 0, 1)); w('swell', x, 0.6)
print('ok')
