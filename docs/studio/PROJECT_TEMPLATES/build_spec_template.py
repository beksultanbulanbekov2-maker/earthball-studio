"""Demo episode for the automatic 2D pipeline: 'Who delivers the first PIZZA to the Moon?!' (5 countries, unusual space race).
python3 build_spec.py -> episode.json"""
import json
S = []
def say(who, text, emo, to=None, **k): d = {"say": who, "text": text, "emo": emo}; d.update({"to": to} if to else {}); d.update(k); return d
def rocket(i, kind, at, to=None, dur=2.0, size=1.0, block=0.0, life=None):
    p = {"id": i, "kind": kind, "at": at, "size": size}
    if to: p["to"] = to; p["move_dur"] = dur
    d = {"prop": p, "block": block}
    if life: d["dur"] = life
    return d
PAD = {"france": -6, "uk": -3, "usa": 0, "italy": 3, "japan": 6}
KIND = {"france": "rocket_fr", "uk": "rocket_gb", "usa": "rocket_us", "italy": "rocket_it", "japan": "rocket_jp"}
# ---------------- SCENE 1: launch field (hook: the countdown has already started)
S += [{"scene": "launchfield", "place": {n: [x, 0.7] for n, x in PAD.items()},
       "cam": {"shot": "custom", "pos": [0, 3.4, 14], "look": [0, 2.4, -4], "fov": 50, "to_pos": [0, 1.9, 9.5], "to_look": [0, 1.4, -2], "hold": 3.2}}]
S += [rocket(n, KIND[n], [x, 0, -2.6]) for n, x in PAD.items()]
S += [{"music": "tension", "vol": 0.8}, {"amb": "island_day", "vol": 0.35}, {"sfx": "alarm", "vol": 0.45},
      {"emo": {"usa": "determined", "italy": "happy", "france": "smug", "uk": "normal", "japan": "determined"}},
      {"look": {"france": "usa", "uk": "usa", "italy": "usa", "japan": "usa", "usa": "italy"}}, {"wait": 0.5}]
S += [say("usa", "Ten seconds! First pizza on the Moon wins!", "determined", "italy", delivery="shout", cam="cu"),
      say("italy", "Easy. I invented pizza. The Moon is mine.", "happy", "usa", cam="cu"),
      {"music": "comedy", "vol": 0.8},
      say("france", "Italy... your rocket is an oven.", "smug", "italy", cam="cu"),
      {"together": [say("italy", "A FAST oven!", "angry", "france", delivery="shout", cam="cu"), {"hop": "italy", "h": 0.5, "dur": 0.45, "at": 0.0}]},
      say("uk", "Mine is a teapot. Tea on the Moon, lads.", "happy", "usa", cam="cu"),
      say("japan", "Mine is quiet. And on time.", "determined", "usa", cam="cu"),
      {"music": "tension", "vol": 1.0},
      say("usa", "Three! Two! One! GO!", "determined", None, delivery="shout", cam="wide")]
# lift-off: everyone boards (cut), rockets fly
S += [{"cam": {"shot": "custom", "pos": [0, 1.5, 10.5], "look": [0, 2.6, -3], "fov": 56, "to_pos": [0, 1.3, 10.5], "to_look": [0, 7.5, -3], "hold": 3.0}}]
S += [{"hide": n} for n in PAD] + [{"prop_off": n} for n in PAD]
S += [rocket("fr", "rocket_fr", [-6, 0, -2.6], [-6, 5.5, -2.6], 1.1, life=1.1), rocket("gb", "rocket_gb", [-3, 0, -2.6], [-3, 9, -2.6], 6.0, life=6.0),
      rocket("us", "rocket_us", [0, 0, -2.6], [0, 30, -2.6], 2.6, life=2.6), rocket("jp", "rocket_jp", [6, 0, -2.6], [6, 30, -2.6], 2.3, life=2.3),
      rocket("it", "rocket_it", [3, 0, -2.6]), {"sfx": "launch", "vol": 0.9}, {"shake": 0.35, "dur": 1.6}, {"wait": 1.1}]
