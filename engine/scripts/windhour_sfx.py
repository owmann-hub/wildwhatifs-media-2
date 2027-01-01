# our own synthesized effects for "What if the wind got stronger every hour?" (all made in code with numpy/scipy: copyright-safe)
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; r = np.random.default_rng(101)
def bp(x, a, b): bb, aa = signal.butter(2, [a / (SR / 2), b / (SR / 2)], 'band'); return signal.lfilter(bb, aa, x)
def lp(x, f): bb, aa = signal.butter(2, f / (SR / 2)); return signal.lfilter(bb, aa, x)
def hp(x, f): bb, aa = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(bb, aa, x)
def w(n, x, g=0.5): sf.write(f'audio/windhour_{n}.wav', x / (np.abs(x).max() + 1e-9) * g, SR)
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda t: r.standard_normal(len(t))
def fade(x, a=.05, b=.2): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
TOT = 38.4; RW = 2.2
L = dict(l2=5.3, l3=8.1, l4=11.0, l5=14.05, l6=18.3, l7=22.55, l8=26.05, l9=30.3)
HK = [(RW, 1), (L['l2'], 1.7), (L['l2'] + .5, 2), (L['l3'], 2.7), (L['l3'] + .5, 6), (L['l4'], 6.6), (L['l4'] + .5, 9), (L['l5'], 9.6), (L['l5'] + .55, 12), (L['l6'], 13.6), (L['l6'] + .6, 26), (L['l7'], 28), (L['l7'] + .7, 50), (L['l8'], 56), (L['l8'] + .9, 124), (L['l9'], 132), (L['l9'] + 1, 250), (TOT, 258)]
def hour(tt):
    if tt <= RW: return 258.0 if tt < 1.5 else 1.0
    for (a, ha), (b, hb) in zip(HK, HK[1:]):
        if tt < b: return ha + (hb - ha) * (tt - a) / (b - a)
    return 258.0
# 1) the wind bed: band-passed noise whose brightness + loudness follow the wind speed; a whistle above 100 km/h; muffled inside the house
t = T(TOT); z = N(t); hrs = np.array([hour(x) for x in np.arange(0, TOT, 0.05)]); kmh = np.interp(t, np.arange(0, TOT, 0.05), hrs) * 10
lvl = np.clip(np.log10(kmh + 5) / np.log10(2600), 0, 1) ** 1.3
seg = 4096; out = np.zeros(len(t)); zi = None
for k in range(0, len(t), seg):
    c = 250 + 2600 * lvl[k]; bb, aa = signal.butter(2, [max(80, c * 0.35) / (SR / 2), min(16000, c * 2.2) / (SR / 2)], 'band')
    if zi is None: zi = signal.lfilter_zi(bb, aa) * 0
    out[k:k + seg], zi = signal.lfilter(bb, aa, z[k:k + seg], zi=zi)
gust = 0.65 + 0.35 * np.sin(2 * np.pi * 0.31 * t) * np.sin(2 * np.pi * 0.13 * t + 1)
wh = np.sin(2 * np.pi * np.cumsum(700 + 900 * lvl + 120 * np.sin(2 * np.pi * 0.4 * t)) / SR) * np.clip((kmh - 100) / 300, 0, 1) * 0.18
inside = ((t > L['l6']) & (t < 19.0)).astype(float); inside = lp(inside, 3)
bed = (out * (0.15 + 0.85 * lvl) * gust + wh) * (1 - 0.5 * inside) + lp(z, 90) * lvl * 0.6
w('windbed', fade(bed, .05, .3), .8)
# 2) kite flutter (fabric snapping ~12-20 Hz), rising with the wind, until you let go at 12.2
t = T(10.0); f = 12 + 8 * (t / 10); am = (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))) * (t / 10) ** 0.7
w('kite', fade(bp(N(t), 300, 3000) * am, .2, .3), .5)
# 3) bins clattering (plastic knocks)
t = T(2.4); x = np.zeros(len(t))
for c in (0.0, 0.35, 0.62, 1.0, 1.3, 1.75, 2.0):
    i = int(c * SR); d = T(.18); x[i:i + len(d)] += (bp(N(d), 200, 2500) * np.exp(-d * 28) + np.sin(2 * np.pi * 180 * d) * np.exp(-d * 30)) * (0.6 + 0.4 * r.random())
