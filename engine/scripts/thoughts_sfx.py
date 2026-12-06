# our own synthesized effects for the thoughts episode: square ambience, bubble pops, crowd hum, babble, cup clink, foil crinkle, chess clack, ticks
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(1206)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def w(name, x, g=0.6): sf.write(f'audio/thoughts_{name}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
# square ambience: soft murmur + a few birds + fountain
N = int(14 * SR); t = np.arange(N) / SR
amb = bp(r.standard_normal(N), 250, 1800) * 0.25 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.3 * t)) + bp(r.standard_normal(N), 2500, 8000) * 0.05
for _ in range(10):
    c = r.random() * 13; m = int(0.15 * SR); tt = np.arange(m) / SR; i = int(c * SR)
    amb[i:i + m] += np.sin(2 * np.pi * np.cumsum(3200 + 1200 * np.sin(2 * np.pi * 18 * tt)) / SR) * np.sin(np.pi * tt / tt[-1]) * 0.08
w('amb', amb, 0.5)
# bubble pop
n = int(0.18 * SR); t = np.arange(n) / SR; f = 500 + 1400 * (1 - np.exp(-t * 40))
w('pop', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28), 0.6)
# many pops (the twist)
x = np.zeros(int(1.2 * SR)); p = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28)
for k in range(14): i = int(r.random() * 0.8 * SR); s = signal.resample(p, int(len(p) * (0.7 + 0.6 * r.random()))); x[i:i + len(s)] += s[: len(x) - i] * (0.5 + 0.5 * r.random())
w('pops', x, 0.6)
# crowd hum of 'the song in your head' (a simple tune, many slightly detuned voices)
mel = [64, 67, 69, 67, 64, 62, 64, 67, 69, 72, 69, 67]; dur = 0.26; n = int(len(mel) * dur * SR); hum = np.zeros(n)
for v in range(8):
    det = 1 + (r.random() - 0.5) * 0.012; ph = 0; out = []
    for m in mel:
        k = int(dur * SR); f0 = 440 * 2 ** ((m - 69) / 12) * det * (0.5 if v % 3 == 0 else 1); tt = np.arange(k) / SR
        out.append((np.sin(2 * np.pi * f0 * tt) + 0.3 * np.sin(4 * np.pi * f0 * tt)) * np.minimum(1, np.minimum(tt / 0.03, (dur - tt) / 0.05)))
    hum += np.concatenate(out)[:n]
hum = lp(hum, 1800); w('hum', np.concatenate([hum, hum]), 0.5)
# babble (twist): band-limited noise bursts like many voices
n = int(2.6 * SR); t = np.arange(n) / SR; bab = np.zeros(n)
for k in range(30):
    c = r.random() * 2.3; m = int((0.15 + r.random() * 0.25) * SR); tt = np.arange(m) / SR; i = int(c * SR); f0 = 120 + r.random() * 160
    src = signal.sawtooth(2 * np.pi * f0 * (1 + 0.05 * np.sin(2 * np.pi * 5 * tt)) * tt) * np.sin(np.pi * tt / tt[-1])
    bab[i:i + m] += bp(src, 300, 2500)[: n - i] * 0.5
w('babble', bab * np.minimum(1, (n - np.arange(n)) / (0.4 * SR)), 0.55)
# cup clink
n = int(0.5 * SR); t = np.arange(n) / SR; w('clink', np.sin(2 * np.pi * 2900 * t) * np.exp(-t * 25) + 0.4 * np.sin(2 * np.pi * 4300 * t) * np.exp(-t * 35), 0.4)
# foil crinkle
n = int(1.2 * SR); x = hp = bp(r.standard_normal(n), 3000, 9000) * (r.random(n) > 0.97) * 3 + bp(r.standard_normal(n), 2000, 7000) * 0.2
w('foil', x * np.sin(np.pi * np.arange(n) / n), 0.45)
# chess clack
n = int(0.15 * SR); t = np.arange(n) / SR; w('clack', bp(r.standard_normal(n), 1500, 5000) * np.exp(-t * 60) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 50), 0.5)
# clock ticks (time jumps)
n = int(0.4 * SR); x = np.zeros(n)
for c in np.arange(0, 0.36, 0.045): i = int(c * SR); m = int(0.01 * SR); x[i:i + m] += bp(r.standard_normal(m), 2000, 6000)
w('ticks', x, 0.5)
# night crickets
n = int(8 * SR); t = np.arange(n) / SR; cr = np.sin(2 * np.pi * 4200 * t) * ((np.sin(2 * np.pi * 2.5 * t) > 0.6) * (np.sin(2 * np.pi * 40 * t) > 0)) * 0.3 + bp(r.standard_normal(n), 200, 800) * 0.05
w('night', cr, 0.35)
print('ok')
