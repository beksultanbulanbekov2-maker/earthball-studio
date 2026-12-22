"""Builds the EP52 spec from SCRIPT_FOR_APPROVAL.md. Edit here, then run:
python3 episodes/ep52_two_earths/build_spec.py
Writes episode_test.json (the opening test, scenes 1-2 up to line 11). Line text is copied word for word from the script."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
cast = {
    "usa": {"flag": "us", "r": 0.55, "voice": V("am_fenrir")},
    "canada": {"flag": "ca", "r": 0.5, "voice": V("am_liam")},
    "japan": {"flag": "jp", "r": 0.48, "voice": V("jm_kumo")},
    "brazil": {"flag": "br", "r": 0.5, "voice": V("pm_alex", expressive=0.1)},
    "france": {"flag": "fr", "r": 0.5, "voice": V("bm_fable", expressive=0.1)},
    "uk": {"flag": "gb", "r": 0.5, "voice": V("bm_george")},
    "germany": {"flag": "de", "r": 0.5, "voice": V("am_onyx")},
    # Evil USA (mirror universe): same base voice as USA, darker and slower. As a giant green hologram over the sea.
    "evil": {"flag": "us_evil", "r": 2.6, "fly": 2.2, "kind": "evil_holo", "extra": True,
             "voice": V("am_fenrir", pitch=-2.5, speed=0.9, expressive=-0.15)},
}
    # on the Moon Evil USA is there in person (not a hologram); same voice
cast["evilm"] = {"flag": "us_evil", "r": 0.8, "kind": "evil", "extra": True, "voice": cast["evil"]["voice"]}
# the mirror team: same countries from the mirror Earth, grey-green flags, calmer voices
cast["mjapan"] = {"flag": "jp_mirror", "r": 0.48, "extra": True, "voice": V("jm_kumo", pitch=-1.0, expressive=-0.15)}
cast["mgermany"] = {"flag": "de_mirror", "r": 0.5, "extra": True, "voice": V("am_onyx", pitch=-1.0, expressive=-0.15)}
cast["mbrazil"] = {"flag": "br_mirror", "r": 0.5, "extra": True, "voice": V("pm_alex", pitch=-1.0, expressive=-0.2)}
MIRROR = ["mjapan", "mgermany", "mbrazil"]
MAIN = ["usa", "canada", "japan", "brazil", "france", "uk", "germany"]


def say(who, text, emo="normal", to=None, **kw):
    d = {"say": who, "text": text, "emo": emo}
    if to: d["to"] = to
    d.update(kw); return d


def tog(*a): return {"together": list(a)}
def emo(**k): return {"emo": k}
def look(names, tgt): return {"look": {n: tgt for n in names}}
def wait(s): return {"wait": s}
def cam(**k): return {"cam": k}


s = []
# ---------------- SCENE 1: cold open, night beach
P1 = {"usa": [-1.0, 0.5], "canada": [-2.2, 0.0], "brazil": [-0.2, -1.3], "france": [1.9, -1.7], "japan": [1.8, 0.4],
      "uk": [3.0, -0.6], "germany": [-3.2, -1.1]}
SEA = [0.4, -9.0]                       # where the hologram hangs over the water
s += [
    {"scene": "beach", "opts": {"riseDur": 7.0, "rise": 0.75}, "place": P1,
     "cam": {"shot": "custom", "pos": [0.4, 2.6, 7.5], "look": [0.4, 0.4, -1.5], "to_pos": [0.2, 1.3, 4.2], "to_look": [0.4, 0.45, -1.0], "fov": 42, "hold": 3.4}},
    {"music": "wonder", "vol": 0.7}, {"amb": "beach_night", "vol": 1.0},
    emo(**{n: "happy" for n in P1}), look(["usa", "canada", "japan", "uk"], "brazil"), wait(3.4),
    tog(say("brazil", "Best night ever!", "happy", "usa", delivery="shout", cam="cu"), {"hop": "brazil", "dur": 0.5, "h": 0.35}),
    {"scene_opt": {"riseAt": 0.2}}, {"sfx": "surge", "at": 0.2, "vol": 0.8},
    say("uk", "The sea is climbing. That's not normal.", "surprised", "usa", cam="two"),
    # cutaway: the water creeping up the sand toward the fire
    cam(shot="custom", pos=[1.6, 0.45, -3.0], look=[0.6, -0.2, -7.5], to_pos=[1.4, 0.4, -3.6], to_look=[0.6, -0.15, -7.2], fov=46, hold=2.2),
    {"music": "tension", "vol": 0.85}, {"sfx": "surge", "at": 0.3, "vol": 0.7},
    emo(**{n: "scared" for n in P1}), look(MAIN, None), wait(2.2),
    say("japan", "The tide is rising... in five seconds?!", "scared", "uk", cam="cu"),
    # the second Earth fades into the sky next to the Moon
    tog({"scene_opt": {"earthAt": 0.4}}, {"sfx": "hit", "at": 0.5, "vol": 0.75},
        cam(shot="custom", pos=[0.6, 0.9, 4.0], look=[3.0, 6.0, -40.0], to_pos=[0.6, 1.1, 3.0], to_look=[5.0, 10.0, -60.0], fov=52, hold=4.4),
        emo(**{n: "shock" for n in P1}),
        say("france", "LOOK! THE SKY HAS TWO EARTHS!", "shock", "usa", delivery="shout", lead=1.2, cam="keep")),
    wait(1.0),
    say("usa", "That's... our planet. But grey. And sad.", "scared", "france", cam="cu"),
    say("canada", "Sorry, but... it's getting closer.", "sad", "usa", cam="cu"),
    # big wide: the beach, the Moon and the two Earths
    {"music": "dread", "vol": 0.9},
    cam(shot="custom", pos=[-3.5, 0.8, 7.0], look=[2.0, 6.0, -50.0], to_pos=[-3.0, 1.2, 6.0], to_look=[4.0, 8.0, -55.0], fov=58, hold=3.0), wait(3.0),
]
# ---------------- SCENE 2: the message (test part: up to line 11)
s += [
    tog({"enter": "evil", "from": SEA, "at": [SEA[0], SEA[1] - 0.01], "style": "slide", "dur": 0.05, "block": False},
        {"scene_opt": {"greenAt": 0.0}}, {"sfx": "holo", "vol": 0.8}, {"flash": 0.25},
        emo(**{n: "scared" for n in MAIN}), look(MAIN, "evil"),
        cam(shot="custom", pos=[0.2, 0.7, 2.8], look=[0.4, 3.8, -9.0], to_pos=[0.3, 0.9, 1.9], to_look=[0.4, 4.4, -9.0], fov=44, hold=3.6),
        say("evil", "Hello, other world.", "smug", "usa", delivery="slow", lead=1.0, cam="keep")),
    wait(0.3),
    say("usa", "Why does he have MY voice?!", "shock", "evil", delivery="shout", cam="cu"),
    say("evil", "I am USA. From the mirror Earth.", "smug", "usa",
        cam={"shot": "custom", "pos": [0.4, 4.6, -1.2], "look": [0.4, 4.7, -9.0], "to_pos": [0.4, 4.7, -2.2], "fov": 40}),
    tog(cam(shot="custom", pos=[-0.9, 0.45, 3.4], look=[0.0, 1.7, -6.0], to_pos=[-0.8, 0.5, 2.8], fov=48, hold=2.4),
        emo(canada="scared", brazil="shock", france="crying"),
        say("evil", "Two Earths is one Earth too many.", "smug", "usa", cam="keep")),
    say("evil", "In one hour, I push them together. One world. Mine.", "angry", "usa",
        cam={"shot": "custom", "pos": [0.4, 3.4, 0.5], "look": [0.4, 4.9, -9.0], "to_pos": [0.4, 3.9, -1.8], "fov": 46}),
    tog({"sfx": "hit", "vol": 0.8}, {"shake": 0.05, "dur": 0.8}),
    cam(shot="custom", pos=[0.4, 1.0, 6.5], look=[0.4, 3.0, -9.0], to_pos=[0.4, 1.4, 8.0], fov=50, hold=2.6), wait(2.6),
]
N_TEST = len(s)
exec(open(os.path.join(HERE, "spec_rest.py"), encoding="utf-8").read())

LINE_GAP = float(os.environ.get("EP52_GAP", 0.45))      # tuned after voicing so the episode is >= 7:00 (rule #59)
spec_common = {"id": "ep52_two_earths", "title": "Two Earths", "format": "landscape", "fps": 60, "seed": 5201,
               "music_db": -16, "voice_takes": 2, "captions": True, "cast": cast}
json.dump({**spec_common, "tail": 0.6, "script": s[:N_TEST]}, open(os.path.join(HERE, "episode_test.json"), "w", encoding="utf-8"), indent=1)
print("wrote episode_test.json:", len(s), "steps")
json.dump({**spec_common, "tail": 1.0, "line_gap": LINE_GAP, "script": s}, open(os.path.join(HERE, "episode.json"), "w", encoding="utf-8"), indent=1)
print("wrote episode.json:", len(s), "steps,", sum(1 for x in json.dumps(s).split('"say"')) - 1, "lines")