w('bins', x, .6)
# 4) the tree rips out: creaking + wood cracks + roots tearing + a thud
t = T(2.2); cr = np.sin(2 * np.pi * np.cumsum(90 + 60 * np.sin(2 * np.pi * 1.3 * t)) / SR) * np.exp(-t * 1.2) * 0.4
cracks = np.zeros(len(t))
for c in np.sort(r.random(14) * 1.0): i = int(c * SR); d = T(.05); cracks[i:i + len(d)] += hp(N(d), 1500) * np.exp(-d * 90) * (1.2 + r.random())
tear = bp(N(t), 150, 900) * np.exp(-((t - 0.5) / 0.35) ** 2) * 0.8
thud = np.zeros(len(t)); d = T(.6); i = int(1.3 * SR); thud[i:i + len(d)] = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-d * 4) + 30) / SR) * np.exp(-d * 6)
w('tree', fade(cr + cracks + tear + thud, .01, .3), .8)
# 5) city storm: rain hiss + rattling + a distant siren-free hum
t = T(4.3); rain = hp(N(t), 2500) * 0.35 + bp(N(t), 600, 2400) * 0.2 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t)); rat = np.zeros(len(t))
for c in r.random(25) * 4.2: i = int(c * SR); d = T(.03); rat[i:i + len(d)] += bp(N(d), 1500, 5000) * np.exp(-d * 120) * 0.6
w('city', fade(rain + rat, .1, .3), .6)
# 6) thunder (our own): a crack then a long low roll
t = T(2.5); th = hp(N(t), 800) * np.exp(-t * 18) * 1.2 + lp(N(t), 180) * np.exp(-t * 1.3) * 2.0 * (0.7 + 0.3 * np.sin(2 * np.pi * 3 * t)); w('thunder', fade(th, .002, .5), .8)
# 7) cloth rip (awnings tearing) + metal groan (billboard)
t = T(0.6); w('rip', fade(bp(N(t), 800, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 60 * t * (1 + t)))) * np.exp(-t * 4), .005, .2), .6)
t = T(1.6); gr = np.sin(2 * np.pi * np.cumsum(140 - 60 * t + 20 * np.sin(2 * np.pi * 5 * t)) / SR); gr = signal.sawtooth(2 * np.pi * np.cumsum(110 - 40 * t) / SR) * 0.3 + gr * 0.4; w('metal', fade(bp(gr, 100, 2500) * np.exp(-t * 1.0), .05, .3), .6)
# 8) the roof tears off: creak, nails popping, a huge rip and a whoosh away
t = T(2.4); cr = np.sin(2 * np.pi * np.cumsum(60 + 40 * t) / SR) * 0.3 * (t < 0.8); pops = np.zeros(len(t))
for c in 0.3 + r.random(16) * 0.7: i = int(c * SR); d = T(.03); pops[i:i + len(d)] += hp(N(d), 2000) * np.exp(-d * 150) * 1.5
big = bp(N(t), 120, 3000) * np.exp(-((t - 0.9) / 0.3) ** 2) * 1.2; away = bp(N(t), 300, 2000) * np.clip((t - 1.0) / 0.3, 0, 1) * np.exp(-np.clip(t - 1.3, 0, 9) * 2.5) * 0.7
w('roof', fade(cr + pops + big + away, .01, .3), .9)
# 9) flyby whooshes (doppler) for the cars/sheds/trees passing overhead
t = T(0.9); f = 500 * (1 + 0.6 * np.tanh((0.45 - t) * 8)); x = bp(N(t), 200, 3000) * np.exp(-((t - 0.45) / 0.2) ** 2) + np.sin(2 * np.pi * np.cumsum(f * 0.3) / SR) * np.exp(-((t - 0.45) / 0.18) ** 2) * 0.3; w('flyby', fade(x, .01, .1), .6)
# 10) sonic boom (the double 'N-wave' crack) + glass shattering in waves
t = T(2.0); nw = np.zeros(len(t))
for c in (0.0, 0.13): i = int(c * SR); d = T(.02); nw[i:i + len(d)] += np.linspace(1, -1, len(d)) * 1.5
boomx = lp(nw, 3000) + lp(N(t), 120) * np.exp(-t * 2.2) * 1.6; w('sonic', fade(boomx, .001, .4), .9)
t = T(3.2); gl = np.zeros(len(t))
for k in range(220):
    st = int((r.random() ** 1.3) * 2.6 * SR); fr = 2500 + r.random() * 6000; m = len(t) - st; tt = np.arange(m) / SR
    gl[st:] += np.sin(2 * np.pi * fr * tt) * np.exp(-tt * (25 + r.random() * 40)) * 0.2
gl += hp(N(t), 4000) * np.exp(-t * 1.2) * 0.35; w('glass', fade(gl, .01, .4), .6)
# 11) space: a deep storm roar with the whole-planet wind in it
t = T(8.5); sp = lp(N(t), 160) * 1.5 + bp(N(t), 300, 1800) * 0.3 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.5 * t)) + sum(np.sin(2 * np.pi * f * t) for f in (41, 61.5)) * 0.1
w('space', fade(sp, .3, .5), .7)
print('sfx ok')
