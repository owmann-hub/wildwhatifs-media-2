# our own synthesized effects for the nointernet episode: café murmur, neon power-down, phone buzz, bike bell, notification ping, TV crowd
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1201)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/nointernet_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
# café / street murmur (10 s bed): band-passed noise with slow 'voice' modulation + cup clinks
n = int(10 * SR); t = np.arange(n) / SR; x = bp(r.standard_normal(n), 250, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.1 * t) * np.sin(2 * np.pi * 0.7 * t))
for k in range(6):
    i = int(r.random() * (n - SR)); L = int(0.25 * SR); tt = np.arange(L) / SR; x[i:i + L] += 1.5 * np.sin(2 * np.pi * (3200 + 800 * r.random()) * tt) * np.exp(-tt * 30)
w('murmur', x, 0.5)
# neon power-down: buzzing hum that sputters and dies with a click
n = int(0.7 * SR); t = np.arange(n) / SR; hum = signal.sawtooth(2 * np.pi * 120 * t) * (np.sin(2 * np.pi * 23 * t) > -0.3) * np.exp(-t * 3)
x = bp(hum, 100, 3000); x[int(0.6 * SR):] *= 0.1; x[:int(0.01 * SR)] += r.standard_normal(int(0.01 * SR)) * 2
w('neon', x, 0.7)
# phone buzz (0.8 s): two vibration pulses
n = int(0.8 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * 170 * t) * (((t > 0.0) & (t < 0.28)) | ((t > 0.42) & (t < 0.7)))
w('buzz', lp(x + 0.3 * np.sign(x), 900), 0.8)
# many phones buzzing at once (2 s)
n = int(2 * SR); x = np.zeros(n); b, _ = sf.read('audio/nointernet_buzz.wav')
for k in range(14):
    i = int(r.random() * 0.9 * SR); g = 0.4 + 0.6 * r.random(); f = 0.85 + 0.3 * r.random(); y = signal.resample(b, int(len(b) / f)); x[i:i + len(y)] += y[:n - i] * g
for k in range(6):
    i = int(r.random() * 1.2 * SR); L = int(0.3 * SR); tt = np.arange(L) / SR; fr = 1400 + 600 * r.random(); x[i:i + L] += 0.35 * (np.sin(2 * np.pi * fr * tt) + 0.5 * np.sin(2 * np.pi * fr * 1.5 * tt)) * np.exp(-tt * 12)
w('allbuzz', x, 0.8)
# message 'sent' swoosh-pop
n = int(0.35 * SR); t = np.arange(n) / SR; f = 600 + 1200 * t / 0.35; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t - 0.15) / 0.08) ** 2)
w('sent', x, 0.6)
# bike bell (ding-ding)
n = int(0.9 * SR); x = np.zeros(n)
for t0 in (0.0, 0.18):
    i = int(t0 * SR); L = n - i; tt = np.arange(L) / SR; x[i:] += (np.sin(2 * np.pi * 2900 * tt) + 0.5 * np.sin(2 * np.pi * 4100 * tt)) * np.exp(-tt * 9)
w('bell', x, 0.6)
# card terminal error beeps
n = int(0.6 * SR); t = np.arange(n) / SR; x = np.sin(2 * np.pi * 520 * t) * (((t > 0) & (t < 0.15)) | ((t > 0.25) & (t < 0.4)))
w('err', x, 0.5)
# TV crowd (4 s): stadium roar-ish noise with a cheer swell
n = int(4 * SR); t = np.arange(n) / SR; x = bp(r.standard_normal(n), 300, 3000) * (0.5 + 0.5 * np.exp(-((t - 2.5) / 0.6) ** 2))
w('tvcrowd', x, 0.5)
print('ok')
