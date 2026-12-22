# our own synthesized effects for the loud-voice video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2212)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/voice_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# window rattle
t = T(1.2); w('rattle', fade(bp(N(t), 1500, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 23 * t))) * np.exp(-t * 2.5)))
# phone ring (two-tone)
t = T(0.9); x = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * (np.sin(2 * np.pi * 20 * t) > 0); w('ring', fade(x * 0.5, .01, .1), .35)
# books falling: several thuds
x = np.zeros(int(1.0 * SR))
for k in range(7): d = T(.18); i = int((0.05 + k * 0.07 + r.uniform(0, .03)) * SR); x[i:i + len(d)] += (bp(N(d), 120, 1200) + 0.8 * np.sin(2 * np.pi * 90 * d)) * np.exp(-d * 30) * r.uniform(.5, 1)
w('books', x)
# gasp / crowd gasp
t = T(0.7); w('gasp', fade(bp(N(t), 600, 4000) * np.exp(-((t - .15) * 6) ** 2), .02, .3))
# dog howls chorus
t = T(2.6); x = np.zeros(len(t))
for k in range(7):
    f0 = r.uniform(420, 700); st = r.uniform(0, .8); env = np.clip((t - st) / .2, 0, 1) * np.clip((2.5 - t) / .5, 0, 1)
    fr = f0 * (1 + 0.25 * np.clip(t - st, 0, None) ** 0.5 * np.exp(-np.clip(t - st, 0, None) * 0.6)) + 8 * np.sin(2 * np.pi * 5.5 * t)
    x += (np.sin(ph(fr)) + .3 * np.sin(2 * ph(fr))) * env * r.uniform(.5, 1)
for k in range(10): d = T(.12); i = int(r.uniform(0, 2.4) * SR); x[i:i + len(d)] += bp(N(d), 300, 2500) * np.exp(-d * 25) * 2.5
w('dogs', x)
# taxi horns + brakes
t = T(2.2); x = np.zeros(len(t))
for k in range(9): f = r.choice([330, 392, 415, 466, 523]); st = r.uniform(0, 1.7); d = T(r.uniform(.15, .4)); i = int(st * SR); s2 = np.tanh(3 * signal.square(2 * np.pi * f * d) * 0.5 + signal.square(2 * np.pi * f * 1.26 * d) * 0.4); x[i:i + len(d)] += fade(bp(s2, 300, 3000), .01, .03) * r.uniform(.4, 1)
w('horns', x, .45)
t = T(1.0); w('brakes', fade(np.sin(ph(2400 + 300 * np.sin(2 * np.pi * 9 * t))) * 0.4 + bp(N(t), 2000, 7000) * 0.4, .05, .3), .35)
# town singing back: chord of voice-like formants
t = T(4.0); x = np.zeros(len(t))
for f in (220, 277, 330, 440, 554, 660):
    for k in range(4): det = r.uniform(-4, 4); x += signal.sawtooth(ph(f + det + 3 * np.sin(2 * np.pi * r.uniform(4, 6) * t))) * r.uniform(.3, 1)
x = bp(x, 400, 1200) + 0.6 * bp(x, 2200, 3200); w('choir', fade(x, .4, .8), .5)
t = T(2.2); x = sum(bp(N(t), f, f * 1.6) * (0.6 + 0.4 * np.sin(2 * np.pi * m * t + p)) for f, m, p in ((450, 3, 0), (800, 4.1, 1), (1400, 5.3, 2))); w('cheer', fade(x, .25, .5))
