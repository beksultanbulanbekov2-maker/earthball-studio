# EP52 scenes 2 (rest) to 10 + cliffhanger. exec()'d by build_spec.py (shares s, say, tog, emo, look, wait, cam, P1, SEA, MAIN, MIRROR).
# Line text is copied word for word from SCRIPT_FOR_APPROVAL.md (approved by the owner 2026-12-22: «Жакты толугун жаса»).
OTHERS = lambda *ex: [n for n in MAIN if n not in ex]
BEACH_ON = {"riseAt": -99, "rise": 0.75, "earth0": 1.0}           # later beach scenes: sea already high, mirror Earth up

# ---------------- SCENE 2 (rest): the bucket joke, the screens die, one hour
s += [
    tog(emo(usa="angry"), say("usa", "Okay, first: why the bucket on your face?", "angry", "evil", cam="cu")),
    say("evil", "It's a mask. You'd need one too, if you saw what you become.", "smug", "usa", delivery="slow",
        cam={"shot": "custom", "pos": [0.4, 4.4, -1.6], "look": [0.4, 4.7, -9.0], "to_pos": [0.4, 4.6, -2.8], "fov": 38}),
    # the hologram switches off: silence, then the sea surges again
    tog({"hide": "evil"}, {"scene_opt": {"greenOff": 0.0}}, {"sfx": "holo", "vol": 0.6}, {"flash": 0.12}, {"music": "off"},
        emo(**{n: "scared" for n in MAIN}), look(MAIN, None),
        cam(shot="custom", pos=[0.4, 1.0, 5.2], look=[0.4, 1.2, -6.0], to_pos=[0.4, 1.1, 4.4], fov=50, hold=2.4)),
    wait(1.2), tog({"scene_opt": {"rise2At": 0.0}}, {"sfx": "surge", "vol": 0.9}, wait(1.2)),
    {"music": "tension", "vol": 0.8},
    say("germany", "One hour. Two planets. Zero plan.", "determined", "usa", cam="cu"),
    tog(say("brazil", "I vote we run!", "scared", "germany", delivery="shout", cam="cu"), {"hop": "brazil", "dur": 0.45, "h": 0.3}),
    say("uk", "Run where? There's two of everything now.", "normal", "brazil", cam="two"),
]

# ---------------- SCENE 3: Japan's hologram table, the Theia fact demo
P3 = {"usa": [-1.6, 0.4], "canada": [-0.5, 0.7], "brazil": [-2.7, -0.3], "germany": [-3.6, 0.5], "japan": [1.5, 0.0],
      "france": [3.1, 0.3], "uk": [4.1, -0.5]}
DEMO = [2.4, -1.7]                                  # table position (x, z); hologram floats above it
s += [
    {"scene": "beach", "opts": {**BEACH_ON, "rise2At": -99, "demoPos": DEMO}, "place": P3,
     "cam": {"shot": "custom", "pos": [2.0, 1.3, 2.8], "look": [2.4, 1.3, -1.7], "to_pos": [2.1, 1.4, 2.2], "fov": 44, "hold": 2.0}},
    {"music": "wonder", "vol": 0.75}, emo(**{n: "worried" for n in MAIN}), look(OTHERS("japan"), "japan"),
    tog({"scene_opt": {"demoAt": 0.0}}, {"sfx": "holo", "vol": 0.5}, emo(japan="determined"),
        say("japan", "This happened before. Long ago.", "determined", "usa", lead=0.6, cam="keep")),
    tog({"scene_opt": {"theiaAt": 0.0}}, {"sfx": "hit", "at": 1.6, "vol": 0.9}, {"flash": 0.0},
        cam(shot="custom", pos=[2.4, 1.55, 0.6], look=[2.4, 1.5, -1.7], to_pos=[2.4, 1.5, 0.0], fov=46, hold=3.4),
        say("japan", "A planet called Theia hit the young Earth.", "normal", "usa", cam="keep")),
    wait(1.4),
    tog(cam(shot="custom", pos=[3.7, 1.45, -0.4], look=[2.4, 1.45, -1.7], to_pos=[1.1, 1.5, -0.4], fov=44, hold=2.6),
        {"sfx": "boom", "vol": 0.5}, look(MAIN, None), wait(2.6)),
    tog({"scene_opt": {"moonAt": 0.0}}, {"sfx": "chime", "at": 1.2, "vol": 0.5},
        say("japan", "The pieces made our Moon.", "happy", "usa", cam="keep")),
    wait(2.4),
    tog(emo(france="shock"), say("france", "So if two Earths hit... we become a MOON?!", "shock", "japan", delivery="shout", cam="cu")),
    say("japan", "We become dust. Then maybe a moon.", "normal", "france", cam="two"),
    {"music": "comedy", "vol": 0.7},
    say("france", "I am too beautiful to be dust.", "crying", "japan", cam="cu", then="closed"),
    tog({"hop": "france", "dur": 0.5, "h": 0.12}, {"sfx": "boing", "vol": 0.4}, {"faint": "france"}, wait(0.8)),
    tog({"move": "canada", "to": [2.2, 0.9], "style": "walk", "block": False}, look(["canada"], "france"), wait(1.0)),
    say("canada", "Sorry, sorry, are you okay?", "worried", "france", cam="two"),
    tog({"unfaint": "france"}, emo(france="sleepy"), wait(0.3)),
    {"music": "tension", "vol": 0.6},
    tog(look(OTHERS("usa"), "usa"), say("usa", "Relax. I talk to him. Me to me. Easy.", "smug", "canada", cam="cu")),
]

