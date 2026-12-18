"""Variety check vs earlier episodes: title word overlap and thumbnail similarity. Prints OK or WARN lines.
Usage: python3 tools/variety_check.py episodes/<id>/episode.json"""
import glob, os, re, sys
import numpy as np
from PIL import Image

ep = os.path.dirname(os.path.abspath(sys.argv[1])); root = os.path.dirname(ep)
def title(d):
    p = os.path.join(d, "publish", "YOUTUBE.txt")
    m = re.search(r"TITLE:\n(.*)", open(p).read()) if os.path.exists(p) else None
    return set(re.findall(r"[a-z]{4,}", m.group(1).lower())) if m else set()
def thumb(d):
    p = os.path.join(d, "publish", "thumbnail_1280x720.jpg")
    return np.asarray(Image.open(p).convert("L").resize((32, 18)), np.float32) if os.path.exists(p) else None
me_t, me_i = title(ep), thumb(ep); warns = []
for d in sorted(glob.glob(os.path.join(root, "*"))):
    if d == ep or not os.path.isdir(d): continue
    t = title(d)
    if me_t and t and len(me_t & t) / len(me_t) > 0.6: warns.append(f"title too close to {os.path.basename(d)}: {sorted(me_t & t)}")
    i = thumb(d)
    if me_i is not None and i is not None and np.corrcoef(me_i.ravel(), i.ravel())[0, 1] > 0.9:
        warns.append(f"thumbnail looks like {os.path.basename(d)}")
print("variety check:")
for w in warns: print("- WARN", w)
if not warns: print("- OK: title and thumbnail differ from all earlier episodes")
