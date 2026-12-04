# our own synthesized effects for the hiccups episode: hic (human), Mittens' tiny hic, launch thump, church bell, jet hum, wind
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1204)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/hiccups_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
def hic(f0, dur, formants):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.35 * np.exp(-t * 40))                      # pitch drops fast (the gulp)
    src = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR, 0.3)
    v = sum(bp(src, a, b) * g for a, b, g in formants)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 22)
    click = np.zeros(n); k = int(0.004 * SR); click[:k] = r.standard_normal(k) * np.linspace(1, 0, k)
    return v * env + 0.6 * bp(click, 800, 5000)
w('hic', hic(190, 0.22, [(500, 900, 1.0), (1300, 1900, 0.6), (2400, 3000, 0.25)]), 0.7)
w('mhic', hic(620, 0.14, [(900, 1500, 1.0), (2200, 3200, 0.5)]), 0.6)
# launch thump (0.7 s): low boom + air puff
n = int(0.7 * SR); t = np.arange(n) / SR
x = np.sin(2 * np.pi * np.cumsum(90 - 50 * t / 0.7) / SR) * np.exp(-t * 6) + 0.5 * bp(r.standard_normal(n), 200, 1500) * np.exp(-t * 10); w('thump', x, 0.8)
# church bell (3 s)
n = int(3 * SR); t = np.arange(n) / SR
x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((262, 1, 0.9), (524, 0.6, 1.2), (629, 0.5, 1.6), (787, 0.35, 2.0), (1050, 0.25, 2.6), (131, 0.5, 0.8))); w('bell', x, 0.6)
# jet hum (3.6 s)
n = int(3.6 * SR); t = np.arange(n) / SR
x = lp(r.standard_normal(n), 700) * 0.8 + 0.3 * np.sin(2 * np.pi * 110 * t) + 0.15 * bp(r.standard_normal(n), 2000, 4000); x *= np.clip(t / 0.5, 0, 1) * np.clip((3.6 - t) / 0.8, 0, 1); w('jet', x, 0.5)
# high wind (3 s)
n = int(3 * SR); t = np.arange(n) / SR
x = bp(r.standard_normal(n), 300, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * np.sin(np.pi * t / 3); w('wind', x, 0.5)
# shade slide (0.4 s)
n = int(0.4 * SR); t = np.arange(n) / SR
x = bp(r.standard_normal(n), 1500, 5000) * np.sin(np.pi * t / 0.4) + 0.4 * np.sin(2 * np.pi * 180 * t) * np.exp(-((t - 0.38) * 60) ** 2); w('shade', x, 0.45)
print('ok')
