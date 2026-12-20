"""Build word-by-word ASS captions from cue (vo events) + script text. usage: captions.py name"""
import json, sys, re, soundfile as sf
name = sys.argv[1]
import os
_L = json.load(open(f'scripts/{name}.json'))
lines = {L['id']: L['text'] for L in _L}
keys = {L['id']: re.sub(r'[^a-z0-9-]', '', L.get('key', '').lower()) for L in _L}
nocap = {L['id'] for L in _L if L.get('nocap')}
ypos = {L['id']: L['y'] for L in _L if 'y' in L}  # optional per-line caption height, so captions never cover a face
if name == 'sneeze': lines['pay'] = 'And somewhere, very far away, someone whispers...'
cue = json.load(open(f'scripts/{name}_cue.json'))
def ts(t): h=int(t//3600); m=int(t%3600//60); s=t%60; return f"{h}:{m:02d}:{s:05.2f}"
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Inter Display Black,{CAPSZ},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,7,4,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev = []
hdr = hdr.replace("{CAPSZ}", os.environ.get("CAP_SIZE", "86"))
Y = int(os.environ.get('CAP_Y', 1123))
for e in cue['events']:
    if e['type'] != 'vo': continue
    m = re.search(rf'audio/{name}_(\w+)\.wav', e['file'])
    if not m: continue
    lid = m.group(1)
    if lid in nocap: continue
    text = lines[lid].replace('T N T', 'TNT')
    dur = sf.info(e['file']).duration
    words = text.split()
    # weights: letters + pauses after punctuation
    w = []
    for wd in words:
        base = len(re.sub(r'[^A-Za-z0-9]', '', wd)) + 2.5
        pause = 6 if wd.endswith('...') else (3.5 if wd[-1] in '.?!' else (2 if wd[-1] in ',:' else 0))
        w.append((base, pause))
    lead, tail = 0.12, 0.15
    total = sum(a + b for a, b in w); span = dur - lead - tail
    t = e['t'] + lead
    for i, (wd, (a, b)) in enumerate(zip(words, w)):
        d_word = span * a / total; d_pause = span * b / total
        st, en = t, t + d_word + d_pause * 0.6
        clean = wd.strip(',').upper()
        clean = re.sub(r'[.,!]+$', '', clean)
        if keys.get(lid):
            iskey = re.sub(r'[^a-z0-9-]', '', wd.lower()) == keys[lid]; color = '&H003FD2FF&' if iskey else '&H00FFFFFF&'; big = 130 if iskey else 100
        else:
            color = '&H003FD2FF&' if i % 3 == 0 else '&H00FFFFFF&'; big = 100
        ev.append(f"Dialogue: 0,{ts(st)},{ts(en)},W,,0,0,0,,{{\\pos(540,{ypos.get(lid, Y)})\\c{color}\\fscx{int(big*0.7)}\\fscy{int(big*0.7)}\\t(0,90,\\fscx{int(big*1.08)}\\fscy{int(big*1.08)})\\t(90,160,\\fscx{big}\\fscy{big})}}{clean}")
        t += d_word + d_pause
open(f'out/{name}.ass', 'w').write(hdr + '\n'.join(ev) + '\n')
print(name, len(ev), 'words')
