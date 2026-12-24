"""Short 01 "Canada is BIGGER than USA?!" (owner approved 2026-12-24). python3 episodes/short01_canada_bigger/build_spec.py
True fact: Canada 9.98 million km2 total area, USA 9.83 million km2 (CIA World Factbook)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
cast = {
    "usa": {"flag": "us", "r": 0.55, "voice": V("am_fenrir")},
    "canada": {"flag": "ca", "r": 0.55, "voice": V("am_liam")},
    "japan": {"flag": "jp", "r": 0.45, "voice": V("jm_kumo")},
    "brazil": {"flag": "br", "r": 0.45, "voice": V("pm_alex", expressive=0.1)},
}
TINY = {"pitch": 6.0, "speed": 1.12}
def say(who, text, emo="normal", to=None, **kw):
    d = {"say": who, "text": text, "emo": emo}
    if to: d["to"] = to
    d.update(kw); return d
def tog(*a): return {"together": list(a)}
def emo(**k): return {"emo": k}
def look(names, tgt): return {"look": {n: tgt for n in names}}
def wait(s): return {"wait": s}
def cam(**k): return {"cam": k}
U, C = [-0.55, 0.3], [0.65, 0.3]
P = {"usa": U, "canada": C, "japan": [1.5, -0.8], "brazil": [-1.5, -0.8]}
TWO = {"shot": "custom", "pos": [0.05, 0.85, 5.6], "look": [0.05, 0.55, 0.0], "to_pos": [0.05, 0.82, 5.1], "fov": 48}
CU_U = {"shot": "custom", "pos": [-0.35, 0.7, 2.9], "look": [-0.55, 0.58, 0.3], "to_pos": [-0.37, 0.68, 2.6], "fov": 44}
CU_C = {"shot": "custom", "pos": [0.45, 0.7, 2.9], "look": [0.65, 0.58, 0.3], "to_pos": [0.47, 0.68, 2.6], "fov": 44}
s = [
    {"scene": "beach", "opts": {"morning": True, "fireOut": True}, "place": P, "cam": {**TWO, "hold": 0.8}},
    {"music": "comedy", "vol": 0.8}, {"amb": "beach_night", "vol": 0.6},
    emo(usa="happy", canada="happy", japan="normal", brazil="happy"), look(["usa", "japan", "brazil"], "canada"), look(["canada"], "usa"), wait(0.5),
    # 1) the claim
    say("canada", "Fun fact: I'm bigger than you.", "happy", "usa", cam=CU_C),
    tog(emo(usa="shock"), {"hop": "usa", "dur": 0.4, "h": 0.25}, {"sfx": "hit", "vol": 0.7},
        say("usa", "WHAT?!", "shock", "canada", delivery="shout", cam={**CU_U, "fov": 40})),
    # 2) the proof: Japan's map card
    tog({"prop": {"id": "map", "kind": "gadget", "on": "japan", "size": 0.8, "off": [-0.2, 0.75],
                  "text": "TOTAL AREA|CANADA  9.98|USA     9.83|MILLION KM2"}, "dur": 4.2},
        {"sfx": "chime", "vol": 0.5}, look(["usa", "canada"], "japan"),
        say("japan", "It's true.", "normal", "usa", lead=0.5,
            cam={"shot": "custom", "pos": [1.25, 0.95, 2.4], "look": [1.4, 1.05, -0.8], "to_pos": [1.25, 0.95, 2.0], "fov": 46})),
    tog(emo(usa="crying"), {"music": "off"}, say("usa", "NOOO!", "crying", None, delivery="shout", cam={**CU_U, "fov": 38})),
    # 3) try 1: tiptoes
    {"music": "comedy", "vol": 0.8},
    tog({"lift": "usa", "h": 0.32, "dur": 0.35}, {"sfx": "boing", "vol": 0.5}, emo(usa="determined"), look(["usa"], "canada"),
        say("usa", "Now?", "determined", "canada", lead=0.4, cam=TWO)),
    say("canada", "No.", "normal", "usa", cam=CU_C),
    {"lift": "usa", "h": 0.0, "dur": 0.25},
    # 4) try 2: ten burgers
    tog(*[{"prop": {"id": f"b{i}", "kind": "burger", "at": [-0.55 + 0.32 * ((i % 3) - 1), 0.12 + 0.18 * (i // 3), 0.95], "size": 0.32}, "dur": 0.25 + 0.22 * i}
          for i in range(6)], *[{"sfx": "chomp", "at": 0.25 + 0.22 * i, "vol": 0.6} for i in range(6)],
        emo(usa="happy"), cam(**{"shot": "custom", "pos": [-0.5, 0.6, 2.6], "look": [-0.55, 0.45, 0.4], "fov": 48, "hold": 1.6}), wait(1.6)),
    tog({"grow": "usa", "to": 1.6, "dur": 1.0}, {"sfx": "inflate", "vol": 0.6}, emo(usa="smug"),
        cam(**{"shot": "custom", "pos": [0.05, 1.0, 4.4], "look": [0.05, 0.8, 0.0], "fov": 48, "hold": 1.0}), wait(1.0)),
    say("usa", "NOW?!", "smug", "canada", delivery="shout", cam={"shot": "custom", "pos": [0.05, 1.0, 4.4], "look": [0.05, 0.8, 0.0], "fov": 48}),
    say("canada", "Still no, eh.", "normal", "usa", cam=CU_C),
    # 5) try 3: he inflates like a balloon... POP
    tog({"grow": "usa", "to": 3.2, "dur": 2.2}, {"sfx": "inflate", "vol": 0.8}, {"sfx": "inflate", "at": 1.0, "vol": 0.7},
        emo(usa="determined", canada="shock", japan="shock", brazil="shock"), look(["canada", "japan", "brazil"], "usa"),
        cam(**{"shot": "custom", "pos": [0.7, 0.45, 6.2], "look": [-0.3, 1.8, 0.0], "to_pos": [0.8, 0.45, 6.8], "fov": 56, "hold": 2.4}), wait(2.4)),
    tog({"flash": 0.0}, {"sfx": "balloon", "vol": 1.0}, {"shake": 0.05, "dur": 0.5}, {"grow": "usa", "to": 0.38, "dur": 0.15},
        emo(usa="shock"), wait(0.15)),
    tog({"sfx": "deflate", "vol": 0.9}, {"lift": "usa", "h": 1.6, "dur": 0.3}, {"spin": "usa", "turns": 7, "dur": 2.2},
        cam(**{"shot": "custom", "pos": [0.0, 1.5, 6.0], "look": [0.0, 1.3, 0.0], "fov": 54, "hold": 2.2}),
        {"move": "usa", "to": [1.1, -0.4], "style": "slide", "dur": 0.45}, wait(0.45)),
    {"move": "usa", "to": [-1.1, 0.0], "style": "slide", "dur": 0.45},
    {"move": "usa", "to": [0.8, 0.5], "style": "slide", "dur": 0.4},
    tog({"move": "usa", "to": [-0.15, 0.6], "style": "slide", "dur": 0.45}, {"lift": "usa", "h": 0.0, "dur": 0.45}, wait(0.45)),
    tog({"sfx": "pop", "vol": 0.6}, {"hop": "usa", "dur": 0.3, "h": 0.12}, emo(usa="sleepy"), wait(0.3)),
    tog(emo(brazil="happy", japan="happy"), look(["brazil", "japan"], "usa"),
        say("brazil", "Hahaha!", "happy", "usa", delivery="shout",
            cam={"shot": "custom", "pos": [-1.2, 0.6, 1.6], "look": [-1.5, 0.5, -0.8], "fov": 46})),
    # 6) ending: tiny USA, normal Canada
    tog(emo(usa="sad"), look(["usa"], "canada"), look(["canada"], "usa"),
        say("usa", "...Okay. You're bigger.", "sad", "canada", voice_ov=TINY,
            cam={"shot": "custom", "pos": [0.25, 0.6, 3.6], "look": [0.25, 0.42, 0.4], "to_pos": [0.25, 0.58, 3.3], "fov": 48})),
    tog(emo(canada="happy"), say("canada", "Sorry!", "happy", "usa", cam=CU_C)),
    tog(emo(usa="angry"), {"hop": "usa", "dur": 0.35, "h": 0.15},
        say("usa", "WHY are YOU sorry?!", "angry", "canada", delivery="shout", voice_ov=TINY,
            cam={"shot": "custom", "pos": [-0.1, 0.34, 2.9], "look": [0.1, 0.42, 0.4], "to_pos": [-0.1, 0.32, 2.6], "fov": 52})),
    tog(emo(canada="happy"), {"sfx": "chime", "at": 1.0, "vol": 0.4},
        say("canada", "I'm Canadian.", "happy", "usa", cam={**TWO, "pos": [0.25, 0.7, 3.9], "look": [0.25, 0.48, 0.3], "to_pos": [0.25, 0.66, 3.5]})),
    wait(1.2),
]
spec = {"id": "short01_canada_bigger", "title": "Canada is BIGGER than USA", "format": "short", "fps": 60, "seed": 6101,
        "music_db": -16, "voice_takes": 2, "captions": True, "cast": cast, "tail": 0.6, "line_gap": 0.25, "script": s}
json.dump(spec, open(os.path.join(HERE, "episode.json"), "w", encoding="utf-8"), indent=1)
print("wrote", len(s), "steps")
