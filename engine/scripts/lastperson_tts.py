# TTS for lastperson: per-line speed + shout processing (+6 dB, light saturation) - STANDARD ★.11
import json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from scipy import signal
k = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
out = {}
for L in json.load(open("scripts/lastperson.json")):
    s, sr = k.create(L.get("say", L["text"]), voice="af_heart", speed=L.get("speed", 1.1), lang="en-us")
    if L.get("shout"):
        b, a = signal.butter(2, 2500 / (sr / 2), 'high'); s = s + 0.5 * signal.lfilter(b, a, s)
        s = np.tanh(s * 2.0 * 2.2) / 2.2   # +6 dB into light saturation
    sf.write(f"audio/lastperson_{L['id']}.wav", s, sr); out[L["id"]] = round(len(s) / sr, 2)
json.dump(out, open("audio/lastperson_dur.json", "w"), indent=1); print(out, "total", round(sum(out.values()), 1))
