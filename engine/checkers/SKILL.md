---
name: what-if-checker
description: Use to check a Wild What Ifs video with five separate checker agents - topic, script, facts and policy, video look, sound and voice - before the script is written, before the render and before posting. Also use on a list of topic titles (a month plan) to catch premises that are too small.
---

# Wild What Ifs checkers

Read `RUN.md` next to this file: it says which checker runs when, what each one gets, and what to do with its verdict.
Start each checker as its own agent with the Agent tool (a fresh pair of eyes that did not make the video), giving it only
its file from `agents/` and its inputs. Scripts are in `scripts/` and need only ffmpeg, numpy and Pillow.

Quick topic check without agents: `python3 scripts/check_script.py --titles "What if ...?" "What if ...?"`

Limits to say: "camera still" and "off-centre" come from motion and contrast analysis, so confirm on the sheets.
No checker can hear the voice or judge music taste or humour; say so instead of guessing.