# ---------------- SCENE 4: Try 1, the video call (funny fail)
P4 = {"usa": [0.3, 0.9], "canada": [-1.0, 0.5], "brazil": [-2.1, -0.2], "germany": [-3.1, 0.6], "japan": [1.5, 0.2],
      "france": [2.6, -0.3], "uk": [3.6, 0.4]}
EVCAM = {"shot": "custom", "pos": [0.4, 4.3, -1.8], "look": [0.4, 4.6, -9.0], "to_pos": [0.4, 4.4, -2.6], "fov": 40}
s += [
    {"scene": "beach", "opts": {**BEACH_ON, "greenAt": 0.6, "ringAt": 0.6}, "place": P4,
     "cam": {"shot": "custom", "pos": [0.3, 0.8, 3.6], "look": [0.4, 3.6, -9.0], "to_pos": [0.3, 1.0, 2.8], "fov": 50, "hold": 2.6}},
    tog({"enter": "evil", "from": SEA, "at": [SEA[0], SEA[1] - 0.01], "style": "slide", "dur": 0.05, "block": False},
        {"sfx": "holo", "vol": 0.7}, emo(**{n: "worried" for n in MAIN}), look(MAIN, "evil"), wait(1.0)),
    {"music": "comedy", "vol": 0.8},
    say("usa", "Hey, buddy. Me. Handsome guy. Let's talk.", "smug", "evil", cam="cu"),
    say("evil", "I know every trick you have. I invented them.", "smug", "usa", delivery="slow", cam=EVCAM),
    say("usa", "Okay... free burgers?", "happy", "evil", cam="cu"),
    say("evil", "Already ate.", "normal", "usa", delivery="slow", cam=EVCAM),
    say("usa", "Fireworks show?", "happy", "evil", cam="cu"),
    say("evil", "Boring.", "normal", "usa", delivery="slow", cam=EVCAM),
    tog({"hop": "usa", "dur": 0.4, "h": 0.25}, say("usa", "Then SAY SORRY and go home!", "angry", "evil", delivery="shout", cam="cu")),
    say("evil", "\"Sorry\"? We never say sorry. You know that.", "smug", "usa", delivery="slow", cam=EVCAM),
    # the call ends; everybody turns to USA
    tog({"hide": "evil"}, {"scene_opt": {"greenOff": 0.0, "ringOff": 0.0}}, {"sfx": "holo", "vol": 0.5}, {"music": "off"},
        look(OTHERS("usa"), "usa"), emo(usa="surprised"),
        cam(shot="custom", pos=[0.3, 1.7, 5.0], look=[0.3, 0.5, 0.0], to_pos=[0.3, 1.5, 4.2], fov=46, hold=2.0), wait(2.0)),
    {"music": "comedy", "vol": 0.6},
    say("uk", "He has a point. You've never said it once.", "normal", "usa", cam="two"),
    say("usa", "Because I'm never wrong!", "angry", "uk", delivery="shout", cam="cu"),
    tog({"music": "heart", "vol": 0.6}, say("canada", "Sorry... but everybody is wrong sometimes.", "sad", "usa", delivery="whisper", cam="cu")),
    wait(0.6),
]

# ---------------- SCENE 5: Try 2, Germany's Planet Pusher (scary fail)
P5 = {"germany": [-3.3, -0.9], "brazil": [-2.1, 0.1], "japan": [-0.9, 0.6], "usa": [0.3, 0.8], "canada": [1.4, 0.5],
      "france": [2.5, -0.3], "uk": [3.5, 0.3]}
