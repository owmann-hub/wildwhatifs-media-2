# TTS for thoughts: per-line speed + whisper processing (STANDARD ★.11: speed 0.7, -8 dB, high-pass 300 Hz, breath noise)
import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from scipy import signal
k = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
out = {}; r = np.random.default_rng(6)
for L in json.load(open("scripts/thoughts.json")):
    s, sr = k.create(L.get("say", L["text"]), voice="af_heart", speed=L.get("speed", 1.1), lang="en-us")
    if L.get("whisper"):
        b, a = signal.butter(2, 300 / (sr / 2), 'high'); s = signal.lfilter(b, a, s)
        env = np.abs(signal.lfilter(*signal.butter(2, 20 / (sr / 2)), np.abs(s)))
        bb, aa = signal.butter(2, [1500 / (sr / 2), 6000 / (sr / 2)], 'band')
        s = s * 10 ** (-8 / 20) + signal.lfilter(bb, aa, r.standard_normal(len(s))) * env * 0.6
    sf.write(f"audio/thoughts_{L['id']}.wav", s, sr); out[L["id"]] = round(len(s) / sr, 2)
json.dump(out, open("audio/thoughts_dur.json", "w"), indent=1); print(out, "total", round(sum(out.values()), 1))
