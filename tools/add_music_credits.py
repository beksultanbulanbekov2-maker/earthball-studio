"""Adds the required CC BY music credits (Kevin MacLeod etc.) to publish/YOUTUBE.txt after a render that used
spec "music_lib": true. Without the credit line Content ID auto-claims the video (assets/audio_lib/LICENCES.md).
Usage: python3 tools/add_music_credits.py <episode_id>   (run automatically by tools/phone_export.sh)"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
eid = sys.argv[1]
used_p = os.path.join(ROOT, "output", eid + ".mp4.audio.wav.music_used.json")
yt = os.path.join(ROOT, "episodes", eid, "publish", "YOUTUBE.txt")
if not os.path.exists(used_p) or not os.path.exists(yt): sys.exit(0)
used = [u for u in json.load(open(used_p)) if u.get("attribution")]
if not used: sys.exit(0)
t = open(yt).read()
# compact credit: one '"Title" Author (source)' line per track + each licence text once (keeps the description < 5000 chars)
heads, lic = [], []
for u in used:
    ls = [x.strip() for x in u["attribution"].strip().splitlines() if x.strip()]
    if ls[0] not in heads: heads.append(ls[0])
    for x in ls[1:]:
        if x not in lic: lic.append(x)
block = "Music:\n" + "\n".join(heads + lic)
t = re.sub(r"\nMusic:\n(?:.+\n)+?(?=\n|#)", "\n", t)          # replace an old credit block
m = re.search(r"\n(#\S+(?: #\S+)*)\n\nTAGS:", t)
t = t[:m.start()] + "\n" + block + "\n" + t[m.start():] if m else t.replace("\nTAGS:", "\n" + block + "\n\nTAGS:", 1)
open(yt, "w").write(t); print("music credits added:", len(used))
