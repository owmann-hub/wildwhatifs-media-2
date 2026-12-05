# our own synthesized effects for the lastperson episode: birds/forest ambience, phone ring, alarm, power-down clunk, boar grunts, box thump, tick
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1205)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/lastperson_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
def birds(dur, n, base=3000):
    N = int(dur * SR); x = bp(r.standard_normal(N), 200, 1200) * 0.03
    for _ in range(n):
        c = r.random() * (dur - 0.4); m = int((0.08 + r.random() * 0.15) * SR); tt = np.arange(m) / SR
        f = base + 1500 * np.sin(2 * np.pi * (10 + r.random() * 20) * tt) + r.random() * 1500
        i = int(c * SR); x[i:i + m] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / tt[-1]) * (0.04 + 0.06 * r.random())
    return x
w('birds', birds(12, 14), 0.5)
fo = birds(10, 40, 2600); N = len(fo); t = np.arange(N) / SR
fo += bp(r.standard_normal(N), 4500, 7000) * 0.025 * (1 + 0.5 * np.sin(2 * np.pi * 7 * t))   # insects
fo += lp(r.standard_normal(N), 500) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * t))          # leaves/wind
w('forest', fo, 0.5)
# phone ring (2 bursts of a two-tone trill)
n = int(1.0 * SR); t = np.arange(n) / SR; tri = np.sign(np.sin(2 * np.pi * 20 * t)); f = np.where(tri > 0, 1300, 1050)
x = np.sin(2 * np.pi * np.cumsum(f) / SR) * ((t % 0.5) < 0.38) * 0.6; w('ring', x, 0.55)
# alarm beeps
n = int(1.3 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * 2000 * t) * (((t % 0.25) < 0.1) & (t < 1.0)); w('alarm', x, 0.4)
# power-down: hum falling + clunk
n = int(1.2 * SR); t = np.arange(n) / SR; f = 100 * np.exp(-t * 2.5) + 20
x = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 2) * 0.5
k = int(0.08 * SR); x[:k] += (lp(r.standard_normal(k), 1500) * np.exp(-np.arange(k) / SR * 60)) * 1.2; w('powerdown', x, 0.7)
# boar grunts
def grunt(f0, d):
    n = int(d * SR); t = np.arange(n) / SR; src = signal.sawtooth(2 * np.pi * np.cumsum(f0 * (1 + 0.3 * r.standard_normal(n).cumsum() / n)) / SR) + 0.6 * r.standard_normal(n)
    return bp(src, 150, 900) * np.sin(np.pi * t / d) ** 0.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 25 * t))
g = np.zeros(int(1.6 * SR)); 
for c, f0, d in [(0.0, 90, 0.25), (0.4, 110, 0.2), (0.9, 85, 0.3), (1.3, 220, 0.15)]: i = int(c * SR); s = grunt(f0, d); g[i:i + len(s)] += s
w('grunt', g, 0.6)
# cardboard thump
n = int(0.3 * SR); t = np.arange(n) / SR; w('thump', lp(r.standard_normal(n), 900) * np.exp(-t * 25) + 0.5 * np.sin(2 * np.pi * 110 * t) * np.exp(-t * 18), 0.6)
# clock tick (time jumps)
n = int(0.4 * SR); t = np.arange(n) / SR; x = np.zeros(n)
for c in np.arange(0, 0.36, 0.045): i = int(c * SR); m = int(0.01 * SR); x[i:i + m] += bp(r.standard_normal(m), 2000, 6000)
w('ticks', x, 0.5)
# spoon clinks
n = int(1.5 * SR); t = np.arange(n) / SR; x = np.zeros(n)
for c in [0.1, 0.55, 1.0]: i = int(c * SR); m = int(0.2 * SR); tt = np.arange(m) / SR; x[i:i + m] += np.sin(2 * np.pi * 3100 * tt) * np.exp(-tt * 30)
w('clink', x, 0.4)
print('ok')
