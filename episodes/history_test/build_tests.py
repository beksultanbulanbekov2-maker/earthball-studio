"""5 motion tests for the Italy history idea (owner 2026-12-27): detailed painted worlds, paint style, motion x2, short voiced lines."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
CAST = {"italy": {"flag": "it", "r": 0.62, "kind": "laurel", "voice": V("im_nicola")},
        "france": {"flag": "fr", "r": 0.52, "voice": V("bm_fable", expressive=0.1)},
        "greece": {"flag": "gr", "r": 0.5, "voice": V("am_liam")},
        "spain": {"flag": "es", "r": 0.52, "voice": V("am_michael", pitch=-0.5)},
        "usa": {"flag": "us", "r": 0.58, "voice": V("am_fenrir")},
        "uk": {"flag": "gb", "r": 0.5, "voice": V("bm_george")}}
import math
def lcam(P, L, side=1.0, d=2.6, fov=38, h=0.95):
    """camera in front of the speaker P (facing listener L), 3/4 to the side, so the face is always seen"""
    ux, uz = L[0] - P[0], L[1] - P[1]; n = math.hypot(ux, uz) or 1; ux, uz = ux / n, uz / n
    px, pz = -uz * side, ux * side
    cx, cz = P[0] + ux * d * 0.8 + px * d * 0.6, P[1] + uz * d * 0.8 + pz * d * 0.6
    lx, lz = P[0] + ux * 0.6, P[1] + uz * 0.6
    return {"shot": "custom", "pos": [round(cx, 2), h, round(cz, 2)], "look": [round(lx, 2), 0.5, round(lz, 2)], "fov": fov}
def spec(n, who, script):
    return {"id": f"history_t{n}", "title": "history test", "format": "landscape", "fps": 60, "seed": 700 + n, "captions": False, "tail": 0.6,
            "style": "paint", "line_gap": 0.25, "cast": {k: CAST[k] for k in who}, "script": script}
T = {}
T[1] = spec(1, ["italy", "france", "greece", "spain"], [
  {"scene": "rome", "opts": {}, "place": {"italy": [6.5, 2.0], "france": [-3.0, 2.0], "greece": [-1.5, 2.0], "spain": [2.6, 2.0]},
   "cam": {"shot": "custom", "pos": [-3.5, 1.6, 9.5], "look": [0.0, 3.6, -8.0], "to_pos": [2.0, 1.3, 8.0], "to_look": [0.6, 2.4, -6.0], "fov": 52, "hold": 2.6}},
  {"music": "wonder", "vol": 0.7}, {"amb": "island_day", "vol": 0.4},
  {"emo": {"italy": "happy", "france": "surprised", "greece": "smug", "spain": "surprised"}},
  {"look": {"france": "italy", "greece": "italy", "spain": "italy"}},
  {"move": "italy", "to": [0.6, 2.0], "style": "hop"},
  {"say": "italy", "text": "Welcome to Rome! I built all of this!", "emo": "happy", "to": "france", "delivery": "shout"},
  {"say": "greece", "text": "With my ideas, Italy.", "emo": "smug", "to": "italy"},
  {"wait": 0.6}])
T[2] = spec(2, ["italy", "france"], [
  {"scene": "venice", "opts": {}, "place": {"italy": [5.0, 5.0], "france": [7.8, 5.2]},
   "cam": {"shot": "custom", "pos": [5.5, 2.2, 13.0], "look": [1.0, 2.6, -12.0], "to_pos": [8.5, 1.6, 10.5], "to_look": [5.0, 1.4, -2.0], "fov": 50, "hold": 2.8}},
  {"music": "joy", "vol": 0.7}, {"amb": "sea", "vol": 0.5},
  {"emo": {"italy": "happy", "france": "worried"}},
  {"together": [{"move": "italy", "to": [5.4, 2.2], "style": "walk"}, {"move": "france", "to": [7.1, 2.2], "style": "walk", "at": 0.2}]},
  {"look": {"italy": "france", "france": "italy"}},
  {"say": "italy", "text": "No roads here. Only water!", "emo": "happy", "to": "france"},
  {"say": "france", "text": "Then how do I get home?!", "emo": "shock", "to": "italy", "delivery": "shout"},
  {"wait": 0.6}])
T[3] = spec(3, ["italy", "usa"], [
  {"scene": "pizzeria", "opts": {}, "place": {"italy": [-2.0, 2.0], "usa": [3.0, 4.6]},
   "cam": {"shot": "custom", "pos": [3.5, 1.8, 10.0], "look": [-2.0, 2.0, -6.0], "to_pos": [1.0, 1.4, 7.5], "to_look": [-1.0, 1.0, 0.0], "fov": 50, "hold": 2.6}},
  {"music": "comedy", "vol": 0.7},
  {"emo": {"italy": "happy", "usa": "surprised"}},
  {"prop": {"id": "pz", "kind": "pizza", "on": "italy", "off": [0.75, 0.25], "size": 0.7}, "dur": 0.01},
  {"together": [{"move": "usa", "to": [0.0, 2.0], "style": "run"}, {"hop": "italy", "dur": 0.4, "h": 0.3, "at": 0.3}]},
  {"look": {"italy": "usa", "usa": "italy"}},
  {"say": "italy", "text": "Pizza was born right here. In Naples!", "emo": "happy", "to": "usa"},
  {"say": "usa", "text": "Cool. I made it bigger!", "emo": "smug", "to": "italy"},
  {"emo": {"italy": "angry"}}, {"wait": 0.7}])
T[4] = spec(4, ["italy", "uk"], [
  {"scene": "pisa", "opts": {}, "place": {"italy": [4.4, -1.2], "uk": [6.2, -1.2]},
   "cam": {"shot": "custom", "pos": [9.0, 1.2, 9.0], "look": [-3.0, 9.0, -20.0], "to_pos": [7.0, 1.0, 5.5], "to_look": [2.0, 2.4, -6.0], "fov": 50, "hold": 2.8}},
  {"music": "quirk", "vol": 0.7}, {"amb": "island_day", "vol": 0.3},
  {"emo": {"italy": "happy", "uk": "worried"}},
  {"together": [{"move": "italy", "to": [1.8, -1.2], "style": "walk"}, {"move": "uk", "to": [3.6, -1.2], "style": "walk", "at": 0.3}]},
  {"look": {"uk": "italy", "italy": "uk"}},
  {"say": "uk", "text": "Your tower is falling over!", "emo": "worried", "to": "italy"},
  {"say": "italy", "text": "It's not falling. It's leaning! For 800 years!", "emo": "smug", "to": "uk"},
  {"wait": 0.6}])
T[5] = spec(5, ["italy", "spain"], [
  {"scene": "tuscany", "opts": {}, "place": {"italy": [0.7, 6.0], "spain": [-0.7, 6.0]},
   "cam": {"shot": "custom", "pos": [0.0, 2.6, 13.0], "look": [0.0, 3.0, -40.0], "to_pos": [1.8, 1.4, 9.0], "to_look": [0.0, 1.0, 0.0], "fov": 50, "hold": 2.6}},
  {"music": "joy", "vol": 0.7}, {"amb": "jungle", "vol": 0.3},
  {"emo": {"italy": "happy", "spain": "surprised"}},
  {"look": {"italy": "spain", "spain": "italy"}},
  {"say": "italy", "text": "Last one to the farm cooks dinner!", "emo": "happy", "to": "spain", "delivery": "shout"},
  {"together": [{"move": "italy", "to": [0.6, -8.0], "style": "run"}, {"move": "spain", "to": [-0.6, -6.0], "style": "run", "at": 0.5}]},
  {"say": "spain", "text": "Wait for me!", "emo": "shock", "to": "italy", "delivery": "shout", "cam": {"shot": "custom", "pos": [0.0, 1.6, -12.0], "look": [0.0, 0.8, -2.0], "fov": 46}},
  {"wait": 0.5}])
for n, s in T.items(): json.dump(s, open(os.path.join(HERE, f"t{n}.json"), "w"), indent=1)
print("ok", len(T))
