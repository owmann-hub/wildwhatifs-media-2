# our own synthesized effects for the searise episode: sea waves, rushing flood water, splash, bubbles, pigeon wing flaps
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(28)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
# calm sea: slow swells of filtered noise (12 s, loopable bed)
n = int(12 * SR); t = np.arange(n) / SR; sw = 0.55 + 0.45 * np.sin(2 * np.pi * t / 4.0) ** 2
x = lp(r.standard_normal(n), 900) * sw + 0.3 * bp(r.standard_normal(n), 1500, 5000) * sw ** 3
sf.write('audio/searise_waves.wav', x / np.abs(x).max() * 0.6, SR)
# flood rush: broadband water noise that swells (6 s)
n = int(6 * SR); t = np.arange(n) / SR; e = np.minimum(1, t / 1.5) * np.minimum(1, (6 - t) / 1.5)
x = (lp(r.standard_normal(n), 2500) + 0.5 * bp(r.standard_normal(n), 300, 1200)) * e * (1 + 0.2 * np.sin(2 * np.pi * 3 * t))
sf.write('audio/searise_rush.wav', x / np.abs(x).max() * 0.7, SR)
# splash (0.8 s)
n = int(0.8 * SR); t = np.arange(n) / SR; x = bp(r.standard_normal(n), 400, 6000) * np.exp(-t * 7) + 0.4 * np.sin(2 * np.pi * (180 - 120 * t) * t) * np.exp(-t * 9)
sf.write('audio/searise_splash.wav', x / np.abs(x).max() * 0.7, SR)
# bubbles / gulp as something goes under (1.0 s)
n = int(1.0 * SR); x = np.zeros(n)
for k in range(7):
    t0 = int((0.05 + k * 0.12 + r.random() * 0.05) * SR); L = int(0.09 * SR); tt = np.arange(L) / SR; f = 300 + r.random() * 500
    x[t0:t0 + L] += np.sin(2 * np.pi * (f + 2500 * tt) * tt) * np.exp(-tt * 40)
sf.write('audio/searise_bubbles.wav', x / np.abs(x).max() * 0.6, SR)
# wing flaps (1.2 s)
n = int(1.2 * SR); t = np.arange(n) / SR; fl = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 11 * t))) * np.exp(-t * 2.2)
x = bp(r.standard_normal(n) * fl, 400, 3000); sf.write('audio/searise_flap.wav', x / np.abs(x).max() * 0.6, SR); print('ok')
