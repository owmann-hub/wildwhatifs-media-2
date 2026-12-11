# our own synthesized effects for the no-sleep episode: shovel scrape, fast scribble, spray hiss, crash, cash ding, splash
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1211)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/nosleep_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
t = T(0.35); x = bp(r.standard_normal(len(t)), 600, 5000) * np.clip(t / 0.02, 0, 1) * np.exp(-t * 7) + 0.6 * lp(r.standard_normal(len(t)), 250) * np.exp(-t * 18); w('dig', x, 0.6)
t = T(2.4); x = bp(r.standard_normal(len(t)), 2500, 8000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 9 * t))) * np.clip(t / 0.1, 0, 1) * np.clip((2.4 - t) / 0.2, 0, 1); w('scribble', x, 0.35)
t = T(4.0); x = bp(r.standard_normal(len(t)), 1500, 9000) * np.clip(t / 0.05, 0, 1) * np.clip((4.0 - t) / 1.0, 0, 1) + 0.4 * lp(r.standard_normal(len(t)), 400) * np.clip(t / 0.05, 0, 1) * np.exp(-t * 0.5); w('spray', x, 0.5)
t = T(1.0); x = lp(r.standard_normal(len(t)), 1200) * np.exp(-t * 5) + 0.9 * np.sin(2 * np.pi * (70 * np.exp(-t * 3)) * t) * np.exp(-t * 6) + bp((r.random(len(t)) < 0.02) * 3.0, 1500, 6000) * np.exp(-t * 4); w('crash', x, 0.85)
t = T(0.9); x = (np.sin(2 * np.pi * 1568 * t) + 0.6 * np.sin(2 * np.pi * 2093 * t) * (t > 0.08)) * np.exp(-t * 5); w('ding', x, 0.5)
t = T(0.9); x = bp(r.standard_normal(len(t)), 300, 4000) * np.clip(t / 0.02, 0, 1) * np.exp(-t * 5); w('splash', x, 0.6)
print('ok')