RK = [-5.0, -3.2]
s += [
    {"scene": "beach", "opts": {**BEACH_ON, "earth0": 1.25, "rocketPos": RK, "rocketShow": -99}, "place": P5,
     "cam": {"shot": "custom", "pos": [-2.2, 0.5, 3.0], "look": [-4.6, 2.4, -3.2], "to_pos": [-2.6, 0.7, 2.2], "fov": 52, "hold": 2.4}},
    {"music": "joy", "vol": 0.8}, emo(**{n: "surprised" for n in MAIN}), emo(germany="smug"), look(OTHERS("germany"), "germany"),
    tog({"sfx": "dun", "vol": 0.6}, wait(1.2)),
    say("germany", "The Planet Pusher. Very German. Very big.", "smug", "usa", cam="cu"),
    say("brazil", "Does it have a name?", "happy", "germany", cam="cu"),
    say("germany", "I just said the name.", "normal", "brazil", cam="two"),
    {"music": "wonder", "vol": 0.7},
    tog({"prop": {"id": "card1", "kind": "gadget", "on": "japan", "size": 0.75, "off": [0.85, 0.25],
                  "text": "EARTH SPEED|AROUND THE SUN|~67,000 MPH"}, "dur": 7.5},
        say("japan", "Earth flies around the Sun at about sixty-seven thousand miles per hour.", "determined", "germany", cam="cu")),
    say("japan", "To push a planet, you need more than a rocket.", "worried", "germany", cam="keep"),
    say("germany", "Then we need... two rockets.", "determined", "japan", cam="cu"),
    # launch -> it bounces off the green field -> it falls into the sea
    {"music": "tension", "vol": 0.95},
    tog(cam(shot="custom", pos=[-2.6, 3.4, 2.6], look=[-5.0, 1.3, -3.2], to_pos=[-3.0, 3.1, 1.8], fov=46, hold=2.8),
        {"sfx": "rise", "vol": 0.7}, {"shake": 0.012, "at": 0.8, "dur": 2.0}, look(MAIN, None), wait(2.8)),
    tog({"scene_opt": {"launchAt": 0.2}}, {"sfx": "launch", "at": 0.2, "vol": 0.9}, {"shake": 0.035, "dur": 2.0},
        emo(**{n: "shock" for n in MAIN}), look(MAIN, None),
        cam(shot="custom", pos=[-1.2, 0.4, 3.4], look=[-4.8, 3.2, -3.2], to_pos=[-1.6, 0.5, 2.6], to_look=[-4.0, 9.0, -12.0], fov=56, hold=2.4), wait(2.4)),
    tog(cam(shot="custom", pos=[0.8, 2.6, 2.0], look=[11.0, 17.0, -78.0], to_pos=[0.8, 2.6, 1.4], fov=32, hold=3.0),
        {"sfx": "hit", "at": 1.0, "vol": 1.0}, {"flash": 0.0}, wait(3.0)),
    tog(cam(shot="custom", pos=[3.4, 0.7, 3.2], look=[2.6, 1.6, -11.0], to_pos=[3.2, 0.8, 2.6], fov=48, hold=2.6),
        {"sfx": "splash", "at": 1.6, "vol": 1.0}, {"shake": 0.04, "at": 0, "dur": 0.8}, wait(2.6)),
    tog({"scene_opt": {"wetAt": 0.0}}, emo(france="crying"), {"music": "comedy", "vol": 0.7},
        say("france", "My hair! My planet! My HAIR!", "crying", "usa", delivery="shout", cam="cu")),
    # the mirror Earth is now huge
    tog({"scene_opt": {"closeAt": 0.0}}, {"sfx": "hit", "vol": 0.7}, {"music": "dread", "vol": 0.9},
        cam(shot="custom", pos=[0.4, 0.6, 4.2], look=[8.0, 14.0, -70.0], to_pos=[0.4, 0.8, 3.4], fov=56, hold=3.4),
        emo(**{n: "scared" for n in MAIN}), look(MAIN, None), wait(3.4)),
    tog(cam(shot="custom", pos=[-1.5, 0.35, 5.6], look=[6.0, 12.0, -70.0], to_pos=[1.5, 0.4, 5.0], fov=62, hold=3.0),
        {"sfx": "thunder", "at": 0.6, "vol": 0.5}, wait(3.0)),
    say("japan", "Forty minutes left.", "scared", "usa", cam="cu"),
    wait(0.4),
]

# ---------------- SCENE 6: MIDPOINT, the mirror team steps out of a portal
P6 = {"brazil": [-0.7, 0.4], "usa": [0.5, 0.9], "canada": [1.6, 0.5], "japan": [2.6, -0.1], "germany": [-1.6, -0.5],
      "france": [3.6, 0.5], "uk": [4.5, -0.3]}
