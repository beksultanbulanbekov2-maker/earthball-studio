"""Builds episode.json for EP51 from the approved script (SCRIPT_APPROVED.md). Edit here, then run:
python3 episodes/ep51_zombie_airport/build_spec.py
Line text is copied word for word from the approved script (stage directions become actions, not dialogue)."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
V = lambda k, **o: {"kokoro": k, "lang": "a", **o}
cast = {
    "usa": {"flag": "us", "r": 0.55, "voice": V("am_fenrir")},
    "mexico": {"flag": "mx", "r": 0.5, "voice": V("em_alex", expressive=0.15)},
    "germany": {"flag": "de", "r": 0.5, "voice": V("am_onyx")},
    "france": {"flag": "fr", "r": 0.5, "voice": V("bm_fable", expressive=0.1)},
    "uk": {"flag": "gb", "r": 0.5, "voice": V("bm_george")},
    "canada": {"flag": "ca", "r": 0.5, "voice": V("am_liam")},
    "italy": {"flag": "it", "r": 0.5, "voice": V("im_nicola")},
    "brazil": {"flag": "br", "r": 0.5, "voice": V("pm_alex", expressive=0.1)},
    "japan": {"flag": "jp", "r": 0.48, "voice": V("jm_kumo")},
    "australia": {"flag": "au", "r": 0.5, "voice": V("am_puck")},
    "zombies": {"flag": "es", "r": 0.5, "zombie": True, "extra": True, "voice": V("am_michael", expressive=-0.1)},
    "zombie2": {"flag": "nl", "r": 0.5, "zombie": True, "extra": True, "voice": V("am_eric")},
    "captain": {"flag": "us", "r": 0.5, "extra": True, "voice": V("am_santa", expressive=-0.1)},
    "alarm": {"flag": "us", "r": 0.5, "extra": True, "voice": V("am_adam")},
}
ZF = ["es", "nl", "se", "ch", "pt", "kr", "pl", "gr", "ie", "no", "dk", "at"]
Z = [f"z{i + 1}" for i in range(len(ZF))]
for k, f in zip(Z, ZF): cast[k] = {"flag": f, "r": 0.5, "zombie": True, "extra": True, "voice": cast["zombies"]["voice"]}
MAIN = ["usa", "mexico", "germany", "france", "uk", "canada", "italy", "brazil", "japan", "australia"]


def say(who, text, emo="normal", to=None, **kw):
    d = {"say": who, "text": text, "emo": emo}
    if to: d["to"] = to
    d.update(kw); return d


def tog(*a): return {"together": list(a)}
def emo(**k): return {"emo": k}
def look(names, tgt): return {"look": {n: tgt for n in names}}
def wait(s): return {"wait": s}
def cam(**k): return {"cam": k}
def mv(who, to, style="walk", dur=None, block=False):
    d = {"move": who, "to": to, "style": style, "block": block}
    if dur: d["dur"] = dur
    return d


def group_move(dx, style="walk", dur=None, names=MAIN, block=True, base=None):
    """everyone shifts by dx (keeps formation)"""
    out = [{"move_by": n, "dx": dx, "style": style, "dur": dur} for n in names]
    return {"together": out + ([wait(dur)] if block and dur else [])}


s = []
# ---------------- SCENE 1: cold open (approved test, unchanged)
P1 = {"usa": [0, 0], "mexico": [-1.3, 0.3], "germany": [1.3, 0.2], "france": [2.5, -0.3], "uk": [-2.5, -0.4], "canada": [-3.7, -0.2],
      "italy": [3.7, 0.1], "brazil": [-1.0, -1.5], "japan": [1.1, -1.6], "australia": [4.8, -0.9]}
s += [
    {"scene": "hall", "opts": {"flipAt": 1.2, "clock": "19:30"}, "place": P1,
     "cam": {"shot": "custom", "pos": [-1.2, 2.0, 3.5], "look": [-1.2, 3.3, -9.6], "to_pos": [-1.2, 2.5, -1.5], "to_look": [-1.2, 3.5, -9.6], "fov": 44, "hold": 4.6}},
    {"music": "dread", "vol": 0.9}, {"amb": "terminal_night"},
    {"sfx": "flip", "at": 1.2, "vol": 0.8}, {"sfx": "flip", "at": 2.0, "vol": 0.6}, {"sfx": "chime", "at": 3.6, "vol": 0.5},
    emo(**{n: "worried" for n in P1}), wait(4.6),
    say("usa", "Okay. Nobody panic.", "scared", "mexico", delivery="whisper", cam="cu"),
    tog(say("mexico", "EVERYBODY PANIC!", "shock", "usa", delivery="shout"), {"hop": "mexico", "dur": 0.5, "h": 0.45}),
    emo(usa="angry"),
    say("germany", "Thirty minutes. One plane. Ten countries.", "determined", "usa", cam="two"),
    tog(look(list(P1), "z1"), say("france", "And something in that hallway is moaning!", "scared", "germany", cam="cu")),
    cam(shot="custom", pos=[-7.6, 0.9, -0.4], look=[-10.8, 0.6, -4.6], to_pos=[-8.3, 0.8, -1.4], to_look=[-10.2, 0.55, -4.2], fov=34, hold=3.7),
    tog({"enter": "z1", "from": [-12.5, -6.5], "at": [-9.0, -3.5], "style": "shuffle", "dur": 4.5, "block": False},
        {"enter": "z2", "from": [-13.2, -7.2], "at": [-10.2, -4.6], "style": "shuffle", "dur": 4.8, "block": False},
        {"enter": "z3", "from": [-11.8, -7.4], "at": [-8.2, -5.0], "style": "shuffle", "dur": 4.6, "block": False},
        {"enter": "z4", "from": [-13.6, -6.0], "at": [-10.8, -3.0], "style": "shuffle", "dur": 5.0, "block": False},
        {"sfx": "hit", "vol": 0.55},
        say("zombies", "Boarding... pass...", "sleepy", delivery="slow", lead=1.6, pan=-0.4, cam="keep")),
    wait(0.6),
    say("usa", "ZOMBIES. At the AIRPORT.", "shock", "france", delivery="shout", cam="cu"),
    say("australia", "Mate, I've seen worse at a barbecue.", "smug", "usa", cam="low"),
    wait(0.8),
]
N_SCENE1 = len(s)
# ---------------- SCENE 2: the rule (hall)
s += [
    {"music": "tension", "vol": 0.9},
    tog(say("brazil", "Run! RUN!", "scared", "usa", delivery="shout", cam="cu"), {"hop": "brazil", "dur": 0.4, "h": 0.3}),
    tog(mv("brazil", [-7.0, -1.0], "run", 1.6), look(["z1", "z2", "z3", "z4"], "brazil"),
        mv("z1", [-7.6, -2.2], "shuffle", 2.0), mv("z2", [-8.4, -2.8], "shuffle", 2.2), mv("z3", [-7.0, -3.2], "shuffle", 2.1),
        emo(z1="angry", z2="angry", z3="angry"), cam(shot="wide", hold=2.0), wait(2.0)),
    tog(mv("brazil", [-2.0, -1.4], "run", 1.3), mv("z1", [-5.0, -1.8], "shuffle", 1.6), mv("z2", [-6.0, -2.4], "shuffle", 1.7), wait(1.4)),
    say("japan", "Wait. They only chase the one who runs.", "surprised", "usa", cam="cu"),
    say("brazil", "THAT INFORMATION IS LATE!", "angry", "japan", delivery="shout"),
    tog(emo(brazil="scared"), emo(z1="sleepy", z2="sleepy", z3="sleepy"), look(["z1", "z2", "z3", "z4"], None),
        mv("z1", [-8.5, -3.5], "shuffle", 3.0), mv("z2", [-9.5, -4.2], "shuffle", 3.0), mv("z3", [-8.0, -4.8], "shuffle", 3.0),
        cam(shot="custom", pos=[-3.5, 1.0, 2.2], look=[-6.5, 0.6, -2.5], to_pos=[-3.8, 1.0, 1.6], to_look=[-7.0, 0.55, -3.0], fov=36, hold=2.6), wait(2.6)),
    say("germany", "Rule number one. Walk. Do not run.", "determined", "brazil"),
    say("italy", "Rule number two: snacks?", "happy", "germany"),
    say("germany", "There is no rule two.", "normal", "italy", cam="cu"),
    say("italy", "Then this is a terrible airport.", "sad", "germany"),
    say("usa", "Fine. We walk. Slow. Like a Sunday at the mall.", "determined", "germany", cam="low"),
    {"music": "quirk", "vol": 0.8},
    tog(*[{"move_by": n, "dx": 5.0, "style": "walk", "dur": 7.0} for n in MAIN],
        mv("z1", [-3.0, -2.4], "shuffle", 7.0), mv("z2", [-1.5, -3.2], "shuffle", 7.0), mv("z4", [0.5, -2.6], "shuffle", 7.0),
        emo(**{n: "worried" for n in MAIN}),
        say("canada", "Sorry. Excuse me. Sorry. Pardon.", "worried", "z1", lead=1.2, cam="two"),
        say("uk", "Lovely manners. Wrong audience.", "smug", "canada", lead=4.2, cam="keep"), wait(7.0)),
    say("japan", "Fun fact. Atlanta's airport is the busiest on Earth.", "happy", "mexico", cam="cu"),
    say("mexico", "Great. More zombies per square foot.", "smug", "japan"),
    wait(0.5),
]
# ---------------- SCENE 3: security checkpoint
P3 = {"usa": [-1.5, 0.6], "mexico": [-2.6, 0.9], "germany": [-0.4, 0.8], "france": [0.6, 0.5], "uk": [-3.7, 0.5], "canada": [-4.8, 0.9],
      "italy": [1.7, 0.9], "brazil": [-2.0, -0.6], "japan": [0.2, -0.6], "australia": [2.8, 0.2]}
ZQ = {"z5": [-8.5, 0.2], "z6": [-7.4, 0.2], "z7": [-6.3, 0.2], "z8": [-5.2, -0.9], "z9": [-6.3, -0.9], "z10": [-7.4, -0.9]}
s += [
    {"scene": "security", "opts": {"xrayAt": 999}, "place": {**P3, **ZQ}, "remove": ["z1", "z2", "z3", "z4"]},
    {"music": "comedy", "vol": 0.8}, emo(**{n: "worried" for n in MAIN}), look(MAIN, "z7"),
    say("france", "A queue. With zombies. This is my nightmare.", "sad", "uk", cam="cu"),
    tog(say("uk", "This is my DREAM.", "love", "france", delivery="shout", cam="cu"), {"hop": "uk", "dur": 0.4, "h": 0.25}),
    tog(mv("uk", [-4.1, -0.9], "walk", 1.4), emo(uk="happy"), wait(1.5)),
    say("uk", "One never runs in a queue. One simply... waits.", "smug", "germany", cam="two"),
    say("germany", "He is right. The queue keeps them calm.", "surprised", "usa"),
    # added beat (owner approved 2026-12-18): Canada vs a polite zombie
    # a new tired passenger joins the queue from the left, in FRONT of the ropes, right beside Canada (both faces visible)
    tog({"enter": "z12", "from": [-11.0, 1.95], "at": [-6.0, 1.95], "style": "shuffle", "dur": 1.6, "block": False}, emo(z12="sleepy"),
        mv("canada", [-4.8, 1.95], "walk", 1.0), look(["z12"], "canada"), look(["canada"], "z12"), wait(1.7)),
    say("canada", "After you.", "happy", "z12", cam="two"),
    say("z12", "...No... after you...", "sleepy", "canada", delivery="slow", cam="cu"),
    say("canada", "No, after YOU!", "happy", "z12", cam="cu"),
    say("z12", "...After... you...", "sleepy", "canada", delivery="slow"),
    tog(say("usa", "Canada, we don't have time for this!", "angry", "canada", delivery="shout", cam="cu"), {"hop": "usa", "dur": 0.35, "h": 0.15}),
    tog(mv("canada", [-4.8, 0.9], "walk", 1.0), look(["canada"], "usa"), wait(0.8)),
    {"enter": "z11", "from": [6.5, -2.0], "at": [4.2, -1.2], "style": "shuffle", "dur": 1.2},
    tog(look(MAIN, "z11"), say("zombies", "Liquidsss...", "sleepy", "usa", delivery="slow", cam="cu")),
    tog({"prop": {"id": "coffee", "kind": "coffee", "on": "usa", "size": 0.7}}, say("usa", "Not my coffee. Anything but my coffee.", "scared", "z11", cam="cu")),
    tog({"sfx": "slurp", "vol": 0.8}, {"hop": "usa", "dur": 0.5, "h": 0.15}, wait(1.1)),
    tog({"prop_off": "coffee"}, emo(usa="shock"), {"shake": 0.03, "dur": 0.5}, {"sfx": "boing", "vol": 0.5}, wait(0.6)),
    say("usa", "I can see SOUNDS.", "shock", "germany", delivery="shout", cam="cu"),
    tog({"prop": {"id": "baguette", "kind": "baguette", "on": "france", "size": 0.9, "off": [0.9, 0.1]}},
        say("zombies", "Bread... bread...", "sleepy", "france", delivery="slow", cam="two")),
    say("france", "It is not bread. It is a baguette. Show respect.", "angry", "z11", cam="cu"),
    tog({"prop_off": "baguette"}, {"prop": {"id": "baguette2", "kind": "baguette", "at": [5.6, 1.15, -2.1], "size": 0.8}, "dur": 1.6},
        {"sfx": "scanner", "vol": 0.7}, cam(shot="custom", pos=[5.85, 2.0, -0.2], look=[6.6, 2.05, -2.4], to_pos=[6.05, 2.05, -0.75], to_look=[6.6, 2.08, -2.4], fov=34, hold=2.4),
        {"scene_opt": {"xrayAt": 0.8}}, wait(2.4)),
    tog(say("brazil", "We're through!", "happy", "usa", cam="wide"), *[{"move_by": n, "dx": 4.5, "style": "walk", "dur": 2.6} for n in MAIN]),
    say("zombies", "Boarding... pass...", "sleepy", delivery="slow", pan=-0.5),
    say("germany", "Twenty minutes. Gate B fifty-two. Far end.", "determined", "usa", cam="cu"),
    wait(0.4),
]
# ---------------- SCENE 4: moving walkway (the group rides with the belt; camera tracks)
W0 = {"usa": [-6, -0.6], "mexico": [-7.2, -0.3], "germany": [-4.8, -0.4], "france": [-3.6, -0.7], "uk": [-8.4, -0.6], "canada": [-2.4, -0.5],
      "italy": [-9.6, -0.4], "brazil": [-10.8, -0.7], "japan": [-12.0, -0.5], "australia": [-13.2, -0.6]}
ZW = {"z5": [3.0, -0.6], "z6": [5.5, -0.5], "z7": [8.0, -0.7]}
RIDE = 26.0
def ride(names, dx, dur): return [{"move_by": n, "dx": dx, "style": "slide", "dur": dur} for n in names]
s += [
    {"scene": "walkway", "opts": {"speed": 1.2}, "place": {**W0, **ZW}, "remove": ["z8", "z9", "z10", "z11"]},
    {"music": "wonder", "vol": 0.8},
    say("mexico", "A moving walkway! We can go fast without running!", "happy", "usa", cam="cu"),
    say("japan", "Loophole.", "smug", "mexico", cam="cu"),
    tog(*ride(MAIN, RIDE, RIDE * 0.6 / 1.2 * 1.2), *ride(["z5", "z6", "z7"], 6.0, RIDE * 0.6),
        {"music": "tension", "vol": 0.9, "at": 0},
        look(["z5", "z6", "z7"], "canada"), emo(z5="sleepy"),
        say("australia", "Uh, the zombies are also on the walkway.", "normal", "usa", lead=1.0, cam="wide"),
        say("italy", "Why is everybody so calm? I'm screaming inside!", "scared", "uk", lead=5.0, cam="cu"),
        tog(emo(z5="yawn"), {"move_by": "z5", "dx": -1.0, "style": "shuffle", "dur": 2.0}),
        wait(9.5)),
    say("zombies", "Hhhaaaaaawwwn...", "yawn", "canada", delivery="slow", cam="cu"),
    tog({"zombify": "canada", "dur": 1.6}, emo(**{n: "shock" for n in MAIN if n != "canada"}), cam(shot="cu", on="canada", hold=4.0),
        say("canada", "Oh... oh no... I'm so sorry... I feel... sleepy...", "sleepy", "usa", lead=0.4, cam="keep")),
    say("usa", "CANADA!", "shock", "canada", delivery="shout", cam="cu"),
    say("canada", "Sorry... boarding... pass... please...", "sleepy", "usa"),
    {"music": "heart", "vol": 0.85},
    say("france", "We have lost him!", "crying", "germany", cam="cu"),
    say("germany", "Rules are rules. Infected stay behind.", "determined", "usa", cam="two"),
    say("usa", "No. We don't leave a neighbor behind. Not him.", "determined", "germany", cam="low"),
    tog({"move_by": "canada", "dx": -1.1, "style": "walk", "dur": 1.6}, look(["canada"], "usa"), wait(1.8)),
    say("canada", "You'd... really carry me?", "sleepy", "usa", cam="two"),
    say("usa", "You shovel my snow every winter. I owe you.", "happy", "canada", cam="cu"),
    say("mexico", "Okay that one got me.", "crying", "usa", cam="cu"),
    wait(0.5),
    # added beat (owner approved 2026-12-18): a sleeping zombie lies across the end of the walkway
    tog({"enter": "z9", "from": [25.0, -0.55], "at": [25.0, -0.55], "style": "shuffle", "dur": 0.1, "block": False}, emo(z9="sleepy"),
        {"prop": {"id": "zzz2", "kind": "zzz", "on": "z9", "size": 0.5, "off": [0.5, 0.5]}, "dur": 14}, look(MAIN, "z9"), wait(0.3)),
    say("australia", "Mate. Speed bump.", "smug", "usa", cam="cu"),
    say("germany", "Nobody wake him. We jump.", "determined", "usa", cam="two"),
    tog(say("mexico", "Jump? I was BORN to jump!", "happy", "germany", delivery="shout", cam="cu"), {"hop": "mexico", "dur": 0.4, "h": 0.3}),
    cam(shot="custom", pos=[25.3, 4.6, 3.4], look=[25.6, 0.5, -0.6], to_pos=[26.4, 4.3, 3.0], to_look=[26.4, 0.5, -0.6], fov=48, hold=9.2),
    mv("mexico", [23.9, -0.55], "slide", 0.45),
    wait(0.45),
    tog(mv("mexico", [26.1, -0.55], "slide", 0.6), {"hop": "mexico", "dur": 0.6, "h": 1.6}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("canada", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("mexico", [27.4, -0.20], "walk", 0.9),
    wait(0.20),
    tog(mv("canada", [26.1, -0.55], "slide", 0.6), {"hop": "canada", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("france", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("canada", [28.5, -0.20], "walk", 0.9),
    wait(0.20),
    tog(mv("france", [26.1, -0.55], "slide", 0.6), {"hop": "france", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("germany", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("france", [29.6, -0.20], "walk", 0.9),
    wait(0.20),
    tog(mv("germany", [26.1, -0.55], "slide", 0.6), {"hop": "germany", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("usa", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("germany", [30.7, -0.20], "walk", 0.9),
    wait(0.20),
    tog(mv("usa", [26.1, -0.55], "slide", 0.6), {"hop": "usa", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("uk", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("usa", [31.8, -0.20], "walk", 0.9),
    wait(0.20),
    tog(mv("uk", [26.1, -0.55], "slide", 0.6), {"hop": "uk", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("italy", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("uk", [27.4, -0.95], "walk", 0.9),
    wait(0.20),
    tog(mv("italy", [26.1, -0.55], "slide", 0.6), {"hop": "italy", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("brazil", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("italy", [28.5, -0.95], "walk", 0.9),
    wait(0.20),
    tog(mv("brazil", [26.1, -0.55], "slide", 0.6), {"hop": "brazil", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("japan", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("brazil", [29.6, -0.95], "walk", 0.9),
    wait(0.20),
    tog(mv("japan", [26.1, -0.55], "slide", 0.6), {"hop": "japan", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.35),
    mv("australia", [23.9, -0.55], "slide", 0.45),
    wait(0.25),
    mv("japan", [30.7, -0.95], "walk", 0.9),
    wait(0.20),
    tog(mv("australia", [26.1, -0.55], "slide", 0.6), {"hop": "australia", "dur": 0.6, "h": 1.25}, {"sfx": "boing", "vol": 0.35}),
    wait(0.60),
    mv("australia", [31.8, -0.95], "walk", 0.9),
    wait(1.0),
]
# ---------------- SCENE 5: food court (midpoint reversal + facts)
P5 = {"usa": [0, 0.4], "canada": [-1.1, 0.5], "mexico": [1.2, 0.6], "germany": [2.4, 0.2], "france": [-2.3, 0.2], "uk": [-3.4, 0.6],
      "italy": [3.5, 0.6], "brazil": [-0.6, -0.9], "japan": [0.9, -1.0], "australia": [4.6, -0.2]}
ZF5 = {"z5": [-5.0, -3.0], "z6": [-1.5, -3.5], "z7": [2.0, -3.0], "z8": [5.5, -3.4], "z9": [-7.5, -6.3], "z12": [-3.5, -5.2]}
s += [
    {"scene": "food", "place": {**P5, **ZF5}},
    {"music": "comedy", "vol": 0.8},
    tog(say("italy", "Pizza. Real pizza.", "love", "germany", cam="cu"), {"hop": "italy", "dur": 0.4, "h": 0.2}),
    say("germany", "No time. Seventeen minutes.", "angry", "italy", cam="two"),
    say("italy", "Seventeen minutes is a full lunch in Italy.", "smug", "germany", cam="cu"),
    tog(mv("italy", [-7.0, -5.8], "walk", 3.5), {"prop": {"id": "pizza", "kind": "pizza", "at": [-7.5, 1.4, -5.4], "size": 0.7}, "dur": 6},
        cam(shot="custom", pos=[-5.6, 1.3, -2.2], look=[-7.5, 1.0, -6.3], to_pos=[-6.0, 1.2, -3.0], to_look=[-7.5, 1.0, -6.3], fov=36, hold=3.6), wait(3.6)),
    say("japan", "Look. That zombie... is serving food.", "surprised", "uk", cam="cu"),
    say("japan", "And that one is checking his phone. And that one is... snoring.", "surprised", "uk", cam="keep"),
    tog({"prop": {"id": "zzz", "kind": "zzz", "on": "z6", "size": 0.6, "off": [0.6, 0.4]}, "dur": 4}, say("uk", "Rather polite for the undead.", "smug", "japan", cam="cu")),
    tog(mv("japan", [-1.0, -2.6], "walk", 1.5), {"prop": {"id": "gadget", "kind": "gadget", "on": "japan", "size": 0.8, "off": [0.9, 0.3]}, "dur": 6},
        {"sfx": "scanner", "vol": 0.5, "at": 1.5}, wait(2.4)),
    cam(shot="custom", pos=[0.3, 1.95, -0.9], look=[-0.25, 1.2, -2.25], to_pos=[0.2, 1.8, -1.15], to_look=[-0.25, 1.2, -2.25], fov=40, hold=1.8), wait(1.8),
    say("japan", "They are not zombies. They are just... tired!", "shock", "usa", delivery="shout", cam="cu"),
    tog(say("usa", "TIRED?!", "shock", "japan", delivery="shout", cam="wide"), emo(**{n: "shock" for n in MAIN if n not in ("canada",)}),
        {"hop": [n for n in MAIN if n != "canada"], "dur": 0.4, "h": 0.25}),
    {"music": "wonder", "vol": 0.8},
    say("japan", "Flight 404. Forty hours. Seven time zones. Three cancelled connections.", "normal", "usa", cam="cu"),
    say("australia", "Ha. I fly twenty hours every holiday. That's just a Tuesday for me.", "smug", "japan", cam="low"),
    say("germany", "Jet lag. Your body clock moves about one hour a day.", "determined", "mexico", delivery="fast", cam="cu"),
    say("mexico", "So seven time zones is...", "worried", "germany"),
    tog(say("germany", "About a week of feeling like THAT.", "smug", "mexico", cam="two"), look(["germany", "mexico"], "z7")),
    say("zombies", "Whaaat... time... is it...", "sleepy", "germany", delivery="slow", cam="cu"),
    say("brazil", "And when they yawn at you... you yawn too.", "scared", "japan", delivery="whisper", cam="cu"),
    say("japan", "Yes. Yawning is contagious. Science says so.", "normal", "brazil"),
    tog(emo(brazil="yawn"), wait(0.8)), tog(emo(mexico="yawn", brazil="normal"), wait(0.8)), tog(emo(france="yawn", mexico="normal"), wait(0.7)),
    say("france", "Stop... talking... about it!", "angry", "japan", cam="cu"),
    # added beat (owner approved 2026-12-18): the yawn chain keeps going
    tog(emo(z7="yawn"), look(MAIN, "z7"), wait(1.0)), tog(emo(germany="yawn"), wait(0.9)),
    tog(say("usa", "Then NOBODY look at the zombies!", "angry", "germany", delivery="shout", cam="wide"), emo(germany="normal", z7="sleepy")),
    tog(look(MAIN, "usa"), emo(**{n: "worried" for n in MAIN if n != "canada"}), wait(0.6)),
    tog(mv("italy", [3.5, 0.9], "walk", 2.0), {"prop": {"id": "pizza2", "kind": "pizza", "on": "italy", "size": 0.55}, "dur": 6}, look(["italy"], "z7"), wait(2.0)),
    tog(emo(italy="yawn"), wait(1.0)),
    say("italy", "I looked.", "sad", "usa", cam="cu"),
    wait(0.4),
]
# ---------------- SCENE 6: the plan (food court table)
P6 = {"usa": [0, 0.5], "canada": [-1.1, 0.6], "mexico": [1.2, 0.6], "germany": [2.1, -0.2], "france": [-2.1, -0.1], "uk": [-1.6, -1.2],
      "italy": [1.4, -1.3], "brazil": [-0.4, -1.6], "japan": [0.7, -1.7], "australia": [3.2, 0.4]}
s += [
    {"scene": "food", "place": P6, "keep": list(ZF5)},
    {"music": "comedy", "vol": 0.8},
    tog({"prop": {"id": "watch", "kind": "watch", "at": [0.1, 2.0, -0.4], "size": 0.7}, "dur": 2.2}, {"sfx": "pop", "vol": 0.5}, wait(2.2)),
    say("usa", "I know how to fix tired people.", "determined", "germany", cam="cu"),
    say("mexico", "...How?", "worried", "usa"),
    say("usa", "Coffee.", "determined", "mexico", cam="cu"),
    tog({"prop": {"id": "tea", "kind": "tea", "on": "uk", "size": 0.6}, "dur": 3}, say("uk", "Or tea.", "smug", "usa", cam="cu")),
    say("usa", "COFFEE.", "angry", "uk", delivery="shout", cam="cu"),
    say("germany", "The coffee cart is at the baggage hall. Then the runway. Then the gate.", "determined", "usa", cam="two"),
    tog(say("mexico", "A coffee heist! I've waited my whole life for this!", "happy", "germany", delivery="shout", cam="cu"), {"hop": "mexico", "dur": 0.45, "h": 0.35}),
    say("canada", "Can I... come too... sorry...", "sleepy", "usa", cam="cu"),
    say("usa", "You're coming first, buddy.", "happy", "canada", cam="two"),
    wait(0.4),
]
# ---------------- SCENE 7: baggage hall (scary fail)
P7 = {"usa": [-8.0, 1.0], "canada": [-9.0, 1.2], "mexico": [-7.0, 1.3], "germany": [-6.0, 0.9], "france": [-10.0, 0.9], "uk": [-11.0, 1.3],
      "italy": [-5.0, 1.2], "brazil": [-8.5, 0.0], "japan": [-7.4, -0.1], "australia": [-6.2, -0.2]}
ZB = {"z1": [-3.5, -0.2], "z2": [-2.0, 0.6], "z3": [-0.5, -0.3], "z4": [1.0, 0.5], "z5": [2.5, -0.4], "z6": [4.0, 0.4], "z7": [5.5, -0.3],
      "z8": [-2.2, 1.6], "z9": [0.3, 1.4], "z10": [3.2, 1.3]}
GRUMPY = list(ZB)
s += [
    {"scene": "baggage", "opts": {"alarmAt": 999, "sprayAt": 999, "raised": [[1.5, -4.0, 6.08, 3.2, 0.55]]}, "place": {**P7, **ZB}, "remove": ["z12"]},
    {"music": "dread", "vol": 0.9}, emo(**{z: "sleepy" for z in ZB}),
    say("brazil", "I want to run so bad.", "worried", "germany", cam="cu"),
    say("germany", "Walk. Slowly. Like a museum.", "determined", "brazil", cam="two"),
    tog(*[{"move_by": n, "dx": 4.0, "dz": -0.8, "style": "walk", "dur": 4.0, "speed": 0.5} for n in MAIN], cam(shot="wide", hold=4.0), wait(4.0)),
    tog({"scene_opt": {"alarmAt": 0}}, {"prop": {"id": "alarm", "kind": "alarm", "at": [1.5, 0.95, -1.05], "size": 0.55}, "dur": 4},
        {"sfx": "alarm", "vol": 0.8}, {"sfx": "alarm", "vol": 0.7, "at": 1.9}, {"shake": 0.02, "dur": 3.5},
        cam(shot="custom", pos=[2.3, 1.45, 1.4], look=[1.4, 0.85, -1.4], to_pos=[1.9, 1.3, 0.6], to_look=[1.5, 0.9, -1.2], fov=36, hold=2.2), wait(2.2)),
    tog(emo(**{z: "angry" for z in GRUMPY}), look(GRUMPY, "usa"), {"music": "tension", "vol": 1.0},
        say("zombies", "FIVE... MORE... MINUTES!", "angry", "usa", delivery="shout", cam="wide"),
        {"sfx": "hit", "vol": 0.7}),
    say("france", "They are not scary when sleepy. They are TERRIFYING when grumpy!", "scared", "usa", cam="cu"),
    say("australia", "Okay. Now I'm a bit worried.", "worried", "france", cam="cu"),
    tog(*[mv(z, [ZB[z][0] - 3.0, ZB[z][1] + 0.6], "shuffle", 3.0) for z in GRUMPY],
        *[{"move_by": n, "dx": -1.5, "dz": -1.3, "style": "walk", "dur": 1.5} for n in MAIN], wait(1.6)),
    tog(*[{"move_by": n, "dx": 3.5, "dz": -1.0, "style": "slide", "dur": 3.0} for n in MAIN],
        say("italy", "We are luggage now!", "shock", "uk", cam="cu", lead=0.3), wait(3.0)),
    say("uk", "I've been lost luggage before. Character-building.", "smug", "italy", cam="cu"),
    # added beat (owner approved 2026-12-18); fact: SITA Baggage IT Insights 2025 (over 66 % of mishandled bags closed within 48 h)
    say("japan", "Fun fact. Most lost bags get home in about two days.", "normal", "italy", cam="cu"),
    say("italy", "I don't HAVE two days!", "shock", "japan", delivery="shout", cam="cu"),
    # added beat (owner: finish automatically, 2026-12-18): the belt heads into the flap tunnel
    tog(*[{"move_by": n, "dx": 1.6, "style": "slide", "dur": 2.4} for n in MAIN],
        say("brazil", "Guys... where does the belt go?", "worried", "japan", cam="wide")),
    cam(shot="custom", pos=[0.3, 3.0, -1.5], look=[0.15, 1.0, -3.2], to_pos=[0.35, 2.9, -1.7], to_look=[0.2, 1.0, -3.2], fov=38, hold=1.6),
    say("japan", "Into the wall.", "normal", "brazil", cam="keep"),
    tog(say("france", "I refuse to be checked luggage!", "angry", "usa", delivery="shout", cam="wide"),
        *[{"move_by": n, "dx": 0.6, "dz": 2.2, "style": "slide", "dur": 0.7} for n in MAIN],
        {"hop": MAIN, "dur": 0.7, "h": 0.6}, {"sfx": "boing", "vol": 0.4}),
    cam(shot="custom", pos=[0.9, 2.8, 0.9], look=[0.8, 0.95, -1.0], to_pos=[0.9, 2.6, 0.6], to_look=[0.8, 0.95, -1.0], fov=38, hold=2.0),
    say("japan", "The cart! Three o'clock!", "surprised", "usa", delivery="shout", cam="keep"),
    cam(shot="custom", pos=[0.4, 2.7, 2.4], look=[0.2, 0.65, 0.1], to_pos=[0.4, 2.4, 2.0], to_look=[0.2, 0.65, 0.1], fov=36, hold=3.2),
    say("usa", "Mexico, Brazil, distraction. The rest, with me.", "determined", "mexico", cam="keep"),
    tog(say("mexico", "Finally!", "happy", "brazil", delivery="shout", cam="two"), say("brazil", "Finally!", "happy", "mexico", delivery="shout", gain=0.8, cam="keep")),
    tog(mv("mexico", [-6.0, 1.5], "run", 1.5), mv("brazil", [-5.0, 0.5], "run", 1.5), look(GRUMPY, "mexico"),
        *[mv(z, [-4.5 + i * 0.3, 1.0 - (i % 3) * 0.6], "shuffle", 3.0) for i, z in enumerate(GRUMPY)],
        cam(shot="wide", hold=3.0), wait(3.0)),
]
# ---------------- SCENE 8: coffee cart win
s += [
    tog(*[mv(n, [7.6 - i * 0.6, -0.6 + (i % 2) * 0.8], "walk", 2.0) for i, n in enumerate(["usa", "germany", "france", "uk", "canada", "italy", "japan", "australia"])], wait(2.0)),
    {"music": "joy", "vol": 1.0},
    say("germany", "Fun fact. Coffee takes about ten minutes to kick in.", "determined", "usa", cam="cu"),
    say("brazil", "We don't HAVE ten minutes!", "shock", "germany", delivery="shout", cam="cu"),
    tog(mv("usa", [7.4, 1.3], "walk", 0.7), wait(0.7)),
    cam(shot="custom", pos=[6.3, 1.05, 4.3], look=[7.4, 0.62, 1.3], to_pos=[6.6, 0.95, 3.7], to_look=[7.4, 0.64, 1.3], fov=36, hold=3.4),
    say("usa", "This is for every red-eye flight in history!", "angry", "z1", delivery="shout", cam="keep"),
    tog({"scene_opt": {"sprayAt": 0}}, {"sfx": "hit", "vol": 0.5}, {"flash": 0.25},
        cam(shot="custom", pos=[4.0, 2.0, 4.6], look=[-2.6, 0.6, 0.3], to_pos=[1.2, 2.3, 5.2], to_look=[-3.0, 0.6, 0.4], fov=46, hold=4.5),
        {"wake": GRUMPY, "dur": 2.5, "emo_to": "surprised", "at": 1.5}, look(GRUMPY, "usa"), wait(4.5)),
    say("zombies", "Where... am I? Is this Atlanta?", "surprised", "usa", cam="cu"),
    say("zombie2", "I feel AMAZING. Who are you guys?", "happy", "usa", cam="cu"),
    tog({"wake": "canada", "dur": 1.0, "emo_to": "happy"}, {"hop": "canada", "dur": 0.5, "h": 0.4}, wait(0.6)),
    say("canada", "I'm back! Sorry for being a zombie!", "happy", "usa", cam="cu"),
    say("usa", "Never apologize for that, buddy.", "happy", "canada", cam="two"),
    tog({"prop": {"id": "watch2", "kind": "watch", "text": "19:58", "on": "germany", "size": 0.6}, "dur": 3},
        say("germany", "Nineteen fifty-eight. TWO MINUTES.", "shock", "usa", delivery="shout", cam="cu")),
    tog(*[say(n, "RUN!!!", "shock", None, delivery="shout", gain=0.55, cam="wide" if n == "usa" else "keep") for n in ["usa", "germany", "france"]]),
    say("brazil", "NOW you say run?!", "happy", "germany", delivery="shout", cam="cu"),
]
# ---------------- SCENE 8b: runway crossing (added beat, owner: finish automatically, 2026-12-18)
PR = {n: [-10.0 + i * 1.05, 0.0] for i, n in enumerate(["japan", "australia", "brazil", "italy", "canada", "uk", "france", "germany", "usa", "mexico"])}
s += [
    {"scene": "runway", "opts": {"trainAt": 999, "trainX0": 26.0, "trainV": -4.0, "raised": [[26.0, 0.0, 4.0, 0.75, 0.62, -4.0, "trainAt"]]},
     "place": {**PR, "z3": [23.2, 0.0]}, "remove": [z for z in Z if z != "z3"],
     "cam": {"shot": "custom", "pos": [-5.5, 3.4, 11.0], "look": [-4.5, 0.5, 0.0], "to_pos": [-2.0, 3.0, 10.0], "to_look": [-1.5, 0.5, 0.0], "fov": 50, "hold": 3.6}},
    {"music": "tension", "vol": 0.9}, emo(z3="sleepy"),
    tog(*[{"move_by": n, "dx": 4.0, "style": "walk", "dur": 3.4} for n in MAIN],
        say("germany", "The runway. Stay on the yellow line.", "determined", "usa", lead=0.4, cam="keep"), wait(3.6)),
    tog({"scene_opt": {"trainAt": 0}}, mv("z3", [23.2 - 4.0 * 13.0, 0.0], "slide", 13.0), look(MAIN, "z3"),
        say("italy", "Why is the line moving?", "worried", "germany", cam="cu")),
    say("australia", "Bag train! Coming right at us!", "shock", "usa", delivery="shout", cam="wide"),
    tog(say("usa", "Everybody, ROLL!", "shock", None, delivery="shout", cam="cu"),
        *[{"move_by": n, "dz": 2.4, "dx": 0.0, "style": "slide", "dur": 0.7} for n in MAIN if n != "mexico"],
        {"hop": [n for n in MAIN if n != "mexico"], "dur": 0.5, "h": 0.2}),
    {"ride": "mexico", "x0": 26.0, "v": -4.0, "start_opt": "trainAt", "front": -4.0, "hop": 1.0, "dur": 6.5},
    say("mexico", "I'm on the train! I'm ON the train!", "happy", "brazil", delivery="shout", cam="mid"),
    say("brazil", "Get off the train, Mexico!", "angry", "mexico", delivery="shout", cam="cu"),
    say("mexico", "Never! ...Okay, getting off.", "smug", "brazil", cam="mid"),
    {"ride_off": "mexico", "dz": 2.4}, {"sfx": "boing", "vol": 0.4}, wait(1.0),
]

P9 = {n: [-14 - i * 1.2, 0.4 - (i % 2) * 0.9] for i, n in enumerate(MAIN)}
s += [
    {"scene": "gate", "opts": {"doorAt": 999, "doorDur": 4.2}, "place": {**P9, "z12": [-3.2, -5.6]}, "remove": GRUMPY},
    {"music": "joy", "vol": 1.0}, emo(z12="sleepy"),
    # added beat (owner approved 2026-12-18): the sleepy gate agent wants boarding passes
    tog(*[mv(n, [-7.6 + (i % 5) * 1.05, -3.6 + (i // 5) * 1.1], "run", 2.6 + 0.06 * i) for i, n in enumerate(MAIN)], look(MAIN, "z12"),
        cam(shot="custom", pos=[2.5, 1.5, 3.0], look=[-4, 0.8, -4], to_pos=[0.5, 1.6, 1.0], to_look=[-4.0, 0.8, -4.5], fov=44, hold=3.0), wait(3.0)),
    say("z12", "Boarding... pass...", "sleepy", "usa", delivery="slow", cam="cu"),
    say("usa", "Japan! The passes!", "shock", "japan", delivery="shout", cam="cu"),
    tog({"prop": {"id": "pass", "kind": "gadget", "text": "BOARDING PASS|FLIGHT 1  HOME|SEAT 31B", "on": "japan", "size": 0.8, "off": [0.9, 0.3]}, "dur": 5},
        say("japan", "I printed them. And laminated them. Twice.", "smug", "usa", cam="cu")),
    tog({"sfx": "scanner", "vol": 0.6}, say("z12", "Seat... thirty-one... B...", "sleepy", "japan", delivery="slow", cam="cu")),
    say("uk", "Lovely. A window seat for the apocalypse.", "smug", "japan", cam="cu"),
    tog({"scene_opt": {"doorAt": 0}}, {"sfx": "alarm", "vol": 0.5}, emo(**{n: "shock" for n in MAIN}),
        say("brazil", "The door! It's closing!", "shock", "usa", delivery="shout", cam="cu")),
    tog(*[mv(n, [-1.0 + (i % 5) * 0.5, -9.9 + (i // 5) * 0.2], "run", 1.6 + 0.07 * i) for i, n in enumerate(MAIN)],
        cam(shot="custom", pos=[1.8, 1.5, 2.0], look=[-2.0, 0.8, -6.0], to_pos=[0.6, 1.6, 0.5], to_look=[0, 1.3, -9.0], fov=44, hold=2.4), wait(2.4)),
    tog({"sfx": "hit", "vol": 0.6}, wait(0.8)),
    {"black": 0.3},
]
# ---------------- SCENE 10: cabin + cliffhanger
# seats match Sets2 Cabin: x = -1.95, -0.85, 0.85, 1.95; rows z = -1.0, -2.4, -3.8
P10 = {"france": [-1.95, -1.0], "italy": [-0.85, -1.0], "uk": [0.85, -1.0], "usa": [1.95, -1.0], "germany": [-1.95, -2.4], "canada": [-0.85, -2.4],
       "mexico": [0.85, -2.4], "brazil": [1.95, -2.4], "japan": [-0.85, -3.8], "australia": [-1.95, -3.8]}
s += [
    {"scene": "cabin", "place": P10, "cam": {"shot": "custom", "pos": [0, 1.6, 2.6], "look": [0, 0.8, -2.0], "to_pos": [0, 1.4, 1.6], "to_look": [0, 0.8, -2.0], "fov": 46, "hold": 2.0}},
    {"music": "heart", "vol": 0.7}, emo(**{n: "happy" for n in MAIN}),
    say("france", "We made it. I need a croissant and a month of sleep.", "happy", "italy", cam="cu"),
    say("italy", "I left my pizza.", "sad", "uk", cam="cu"),
    tog({"prop": {"id": "tea2", "kind": "tea", "on": "uk", "size": 0.55, "off": [-0.8, 0.1]}, "dur": 3}, say("uk", "There, there.", "happy", "italy", cam="two")),
    {"music": "dread", "vol": 0.8}, {"sfx": "chime", "vol": 0.6},
    say("captain", "Good evening... this is your captain... I've been awake for... forty-one hours...", "sleepy", delivery="slow", pan=0.0, cam="wide"),
    tog(emo(**{n: "shock" for n in MAIN}), say("captain", "Boarding... completed...", "sleepy", delivery="slow", pan=0.0, cam="keep")),
    say("captain", "Next stop... home... probably...", "sleepy", delivery="slow", pan=0.0, cam="keep"),
    cam(shot="custom", pos=[0.4, 1.2, -2.4], look=[-0.85, 0.72, -3.8], to_pos=[0.3, 1.15, -2.6], to_look=[-0.85, 0.72, -3.8], fov=40, hold=1.4),
    say("japan", "Probably?!", "shock", "usa", delivery="shout", cam="keep"),
    tog(look([n for n in MAIN if n != "usa"], "usa"), wait(0.8)),
    say("usa", "Who has the coffee?", "scared", "germany", cam="cu"),
    tog(look([n for n in MAIN if n != "italy"], "italy"), {"prop": {"id": "urn", "kind": "coffee", "on": "italy", "size": 0.75}, "dur": 4},
        cam(shot="cu", on="italy", hold=2.0), wait(1.0)),
    say("italy", "...It went very well with the pizza.", "smug", "usa", cam="keep", delivery="whisper"),
    # added beat (owner: finish automatically, 2026-12-18): engines start, the captain dozes off on the PA
    tog({"shake": 0.012, "dur": 4.0}, {"sfx": "dun", "vol": 0.6}, {"music": "dread", "vol": 0.9}, wait(0.6)),
    say("captain", "Mmm... five... more... minutes...", "sleepy", delivery="slow", pan=0.0, cam="wide"),
    tog(emo(**{n: "shock" for n in MAIN}), *[say(n, "CAPTAIN!", "shock", None, delivery="shout", gain=0.55, cam="wide" if n == "usa" else "keep") for n in ["usa", "germany", "france"]],
        {"hop": MAIN, "dur": 0.4, "h": 0.15}),
    wait(0.6), {"black": 0.2}, {"sfx": "hit", "vol": 0.9}, {"music": "off"}, {"black": 1.0},
    # closing tag + end-screen space (owner: finish automatically, 2026-12-18); fact: FAA 14 CFR 117.17 in-flight rest for augmented crews
    {"scene": "cabin", "place": P10},
    {"music": "wonder", "vol": 0.7}, emo(**{n: "worried" for n in MAIN}), look([n for n in MAIN if n != "japan"], "japan"),
    cam(shot="custom", pos=[0.4, 1.2, -2.4], look=[-0.85, 0.72, -3.8], to_pos=[0.25, 1.15, -2.7], to_look=[-0.85, 0.75, -3.8], fov=40, hold=6.5),
    say("japan", "Fun fact. On long flights, pilots take turns to sleep.", "normal", "usa", delivery="whisper", cam="keep"),
    say("japan", "So... who's flying?", "scared", None, delivery="whisper", cam="keep"),
    tog(emo(**{n: "shock" for n in MAIN}), {"hop": MAIN, "dur": 0.4, "h": 0.12}, {"sfx": "dun", "vol": 0.5}, wait(1.6)),
    {"music": "joy", "vol": 0.8}, emo(**{n: "happy" for n in MAIN}), look(MAIN, "usa"),
    {"cam": {"shot": "custom", "pos": [0, 1.9, 3.2], "look": [0, 0.8, -2.2], "to_pos": [0, 1.6, 2.2], "to_look": [0, 0.8, -2.2], "fov": 50, "hold": 20.0}},
    wait(20.0), {"music": "off"},
]

spec = {"id": "ep51_zombie_airport", "title": "Zombie Airport: The Last Flight Home", "format": "landscape", "fps": 60, "seed": 5101,
        "music_db": -16, "voice_takes": 2, "captions": True, "cast": cast, "script": s}
json.dump(spec, open(os.path.join(HERE, "episode.json"), "w"), indent=1, ensure_ascii=False)
test = dict(spec, id="ep51_zombie_airport", script=s[:N_SCENE1])          # the approved 25 s cold-open test
json.dump(test, open(os.path.join(HERE, "episode_test.json"), "w"), indent=1, ensure_ascii=False)
print("steps:", len(s), "test steps:", N_SCENE1)
