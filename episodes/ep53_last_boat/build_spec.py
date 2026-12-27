"""EP53 "ONLY 6 TICKETS?! 12 Countryballs Escape the Giant Wave". Lines word for word from SCRIPT_FOR_APPROVAL.md.
python3 episodes/ep53_last_boat/build_spec.py  -> episode.json (+ episode_test.json = first ~20 s)."""
import json, os, re, math
HERE = os.path.dirname(os.path.abspath(__file__))
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
cast = {
    "usa": {"flag": "us", "r": 0.55, "voice": V("am_fenrir")},
    "canada": {"flag": "ca", "r": 0.5, "voice": V("am_liam")},
    "mexico": {"flag": "mx", "r": 0.5, "voice": V("em_alex", lang="a")},
    "brazil": {"flag": "br", "r": 0.5, "voice": V("pm_alex", expressive=0.1)},
    "uk": {"flag": "gb", "r": 0.48, "voice": V("bm_george")},
    "france": {"flag": "fr", "r": 0.48, "voice": V("bm_fable", expressive=0.1)},
    "germany": {"flag": "de", "r": 0.5, "voice": V("am_onyx")},
    "italy": {"flag": "it", "r": 0.48, "voice": V("im_nicola", lang="a")},
    "japan": {"flag": "jp", "r": 0.45, "voice": V("jm_kumo")},
    "india": {"flag": "in", "r": 0.5, "voice": V("am_eric", pitch=1.0)},
    "australia": {"flag": "au", "r": 0.5, "voice": V("am_puck")},
    "spain": {"flag": "es", "r": 0.48, "voice": V("am_michael", pitch=-0.5)},
    "norway": {"flag": "no", "r": 0.6, "kind": "captain", "extra": True, "voice": V("am_santa", speed=0.95)},
    "monkey": {"flag": "monkey", "r": 0.36, "kind": "monkey", "extra": True, "voice": V("am_puck", pitch=4.0)},
}
RUN = ["usa", "canada", "mexico", "brazil", "uk", "france", "germany", "italy", "japan", "india", "australia", "spain"]

def say(who, text, emo="normal", to=None, **kw):
    d = {"say": who, "text": text, "emo": {"serious": "determined"}.get(emo, emo)}
    if to: d["to"] = to
    d.update(kw); return d
def tog(*a): return {"together": list(a)}
def emo(**k): return {"emo": k}
def look(names, tgt): return {"look": {n: tgt for n in names}}
def wait(s): return {"wait": s}
def cam(**k): return {"cam": k}
def hud(tickets, clock, rate=1.0): return {"hud": {"tickets": tickets, "clock": clock, "rate": rate}}
def row(names, x0, x1, z, dz=0.0):
    n = len(names); return {k: [x0 + (x1 - x0) * i / max(1, n - 1), z + (dz if i % 2 else 0.0)] for i, k in enumerate(names)}

s = []
exec(open(os.path.join(HERE, "spec_scenes.py"), encoding="utf-8").read())
spec_common = {"id": "ep53_last_boat", "title": "Only 6 Tickets", "format": "landscape", "fps": 60, "seed": 5301, "style": "flat",
               "music_db": -16, "voice_takes": 2, "captions": True, "cast": cast}
LINE_GAP = float(os.environ.get("EP53_GAP", 0.85))
json.dump({**spec_common, "tail": 0.6, "script": s[:N_TEST]}, open(os.path.join(HERE, "episode_test.json"), "w", encoding="utf-8"), indent=1)
json.dump({**spec_common, "tail": 1.0, "line_gap": LINE_GAP, "script": s}, open(os.path.join(HERE, "episode.json"), "w", encoding="utf-8"), indent=1)
# check every script line is in the spec, word for word
lines = re.findall(r"^\| \d+ \| (\w+) \| (.+?) \| .+ \|$", open(os.path.join(HERE, "SCRIPT_FOR_APPROVAL.md"), encoding="utf-8").read(), re.M)
said = re.findall(r'"say": "(\w+)", "text": "((?:[^"\\]|\\.)*)"', json.dumps(s, ensure_ascii=False))
missing = [(w, t) for (w, t) in lines if (w.lower(), t) not in [(a, json.loads('"' + b + '"')) for a, b in said]]
print("wrote episode.json:", len(s), "steps,", len(said), "lines; missing from script:", missing or "none")