PT = [-4.4, -1.6]
s += [
    {"scene": "beach", "opts": {**BEACH_ON, "earth0": 1.7, "portalPos": PT, "portalAt": 0.3}, "place": P6,
     "cam": {"shot": "custom", "pos": [-2.0, 0.9, 3.6], "look": [-4.2, 1.1, -1.6], "to_pos": [-2.4, 0.9, 2.8], "fov": 50, "hold": 3.4}},
    {"music": "wonder", "vol": 0.8}, {"sfx": "portal", "at": 0.3, "vol": 0.8}, emo(**{n: "shock" for n in MAIN}),
    look(MAIN, "mbrazil"), wait(1.2),
    {"enter": "mbrazil", "from": PT, "at": [-2.6, 0.6], "style": "walk", "block": False},
    tog(wait(0.4), {"enter": "mgermany", "from": PT, "at": [-3.6, -0.3], "style": "walk", "block": False}),
    tog(wait(0.4), {"enter": "mjapan", "from": PT, "at": [-4.3, 0.7], "style": "walk"}),
    look(MIRROR, "usa"),
    say("mbrazil", "Don't be scared. We are not with him.", "normal", "usa", cam="cu"),
    tog(emo(brazil="surprised"), say("brazil", "Why are you so... calm?", "surprised", "mbrazil", cam="two")),
    say("mbrazil", "In our world, running is against the law.", "normal", "brazil", cam="cu"),
    tog({"music": "comedy", "vol": 0.7}, say("brazil", "That's the worst thing I ever heard.", "shock", "mbrazil", delivery="whisper", cam="cu")),
    {"music": "tension", "vol": 0.8},
    say("mgermany", "The machine is on the Moon. Between our worlds.", "determined", "usa", cam="cu"),
    say("mjapan", "Its power comes from his mask. Break the mask, stop the machine.", "determined", "usa", cam="cu"),
    tog({"hop": "usa", "dur": 0.45, "h": 0.25}, emo(usa="determined"),
        say("usa", "Then we go to the Moon. All of us.", "determined", "mgermany", cam="cu")),
    tog({"music": "heart", "vol": 0.7}, say("canada", "Sorry... can I come too?", "worried", "usa", delivery="whisper", cam="cu")),
    tog(look(["usa"], "canada"), say("usa", "Buddy, you're the first name on the list.", "happy", "canada", cam="two")),
    tog(emo(canada="happy"), wait(1.0)),
    # everybody rolls into the portal
    {"music": "tension", "vol": 0.9},
    tog(*[{"move": n, "to": PT, "style": "run", "block": False} for n in MAIN + MIRROR],
        cam(shot="custom", pos=[0.6, 1.4, 4.6], look=[-2.6, 0.9, -1.2], to_pos=[-0.4, 1.2, 3.4], fov=50, hold=2.2), wait(2.0)),
    tog(cam(shot="custom", pos=[-2.6, 1.0, 2.0], look=[-4.4, 1.0, -1.6], to_pos=[-3.9, 1.0, -0.4], fov=56, hold=2.4),
        {"sfx": "portal", "vol": 0.6}, wait(2.4)),
    tog({"flash": 0.3}, {"sfx": "portal", "vol": 0.9}, wait(0.3)),
]

# ---------------- SCENE 7: the Moon, the Collider Engine, the mirror team is caged (try 3 begins)
P7 = {"usa": [-0.7, 0.9], "canada": [-1.7, 1.3], "japan": [-2.7, 0.7], "germany": [-3.7, 1.1], "brazil": [-4.6, 0.4],
      "france": [-3.2, -0.3], "uk": [-2.2, -0.2], "mgermany": [1.9, 0.3], "mjapan": [2.9, 0.9], "mbrazil": [3.8, 0.1],
      "evilm": [0.4, -3.4]}
