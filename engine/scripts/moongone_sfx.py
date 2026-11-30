# our own synthesized effects for the moongone episode: night waves, camera shutter, crickets, boat creak, wind gust
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(30)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/moongone_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
# gentle night waves (12 s bed)
n = int(12 * SR); t = np.arange(n) / SR; sw = 0.5 + 0.5 * np.sin(2 * np.pi * t / 6.0) ** 2
w('waves', lp(r.standard_normal(n), 700) * sw + 0.25 * bp(r.standard_normal(n), 1500, 5000) * sw ** 4)
# phone camera shutter: two clicks
n = int(0.25 * SR); x = np.zeros(n)
for t0, f in ((0.0, 3500), (0.07, 2600)):
    i = int(t0 * SR); L = int(0.03 * SR); tt = np.arange(L) / SR; x[i:i + L] += bp(r.standard_normal(L), 1500, 7000) * np.exp(-tt * 180) + 0.4 * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 200)
w('shutter', x, 0.8)
# crickets (8 s bed)
n = int(8 * SR); t = np.arange(n) / SR; ch = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 30 * t) > 0.3) * (np.sin(2 * np.pi * 1.6 * t) > -0.2)
w('crickets', ch * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * t)), 0.35)
# wooden boat creak + water lap (2 s)
n = int(2 * SR); t = np.arange(n) / SR; f = 180 + 60 * np.sin(2 * np.pi * 1.3 * t); cr = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * 9 * t) > 0) * np.exp(-((t - 0.8) / 0.5) ** 2)
w('creak', bp(cr, 200, 2500) + 0.4 * lp(r.standard_normal(n), 600) * np.sin(np.pi * t / 2), 0.6)
# icy wind gust (5 s)
n = int(5 * SR); t = np.arange(n) / SR; e = np.sin(np.pi * t / 5) ** 2
w('gust', bp(r.standard_normal(n), 400, 3000) * e * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)), 0.6)
print('ok')
