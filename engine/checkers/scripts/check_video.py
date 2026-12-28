#!/usr/bin/env python3
"""Wild What Ifs - VIDEO checker (run on the finished mp4, before it is queued or posted).

usage: python3 check_video.py <video.mp4> [--script script.json] [--voice voice_only.wav|nomusic.mp4] [--out folder]

Needs only ffmpeg/ffprobe, numpy and Pillow. Measures what a machine can measure:
specs, length, black/frozen screens, loudness and peaks, the audio build-up and the quiet beat,
camera movement every 0.1 s (pan + zoom, from block phase correlation), where the eye-catching
part of the frame sits (a rough centring hint), cuts and dead stretches, the loop, the ending energy,
and (with --voice) how varied the narrator's pitch is.
Then (look part) it writes contact sheets with a centre cross and the platform safe zones drawn on, plus
full-size key frames, so Claude can LOOK and score the rest with RUBRIC.md.
Never invent a number: report only what this prints."""
import sys, os, re, json, subprocess, argparse
import numpy as np
from PIL import Image, ImageDraw

def sh(c): r = subprocess.run(c, shell=True, capture_output=True, text=True); return r.stdout + r.stderr
def probe(v):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate', '-of', 'json', v], capture_output=True, text=True).stdout)
    vs = [s for s in j['streams'] if s['codec_type'] == 'video'][0]; a = any(s['codec_type'] == 'audio' for s in j['streams'])
    n, d = vs['r_frame_rate'].split('/'); return float(j['format']['duration']), vs['width'], vs['height'], float(n) / float(d), a

def frames(v, fps, w, h, gray=True):
    pix = 'gray' if gray else 'rgb24'; ch = 1 if gray else 3
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'fps={fps},scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', pix, '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8); return a.reshape(-1, h, w) if gray else a.reshape(-1, h, w, ch)

