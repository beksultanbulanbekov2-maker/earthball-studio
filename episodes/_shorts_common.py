"""Shared helpers for the 2D anecdote Shorts (vertical 1080x1920, cartoon2d renderer, EP54 cast voices)."""
import json, os
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
CAST = {
    "italy": {"flag": "it", "r": 0.56, "kind": "laurel", "voice": V("im_nicola")},
    "france": {"flag": "fr", "r": 0.5, "voice": V("bm_fable", expressive=0.1)},
    "usa": {"flag": "us", "r": 0.58, "voice": V("am_fenrir")},
    "uk": {"flag": "gb", "r": 0.5, "voice": V("bm_george")},
}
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
def lift(who, h, dur=0.8): return {"lift": who, "h": h, "dur": dur}
def write(here, eid, title, seed, names, script):
    spec = {"id": eid, "title": title, "format": "short", "fps": 60, "seed": seed, "style": "cb", "renderer": "cartoon2d",
            "music_db": -16, "voice_takes": 2, "captions": True, "cast": {n: CAST[n] for n in names}, "tail": 0.8, "line_gap": 0.35, "script": script}
    json.dump(spec, open(os.path.join(here, "episode.json"), "w", encoding="utf-8"), indent=1)
    n = sum(1 for st in json.dumps(script).split('"say":')[1:])
    print("wrote", eid, len(script), "steps,", n, "lines")
