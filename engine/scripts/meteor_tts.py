# voice: af_heart at 1.1; the shout line at 1.15 (gain/saturation applied in the mix)
import json, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("models/kokoro-v1.0.onnx", "models/voices-v1.0.bin")
lines = json.load(open("scripts/meteor.json")); out = {}
for L in lines:
    sp = 1.15 if L.get("shout") else 1.1
    s, sr = k.create(L.get("say", L["text"]), voice="af_heart", speed=sp, lang="en-us")
    # trim leading/trailing silence
    import numpy as np
    a = np.abs(s); th = 0.01 * a.max(); idx = np.where(a > th)[0]; s = s[max(0, idx[0] - 600): idx[-1] + 2400]
    sf.write(f"audio/meteor_{L['id']}.wav", s, sr); out[L["id"]] = round(len(s) / sr, 2)
json.dump(out, open("audio/meteor_dur.json", "w"), indent=1); print(out, "total", round(sum(out.values()), 1))
