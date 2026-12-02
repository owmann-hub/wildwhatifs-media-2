# our own synthesized effects for the lionduel episode: roar, hiss, growth whoomp, fence crack, slurp, van crash, jet, chess clack, zoo ambience
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1202)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/lionduel_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
# lion roar (1.6 s): low growl, rough AM, rising then falling
n = int(1.6 * SR); t = np.arange(n) / SR; f = 95 + 60 * np.sin(np.pi * t / 1.6); ph = 2 * np.pi * np.cumsum(f) / SR
x = signal.sawtooth(ph) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) + 0.5 * bp(r.standard_normal(n), 200, 1400)
x = lp(x, 1600) * np.sin(np.pi * t / 1.6) ** 0.6; w('roar', np.tanh(x * 2), 0.8)
# cat hiss (0.7 s)
n = int(0.7 * SR); t = np.arange(n) / SR; x = hp(r.standard_normal(n), 2500) * np.exp(-((t - 0.25) / 0.25) ** 2); w('hiss', x, 0.6)
# growth whoomp (0.5 s): soft low swell
n = int(0.5 * SR); t = np.arange(n) / SR; f = 60 + 90 * t / 0.5; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.5) + 0.2 * lp(r.standard_normal(n), 400) * np.sin(np.pi * t / 0.5); w('grow', x, 0.6)
# wood fence crack (0.9 s)
n = int(0.9 * SR); t = np.arange(n) / SR; x = np.zeros(n)
for k in range(7):
    i = int((0.02 + k * 0.06 + r.random() * 0.04) * SR); L = int(0.12 * SR); tt = np.arange(L) / SR; x[i:i + L] += bp(r.standard_normal(L), 500, 4000) * np.exp(-tt * 40) * (1 - k * 0.1)
x += 0.4 * lp(r.standard_normal(n), 250) * np.exp(-t * 4); w('crack', x, 0.7)
# slurp / lick (0.5 s)
n = int(0.5 * SR); t = np.arange(n) / SR; x = bp(r.standard_normal(n), 600, 2500) * (np.sin(2 * np.pi * 7 * t) > 0.2) * np.exp(-t * 3); w('slurp', x, 0.5)
# van crash: thud + metal clang (1.4 s)
n = int(1.4 * SR); t = np.arange(n) / SR; x = lp(r.standard_normal(n), 300) * np.exp(-t * 5) * 2 + (np.sin(2 * np.pi * 410 * t) + 0.7 * np.sin(2 * np.pi * 1130 * t) + 0.5 * np.sin(2 * np.pi * 1870 * t)) * np.exp(-t * 6) * 0.5
w('crash', np.tanh(x), 0.8)
# jet pass (3 s): filtered noise with doppler sweep
n = int(3 * SR); t = np.arange(n) / SR; x = r.standard_normal(n); out = np.zeros(n); seg = int(0.05 * SR)
for i in range(0, n, seg):
    fc = 1800 - 1300 * (i / n); out[i:i + seg] = bp(x[i:i + seg + 0], max(150, fc * 0.4), fc)[:len(out[i:i + seg])]
out *= np.exp(-((t - 1.2) / 0.9) ** 2); w('jet', lp(out, 3000), 0.6)
# paw swat 'pap'
n = int(0.25 * SR); t = np.arange(n) / SR; x = lp(r.standard_normal(n), 1500) * np.exp(-t * 35) + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 30); w('swat', x, 0.7)
# chess clack (wood piece on board)
n = int(0.4 * SR); t = np.arange(n) / SR; x = (np.sin(2 * np.pi * 1350 * t) + 0.6 * np.sin(2 * np.pi * 2900 * t)) * np.exp(-t * 45) + bp(r.standard_normal(n), 1500, 6000) * np.exp(-t * 90); w('clack', x, 0.6)
# claws climbing (1.2 s): scratchy bursts
n = int(1.2 * SR); x = np.zeros(n)
for k in range(9):
    i = int(k * 0.13 * SR); L = int(0.07 * SR); tt = np.arange(L) / SR; x[i:i + L] += hp(r.standard_normal(L), 3000) * np.exp(-tt * 50)
w('claws', x, 0.5)
# zoo ambience (10 s): birds chirps + crowd murmur
n = int(10 * SR); t = np.arange(n) / SR; x = 0.5 * bp(r.standard_normal(n), 250, 1500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * t))
for k in range(25):
    i = int(r.random() * (n - SR)); L = int(0.09 * SR); tt = np.arange(L) / SR; fr = 3000 + 1500 * r.random(); x[i:i + L] += 0.6 * np.sin(2 * np.pi * (fr + 2000 * tt / 0.09) * tt) * np.sin(np.pi * tt / 0.09)
w('zoo', x, 0.5)
# space hum (8 s)
n = int(8 * SR); t = np.arange(n) / SR; x = lp(r.standard_normal(n), 200) * 0.6 + 0.4 * np.sin(2 * np.pi * 55 * t) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t)); w('space', x, 0.5)
print('ok')