MOONCAM = {"shot": "custom", "pos": [0.4, 1.2, -0.6], "look": [0.4, 1.0, -3.4], "to_pos": [0.4, 1.1, -1.1], "fov": 40}
s += [
    {"scene": "moon", "opts": {"cagePos": [2.9, 0.4], "earthGap": 5.0}, "place": P7,
     "cam": {"shot": "custom", "pos": [0.0, 0.5, 6.5], "look": [0.0, 8.0, -40.0], "to_pos": [0.0, 1.1, 5.0], "to_look": [0.0, 4.0, -20.0], "fov": 58, "hold": 4.0}},
    {"music": "dread", "vol": 1.0}, {"amb": "moon", "vol": 1.0}, {"flash": 0.3}, {"sfx": "portal", "vol": 0.6},
    emo(**{n: "scared" for n in MAIN}), emo(**{n: "determined" for n in MIRROR}), emo(evilm="smug"),
    look(MAIN + MIRROR, "evilm"), wait(4.0),
    tog(cam(shot="custom", pos=[2.5, 0.4, 3.5], look=[0.0, 14.0, -50.0], to_pos=[-2.5, 0.5, 3.0], to_look=[0.0, 16.0, -55.0], fov=60, hold=4.0),
        {"sfx": "thunder", "at": 1.5, "vol": 0.4}, wait(4.0)),
    tog(cam(shot="custom", pos=[2.2, 0.35, 4.8], look=[0.4, 3.4, -7.4], to_pos=[1.3, 0.4, 3.6], fov=54, hold=3.0),
        {"sfx": "dun", "vol": 0.5}, wait(3.0)),
    say("evilm", "You came. Good. Watch your world end with me.", "smug", "usa", delivery="slow", cam=MOONCAM),
    tog(say("mgermany", "Now! Together!", "angry", "mjapan", delivery="shout", cam="cu")),
    tog({"scene_opt": {"beamAt": 0.0}}, {"sfx": "zap", "vol": 0.8}, {"hop": MIRROR, "dur": 0.4, "h": 0.15},
        cam(shot="custom", pos=[4.2, 0.9, 3.2], look=[0.6, 1.6, -4.0], to_pos=[3.6, 1.0, 2.6], fov=50, hold=1.6), wait(1.6)),
    tog({"scene_opt": {"cageAt": 0.0}}, {"sfx": "cage", "vol": 0.9}, {"shake": 0.03, "dur": 0.5}, emo(**{n: "shock" for n in MIRROR}),
        cam(shot="custom", pos=[2.9, 1.1, 4.0], look=[2.9, 0.7, 0.4], to_pos=[2.9, 1.0, 3.2], fov=48, hold=2.0), wait(2.0)),
    say("mjapan", "We can't get out!", "scared", "mgermany", delivery="shout", cam="keep"),
    say("mbrazil", "We came to help you... and we can't!", "crying", "usa", cam="cu"),
    say("evilm", "Mirror friends. Always one step slow.", "smug", "mgermany", delivery="slow", cam=MOONCAM),
    tog({"shake": 0.04, "dur": 1.2}, {"sfx": "thunder", "vol": 0.8}, {"scene_opt": {"gapAt": 0.0, "gap2": 2.0}},
        emo(japan="shock"), {"lookup": "japan"}, wait(0.6)),
    tog({"prop": {"id": "card2", "kind": "gadget", "on": "japan", "size": 0.75, "off": [0.85, 0.25],
                  "text": "MAGNETIC FIELD|= EARTH'S INVISIBLE|SHIELD"}, "dur": 11.0},
        say("japan", "Their air is touching ours! The magnetic shields are breaking!", "shock", "usa", delivery="shout", cam={"shot": "custom", "pos": [-2.1, 0.9, 3.2], "look": [-2.7, 0.65, 0.7], "to_pos": [-2.2, 0.85, 2.6], "fov": 40})),
    say("japan", "Earth's magnetic field is our invisible shield from the Sun's wind.", "scared", "usa", cam="keep"),
    say("japan", "Without it... everything burns.", "scared", "usa", cam="keep"),
    say("uk", "Ten minutes. Perhaps less.", "worried", "usa", delivery="whisper", cam="cu"),
    tog(cam(shot="custom", pos=[0.0, 0.6, 4.5], look=[0.0, 20.0, -60.0], to_pos=[0.0, 0.7, 3.6], fov=52, hold=3.0), {"sfx": "thunder", "at": 0.8, "vol": 0.6}, wait(3.0)),
]

