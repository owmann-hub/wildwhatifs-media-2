# our own synthesized effects for the snow-inside-your-house video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2512)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/snow_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# magic cloud forming: soft rising shimmer + airy whoosh
t = T(1.6); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) * 3) * (t > d) for f, d in ((784, 0), (988, .12), (1175, .24), (1568, .36), (1976, .5)))
x += bp(N(t), 2000, 8000) * np.sin(np.pi * t / 1.6) * 0.5; w('magic', fade(x, .01, .5), .45)
# sleigh-bell jingle (our own): bursts of bright metallic noise
t = T(2.0); x = np.zeros(len(t))
for k in range(10):
    i = int(k * 0.2 * SR); d = T(.18); s = sum(np.sin(2 * np.pi * f * d) for f in (2637, 3520, 4186, 5274)) * np.exp(-d * 25) + bp(N(d), 5000, 10000) * np.exp(-d * 40)
    x[i:i + len(d)] += s * (0.6 + 0.4 * (k % 2))
w('bells', fade(x, .01, .3), .35)
# snow crunch (digging / steps)
x = np.zeros(int(3.0 * SR))
for b0 in np.arange(0.1, 2.9, 0.28):
    d = T(.12); i = int((b0 + r.uniform(0, .04)) * SR); x[i:i + len(d)] += bp(N(d), 400, 3500) * np.exp(-d * 30) * r.uniform(.6, 1)
w('crunch', x, .5)
# soft poof (snow landing)
t = T(0.5); w('poof', fade(lp(N(t), 900) * np.exp(-t * 9), .005, .2), .5)
# sledge whoosh: rising/falling noise sweep
t = T(2.2); env = np.sin(np.pi * t / 2.2) ** 1.5; x = np.zeros(len(t))
for k in range(0, len(t), 2205): f = 600 + 2400 * env[k]; seg = slice(k, k + 2205); x[seg] = bp(N(t[seg]), f * 0.6, min(f * 1.6, 15000))
w('sled', fade(x * env, .05, .3), .5)
# avalanche: big low rumble + hiss
t = T(2.6); x = lp(N(t), 150) * 2 + bp(N(t), 300, 2500) * 0.6; x *= np.minimum(1, t * 6) * np.exp(-np.maximum(0, t - 1.2) * 1.8); w('avalanche', fade(x, .01, .4), .6)
# fridge open: suction pop + hum
t = T(1.6); x = bp(N(t), 200, 1200) * np.exp(-t * 25) + 0.3 * np.sin(2 * np.pi * 120 * t) * np.minimum(1, t * 3); w('fridge', fade(x, .005, .4), .4)
# cozy wind/hush inside (room tone)
t = T(14.0); x = lp(N(t), 600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t)); w('room', fade(x, 1.0, 1.0), .25)
# street evening ambience
t = T(5.0); x = bp(N(t), 200, 1500) * 0.5 + lp(N(t), 120) * 0.3; w('street', fade(x, .4, .6), .3)
# kid gasp
t = T(0.6); w('gasp', fade(bp(N(t), 700, 4500) * np.exp(-((t - .15) * 7) ** 2), .02, .3), .5)