S += [{"sfx": "crack", "vol": 0.8},
      rocket("fr_a", "baguette_half", [-6, 5.5, -2.6], [-7.4, 0, -1.6], 0.9), rocket("fr_b", "baguette_half", [-6, 5.5, -2.6], [-4.9, 0, -1.2], 0.9),
      {"cam": {"shot": "custom", "pos": [-4.5, 2.2, 5.5], "look": [-6, 3.0, -2.2], "fov": 46, "to_pos": [-4.8, 1.6, 5.0], "to_look": [-6, 1.0, -1.5], "hold": 2.4}},
      say("france", "Mon dieu! My bread!", "shock", None, cam="keep"), {"sfx": "boom", "vol": 0.6}]
S += [{"cam": {"shot": "custom", "pos": [3.6, 1.7, 6.2], "look": [3, 1.8, -2.6], "fov": 44, "to_pos": [3.4, 1.5, 5.4], "to_look": [3, 1.6, -2.6], "hold": 2.8}},
      say("italy", "Come on, come on! It needs to preheat!", "worried", None, cam="keep"),
      {"sfx": "boom", "vol": 0.9}, {"shake": 0.5, "dur": 0.8},
      {"prop_off": "it"}, rocket("it2", "rocket_it", [3, 0, -2.6], [3, 4.5, -2.6], 2.4, life=2.6),
      {"cam": {"shot": "custom", "pos": [3.4, 1.4, 8.5], "look": [3, 2.6, -2.6], "fov": 52, "to_pos": [3.4, 1.6, 8.5], "to_look": [3, 5.0, -2.6], "hold": 2.6}},
      say("italy", "Preheated! Andiamo!", "happy", None, delivery="shout", cam="keep"), {"wait": 0.3},
      rocket("it3", "rocket_it", [3, 4.5, -2.6], [3, 40, -2.6], 1.2, life=1.2), {"wait": 1.0}]
