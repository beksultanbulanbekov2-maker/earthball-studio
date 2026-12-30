"""EP54 "COUNTRYBALLS: History of Italy... But Italy Says He Invented EVERYTHING" (owner approved script + title 1, 2026-12-27).
Lines word for word from SCRIPT_FOR_APPROVAL.md. Paint style, motion x2 (rule #62).
python3 episodes/ep54_italy_history/build_spec.py  -> episode.json (+ episode_test.json = first ~20 s)."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
cast = {
    "italy": {"flag": "it", "r": 0.56, "kind": "laurel", "voice": V("im_nicola")},
    "france": {"flag": "fr", "r": 0.5, "voice": V("bm_fable", expressive=0.1)},
    "greece": {"flag": "gr", "r": 0.5, "voice": V("am_liam")},
    "spain": {"flag": "es", "r": 0.5, "voice": V("am_michael", pitch=-0.5)},
    "usa": {"flag": "us", "r": 0.58, "voice": V("am_fenrir")},
    "uk": {"flag": "gb", "r": 0.5, "voice": V("bm_george")},
}
ALL = list(cast)

def say(who, text, emo="normal", to=None, **kw):
    d = {"say": who, "text": text, "emo": emo}
    if to: d["to"] = to
    d.update(kw); return d
def tog(*a): return {"together": list(a)}
def emo(**k): return {"emo": k}
def look(names, tgt): return {"look": {n: tgt for n in names}}
def wait(s): return {"wait": s}
def cam(**k): return {"cam": k}
def C(pos, look, to_pos=None, to_look=None, fov=40, hold=None, **k):
    d = {"shot": "custom", "pos": pos, "look": look, "fov": fov}
    if to_pos: d["to_pos"] = to_pos
    if to_look: d["to_look"] = to_look
    if hold: d["hold"] = hold
    d.update(k); return d
def mv(who, to, style="walk", dur=None, block=False, **k):
    d = {"move": who, "to": to, "style": style, "block": block, **k}
    if dur: d["dur"] = dur
    return d
def hop(who, h=0.35, dur=0.4, at=0.0): return {"hop": who, "h": h, "dur": dur, "at": at}
def year(y, sub, dur=4.5): return {"year": y, "sub": sub, "dur": dur}
def lift(who, h, dur=0.8): return {"lift": who, "h": h, "dur": dur}
def others(*ex): return [n for n in ALL if n not in ex]

s = []
exec(open(os.path.join(HERE, "spec_scenes.py"), encoding="utf-8").read())
spec_common = {"id": "ep54_italy_history", "title": "History of Italy", "format": "landscape", "fps": 60, "seed": 5401,
               "style": "cb", "renderer": "cartoon2d", "music_db": -16, "voice_takes": 2, "captions": True, "cast": cast}
LINE_GAP = float(os.environ.get("EP54_GAP", 0.75))
json.dump({**spec_common, "tail": 0.6, "line_gap": LINE_GAP, "script": s[:N_TEST]}, open(os.path.join(HERE, "episode_test.json"), "w", encoding="utf-8"), indent=1)
json.dump({**spec_common, "tail": 1.0, "line_gap": LINE_GAP, "script": s}, open(os.path.join(HERE, "episode.json"), "w", encoding="utf-8"), indent=1)
lines = re.findall(r"^\| \d+ \| (\w+) \| (.+?) \| .+ \|$", open(os.path.join(HERE, "SCRIPT_FOR_APPROVAL.md"), encoding="utf-8").read(), re.M)
said = re.findall(r'"say": "(\w+)", "text": "((?:[^"\\]|\\.)*)"', json.dumps(s, ensure_ascii=False))
said = [(a, json.loads('"' + b + '"')) for a, b in said]
missing = [(w, t) for (w, t) in lines if (w.lower(), t) not in said]
order_ok = [t for _, t in said] == [t for _, t in lines]
print("wrote episode.json:", len(s), "steps,", len(said), "lines /", len(lines), "in script; missing:", missing or "none", "; order ok:", order_ok)