# ---------------- SCENE 8: USA vs USA
s += [
    {"music": "tension", "vol": 1.0},
    tog({"move": "usa", "to": [-0.3, -2.3], "style": "run"}, look(["usa"], "evilm"), emo(usa="angry")),
    tog({"scene_opt": {"sparkAt": 0.0}}, {"sfx": "zap", "vol": 0.7}, {"shake": 0.025, "dur": 6.0}, emo(evilm="angry"),
        cam(shot="custom", pos=[2.6, 0.5, -1.4], look=[0.05, 0.8, -2.85], to_pos=[2.2, 0.55, -1.0], fov=44, hold=2.0), wait(2.0)),
    tog(
        say("usa", "You're not me!", "angry", "evilm", delivery="shout",
            cam={"shot": "custom", "pos": [1.5, 0.9, 0.9], "look": [0.05, 0.8, -2.85], "to_pos": [1.3, 0.85, 0.3], "fov": 42})),
    say("evilm", "I'm you, if you never listen. Never say sorry. Never stop.", "smug", "usa", delivery="slow",
        cam={"shot": "custom", "pos": [0.9, 0.9, -1.4], "look": [0.4, 1.0, -3.4], "to_pos": [0.8, 0.95, -1.8], "fov": 40}),
    say("evilm", "Look at you. You came alone again.", "smug", "usa", delivery="slow", cam="keep"),
    # the friends roll up behind USA
    tog(*[{"move": n, "to": p, "style": "run", "block": False} for n, p in
          {"germany": [-0.8, -1.6], "brazil": [1.6, -1.6], "france": [-1.6, -0.9], "uk": [2.4, -0.9], "japan": [-0.2, -0.8]}.items()],
        look(["usa"], None), emo(usa="surprised"),
        cam(shot="custom", pos=[0.4, 1.3, 3.4], look=[0.4, 0.7, -2.0], to_pos=[0.4, 1.2, 2.6], fov=48, hold=2.0), wait(1.6)),
    tog(emo(usa="determined"), say("usa", "No. Not this time.", "determined", "evilm", cam="cu")),
    tog(*[{"move": n, "to": p, "style": "slide", "block": False, "dur": 1.6} for n, p in
          {"usa": [-0.3, -2.6], "germany": [-0.5, -2.0], "brazil": [1.3, -2.0], "france": [-1.2, -1.4], "uk": [2.0, -1.4], "japan": [0.0, -1.3]}.items()],
        {"move": "evilm", "to": [0.4, -4.4], "style": "slide", "dur": 1.6, "block": False},
        emo(germany="determined", brazil="determined", france="determined", uk="determined", japan="determined", evilm="shock"),
        say("germany", "Team push! Very efficient!", "determined", "evilm", delivery="shout", cam="wide")),
    tog(emo(evilm="angry"), say("evilm", "ENOUGH!", "angry", "usa", delivery="shout",
        cam={"shot": "custom", "pos": [0.4, 1.5, -1.0], "look": [0.4, 1.2, -4.4], "to_pos": [0.4, 1.4, -1.8], "fov": 44})),
    tog({"scene_opt": {"shockAt": 0.0, "touchAt": 0.6}}, {"sfx": "boom", "vol": 1.0}, {"flash": 0.35}, {"shake": 0.08, "dur": 1.4},
        *[{"move": n, "to": p, "style": "slide", "dur": 0.9, "block": False} for n, p in
          {"usa": [-0.4, 1.0], "germany": [-2.4, 0.8], "brazil": [1.0, 1.4], "france": [-3.6, 0.2], "uk": [-1.4, 1.5], "japan": [-2.8, 1.6],
           "canada": [-1.9, 2.0]}.items()],
        emo(**{n: "shock" for n in MAIN}),
        cam(shot="custom", pos=[0.0, 1.6, 6.0], look=[0.0, 2.0, -6.0], to_pos=[0.0, 1.4, 7.0], fov=58, hold=1.6), wait(1.6)),
    tog(cam(shot="custom", pos=[0.0, 0.8, 4.0], look=[0.0, 14.0, -45.0], to_pos=[0.0, 0.9, 3.4], fov=60, hold=2.2),
        {"sfx": "thunder", "vol": 1.0}, {"flash": 0.2}, wait(2.2)),
]

