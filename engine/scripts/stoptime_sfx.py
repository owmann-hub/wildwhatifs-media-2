# our own synthesized effects for the time-stop video: remote click, time-brake, time-restart, rain, puddle splash, thunk of the cake, sea drip-steps, spark chime, snore, beard whip
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1919)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/stoptime_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
ph = lambda f: 2 * np.pi * np.cumsum(f) / SR
N = lambda t: r.standard_normal(len(t))
t = T(0.16); c = bp(N(t), 1800, 7000) * np.exp(-t * 160) + 0.6 * np.sin(2 * np.pi * 1500 * t) * np.exp(-t * 90); c2 = np.roll(c, int(.07 * SR)); c2[:int(.07 * SR)] = 0; w('click', c + 0.7 * c2, 0.7)
t = T(1.0); f = 40 + 900 * np.exp(-t * 4.2); w('brake', (np.sin(ph(f)) + 0.4 * signal.sawtooth(ph(f))) * np.exp(-t * 2.6) + 0.5 * bp(N(t), 300, 4000) * np.exp(-t * 7))
w('go', ((np.sin(ph(f)) + 0.4 * signal.sawtooth(ph(f))) * np.exp(-t * 2.6))[::-1][int(.35 * SR):])
t = T(4.0); x = bp(N(t), 900, 9000) * 0.5
for _ in range(700): i = int(r.uniform(0, 3.95) * SR); d = T(0.02); x[i:i + len(d)] += np.sin(2 * np.pi * r.uniform(1800, 5000) * d) * np.exp(-d * 260) * r.uniform(.3, 1.2)
w('rain', x * np.clip(t / .15, 0, 1) * np.clip((4 - t) / .05, 0, 1))
t = T(1.2); w('splash', bp(N(t), 250, 5000) * np.minimum(t / 0.06, 1) * np.exp(-t * 4) + 0.5 * bp(N(t), 2000, 9000) * np.exp(-((t - .35) / .2) ** 2))
t = T(0.45); w('cake', np.sin(ph(150 * np.exp(-t * 8) + 50)) * np.exp(-t * 12) + 0.7 * bp(N(t), 200, 1800) * np.exp(-t * 22))
x = np.zeros(int(2.4 * SR))
for k in range(14): d = T(0.14); i = int((0.05 + k * 0.165) * SR); s = np.sin(ph(380 + 500 * d / 0.14 + r.uniform(-60, 60))) * np.exp(-d * 26); x[i:i + len(d)] += s * 0.8
w('steps', x)
x = np.zeros(int(1.8 * SR))
for k, fr in enumerate([1568, 1976, 2349, 2637, 3136]): d = T(1.1); i = int(k * .09 * SR); x[i:i + len(d)] += np.sin(2 * np.pi * fr * d) * np.exp(-d * 5) * .5
w('spark', x)
x = np.zeros(int(1.8 * SR))
for k in range(18): d = T(0.06); i = int((k * .09) * SR); x[i:i + len(d)] += bp(N(d), 300, 1200) * np.exp(-d * 60) + np.sin(2 * np.pi * (210 + 6 * k) * d) * np.exp(-d * 70)
w('boxes', x)
t = T(0.5); w('pop', np.sin(ph(300 + 900 * t)) * np.exp(-t * 14))
