# our own synthesized effects for the invisible-for-a-day video
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(2412)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/invisible_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
# vanish shimmer: rising sparkle arpeggio + airy noise
t = T(1.4); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-(t - d) * 5) * (t > d) for f, d in ((1046, 0), (1318, .08), (1568, .16), (2093, .24), (2637, .32), (3136, .4)))
x += bp(N(t), 3000, 9000) * np.exp(-t * 2) * 0.4; w('vanish', fade(x, .005, .4), .45)
# toothbrush scrubbing
t = T(3.0); x = bp(N(t), 2500, 7000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 6 * t))) * 0.8; w('brush', fade(x, .05, .3), .35)
# cereal crunch (3 bites)
x = np.zeros(int(3.2 * SR))
for b0 in (0.55, 1.55, 2.55):
    for k in range(8): d = T(.04); i = int((b0 + k * 0.03 + r.uniform(0, .02)) * SR); x[i:i + len(d)] += bp(N(d), 900, 6000) * np.exp(-d * 70) * r.uniform(.5, 1)
w('crunch', x, .5)
# gulp / slide down (descending boop)
t = T(0.35); f = 520 * np.exp(-t * 4); w('gulp', fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6), .01, .1), .45)
# sit squish (cartoon thud on a lap)
t = T(0.3); x = np.sin(2 * np.pi * (90 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 14) + bp(N(t), 200, 1200) * np.exp(-t * 30) * 0.5; w('thud', x, .6)
# rain bed
t = T(12.0); x = bp(N(t), 1500, 9000) * 0.6 + lp(N(t), 400) * 0.3
for k in range(500): i = int(r.uniform(0, 11.9) * SR); d = T(.01); x[i:i + len(d)] += bp(N(d), 2000, 8000) * np.exp(-d * 400) * r.uniform(1, 3)
w('rain', fade(x, 1.0, 1.0), .5)
# phone camera shutters
x = np.zeros(int(2.0 * SR))
for k in range(5): d = T(.06); i = int((k * 0.35 + r.uniform(0, .1)) * SR); x[i:i + len(d)] += bp(N(d), 1500, 7000) * np.exp(-d * 90); x[i + 2600:i + 2600 + len(d)] += bp(N(d), 1500, 7000) * np.exp(-d * 120) * .6
w('shutter', x, .5)
# news jingle (our own 4 notes)
t = T(1.6); x = np.zeros(len(t))
for f, d in ((784, 0), (988, .18), (1175, .36), (1568, .6)): x += (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-(t - d) * 4) * (t > d)
w('jingle', fade(x, .005, .3), .45)
# crowd murmur
t = T(9.0); x = sum(bp(N(t), 250 + 120 * k, 600 + 150 * k) * (0.6 + 0.4 * np.sin(2 * np.pi * (0.7 + .3 * k) * t + k)) for k in range(5)); w('crowd', fade(x, .6, 1.2), .45)
# drone hum
t = T(9.0); x = sum(np.sin(2 * np.pi * f * t) for f in (180, 182.5, 361)) * 0.5 + bp(N(t), 800, 3000) * 0.15; w('drone', fade(x, 1.0, 1.0), .3)
# gasp
t = T(0.7); w('gasp', fade(bp(N(t), 600, 4000) * np.exp(-((t - .15) * 6) ** 2), .02, .3))