def phase_shift(a, b, win):
    A = np.fft.fft2(a * win); B = np.fft.fft2(b * win); R = A * np.conj(B); R /= np.abs(R) + 1e-9
    c = np.real(np.fft.ifft2(R)); i = np.unravel_index(np.argmax(c), c.shape); peak = c[i]
    sh_ = [x if x < s // 2 else x - s for x, s in zip(i, c.shape)]
    # sub-pixel (parabola) on each axis
    out = []
    for ax in (0, 1):
        idx = list(i); m = c[tuple(idx)]
        idx[ax] = (i[ax] - 1) % c.shape[ax]; l = c[tuple(idx)]; idx[ax] = (i[ax] + 1) % c.shape[ax]; r = c[tuple(idx)]
        den = l - 2 * m + r; out.append(sh_[ax] + (0.5 * (l - r) / den if abs(den) > 1e-9 else 0))
    return out[1], out[0], peak  # dx, dy, confidence

def camera_motion(F, fps):
    """per step: translation (fraction of frame height per second) and zoom (% size change per second)."""
    H, W = F.shape[1:]; B = 48; win = np.outer(np.hanning(B), np.hanning(B))
    xs = np.linspace(B // 2 + 4, W - B // 2 - 4, 4).astype(int); ys = np.linspace(B // 2 + 4, H - B // 2 - 4, 7).astype(int)
    cx, cy = W / 2, H / 2; res = []
    for k in range(len(F) - 1):
        a, b = F[k].astype(float), F[k + 1].astype(float); rows = []; rhs = []; wts = []
        for y in ys:
            for x in xs:
                pa = a[y - B // 2:y + B // 2, x - B // 2:x + B // 2]; pb = b[y - B // 2:y + B // 2, x - B // 2:x + B // 2]
                if pa.std() < 4: continue  # flat sky: no texture to track
                dx, dy, conf = phase_shift(pb, pa, win)
                if conf < 0.08 or abs(dx) > B / 3 or abs(dy) > B / 3: continue
                X, Y = x - cx, y - cy
                rows += [[1, 0, X, -Y], [0, 1, Y, X]]; rhs += [dx, dy]; wts += [conf, conf]
        if len(rows) >= 12:
            A = np.array(rows) * np.array(wts)[:, None]; bb = np.array(rhs) * np.array(wts)
            p, *_ = np.linalg.lstsq(A, bb, rcond=None)
            res.append((np.hypot(p[0], p[1]) * fps / H, abs(p[2]) * fps * 100, len(rows) // 2))
        else: res.append((None, None, len(rows) // 2))
    return res

def saliency_center(img):
    g = img.astype(float); F = np.fft.fft2(g); A = np.log(np.abs(F) + 1e-6); P = np.angle(F)
    k = np.ones((3, 3)) / 9; Ab = A.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy or dx: pass
    Ab = sum(np.roll(np.roll(A, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    S = np.abs(np.fft.ifft2(np.exp(A - Ab + 1j * P))) ** 2
    for _ in range(3): S = sum(np.roll(np.roll(S, dy, 0), dx, 1) for dy in (-2, 0, 2) for dx in (-2, 0, 2)) / 9
    h, w = S.shape; S[:int(h * 0.22)] = 0; S[int(h * 0.80):] = 0  # ignore title/counter band and the bottom UI band
    t = np.quantile(S, 0.97); m = S >= t; yy, xx = np.nonzero(m)
    if len(xx) == 0: return None
    return xx.mean() / w, yy.mean() / h

def loudness(v):
    o = sh(f'ffmpeg -nostats -i "{v}" -af ebur128=peak=true -f null - 2>&1')
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', o); TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', o)
    M = [(float(t), float(m)) for t, m in re.findall(r't:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+)', o)]
    return (float(I[-1]) if I else None), (float(TP[-1]) if TP else None), M

def pitch_variation(src):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(float) / 32768; N = 640; hop = 320; f0 = []
    for i in range(0, len(x) - N, hop):
        fr = x[i:i + N] * np.hanning(N)
        if np.sqrt((fr ** 2).mean()) < 0.02: continue
        ac = np.correlate(fr, fr, 'full')[N - 1:]; ac /= ac[0] + 1e-9
        lo, hi = 16000 // 400, 16000 // 75; j = lo + np.argmax(ac[lo:hi])
        if ac[j] > 0.5: f0.append(16000 / j)
    if len(f0) < 30: return None
    st = 12 * np.log2(np.array(f0) / np.median(f0)); st = st[np.abs(st) < 12]
    return float(np.std(st)), len(f0)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--script'); ap.add_argument('--voice'); ap.add_argument('--out')
    ap.add_argument('--part', choices=['all', 'look', 'sound'], default='all', help='look = picture checks + sheets; sound = audio checks only')
    a = ap.parse_args(); v = a.video; LOOK = a.part in ('all', 'look'); SOUND = a.part in ('all', 'sound'); name = os.path.splitext(os.path.basename(v))[0]
    out = a.out or f'check_{name}'; os.makedirs(out, exist_ok=True)
    R = []; add = lambda lvl, chk, msg: R.append({'level': lvl, 'check': chk, 'msg': msg}); M = {}
    dur, W, H, fps, has_a = probe(v); M.update(duration=round(dur, 2), width=W, height=H, fps=fps, audio=has_a)
    add('PASS' if (W, H) == (1080, 1920) else 'FAIL', 'format', f'{W}x{H} at {fps:g} fps' + ('' if (W, H) == (1080, 1920) else ' (want 1080x1920 vertical)'))
    add('PASS' if has_a else 'FAIL', 'audio', 'audio track present' if has_a else 'no audio track')
    add('PASS' if 30 <= dur <= 40 else 'FAIL', 'length', f'{dur:.1f} s (target 30-40 s)')

    keys = []; sheets = []
    if LOOK:
        o = sh(f'ffmpeg -i "{v}" -vf blackdetect=d=0.3:pix_th=0.06 -an -f null - 2>&1')
        bl = [(float(x), float(y)) for x, y in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', o)]
        add('PASS' if not bl else 'FAIL', 'black screens', 'none' if not bl else ', '.join(f'{x:.1f}-{y:.1f}s' for x, y in bl))
        o = sh(f'ffmpeg -i "{v}" -vf freezedetect=n=0.003:d=1.5 -an -f null - 2>&1')
        fz = [float(x) for x in re.findall(r'freeze_start: ([\d.]+)', o)]
        add('PASS' if not fz else 'FAIL', 'frozen picture', 'none' if not fz else 'picture still for 1.5 s+ from ' + ', '.join(f'{x:.1f}s' for x in fz))

        # --- camera: always moving (Owen, Dec 26) ---
        sf = 10; F = frames(v, sf, 144, 256)
        cm = camera_motion(F, sf); M['camera_samples'] = len(cm)
        still = [i for i, (t, z, _) in enumerate(cm) if t is not None and t < 0.02 and z < 1.0]  # <2% of frame height/s and <1%/s zoom
        unknown = sum(1 for t, _, _ in cm if t is None)
        runs = []; s0 = None
        for i in range(len(cm) + 1):
            if i in still and s0 is None: s0 = i
            if (i not in still) and s0 is not None:
                if i - s0 >= 8: runs.append((s0 / sf, i / sf))
                s0 = None
        pct = 100 * len(still) / max(1, len(cm) - unknown)
        M['camera_still_pct'] = round(pct, 1); M['camera_still_runs'] = runs
        add('PASS' if not runs else 'FAIL', 'camera always moving', f'camera looks still in {pct:.0f}% of 0.1 s steps' + ('' if not runs else '; still for 0.8 s+ at ' + ', '.join(f'{x:.1f}-{y:.1f}s' for x, y in runs)))
        if unknown > len(cm) * 0.25: add('WARN', 'camera always moving', f'{unknown} of {len(cm)} steps had too little texture to track (sky, flashes): check those by eye')
        # per second summary
        per_s = []
        for s in range(int(dur)):
            seg = [x for x in cm[s * sf:(s + 1) * sf] if x[0] is not None]
            per_s.append(None if not seg else (round(float(np.median([x[0] for x in seg])) * 100, 1), round(float(np.median([x[1] for x in seg])), 1)))
        M['camera_per_second'] = per_s  # (pan % of frame height per s, zoom % per s)

        # --- centring hint ---
        C = frames(v, 2, 128, 228)
        cen = [saliency_center(f) for f in C]
        off = [(i / 2, c) for i, c in enumerate(cen) if c and np.hypot(c[0] - .5, (c[1] - .5) * 1.78) > 0.28]
        M['centre_offsets'] = [(t, round(c[0], 2), round(c[1], 2)) for t, c in off]
        add('PASS' if len(off) <= len(cen) * 0.15 else 'WARN', 'centring (rough)', f'{len(off)} of {len(cen)} half-second frames have their eye-catching part far from the centre' + ('' if not off else ': ' + ', '.join(f'{t:.1f}s' for t, _ in off[:12])) + ' (a hint only: confirm on the sheets, where the cross marks the centre)')

        # --- cuts and dead stretches ---
        o = sh(f'ffmpeg -i "{v}" -vf "select=\'gt(scene,0.28)\',showinfo" -an -f null - 2>&1')
        cuts = [float(x) for x in re.findall(r'pts_time:([\d.]+)', o)]; M['cuts'] = [round(c, 2) for c in cuts]
        diffs = [float(np.abs(F[k + 1].astype(float) - F[k]).mean()) for k in range(len(F) - 1)]
        change = [float(np.mean(diffs[s * sf:(s + 1) * sf])) for s in range(int(dur))]; M['change_per_second'] = [round(x, 2) for x in change]
        dead = []; s0 = None
        for s, c in enumerate(change + [99]):
            if c < 1.2 and s0 is None: s0 = s
            if c >= 1.2 and s0 is not None:
                if s - s0 >= 4: dead.append((s0, s))
                s0 = None
        add('PASS' if not dead else 'FAIL', 'pace', f'{len(cuts)} cuts; ' + ('no dead stretch' if not dead else 'little changes on screen at ' + ', '.join(f'{x}-{y}s' for x, y in dead)))

        # --- loop + ending energy ---
        f0 = F[0].astype(float); fl = F[-1].astype(float); md = float(np.abs(f0 - fl).mean()); M['loop_diff'] = round(md, 1)
        add('PASS' if md <= 25 else 'FAIL', 'loop', f'last vs first frame difference {md:.0f} (25 or less = seamless loop)')
        mid = np.mean(change[int(dur * .35):int(dur * .65)] or [0]); end = np.mean(change[-5:] or [0])
        add('PASS' if end >= mid * 0.8 else 'WARN', 'ending energy', f'last 5 s change {end:.1f} vs middle {mid:.1f} (end should move at least as much; biggest reveal in the last 2-3 s)')

    # --- sound ---
    if SOUND and has_a:
        I, TP, Mo = loudness(v); M.update(lufs=I, true_peak=TP)
        add('PASS' if I is not None and -16 <= I <= -12 else 'WARN', 'loudness', f'{I} LUFS integrated (target about -14)')
        add('PASS' if TP is not None and TP <= -1.0 else 'WARN', 'peaks', f'true peak {TP} dBFS (keep at or under -1)')
        if Mo:
            secs = {}
            for t, m in Mo: secs.setdefault(int(t), []).append(m)
            curve = [round(float(np.mean(secs[k])), 1) for k in sorted(secs)]; M['loudness_per_second'] = curve
            q = len(curve) // 3; build = np.mean(curve[-q:]) - np.mean(curve[:q]) if q else 0
            add('PASS' if build >= -1 else 'WARN', 'sound builds', f'last third is {build:+.1f} LU vs first third (the music should build to the climax)')
            tail = curve[int(len(curve) * .55):-1]; dip = [i for i in range(1, len(tail)) if tail[i] < np.median(curve) - 6]
            add('PASS' if dip else 'WARN', 'quiet beat', 'a quiet beat found before the payoff' if dip else 'no clear quiet beat (6 LU dip) in the second half before the payoff (the stare / silence moment)')
    vs = a.voice if SOUND else None
    if not vs:
        cand = v.replace('.mp4', '-nomusic.mp4'); vs = cand if os.path.exists(cand) else None
    if vs:
        pv = pitch_variation(vs)
        if pv: M['voice_pitch_std_semitones'] = round(pv[0], 2); add('PASS' if pv[0] >= 2.0 else 'WARN', 'voice not robotic (rough)', f'narrator pitch moves {pv[0]:.1f} semitones (std); under 2 sounds flat or robotic. Ears still decide.')
    elif SOUND: add('INFO', 'voice', 'no voice-only or no-music copy given, so pitch variety was not measured; listen to it')

    if LOOK:
        # --- sheets with centre cross and safe zones (top 12%, bottom 22%, right 12% = platform UI) ---
        tw, th = 270, 480; Fc = frames(v, 1, tw, th, gray=False)
        for k in range(0, len(Fc), 10):
            tiles = Fc[k:k + 10]; sheet = Image.new('RGB', (tw * 5, th * 2), (0, 0, 0))
            for j, fr in enumerate(tiles):
                im = Image.fromarray(fr).convert('RGBA'); ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
                d.rectangle([0, 0, tw, int(th * .12)], fill=(255, 0, 0, 55)); d.rectangle([0, int(th * .78), tw, th], fill=(255, 0, 0, 55)); d.rectangle([int(tw * .88), 0, tw, th], fill=(255, 0, 0, 40))
                d.line([tw / 2 - 14, th / 2, tw / 2 + 14, th / 2], fill=(0, 255, 255, 220), width=2); d.line([tw / 2, th / 2 - 14, tw / 2, th / 2 + 14], fill=(0, 255, 255, 220), width=2)
                d.rectangle([tw * .3, th * .3, tw * .7, th * .7], outline=(0, 255, 255, 120))
                d.rectangle([0, th - 26, 60, th], fill=(0, 0, 0, 200)); d.text((6, th - 22), f'{k + j}s', fill=(255, 255, 0, 255))
                sheet.paste(Image.alpha_composite(im, ov).convert('RGB'), ((j % 5) * tw, (j // 5) * th))
            p = f'{out}/sheet_{k:03d}s.jpg'; sheet.save(p, quality=85); sheets.append(p)
        keys = [0.1, 1.5, 3.0, 5.0, dur / 2, dur - 2.5, dur - 0.1]
        for t in keys: sh(f'ffmpeg -y -v error -ss {t:.2f} -i "{v}" -frames:v 1 -vf scale=540:960 "{out}/key_{t:05.1f}s.jpg"')

    order = {'FAIL': 0, 'WARN': 1, 'PASS': 2, 'INFO': 3}; R.sort(key=lambda r: order[r['level']])
    fails = sum(r['level'] == 'FAIL' for r in R); warns = sum(r['level'] == 'WARN' for r in R)
    print(f'VIDEO CHECK: {os.path.basename(v)}  ->  {fails} fail, {warns} warn')
    for r in R: print(f"  [{r['level']}] {r['check']}: {r['msg']}")
    if LOOK: print(f'\nSheets (1 frame/s; red = platform UI zones, cyan cross = centre): {", ".join(os.path.basename(s) for s in sheets)}')
    if LOOK: print('Key frames: ' + ', '.join(f'key_{t:05.1f}s.jpg' for t in keys))
    if LOOK: print('NOW look at every sheet and key frame and score the visual items in RUBRIC.md (premise on screen at frame 0, environment as the star,')
    if LOOK: print('camera on the most important thing, effects and polish, minimal text, scale changes, every step a visible consequence).')
    json.dump({'video': v, 'fails': fails, 'warns': warns, 'results': R, 'measures': M, 'sheets': sheets}, open(f'{out}/report.json', 'w'), indent=1)

if __name__ == '__main__': main()
