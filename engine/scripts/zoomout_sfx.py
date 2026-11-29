# our own synthesized effects for the zoomout episode: remote click, pigeon coo, phone shutter, balloon burner, jet roar,
# zoom whoosh, Voyager beeps, marble tink
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(29)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.7): sf.write(f'audio/zoomout_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
t = lambda d: np.arange(int(d * SR)) / SR
# remote click (0.15 s)
tt = t(0.15); w('click', bp(r.standard_normal(len(tt)), 1500, 6000) * np.exp(-tt * 60) + 0.5 * np.sin(2 * np.pi * 2200 * tt) * np.exp(-tt * 80))
# pigeon coo (0.9 s): two soft low hoots
tt = t(0.9); env = np.exp(-((tt - 0.2) / 0.09) ** 2) + 0.8 * np.exp(-((tt - 0.55) / 0.12) ** 2); f = 420 + 60 * np.sin(2 * np.pi * 3 * tt)
w('coo', np.sin(2 * np.pi * np.cumsum(f) / SR) * env + 0.2 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * env, 0.6)
# phone shutter (0.25 s)
tt = t(0.25); x = bp(r.standard_normal(len(tt)), 2000, 8000) * (np.exp(-tt * 50) + 0.7 * np.exp(-np.maximum(0, tt - 0.09) * 60) * (tt > 0.09)); w('shutter', x, 0.6)
# balloon burner (1.6 s): roaring flame
tt = t(1.6); e = np.minimum(1, tt / 0.1) * np.minimum(1, (1.6 - tt) / 0.4); w('burner', (lp(r.standard_normal(len(tt)), 1800) + 0.4 * bp(r.standard_normal(len(tt)), 200, 600)) * e * (1 + 0.15 * np.sin(2 * np.pi * 9 * tt)))
# jet pass-by (3.5 s): rising then falling roar with a doppler whine
tt = t(3.5); e = np.exp(-((tt - 1.6) / 0.7) ** 2); fw = 900 - 300 * np.tanh((tt - 1.6) * 2)
w('jet', lp(r.standard_normal(len(tt)), 1200) * e + 0.15 * np.sin(2 * np.pi * np.cumsum(fw) / SR) * e, 0.7)
# zoom whoosh up (1.2 s)
tt = t(1.2); e = np.sin(np.pi * tt / 1.2) ** 2; fc = 400 + 3000 * tt / 1.2; x = np.zeros(len(tt)); n = r.standard_normal(len(tt))
for k in range(0, len(tt), 2048): x[k:k + 2048] = bp(n[k:k + 2048], max(100, fc[k] * 0.5), fc[k] * 1.5)
w('whoosh', x * e, 0.6)
# Voyager beeps (1.2 s)
tt = t(1.2); x = np.zeros(len(tt))
for k, f0 in enumerate([1760, 1320, 1760]): i0 = int((0.05 + k * 0.32) * SR); L = int(0.16 * SR); s = np.arange(L) / SR; x[i0:i0 + L] += np.sin(2 * np.pi * f0 * s) * np.exp(-s * 12)
w('beep', x, 0.5)
# marble tink (0.6 s)
tt = t(0.6); w('tink', (np.sin(2 * np.pi * 3300 * tt) + 0.5 * np.sin(2 * np.pi * 5100 * tt)) * np.exp(-tt * 14), 0.5)
print('ok')