# ---------------- SCENE 2: the Moon (twist: Japan is already there)
S += [{"prop_off": "fr_a"}, {"prop_off": "fr_b"}]
S += [{"scene": "moon", "place": {"japan": [3.0, 0.6]},
       "cam": {"shot": "custom", "pos": [0, 2.6, 12], "look": [0, 1.6, -4], "fov": 50, "to_pos": [0, 2.0, 10], "to_look": [0, 1.3, -3], "hold": 3.2}},
      {"music": "wonder", "vol": 0.8}, {"amb": "moon", "vol": 0.5}, {"emo": {"japan": "sleepy"}},
      rocket("jp_m", "rocket_jp", [4.6, 0, -2.4]), rocket("us_m", "rocket_us", [-3, 20, -2.6], [-3, 0, -2.6], 2.2), {"wait": 2.3},
      {"sfx": "hit", "vol": 0.7}, {"shake": 0.2, "dur": 0.4},
      {"move": "usa", "to": [-3.0, 0.3], "style": "slide", "dur": 0.001, "silent": True, "block": False}, {"wait": 0.02}, {"show": "usa"}, {"move": "usa", "to": [-1.6, 0.8], "style": "hop", "block": False}, {"look": {"usa": "japan", "japan": "usa"}}, {"wait": 0.7},
      say("usa", "FIRST on the Moon! I win!", "happy", "japan", delivery="shout", cam="cu"),
      say("japan", "You are four minutes late.", "normal", "usa", cam="cu"),
      {"music": "comedy", "vol": 0.8},
      say("usa", "WHAT?! Okay... but where is your pizza?", "surprised", "japan", cam="cu"),
      say("japan", "I forgot the pizza.", "sad", "usa", cam="cu"),
      {"cam": {"shot": "custom", "pos": [2.0, 1.8, 9], "look": [5.5, 2.5, -1.5], "fov": 50, "hold": 1.8}},
      rocket("it_m", "rocket_it", [6.2, 22, -1.6], [6.2, 0, -1.6], 1.2), {"wait": 1.2}, {"sfx": "boom", "vol": 0.9}, {"shake": 0.6, "dur": 0.7}, {"wait": 0.4},
      {"move": "italy", "to": [6.2, 0.5], "style": "slide", "dur": 0.001, "silent": True, "block": False}, {"wait": 0.02}, {"show": "italy"}, {"move": "italy", "to": [5.0, 1.0], "style": "hop", "block": False},
      {"prop": {"id": "pz", "kind": "pizza", "on": "italy", "off": [0.75, -0.35], "size": 0.8}},
      {"look": {"italy": "usa", "usa": "italy", "japan": "italy"}}, {"emo": {"usa": "surprised", "japan": "surprised"}}, {"wait": 0.5},
      say("italy", "Pizza delivery! Still hot from the oven!", "happy", "usa", cam="cu"),
      {"music": "joy", "vol": 0.8},
      rocket("gb_m", "rocket_gb", [-6.4, 14, -2.2], [-6.4, 0, -2.2], 2.4), {"wait": 2.4}, {"sfx": "hit", "vol": 0.5},
      {"move": "uk", "to": [-6.4, 0.5], "style": "slide", "dur": 0.001, "silent": True, "block": False}, {"wait": 0.02}, {"show": "uk"}, {"move": "uk", "to": [-5.0, 0.9], "style": "walk", "block": False}, {"look": {"uk": "italy"}},
      say("uk", "Tea, anyone? I took the scenic route.", "happy", "italy", cam="cu"),
      rocket("fr_m", "baguette_half", [8.4, 12, 0.2], [8.4, 0, 0.2], 1.6), {"wait": 1.6}, {"sfx": "boing", "vol": 0.6},
      {"move": "france", "to": [8.4, 0.9], "style": "slide", "dur": 0.001, "silent": True, "block": False}, {"wait": 0.02}, {"show": "france"}, {"move": "france", "to": [7.2, 1.4], "style": "hop", "block": False}, {"look": {"france": "italy"}},
      say("france", "I brought the bread. Well... half of it.", "smug", "italy", cam="cu"),
      say("usa", "So who actually won?", "worried", "italy", cam="two"),
      {"look": {"usa": "italy", "uk": "italy", "france": "italy", "japan": "italy"}},
      {"together": [say("italy", "The one with the pizza.", "smug", "usa", cam="cu"), {"hop": "italy", "h": 0.4, "dur": 0.4, "at": 0.6}]},
      {"wait": 0.8}, {"card": "WHO WON THE SPACE RACE?", "dur": 3.0}]
spec = {"id": "demo_space_pizza_race", "title": "Who Delivers the First PIZZA to the Moon?!", "format": "landscape", "fps": 60, "seed": 7101,
        "style": "cartoon2d", "renderer": "cartoon2d", "motion_speed": 1.6, "music_db": -16, "voice_takes": 2, "captions": True, "tail": 0.6, "line_gap": 0.55,
        "cast": {"usa": {"flag": "us", "r": 0.58, "voice": {"kokoro": "am_fenrir", "lang": "a"}},
                 "italy": {"flag": "it", "r": 0.56, "voice": {"kokoro": "im_nicola", "lang": "a"}},
                 "france": {"flag": "fr", "r": 0.5, "voice": {"kokoro": "bm_fable", "lang": "a", "expressive": 0.1}},
                 "uk": {"flag": "gb", "r": 0.5, "voice": {"kokoro": "bm_george", "lang": "a"}},
                 "japan": {"flag": "jp", "r": 0.48, "voice": {"kokoro": "am_echo", "lang": "a"}}},
        "script": S}
json.dump(spec, open("episode.json", "w"), indent=1)
print("lines:", sum(1 for s in json.dumps(S).split('"say"')) - 1)
