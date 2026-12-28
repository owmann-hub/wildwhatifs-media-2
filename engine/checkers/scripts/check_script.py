#!/usr/bin/env python3
"""Wild What Ifs - SCRIPT checker (run BEFORE anything is rendered).

usage: python3 check_script.py <script.json | script.txt> [--others <folder of other scripts>] [--out report.json]

script.json = the pipeline's format: a list of {"text": ..., "speed": ..., "formula": ...}
script.txt  = one narration line per line (the first line is the title question).

It runs the checks a machine can do (title, length, upgrades, counter, facts, scale ladder,
variety) and prints the JUDGMENT QUESTIONS that Claude must answer by reading the script.
"""
import sys, json, re, os, glob, argparse

NUM_WORDS = {'zero':0,'one':1,'two':2,'three':3,'four':4,'five':5,'six':6,'seven':7,'eight':8,'nine':9,'ten':10,
  'eleven':11,'twelve':12,'thirteen':13,'fourteen':14,'fifteen':15,'sixteen':16,'seventeen':17,'eighteen':18,'nineteen':19,
  'twenty':20,'thirty':30,'forty':40,'fifty':50,'sixty':60,'seventy':70,'eighty':80,'ninety':90,'hundred':100,
  'thousand':1e3,'million':1e6,'billion':1e9,'trillion':1e12,'first':1,'second':2,'third':3,'half':0.5,'double':2,'twice':2}
COUNTER_UNITS = r'(second|minute|hour|day|night|week|month|year|decade|century|step|level|breath|sneeze|hiccup|jump|fold|time|round|wave|drop|floor|metre|meter|km|kilometre|degree|°)'
# Scale ladder (Owen: street level -> planet -> space). Stage numbers only go up.
SCALE = [
  (0, 'body', r'\b(your (body|skin|hair|nails|hands?|face|lungs|heart|blood|eyes|voice|brain)|you sneeze|you breathe|body temperature)\b'),
  (1, 'room/house', r'\b(room|bedroom|kitchen|bed|pillow|sofa|couch|house|home|window|garden|backyard|fridge|desk|door)\b'),
  (2, 'street', r'\b(street|road|neighbou?rs?|next door|block|park|school|shop|car)\b'),
  (3, 'city/town', r'\b(town|city|cities|skyscrapers?|stadium|downtown|suburbs?)\b'),
  (4, 'country/ocean', r'\b(country|countries|continent|ocean|oceans|sea|coast|mountains?|desert|forest|europe|america|africa|asia)\b'),
  (5, 'planet', r'\b(earth|planet|world|globe|everyone|everybody|every person|all humans|humanity|billion people|atmosphere)\b'),
  (6, 'space', r'\b(space|orbit|moon|sun|mars|jupiter|solar system|galaxy|universe|stars?|space station|satellites?)\b'),
]
# Owen, Dec 28 (voice call): the premise must hit the WHOLE PLANET or YOUR OWN BODY. Nothing in between (one house, one object).
WORLD = r'\b(earth|planet|world|everyone|everybody|every|all|humans|humanity|sun|moon|gravity|oceans?|sky|rain|air|oxygen|weather|time|light|friction|electricity|internet|metal|water)\b'
BODY = r'\b(you|your)\b.*\b(body|skin|hair|nails|sneeze|breath|breathe|blood|heart|temperature|height|grew|grow|shrank|shrink|voice|eyes|speed|strength|jump|run|fly|teleport|invisible|sleep)\b|\b(you could|you were|you became|you ran|you never)\b'
MIDDLE = r'\b(in your (bedroom|room|house|kitchen|garden|backyard|yard|fridge|car|school|street|beach|town)|your (fridge|phone|car|tree|house|skateboard|ice cream|pillow|bed|gum|snowball|lights?|beach|backyard|street|school))\b|\b(a|one|single) (tree|house|car|fridge|phone|lamp|chair)\b'
STACK = r'\b(and|while|at the same (time|speed)|each time|every time .* (twice|double)|twice as)\b'