# ---------------- SCENE 9: the sacrifice
s += [
    {"music": "dread", "vol": 1.0},
    say("japan", "They're touching! It's too late!", "crying", "usa", delivery="shout", cam="cu"),
    tog(emo(canada="determined"), {"move": "canada", "to": [0.0, -0.9], "style": "walk", "speed": 0.6, "block": False},
        look(MAIN, "canada"), cam(shot="custom", pos=[-1.2, 0.7, 3.6], look=[-0.8, 0.5, 0.0], to_pos=[-0.8, 0.6, 2.8], fov=46, hold=2.4), wait(2.4)),
    say("usa", "Canada? CANADA! What are you doing?!", "shock", "canada", delivery="shout", cam="cu"),
    {"music": "heart", "vol": 0.8},
    say("canada", "Fun fact, eh. I have the longest coastline in the world.", "happy", "usa", cam="cu"),
    say("canada", "I'm very good at holding back water. And worlds.", "determined", "usa", cam="keep"),
    # Canada rises between the two Earths; the maple-leaf shield opens
    tog({"lift": "canada", "h": 3.4, "dur": 2.6}, {"scene_opt": {"shieldAt": 1.6, "apartAt": 2.6}}, {"sfx": "rise", "vol": 0.8},
        {"sfx": "hit", "at": 1.6, "vol": 0.9}, {"flash": 0.0}, look(MAIN + ["evilm"], "canada"), emo(**{n: "shock" for n in MAIN if n != "canada"}),
        cam(shot="custom", pos=[0.0, 0.5, 4.6], look=[0.0, 2.4, -2.0], to_pos=[0.0, 0.6, 3.6], to_look=[0.0, 5.0, -8.0], fov=56, hold=3.6), wait(3.6)),
    say("evilm", "Impossible! He's just... nice!", "shock", "canada", delivery="shout", cam=MOONCAM),
    say("canada", "Nice... is strong... too!", "determined", "usa",
        cam={"shot": "custom", "pos": [0.6, 2.6, 2.6], "look": [0.0, 4.0, -0.9], "to_pos": [0.5, 2.8, 2.0], "fov": 46}),
    tog(cam(shot="custom", pos=[0.0, 0.5, 5.5], look=[0.0, 12.0, -40.0], to_pos=[0.0, 0.6, 4.5], fov=62, hold=3.5), {"sfx": "thunder", "vol": 0.5}, wait(3.5)),
    tog(cam(shot="custom", pos=[-4.6, 0.7, 3.4], look=[-2.8, 1.2, 0.6], to_pos=[-1.6, 0.7, 3.2], to_look=[-0.6, 1.5, 0.2], fov=50, hold=3.0),
        emo(**{n: "surprised" for n in MAIN if n != "canada"}), look([n for n in MAIN if n != "canada"], "canada"), wait(3.0)),
    {"music": "tension", "vol": 0.9},
    say("usa", "You want my secret?!", "determined", "evilm", delivery="shout", cam="cu"),
    tog(look(["usa"], "germany"), emo(usa="sad"), wait(0.6)),
    tog({"music": "heart", "vol": 0.9},
        say("usa", "I'm sorry. I was wrong. I should have listened.", "sad", "germany", cam="cu")),
    tog({"scene_opt": {"crackAt": 0.0}}, {"sfx": "crack", "vol": 0.9}, {"shake": 0.03, "dur": 0.6}, emo(evilm="scared"),
        cam(**{**MOONCAM, "hold": 1.2}), wait(1.2)),
    say("evilm", "No... don't say that word...", "scared", "usa", delivery="whisper", cam="keep"),
    tog(look(["usa"], "evilm"), say("usa", "Sorry. Sorry! SORRY!", "determined", "evilm", delivery="shout", cam="cu")),
    # the mask breaks, the engine dies, the cage is gone
    tog({"scene_opt": {"breakAt": 0.0, "engineOff": 0.3, "cageOff": 0.4}}, {"sfx": "shatter", "vol": 1.0}, {"flash": 0.25},
        {"shake": 0.05, "dur": 0.8}, emo(evilm="surprised"), emo(**{n: "happy" for n in MIRROR}),
        cam(**{**MOONCAM, "hold": 2.2}), wait(2.2)),
    say("mgermany", "The engine is off! Push him home!", "determined", "mjapan", delivery="shout", cam="cu"),
    tog({"scene_opt": {"portal2At": 0.0}}, {"sfx": "portal", "vol": 0.8},
        *[{"move": n, "to": p, "style": "slide", "dur": 1.6, "block": False} for n, p in
          {"mgermany": [0.0, -3.0], "mjapan": [1.4, -3.0], "mbrazil": [0.8, -2.5]}.items()], wait(1.6)),
    tog(*[{"exit": n, "to": [4.8, -5.2], "style": "slide", "dur": 2.0, "block": False} for n in ["evilm"] + MIRROR],
        cam(shot="custom", pos=[1.0, 1.3, 2.0], look=[3.0, 0.9, -4.4], to_pos=[1.6, 1.2, 1.4], fov=48, hold=2.6), wait(2.4)),
    tog({"scene_opt": {"portal2Off": 0.0}}, {"sfx": "pop", "vol": 0.6}, wait(0.4)),
    # up in space: the last push, the Earths drift apart
    tog({"scene_opt": {"glowUp": 0.0}}, {"music": "heart", "vol": 1.0},
        cam(shot="custom", pos=[0.0, 1.0, 5.0], look=[0.0, 10.0, -40.0], to_pos=[0.0, 1.2, 4.0], to_look=[0.0, 8.0, -30.0], fov=62, hold=3.0), wait(3.0)),
    say("canada", "Sorry, guys... I think I used all of me.", "happy", "usa", delivery="whisper",
        cam={"shot": "custom", "pos": [-0.5, 2.8, 2.2], "look": [0.0, 4.0, -0.9], "to_pos": [-0.4, 3.0, 1.6], "fov": 44}),
    say("usa", "No. No, no, no...", "crying", "canada", delivery="whisper", cam="cu"),
    tog({"scene_opt": {"dissolveAt": 0.0, "fadeAt": 1.2}}, {"hide": "canada", "at": 0.4}, {"sfx": "sparkle", "vol": 0.8}, {"music": "off"},
        cam(shot="custom", pos=[0.0, 0.9, 4.6], look=[0.0, 6.0, -20.0], to_pos=[0.0, 1.0, 4.0], fov=60, hold=6.0), wait(6.0)),
    {"black": 1.0},
]

