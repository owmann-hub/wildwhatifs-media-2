# Wild What Ifs checkers: how they run

Five separate checker agents. Each one is started with the Agent tool as its OWN agent that did not see the
production (a fresh pair of eyes), gets only its instruction file plus the inputs named below, and answers with
a verdict, a score and the fixes. `C` below = the folder that holds this file (in the pipeline repo: `engine/checkers`).
They need only ffmpeg, numpy and Pillow.

| When | Agent | File | Input | Blocks on |
|------|-------|------|-------|-----------|
| 1. Before writing the script | Topic | `C/agents/topic.md` | today's plan title, kind, notes + the last 10 queue titles | NEW TOPIC |
| 2. After the script, before any render | Script | `C/agents/script.md` | `engine/scripts/<slug>.json` | FIX FIRST |
| 2b. Same time as 2 | Facts and policy | `C/agents/facts-policy.md` | the script JSON + planned title, caption, hashtags | FIX FIRST |
| 3. After the full render and mix | Video look | `C/agents/video-look.md` | `videos/<file>.mp4` | FIX FIRST |
| 3b. Same time as 3 | Sound and voice | `C/agents/sound.md` | `videos/<file>.mp4` and its `-nomusic.mp4` | FIX FIRST |

Run 2 and 2b in parallel, and 3 and 3b in parallel.

## What the producer does with a verdict
- **GO / POST**: carry on.
- **FIX FIRST**: apply the listed fixes (re-render only the scenes involved), then run the same checker again. At most 2 fix rounds per checker.
- **NEW TOPIC** (topic agent only): take the next plan entry that passes, or pick a premise that passes, and say which and why in the final message.
- Still failing after 2 rounds: do NOT queue the video. Record the checker reports in state.json under the item's `checks`, push, and say in the final message which checker failed and why.
- Always save each checker's one-line verdict and score in the queue item's `checks` field, and put a one-line summary in the final message (e.g. "Checks: topic GO, script 34/40, facts OK, look 41/50, sound 9/10").

## Owen's rules the checkers enforce (newest first, his words where possible)
- Dec 28: "the premise has to hit the whole planet, or your own body. Nothing in between, like one house or one object." Every video ends bigger than it starts (rain: your street, then cities flooding, then Earth from space). The channel's lane is whole-world premises (weather, gravity, the Sun, oceans, people vanishing), with your-own-body premises mixed in now and then.
- Dec 28: big premises that change the whole world, not one small thing (a single tree in a house feels boring even when it looks good); moderated, not absurd: what happens must follow logically from the premise, no random actions.
- Dec 26: camera always centred on the most important thing in the shot (the face when zooming in) and always moving, never still.
- Retention: huge premise as on-screen title from the first frame; a live counter/timeline that drives the story; the environment (not a mascot) as the star; moving camera and escalation; particles, glow, lighting, fog, cinematic look; minimal text; scale changes (street level, then planet, then space).
- Voiceover quality matters; no robotic voice. Best possible quality, made in code, no paid tool credits.
- Everything else in STANDARD.md (open on the ending then REWIND, 30-40 s, 7+ visible upgrades, big word-by-word captions in the middle, biggest reveal in the last 2-3 s, perfect loop). Where a plan entry's notes say "personal-sized is fine", the Dec 28 rule wins.