def words(s): return re.findall(r"[A-Za-z0-9'°%]+", s)
def norm(s): return [w.lower() for w in words(s)]

def numbers_in(s):
    vals = [float(x.replace(',', '')) for x in re.findall(r'\d[\d,]*\.?\d*', s)]
    for w in norm(s):
        if w in NUM_WORDS: vals.append(NUM_WORDS[w])
    return vals

def load(path):
    if path.endswith('.json'):
        d = json.load(open(path)); L = d if isinstance(d, list) else d.get('lines', [])
        return [x if isinstance(x, dict) else {'text': x} for x in L]
    return [{'text': t.strip()} for t in open(path) if t.strip()]

def stages_of(text):
    t = text.lower()
    return [(n, name) for n, name, rx in SCALE if re.search(rx, t)]

def place_text(x):
    # spoken line + any 'place: ...' scene note the writer put in the formula field
    notes = ' '.join(re.findall(r'place(?: [A-Z])?\)?:\s*([^.;()]+)', x.get('formula', '')))
    return x['text'] + ' ' + notes

def premise(title):
    tl = title.lower(); after = re.sub(r'^\s*what if\s+', '', tl)
    scope = 'world' if re.search(WORLD, tl) else 'body' if re.search(BODY, tl) else 'unclear'
    if re.search(MIDDLE, tl): scope = 'middle'
    n = len(words(after.rstrip('?'))); stack = bool(re.search(STACK, after))
    return scope, n, stack

