# TTS for gravityflip: af_heart 1.1; whisper line per STANDARD ★.11 (speed 0.7, -8 dB, high-pass 300 Hz, breath noise)
import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from scipy import signal
k = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
out = {}; r = np.random.default_rng(8)
for L in json.load(open("scripts/gravityflip.json")):
    s, sr = k.create(L.get("say", L["text"]), voice="af_heart", speed=L.get("speed", 1.1), lang="en-us")
    a = np.abs(s); th = 0.01 * a.max(); idx = np.where(a > th)[0]; s = s[max(0, idx[0] - 600): idx[-1] + 2400]
    if L.get("whisper"):
        b, a2 = signal.butter(2, 300 / (sr / 2), 'high'); s = signal.lfilter(b, a2, s)
        env = np.abs(signal.lfilter(*signal.butter(2, 20 / (sr / 2)), np.abs(s)))
        bb, aa = signal.butter(2, [1500 / (sr / 2), 6000 / (sr / 2)], 'band')
        s = s * 10 ** (-8 / 20) + signal.lfilter(bb, aa, r.standard_normal(len(s))) * env * 0.6
    if L.get("shout"):
        s = np.tanh(s / (np.abs(s).max() + 1e-9) * 2.2) * 0.95
    sf.write(f"audio/gravityflip_{L['id']}.wav", s, sr); out[L["id"]] = round(len(s) / sr, 2)
json.dump(out, open("audio/gravityflip_dur.json", "w"), indent=1); print(out, "total", round(sum(out.values()), 1))