# ---------------- SCENE 10: morning, the beach is calm
P10 = {"usa": [0.0, 0.7], "brazil": [-1.3, 0.3], "france": [1.3, 0.2], "uk": [2.4, -0.4], "germany": [-2.5, -0.3], "japan": [-0.6, -0.6]}
s += [
    {"scene": "beach", "opts": {"morning": True, "fireOut": True}, "place": P10,
     "cam": {"shot": "custom", "pos": [0.0, 1.8, 7.0], "look": [0.0, 0.7, -2.0], "to_pos": [0.0, 1.2, 4.6], "fov": 46, "hold": 4.0}},
    {"music": "heart", "vol": 0.7}, {"amb": "beach_night", "vol": 0.7}, emo(**{n: "sad" for n in P10}), look(list(P10), None), wait(5.0),
    tog(cam(shot="custom", pos=[0.0, 0.8, 3.6], look=[0.0, 3.0, -30.0], to_pos=[0.0, 0.85, 3.0], fov=60, hold=3.4),
        {"sfx": "chime", "vol": 0.25}, wait(3.4)),
    say("brazil", "He never even got a marshmallow.", "sad", "usa", delivery="whisper", cam="cu"),
    say("france", "He saved two worlds. And he said sorry for it.", "sad", "brazil", cam="cu"),
    say("uk", "Bravest ball I ever knew.", "sad", "france", delivery="whisper", cam="cu"),
    say("germany", "The Moon is still here. Both Earths are safe.", "sad", "usa", cam="cu"),
    say("japan", "And the tide is back to normal. The Moon's pull only.", "sad", "usa", cam="cu"),
    tog(look(list(P10), None), cam(shot="custom", pos=[0.3, 0.5, 2.4], look=[0.0, 2.6, -10.0], to_pos=[0.3, 0.55, 2.0], fov=50, hold=1.6), wait(1.0)),
    say("usa", "Canada... I'm sorry. I'm really sorry.", "crying", None, cam="cu"),
    tog(cam(shot="custom", pos=[0.0, 0.6, 6.0], look=[0.0, 1.6, -20.0], to_pos=[0.0, 0.7, 5.0], fov=50, hold=2.4), wait(2.4)),
    # a glowing maple leaf floats down in front of USA
    tog({"prop": {"id": "leaf", "kind": "leaf", "at": [0.6, 3.6, 0.9], "to": [0.5, 0.75, 1.35], "move_dur": 4.0, "size": 0.45}, "dur": 99},
        {"sfx": "sparkle", "vol": 0.5}, {"music": "wonder", "vol": 0.7}, look(list(P10), "usa"), emo(usa="surprised"),
        cam(shot="custom", pos=[0.4, 1.0, 3.6], look=[0.4, 1.4, 0.8], to_pos=[0.45, 0.85, 2.6], to_look=[0.45, 0.85, 1.0], fov=44, hold=4.4), wait(4.4)),
    tog({"sfx": "chime", "vol": 0.5}, emo(usa="love"),
        say("usa", "...Buddy?", "surprised", None, delivery="whisper",
            cam={"shot": "custom", "pos": [0.5, 0.9, 2.6], "look": [0.3, 0.85, 0.9], "to_pos": [0.5, 0.88, 2.2], "fov": 40})),
    wait(1.4), {"music": "off"}, {"black": 0.8},
]

# ---------------- CLIFFHANGER: the mirror throne room, one half of the mask wakes up
s += [
    {"scene": "throne", "opts": {"eyeAt": 2.6}, "place": {},
     "cam": {"shot": "custom", "pos": [0.0, 0.9, 2.4], "look": [0.0, 0.1, 0.0], "to_pos": [0.0, 0.5, 1.3], "fov": 40, "hold": 9.0}},
    {"music": "dread", "vol": 1.0}, wait(2.6), {"sfx": "holo", "vol": 0.6}, wait(1.2),
    say("evilm", "One Earth. Next time.", "smug", None, delivery="slow", pan=0.0, cam="keep"),
    wait(1.6), {"sfx": "hit", "vol": 0.9}, {"music": "off"},
    {"card": "WILL CANADA COME BACK?", "dur": 3.2},
    # end screen (owner rule: room for YouTube end-screen elements)
    {"scene": "beach", "opts": {"morning": True, "fireOut": True}, "place": P10,
     "cam": {"shot": "custom", "pos": [0.0, 2.2, 8.0], "look": [0.0, 1.2, -6.0], "to_pos": [0.0, 1.8, 6.4], "fov": 50, "hold": 20.0}},
    {"music": "wonder", "vol": 0.6}, emo(**{n: "happy" for n in P10}), look(list(P10), None),
    {"prop": {"id": "leaf2", "kind": "leaf", "at": [0.5, 0.75, 1.35], "size": 0.45}, "dur": 99},
    wait(16.0), {"music": "off"},
]