def check_titles(titles):
    print('PREMISE CHECK (Dec 28 rule: whole planet or your own body, nothing in between; <=8 words; one rule)')
    for t in titles:
        scope, n, stack = premise(t)
        lvl = 'FAIL' if scope == 'middle' or n > 8 else 'WARN' if scope == 'unclear' or stack else 'PASS'
        print(f'  [{lvl}] {t}  ->  scope: {scope}, {n} words' + (', may stack two ideas' if stack else ''))
    print('Claude still judges each: does it change the whole world (or your body) in a way people get in 1 second, and can every step follow logically?')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('script', nargs='?'); ap.add_argument('--others'); ap.add_argument('--out')
    ap.add_argument('--titles', nargs='+', help='quick check of premise titles only (topic ideas, a month plan)')
    a = ap.parse_args()
    if a.titles: return check_titles(a.titles)
    L = load(a.script); texts = [x['text'] for x in L]
    R = []  # (level, check, message)
    add = lambda lvl, chk, msg: R.append({'level': lvl, 'check': chk, 'msg': msg})

    # 1. Title
    title = texts[0] if texts else ''
    after = re.sub(r'^\s*what if\s+', '', title, flags=re.I)
    if not re.match(r'^\s*what if\b', title, re.I): add('FAIL', 'title', f'first line must be the "What if ...?" title question, word for word: "{title}"')
    if not title.strip().endswith('?'): add('FAIL', 'title', 'title question must end with "?"')
    n_after = len(words(after.rstrip('?')))
    add('PASS' if n_after <= 8 else 'FAIL', 'title', f'{n_after} words after "What if" (max 8)')
    if re.search(STACK, after.lower()): add('WARN', 'title', 'title may stack two ideas ("and", "while", "each time ... twice"): one simple rule only')

    # 2. Premise scope (Dec 28 rule: whole planet or your own body, nothing in between)
    tl = title.lower()
    scope = 'world' if re.search(WORLD, tl) else 'body' if re.search(BODY, tl) else 'unclear'
    if re.search(MIDDLE, tl): scope = 'middle'
    if scope == 'middle': add('FAIL', 'premise scope', f'premise is about one place or one object ("{title}"). Rule (Dec 28): it must hit the whole planet or your own body')
    elif scope == 'unclear': add('WARN', 'premise scope', 'could not tell if the premise hits the whole planet or your own body: Claude must judge')
    else: add('PASS', 'premise scope', f'premise reads as {scope}-scale')

    # 3. Length estimate (calibrated on the Dec 23 and Dec 28 videos: ~3 words/s at speed 1.0, + gaps)
    est = 1.5  # rewind
    for x in L: est += len(words(x['text'])) / (3.0 * float(x.get('speed', 1.0))) + 0.4
    add('PASS' if 30 <= est <= 40 else 'FAIL', 'length', f'estimated {est:.0f} s of narration (target 30-40 s)')

    # 4. Line length
    long = [(i, len(words(t))) for i, t in enumerate(texts) if len(words(t)) > 12]
    add('PASS' if not long else 'WARN', 'short lines', 'all lines 12 words or fewer' if not long else 'lines over 12 words: ' + ', '.join(f'line {i} ({n})' for i, n in long))

    # 5. Upgrades: a line with a number/count = a step (the visible consequence is judged by Claude)
    body = list(range(1, len(texts) - 1))
    ups = [i for i in body if numbers_in(texts[i]) and re.search(COUNTER_UNITS + r'|\d|' + '|'.join(NUM_WORDS), texts[i].lower())]
    add('PASS' if len(ups) >= 7 else 'FAIL', 'upgrades', f'{len(ups)} numbered steps found (min 7): lines {ups}')
    if ups and ups[0] > 3: add('FAIL', 'first upgrade', f'first upgrade only on line {ups[0]} (must be by line 2-3)')
    gaps = [i for i in body if i not in ups and i + 1 in body and i + 1 not in ups]
    if gaps: add('WARN', 'pace', f'two non-upgrade lines in a row at lines {gaps}: never two explaining lines in a row')

    # 6. Counter: same unit word, rising values
    units = [re.search(COUNTER_UNITS, texts[i].lower()) for i in ups]
    unit_names = [u.group(1) for u in units if u]
    first_vals = []
    for i in ups:
        v = numbers_in(texts[i]); first_vals.append(v[0] if v else None)
    if unit_names: add('INFO', 'counter', f'counter words used: {sorted(set(unit_names))}')
    drops = [ups[k] for k in range(1, len(first_vals)) if first_vals[k] is not None and first_vals[k-1] is not None and first_vals[k] < first_vals[k-1] and 'minus' not in texts[ups[k]].lower() and unit_names[k:k+1] == unit_names[k-1:k]]
    if drops and not any('minus' in texts[i].lower() or 'countdown' in texts[i].lower() for i in ups): add('WARN', 'counter', f'counter value goes down at lines {drops} (check it really climbs)')

    # 7. Scale ladder: must END bigger than it STARTS (Dec 28 rule) and climb street -> planet -> space
    stages = [(i, stages_of(place_text(L[i]))) for i in range(1, len(L))]
    seq = [(i, st) for i, st in stages if st]
    if seq:
        ladder = ' -> '.join(f'{max(st)[1]}(l{i})' for i, st in seq)
        add('INFO', 'scale ladder', ladder)
        early = [min(st) for i, st in seq if i <= 3] or [min(seq[0][1])]
        late = [max(st) for i, st in seq if i >= len(L) - 3] or [max(seq[-1][1])]
        start, end = min(early), max(late); peak = max(max(st) for _, st in seq)
        add('PASS' if end[0] > start[0] else 'FAIL', 'ends bigger', f'story starts at {start[1]}, last lines reach {end[1]}, biggest anywhere {peak[1]} (Dec 28 rule: end bigger than it starts)')
        if peak[0] < 5 and scope != 'body': add('WARN', 'scale', f'never reaches planet or space scale (top: {peak[1]})')
    else: add('WARN', 'scale ladder', 'no place words found: Claude must check the scale changes in the scene notes')

    # 8. Ending
    last = texts[-1] if texts else ''
    if '?' not in last: add('FAIL', 'ending', 'last line must ask one specific question viewers can answer')
    elif re.search(r'what should we (try|do) next|let me know|comment below', last.lower()): add('FAIL', 'ending', 'ending question is generic; ask about THIS video')
    else: add('PASS', 'ending', f'ends on a question: "{last}"')

    # 9. Facts: every numbered line needs a formula/source
    nos = [i for i in ups if not L[i].get('formula')]
    if any('formula' in x for x in L):
        add('PASS' if not nos else 'FAIL', 'facts', 'every numbered line has a formula/source' if not nos else f'numbered lines without a formula or source: {nos}')
        src = sum(1 for x in L if re.search(r'https?://', x.get('formula', '')))
        add('INFO', 'facts', f'{src} lines cite a web source')
    else: add('WARN', 'facts', 'no formula fields: every number must be checked and its source noted')

    # 10. Variety vs earlier scripts (YouTube inauthentic-content risk + boring repeats)
    if a.others:
        stop = set('the a an of to in is it your you and on at for with by as be are was this that its from or but so than what if into out up'.split())
        me = set(norm(' '.join(texts))) - stop; my_open = [' '.join(norm(t)[:2]) for t in texts[1:-1]]
        sims = []
        for p in glob.glob(os.path.join(a.others, '*.json')):
            if os.path.abspath(p) == os.path.abspath(a.script) or re.search(r'_(cue|sfx|tts)', p): continue
            try: O = [x['text'] if isinstance(x, dict) else x for x in json.load(open(p))]
            except Exception: continue
            ow = set(norm(' '.join(O))) - stop
            if not ow: continue
            j = len(me & ow) / len(me | ow)
            oo = [' '.join(norm(t)[:2]) for t in O[1:-1]]
            struct = len(set(my_open) & set(oo)) / max(1, len(set(my_open)))
            sims.append((round(j, 2), round(struct, 2), os.path.basename(p)))
        sims.sort(reverse=True)
        if sims:
            top = sims[0]
            add('WARN' if top[0] > 0.3 or top[1] > 0.5 else 'PASS', 'variety', f'closest earlier script: {top[2]} (word overlap {top[0]}, same line openings {top[1]})')

    order = {'FAIL': 0, 'WARN': 1, 'PASS': 2, 'INFO': 3}
    R.sort(key=lambda r: order[r['level']])
    fails = sum(r['level'] == 'FAIL' for r in R); warns = sum(r['level'] == 'WARN' for r in R)
    print(f'SCRIPT CHECK: {os.path.basename(a.script)}  ->  {fails} fail, {warns} warn')
    for r in R: print(f"  [{r['level']}] {r['check']}: {r['msg']}")
    print('\nJUDGMENT QUESTIONS (Claude answers each, 0-5, with one line of evidence; see RUBRIC.md):')
    for q in ['Premise: does it change the WHOLE WORLD (or your own body), and is it a daydream or fear people get in 1 second?',
              'Logic: for every step, "is this CAUSED by the premise?" Name any step that fails the "why would anyone do that?" test.',
              'Frame 0: is the craziest end state the opening shot, then REWIND, with the first reward by ~5 s?',
              'Visible rewards: does every step show an everyday thing visibly changed (flying, flooding, breaking), each bigger than the last?',
              'Environment is the star: does the world transform (not just a character reacting)? New place every 2-3 steps?',
              'Biggest moment in the last 2-3 s, and the last line runs into the title (loop)?',
              'Comment moment + send-to-a-friend angle present?']:
        print('  - ' + q)
    print('\nSteps to test one by one:')
    for i in ups: print(f'  line {i}: {texts[i]}')
    if a.out: json.dump({'script': a.script, 'fails': fails, 'warns': warns, 'results': R, 'upgrade_lines': ups}, open(a.out, 'w'), indent=1)

if __name__ == '__main__':
    try: main()
    except BrokenPipeError: pass
