# EP53 scenes. exec()'d by build_spec.py (helpers: say, tog, emo, look, wait, cam, hud, row, RUN, s).
# World "island" (remotion3d/src/v4/Island.tsx), opts.spot picks the set; opts.storm darkens the sky,
# opts.wave = size of the giant wave on the horizon (grows every scene).
def mv(who, to, style="walk", dur=None, block=False):
    d = {"move": who, "to": to, "style": style, "block": block}
    if dur: d["dur"] = dur
    return d
def run_all(names, dx, dz=0.0, dur=1.2, style="run"):
    return tog(*[{"move_by": n, "dx": dx, "dz": dz, "style": style, "dur": dur, "block": False} for n in names], wait(dur))
def C(pos, look, to_pos=None, to_look=None, fov=40, hold=None, **k):
    d = {"shot": "custom", "pos": pos, "look": look, "fov": fov}
    if to_pos: d["to_pos"] = to_pos
    if to_look: d["to_look"] = to_look
    if hold: d["hold"] = hold
    d.update(k); return d
def ticket(who, n, clock, rate=1.0):
    return tog({"prop": {"id": f"tk_{who}", "kind": "ticket", "on": who, "off": [0.0, 0.55], "size": 0.42}, "dur": 4.0},
               {"sfx": "sparkle", "vol": 0.7}, {"hop": who, "dur": 0.5, "h": 0.5}, hud(n, clock, rate), wait(1.3))

AER = [0]
def aerial(wave, storm, dur=4.6):
    """transition: the whole island from the air, the wave on the horizon is bigger every time (scale + clock)"""
    k = AER[0]; AER[0] += 1; a0 = 0.6 + k * 0.8
    import math as _m
    p0 = [55 * _m.cos(a0), 26 + 3 * (k % 2), 55 * _m.sin(a0)]; p1 = [48 * _m.cos(a0 + 0.35), 22 + 3 * (k % 2), 48 * _m.sin(a0 + 0.35)]
    return [{"scene": "island", "opts": {"spot": "aerial", "wave": wave, "storm": storm}, "place": {},
             "cam": C(p0, [0, 2, -8], p1, [0, 2, -10], fov=48, hold=dur)},
            {"sfx": "rumble", "vol": 0.6}, {"amb": "sea", "vol": 0.8}, wait(dur)]
FRONT = ["usa", "canada", "mexico", "brazil", "france", "japan"]
BACK = ["uk", "germany", "italy", "india", "australia", "spain"]
def lineup(x0=-3.6, x1=3.6, zf=0.35, zb=-1.15, front=FRONT, back=BACK):
    half = (x1 - x0) / (len(front) - 1) / 2       # back row sits in the gaps, 0.45 m further back, so faces show
    return {**row(front, x0, x1, zf), **row(back, x0 + half, x1 + half, zb - 0.45)}

# ============ S1 PORT (cold open): the warning, the rule, the race starts
P = {**lineup(-3.4, 2.6), "norway": [4.3, -0.4]}
s += [
    {"scene": "island", "opts": {"spot": "port", "wave": 0.35, "storm": 0.0}, "place": P,
     "cam": C([-9, 6.5, 14], [0, 1.0, -6], [-5, 3.2, 8.5], [0.5, 0.8, -2], fov=44, hold=4.2)},
    {"music": "wonder", "vol": 0.8}, {"amb": "island_day"},
    emo(**{n: "happy" for n in RUN}), wait(3.6),
    cam(**C([-4.5, 0.6, 3.0], [-1.0, 0.5, -0.2], [1.5, 0.7, 3.2], [2.5, 0.5, -0.2], fov=44, hold=3.0)),
    tog(*[{"hop": n, "dur": 0.4, "h": 0.25, "at": 0.15 * i} for i, n in enumerate(RUN)], {"sfx": "boing", "vol": 0.3, "at": 0.4}, wait(2.4)),
    {"sfx": "horn", "vol": 0.8}, wait(1.4),
    tog(look(RUN, "norway"), emo(**{n: "surprised" for n in RUN}), {"hop": "norway", "dur": 0.4, "h": 0.25}),
    say("norway", "Attention! A giant wave is coming!", "shock", "usa", delivery="shout", cam="low"),
    tog({"music": "comedy", "vol": 0.8}, say("usa", "A wave? I love waves! Surf's up!", "happy", "norway", cam="cu"), {"hop": "usa", "dur": 0.45, "h": 0.4}),
    say("norway", "Not this one. It's as big as a mountain.", "serious", "usa", cam="cu"),
    # REVEAL: the wave far out on the horizon (vast shot)
    tog({"scene_opt": {"waveAt": 0.0}}, {"music": "dread", "vol": 1.0}, {"sfx": "rumble", "vol": 0.8},
        cam(**C([-1.0, 2.4, 3.5], [16.0, 3.0, -80], [-1.0, 2.6, 3.0], [16.0, 5.0, -80], fov=40, to_fov=14, hold=4.4)), wait(4.4)),
    tog(emo(**{n: "shock" for n in RUN}), say("france", "A MOUNTAIN?!", "shock", "norway", delivery="shout", cam="cu"), {"hop": "france", "dur": 0.5, "h": 0.5}),
    say("norway", "My boat leaves in ten minutes.", "serious", "uk", cam="two"),
    tog(hud(0, 600, 1.0), say("norway", "Six tickets are hidden on this island.", "serious", "uk", cam="cu")),
    tog(cam(**C([0.0, 9.0, 9.0], [0.0, 0.3, -0.6], [0.0, 7.0, 6.0], fov=46)),
        say("brazil", "Six tickets? But we are twelve!", "worried", "norway", cam="keep")),
    say("norway", "Find a ticket, get a seat. Go!", "angry", "brazil", delivery="shout", cam="low"),
    say("uk", "Every country for himself, then.", "smug", "germany", cam="cu"),
    say("canada", "Sorry... can we maybe share?", "worried", "uk", cam="cu"),
    tog(say("usa", "No time! The first ticket is MINE!", "angry", "canada", delivery="shout", cam="cu"), {"hop": "usa", "dur": 0.4, "h": 0.3}),
    {"prop": {"id": "gad1", "kind": "gadget", "on": "japan", "off": [0.85, 0.35], "size": 0.62, "text": "TSUNAMI|  500 MPH|JET PLANE|  500 MPH"}, "dur": 4.6},
    say("japan", "In deep water, a tsunami moves like a jet!", "serious", "mexico", cam="cu"),
    tog(say("mexico", "Like a JET?! Vámonos!", "shock", "japan", delivery="shout", cam="cu"), {"hop": "mexico", "dur": 0.4, "h": 0.4}),
    # everybody runs off into the island (fast tracking)
    tog({"music": "tension", "vol": 0.9}, cam(**C([-6, 1.2, 4.5], [-2, 0.5, -1], [4, 1.0, 4.5], [5, 0.5, -1], fov=44, hold=2.4)),
        run_all(RUN, 9.0, -0.4, 2.4)),
    tog(cam(**C([14, 9, 10], [-10, 1, -25], [10, 7, 4], [-12, 1, -26], fov=48, hold=3.0)), {"sfx": "rumble", "vol": 0.5}, wait(3.0)),
]
s += aerial(0.15, 0.1)
# ============ S2 BEACH: ticket 1 (Brazil)
P = {"usa": [-1.6, 0.2], "canada": [-3.0, 0.6], "mexico": [-4.2, 0.4], "brazil": [1.2, 0.3], "india": [0.0, -1.0], "australia": [2.6, -0.6],
     "france": [3.8, 0.2], "uk": [-3.6, -1.4], "germany": [4.6, -1.5], "italy": [-0.6, -2.2], "japan": [1.8, -2.0], "spain": [3.2, -2.4]}
s += [
    {"scene": "island", "opts": {"spot": "beach", "wave": 0.15, "storm": 0.1}, "place": P,
     "cam": C([6, 2.5, 7], [-1, 0.4, -1], [3, 1.4, 5.0], [-1, 0.4, -1], fov=44, hold=2.0)},
    {"amb": "island_day"}, hud(0, 540, 1.0),
    tog({"music": "quirk", "vol": 0.8}, *[{"move_by": n, "dx": (1.2 if i % 2 else -1.2), "dz": (0.5 if i % 3 else -0.4), "style": "hop", "dur": 1.4, "block": False} for i, n in enumerate(RUN)],
        {"sfx": "dig", "vol": 0.5, "at": 0.4}, cam(**C([0, 5.5, 8], [0, 0.3, -1], [0, 4.0, 6.5], fov=46, hold=2.4)), wait(2.4)),
    tog(*[{"move_by": n, "dx": (-1.2 if i % 2 else 1.2), "dz": (-0.5 if i % 3 else 0.4), "style": "hop", "dur": 1.2, "block": False} for i, n in enumerate(RUN)], wait(1.3)),
    tog(look(RUN, "india"), say("india", "Look! Something shiny in the sand!", "surprised", "usa", cam="cu")),
    tog({"music": "comedy", "vol": 0.9}, mv("usa", [-0.4, -0.6], "run", 0.5, True)),
    say("usa", "Out of my way! Digging champion!", "happy", "india", cam="cu"),
    tog({"scene_opt": {"digAt": 0.0}}, {"sfx": "dig", "vol": 0.8}, {"grow": "usa", "to": 1.0, "dur": 0.1},
        {"lift": "usa", "h": -0.75, "dur": 2.4}, cam(**C([-0.4, 0.9, 3.2], [-0.4, 0.2, -0.6], [-0.4, 0.75, 2.6], fov=42, hold=2.6)), wait(2.6)),
    emo(usa="worried"), say("usa", "...Little help?", "worried", "australia", delivery="whisper", cam="cu"),
    say("australia", "Mate, you dug yourself into a hole.", "smug", "usa", cam="two"),
    tog(mv("brazil", [0.6, -0.9], "hop", 0.6, True), {"music": "joy", "vol": 0.9}),
    tog(say("brazil", "Dance and dig! Dance and dig!", "happy", "india", cam="cu"),
        {"spin": "brazil", "turns": 2, "dur": 1.6}, {"sfx": "dig", "vol": 0.6}),
    tog({"scene_opt": {"ticketUp": 0.0}}, ticket("brazil", 1, 470)),
    say("brazil", "TICKET! Ha-ha! Number one!", "happy", "usa", delivery="shout", cam="cu"),
    tog(say("usa", "That was MY sand!", "angry", "brazil", delivery="shout", cam="cu"), {"lift": "usa", "h": 0.0, "dur": 0.6}),
    tog({"prop": {"id": "coupon", "kind": "note", "on": "uk", "off": [0.8, 0.3], "size": 0.5, "text": "FREE|ICE CREAM"}, "dur": 6.0}, {"hop": "uk", "dur": 0.4, "h": 0.4},
        say("uk", "I found one! A ticket!", "happy", "germany", delivery="shout", cam="cu")),
    say("germany", "That's a coupon. \"Free ice cream.\"", "smug", "uk", cam="two"),
    say("uk", "...Still useful.", "smug", "germany", cam="cu"),
    # everyone sprints off; Canada trips
    tog(run_all([n for n in RUN if n not in ("canada", "mexico")], 8.0, -0.5, 1.6)),
    tog({"faint": "canada", "dur": 0.35}, {"sfx": "hit", "vol": 0.5}, cam(**C([-2.6, 0.6, 2.6], [-3.0, 0.3, 0.5], fov=40))),
    say("canada", "Ow! Sorry, sorry, I tripped.", "sad", "mexico", cam="keep"),
    tog(mv("mexico", [-3.9, 0.7], "run", 0.35, True)),
    tog(say("mexico", "Need a hand, Canada? Up you go!", "happy", "canada", cam="two"), {"unfaint": "canada", "dur": 0.5, "at": 0.8}),
    tog({"music": "heart", "vol": 0.8}, say("canada", "Thank you, amigo!", "happy", "mexico", cam="cu")),
    tog(run_all(["canada", "mexico"], 8.0, -0.4, 1.4)),
]
s += aerial(0.3, 0.2)
# ============ S3 COCONUT TREE: ticket 2 (Germany)
P = {**lineup(-3.2, 2.2, 0.6, -0.6)}
s += [
    {"scene": "island", "opts": {"spot": "palm", "wave": 0.3, "storm": 0.2}, "place": P,
     "cam": C([0.6, 0.4, 2.4], [0.9, 4.2, -1.4], [0.6, 0.9, 4.2], [0.9, 3.6, -1.4], fov=50, hold=2.6)},
    {"amb": "island_day"}, {"music": "wonder", "vol": 0.7}, hud(1, 430, 1.0), wait(1.6),
    tog(look(RUN, "spain"), {"lookup": "spain"}, say("spain", "Up there! A ticket on the coconut!", "surprised", "italy", cam="cu")),
    tog(*[{"lookup": n} for n in RUN if n != "spain"]),
    say("italy", "Too high! Nobody can reach that.", "worried", "spain", cam="cu"),
    tog(*[{"lookup": n, "off": True} for n in RUN]),
    say("germany", "Not a problem. I have a plan.", "smug", "italy", cam="cu"),
    say("germany", "Three balls high. Very simple math.", "determined", "france", cam="two"),
    # the tower: France bottom, USA middle, Germany top (under the tree at x 0.9)
    tog({"music": "quirk", "vol": 0.9}, mv("france", [0.9, -1.0], "hop", 0.6), mv("usa", [0.9, -1.0], "hop", 0.6),
        mv("germany", [0.9, -1.0], "hop", 0.6), wait(0.3)),
    tog({"stack": ["france", "usa", "germany"]}, {"sfx": "boing", "vol": 0.6},
        cam(**C([2.6, 1.2, 3.2], [0.9, 1.6, -1.0], [2.4, 1.6, 2.8], [0.9, 2.2, -1.0], fov=46, hold=3.0)), wait(2.4)),
    say("france", "Why am I at the bottom?!", "angry", "germany", delivery="shout", cam="keep"),
    say("germany", "Because you complain the most.", "smug", "france", cam="keep"),
    tog({"scene_opt": {"coconutAt": 0.0}}, {"sfx": "hit", "vol": 0.7, "at": 0.55}, {"shake": 0.05, "dur": 0.3}, emo(usa="shock"), wait(0.8)),
    say("usa", "OW! Why is it always me?!", "angry", "germany", delivery="shout", cam="keep"),
    tog({"scene_opt": {"ticketUp": 0.0}}, ticket("germany", 2, 380)),
    say("germany", "Ticket secured. Very efficient.", "smug", "uk", cam="cu"),
    tog({"unstack": ["france", "usa", "germany"]}, {"sfx": "boing", "vol": 0.5}, wait(0.6)),
    # FACT DEMO: the coconut rolls into the sea and floats away
    tog({"scene_opt": {"floatAt": 0.0}}, {"sfx": "splash", "vol": 0.6, "at": 1.2}, {"music": "wonder", "vol": 0.8},
        cam(**C([3.5, 1.0, 1.5], [6, 0.0, -9], [4.5, 1.6, 0.5], [8, 0.0, -14], fov=44, hold=3.2)), wait(1.0)),
    say("japan", "Fun fact: coconuts can float across oceans.", "happy", "australia", cam="keep"),
    say("australia", "Lucky coconut. It can swim home.", "smug", "japan", cam="cu"),
    tog({"music": "tension", "vol": 0.8}, run_all(RUN, -8.0, -0.4, 1.6)),
]
s += aerial(0.45, 0.3)
# ============ S4 JUNGLE: the monkey, ticket 3 (Italy)
P = {**lineup(-3.0, 2.4, 0.7, -0.5), "monkey": [1.0, -2.2]}
s += [
    {"scene": "island", "opts": {"spot": "jungle", "wave": 0.45, "storm": 0.3}, "place": P,
     "cam": C([-6, 3.5, 6], [0, 0.6, -1], [-3, 1.6, 4.6], [0.5, 0.6, -1], fov=44, hold=2.4)},
    {"amb": "jungle"}, hud(2, 360, 1.0), wait(1.0),
    {"prop": {"id": "tk_monkey", "kind": "ticket", "on": "monkey", "off": [0.7, 0.2], "size": 0.32}, "dur": 22.0},
    tog(look(RUN, "monkey"), {"hop": "monkey", "dur": 0.35, "h": 0.3}, {"sfx": "monkey", "vol": 0.7},
        say("india", "That monkey has a ticket!", "surprised", "usa", cam="cu")),
    tog(mv("usa", [0.0, -1.6], "run", 0.6, True)),
    say("usa", "Give it! I'm the USA!", "angry", "monkey", delivery="shout", cam="cu"),
    # the monkey jumps over USA's head, USA crashes into a bush
    tog({"hop": "monkey", "dur": 0.8, "h": 1.2}, mv("monkey", [-1.4, -2.4], "slide", 0.8), {"sfx": "monkey", "vol": 0.8},
        mv("usa", [1.6, -2.6], "run", 0.5), {"sfx": "hit", "vol": 0.6, "at": 0.55}, {"shake": 0.04, "dur": 0.3},
        cam(**C([0.2, 1.0, 2.2], [0.3, 0.6, -2.2], fov=46, hold=1.6)), wait(1.4)),
    tog({"music": "comedy", "vol": 0.9}, cam(**C([0, 5.0, 6.5], [0, 0.3, -1.6], fov=48, hold=3.6)),
        mv("monkey", [2.6, -0.6], "run", 0.9), mv("brazil", [1.4, -1.2], "run", 0.9), mv("mexico", [0.8, -0.2], "run", 0.9), {"sfx": "monkey", "vol": 0.7}, wait(0.9)),
    tog(mv("monkey", [-2.6, -0.4], "run", 1.1), mv("brazil", [-1.2, -0.6], "run", 1.1), mv("mexico", [-1.6, 0.4], "run", 1.1), mv("spain", [-0.4, -0.2], "run", 1.1),
        {"sfx": "monkey", "vol": 0.6, "at": 0.5}, wait(1.1)),
    tog(mv("monkey", [-1.0, -2.4], "run", 0.8), {"hop": "monkey", "dur": 0.6, "h": 0.8}, {"faint": "brazil", "dur": 0.3, "at": 0.3}, {"sfx": "hit", "vol": 0.5, "at": 0.35}, wait(0.9)),
    tog({"unfaint": "brazil", "dur": 0.4}),
    emo(usa="sad"), say("usa", "...I hate this island.", "sad", "italy", delivery="whisper", cam="cu"),
    tog(mv("italy", [-0.4, -1.6], "walk", 0.8, True)),
    tog({"prop": {"id": "pz", "kind": "pizza", "on": "italy", "off": [0.8, 0.25], "size": 0.42}, "dur": 6.5},
        say("italy", "Signore monkey. You like pizza?", "smug", "monkey", cam="two")),
    tog({"hop": "monkey", "dur": 0.4, "h": 0.25}, {"sfx": "monkey", "vol": 0.6}, emo(monkey="happy")),
    say("italy", "One pizza, one ticket. Fair deal.", "happy", "monkey", cam="cu"),
    # the trade
    tog({"prop_off": "tk_monkey"}, {"prop_off": "pz"},
        {"prop": {"id": "pz2", "kind": "pizza", "on": "monkey", "off": [0.7, 0.2], "size": 0.36}, "dur": 9.0},
        ticket("italy", 3, 300), {"sfx": "chomp", "vol": 0.6, "at": 0.6}),
    say("spain", "You carry pizza... everywhere?", "surprised", "italy", cam="cu"),
    say("italy", "Always. Emergencies happen.", "smug", "spain", cam="cu"),
    {"prop": {"id": "gad2", "kind": "gadget", "on": "japan", "off": [0.85, 0.35], "size": 0.62, "text": "BALI MONKEYS|TRADE STOLEN|THINGS|FOR FOOD"}, "dur": 4.8},
    say("japan", "Real monkeys in Bali trade stolen things for food!", "happy", "spain", cam="cu"),
    # the wave is closer: insert
    tog({"music": "dread", "vol": 1.0}, {"sfx": "rumble", "vol": 0.8}, {"shake": 0.03, "dur": 1.5},
        cam(**C([0.0, 11.0, 5.0], [0.0, 6.0, -70], [0.0, 12.0, 3.0], [0.0, 7.0, -70], fov=40, to_fov=24, hold=2.4)), wait(1.2),
        emo(**{n: "scared" for n in RUN})),
    say("uk", "The wave! I can see it!", "scared", "germany", delivery="shout", cam="cu"),
    run_all(RUN, 8.0, -0.4, 1.4),
]
s += aerial(0.55, 0.4)
# ============ S5 CAVE: ticket 4 (Japan)
P = {**lineup(-3.0, 2.0, 0.6, -0.6)}
s += [
    {"scene": "island", "opts": {"spot": "cave", "wave": 0.55, "storm": 0.4}, "place": P,
     "cam": C([0, 1.4, 6.5], [0, 1.4, -6], [0, 1.0, 4.2], [0, 0.9, -4], fov=46, hold=2.4)},
    {"amb": "cave"}, {"music": "tension", "vol": 0.7}, hud(3, 280, 1.0), wait(1.0),
    say("mexico", "The next ticket is in that cave.", "worried", "canada", cam="cu"),
    say("canada", "Sorry, it's very dark in there.", "scared", "mexico", cam="cu"),
    tog({"scene_opt": {"darkAt": 0.0}}, {"music": "dread", "vol": 0.7}, cam(**C([0, 0.7, 2.2], [0, 0.6, -2], [0, 0.6, 0.6], [0, 0.6, -3], fov=50, hold=3.2)),
        run_all(RUN, 0.0, -2.2, 3.0, "shuffle")),
    tog({"scene_opt": {"beamAt": 0.0}}, {"sfx": "holo", "vol": 0.6},
        say("japan", "No problem. Flashlight mode!", "happy", "france", cam="cu")),
    tog({"scene_opt": {"batsAt": 0.0}}, {"sfx": "flutter", "vol": 0.9}, {"music": "comedy", "vol": 0.8},
        cam(**C([0, 0.8, 1.6], [0, 1.8, -5], [0, 1.2, 2.6], [0, 1.4, -5], fov=50, hold=3.0)), wait(2.4)),
    tog(say("france", "BATS! I am too beautiful for bats!", "shock", "japan", delivery="shout", cam="cu"), {"hop": "france", "dur": 0.5, "h": 0.5}),
    tog(mv("japan", [0.4, -3.4], "walk", 1.0, True)),
    tog({"scene_opt": {"ticketUp": 0.0}}, ticket("japan", 4, 230)),
    say("japan", "Found it. Ticket number four.", "happy", "germany", cam="cu"),
    # USA last, in the dark, bonk
    tog({"enter": "usa", "from": [-5.5, 0.6], "at": [-3.0, -2.8], "style": "run", "dur": 1.0, "block": False}, wait(0.2)),
    say("usa", "Wait for me! I'm coming!", "worried", "japan", delivery="shout", cam="keep"),
    tog({"sfx": "hit", "vol": 0.8}, {"shake": 0.06, "dur": 0.35}, emo(usa="shock"), {"faint": "usa", "dur": 0.3}, wait(0.6)),
    say("usa", "Who put a wall there?!", "angry", "japan", cam="cu"),
    tog({"unfaint": "usa", "dur": 0.4}, run_all(RUN, 7.5, 1.0, 1.4)),
]
s += aerial(0.6, 0.45)
# ============ S5b ROPE BRIDGE: the scary try (no ticket)
BR = ["germany", "usa", "italy", "uk", "india", "australia", "spain", "brazil", "japan", "france", "canada", "mexico"]
P = {n: [-6.4 + (i % 4) * 0.0 - (i // 4) * 0.0, 0.0] for n in []}
P = {"germany": [-5.6, -0.2], "usa": [-6.4, 0.6], "italy": [-6.6, -0.9], "uk": [-7.4, 0.2], "india": [-7.6, -1.0], "australia": [-8.2, 0.5],
     "spain": [-8.6, -0.6], "brazil": [-9.2, 0.4], "japan": [-9.4, -0.8], "france": [-10.0, 0.2], "canada": [-10.4, -0.9], "mexico": [-11.0, 0.3]}
s += [
    {"scene": "island", "opts": {"spot": "bridge", "wave": 0.6, "storm": 0.45}, "place": P,
     "cam": C([0.0, -3.5, 7.0], [0.0, 1.0, -0.6], [0.0, -1.2, 6.0], [-3.0, 0.4, -0.6], fov=50, hold=3.0)},
    {"amb": "island_day"}, {"music": "dread", "vol": 0.8}, hud(4, 255, 1.0), wait(1.6),
    cam(**C([-3.6, 1.2, 3.2], [-6.5, 0.5, -0.2], fov=42)),
    say("germany", "A rope bridge. One at a time, please.", "determined", "usa", cam="cu"),
    tog(say("usa", "One at a time? Nobody has time!", "angry", "germany", delivery="shout", cam="cu"), {"hop": "usa", "dur": 0.4, "h": 0.3}),
    # everybody runs onto the bridge at once; it swings
    tog({"music": "tension", "vol": 1.0}, {"scene_opt": {"swingAt": 0.0}}, {"sfx": "crack", "vol": 0.5, "at": 1.0},
        *[{"move": n, "to": [-3.2 + i * 0.62, -0.6 + (0.35 if i % 2 else -0.35)], "style": "run", "dur": 1.6, "block": False} for i, n in enumerate(BR)],
        cam(**C([-7.5, 0.9, 2.8], [-2.0, 0.4, -0.6], [-4.5, 1.1, 3.2], [1.5, 0.4, -0.6], fov=46, hold=2.0)), wait(2.0)),
    tog(emo(**{n: "scared" for n in BR}), say("italy", "Mamma mia... it's moving!", "scared", "uk", cam="cu")),
    say("uk", "Nobody look down.", "scared", "italy", delivery="whisper", cam="cu"),
    # India looks down: the deep canyon (vertigo shot)
    tog({"lookup": "india", "off": True}, cam(**C([0.2, 1.4, -0.3], [0.2, -18.0, -1.6], [0.2, 1.0, -0.4], [0.2, -18.0, -1.8], fov=56, hold=2.0)), wait(1.6)),
    say("india", "I looked down. Very bad idea.", "scared", "uk", cam="cu"),
    # CRACK: the middle planks break, Australia drops and hangs on
    tog({"scene_opt": {"breakAt": 0.0}}, {"sfx": "crack", "vol": 1.0}, {"shake": 0.08, "dur": 0.6}, {"music": "dread", "vol": 1.1},
        {"lift": "australia", "h": -1.05, "dur": 0.35}, emo(**{n: "shock" for n in BR}),
        cam(**C([0.4, 0.2, 2.6], [0.4, -0.5, -0.6], fov=46, hold=1.6)), wait(1.2)),
    say("australia", "Uh... mates? Little problem here!", "scared", "spain", cam="keep"),
    say("spain", "Hold on! Everybody, make a chain!", "determined", "brazil", delivery="shout", cam="cu"),
    tog(*[{"move": n, "to": [-0.9 - i * 0.7, -0.6], "style": "hop", "dur": 0.8, "block": False} for i, n in enumerate(["spain", "brazil", "germany", "usa"])],
        *[{"move": n, "to": [1.7 + i * 0.7, -0.6], "style": "hop", "dur": 0.8, "block": False} for i, n in enumerate(["japan", "canada", "mexico"])], wait(0.9)),
    tog({"music": "joy", "vol": 1.0}, say("brazil", "Pull! One, two, three!", "determined", "spain", delivery="shout", cam="two")),
    tog({"lift": "australia", "h": -0.6, "dur": 0.5}, {"shake": 0.03, "dur": 0.5}, wait(0.8)),
    tog({"lift": "australia", "h": -0.85, "dur": 0.4}, wait(0.6)),
    tog({"lift": "australia", "h": 0.0, "dur": 0.6}, {"hop": "australia", "dur": 0.6, "h": 0.5, "at": 0.5}, {"move": "australia", "to": [-0.3, -0.6], "style": "slide", "dur": 0.6, "block": False},
        {"sfx": "boing", "vol": 0.6, "at": 0.5}, emo(**{n: "happy" for n in BR}), wait(1.6)),
    say("australia", "Thanks. That was almost a long swim.", "happy", "spain", cam="cu"),
    say("japan", "Teamwork makes bridges stronger.", "happy", "australia", cam="cu"),
    tog({"music": "tension", "vol": 0.8}, run_all(BR, 9.0, 0.0, 1.8)),
]
s += aerial(0.65, 0.5)
# ============ S6 WATERFALL: ticket 5 (Canada -> Mexico)
P = {**lineup(-3.2, 2.0, 0.7, -0.4)}
s += [
    {"scene": "island", "opts": {"spot": "falls", "wave": 0.65, "storm": 0.5}, "place": P,
     "cam": C([-3, 4.5, 8], [1.0, 1.5, -6], [-1, 2.0, 5.5], [1.5, 1.0, -4], fov=44, hold=2.4)},
    {"amb": "waterfall"}, {"music": "wonder", "vol": 0.9}, hud(4, 220, 1.0), wait(1.2),
    cam(**C([5.5, -3.0, 3.0], [3.4, 0.5, -2.1], [6.5, -1.0, 4.5], [3.4, 0.0, -2.1], fov=50, hold=2.6)), wait(2.6),
    tog({"scene_opt": {"floatTicketAt": 0.0}}, look(RUN, "australia"),
        say("australia", "There! A ticket in the river!", "surprised", "india", cam="cu")),
    tog({"music": "tension", "vol": 1.0}, say("india", "It's going to the waterfall!", "shock", "australia", delivery="shout", cam="cu")),
    # Canada dives, catches it at the edge
    tog(mv("canada", [2.4, -1.6], "run", 0.8), {"hop": "canada", "dur": 0.8, "h": 0.7, "at": 0.2},
        cam(**C([4.6, 0.8, 1.6], [2.4, 0.4, -1.6], [4.0, 0.9, 1.2], fov=44, hold=1.6)), {"sfx": "splash", "vol": 0.7, "at": 0.8}, wait(1.0)),
    tog({"scene_opt": {"caughtAt": 0.0}}, {"prop": {"id": "tk_canada", "kind": "ticket", "on": "canada", "off": [0.0, 0.55], "size": 0.42}, "dur": 7.6},
        {"sfx": "sparkle", "vol": 0.6}, say("canada", "Got it! Sorry, excuse me, got it!", "happy", "mexico", cam="keep")),
    tog(mv("canada", [1.2, -0.4], "walk", 0.8, True)),
    tog({"music": "heart", "vol": 0.9}, emo(mexico="sad"), say("mexico", "I'm too slow... no ticket for me.", "sad", "canada", cam="cu")),
    say("canada", "Here, amigo. You take it.", "happy", "mexico", cam="two"),
    tog({"prop_off": "tk_canada"}, ticket("mexico", 5, 170)),
    say("mexico", "You're giving me your ticket?", "surprised", "canada", cam="cu"),
    say("canada", "You helped me up. Remember?", "happy", "mexico", cam="cu"),
    say("mexico", "Gracias, my friend!", "happy", "canada", cam="cu"),
    say("usa", "You HAD a ticket! Why?!", "shock", "canada", delivery="shout", cam="cu"),
    say("canada", "Friends first, eh.", "happy", "usa", cam="cu"),
    wait(0.6),
    tog({"music": "tension", "vol": 0.9}, run_all(RUN, 8.0, -0.4, 1.4)),
]
s += aerial(0.8, 0.65)
# ============ S7 OLD TOWER: the last ticket gets torn in half
P = {**lineup(-3.4, 1.8, 0.8, -0.4)}
s += [
    {"scene": "island", "opts": {"spot": "tower", "wave": 0.8, "storm": 0.65}, "place": P,
     "cam": C([2, 0.3, 4], [0.5, 4.0, -4], [2.5, 1.2, 6.5], [0.5, 2.5, -4], fov=50, hold=2.4)},
    {"amb": "island_day", "vol": 1.2}, hud(5, 140, 1.0), wait(1.0),
    tog(look(RUN, "spain"), say("spain", "The last ticket! On the old tower!", "surprised", "usa", cam="cu")),
    tog(mv("usa", [0.0, -2.0], "run", 0.6), mv("france", [1.0, -2.0], "run", 0.6), wait(0.7)),
    tog({"scene_opt": {"ticketUp": 0.0}}, {"prop": {"id": "tk_last", "kind": "ticket", "at": [0.5, 0.95, -1.9], "size": 0.5}, "dur": 6.6},
        look(["usa"], "france"), look(["france"], "usa"), cam(**C([0.5, 0.9, 1.4], [0.5, 0.7, -2.0], fov=46, hold=1.0))),
    tog(say("usa", "Let go! It's mine!", "angry", "france", delivery="shout", cam="keep"), {"music": "comedy", "vol": 0.9}),
    say("france", "Non! It is MINE!", "angry", "usa", delivery="shout", cam="keep"),
    tog(mv("usa", [-0.2, -2.0], "slide", 0.4), mv("france", [0.8, -2.0], "slide", 0.4), wait(0.45)),
    tog(mv("usa", [0.2, -2.0], "slide", 0.4), mv("france", [1.2, -2.0], "slide", 0.4), wait(0.45)),
    tog(mv("usa", [-0.3, -2.0], "slide", 0.35), mv("france", [0.7, -2.0], "slide", 0.35), {"shake": 0.03, "dur": 0.4}, wait(0.4)),
    tog({"prop_off": "tk_last"}, {"sfx": "rip", "vol": 0.9},
        {"prop": {"id": "half_u", "kind": "half", "on": "usa", "off": [0.6, 0.5], "size": 0.36}, "dur": 60.0},
        {"prop": {"id": "half_f", "kind": "half", "on": "france", "off": [-0.6, 0.5], "size": 0.36}, "dur": 60.0},
        mv("usa", [-0.6, -1.6], "slide", 0.4), mv("france", [1.6, -1.6], "slide", 0.4), emo(usa="shock", france="shock"),
        {"music": "off"}, wait(1.0)),
    say("usa", "...Oops.", "worried", "france", delivery="whisper", cam="cu"),
    say("uk", "Brilliant. Now nobody has it.", "smug", "usa", cam="cu"),
    tog({"music": "dread", "vol": 1.0}, {"sfx": "rumble", "vol": 0.9}, {"shake": 0.05, "dur": 2.0},
        cam(**C([-2.0, 8.5, 7.0], [2.0, 6.0, -60], [-1.0, 9.5, 5.0], [2.0, 8.0, -60], fov=46, to_fov=30, hold=2.2)), wait(2.2)),
    tog(hud(5, 60, 1.0), say("germany", "One minute left! Run to the boat!", "scared", "uk", delivery="shout", cam="cu")),
    run_all(RUN, 8.0, 0.0, 1.4),
]
# ============ S7b RUN TO THE BOAT: the wave is huge now (vast shots, fast tracking)
P = {n: [-9.0 + (i % 6) * 0.9, 0.4 - (i // 6) * 1.2] for i, n in enumerate(RUN)}
s += [
    {"scene": "island", "opts": {"spot": "beach", "wave": 0.95, "storm": 0.9, "waveAt": 0.0}, "place": P,
     "cam": C([0, 9, 12], [0, 3, -60], [0, 3.5, 6], [0, 6, -60], fov=50, hold=2.6)},
    {"amb": "island_day", "vol": 1.4}, {"music": "tension", "vol": 1.1}, {"sfx": "rumble", "vol": 1.0}, {"shake": 0.04, "dur": 2.5}, wait(2.6),
    tog(cam(**C([-7.0, 0.8, 4.0], [-5.0, 0.5, 0.0], [5.0, 0.9, 4.0], [7.0, 0.5, 0.0], fov=46, hold=4.0)),
        *[{"move": n, "to": [P[n][0] + 15.0, P[n][1]], "style": "run", "dur": 4.6 + (0.5 if n == "usa" else 0.0), "block": False} for n in RUN], wait(1.2)),
    say("france", "Faster! My beautiful face cannot get wet!", "scared", "usa", delivery="shout", cam="keep"),
    say("mexico", "There's the boat! I can see it!", "happy", "canada", delivery="shout", cam="keep"),
    wait(0.4),
    tog(cam(**C([4.0, 0.7, 3.0], [8.0, 0.4, 0.0], fov=44)), say("usa", "Last one there is a... wet sandwich!", "happy", "france", delivery="shout", cam="keep")),
    tog({"faint": "usa", "dur": 0.3}, {"sfx": "hit", "vol": 0.6}, {"move": "canada", "to": [9.2, 0.0], "style": "run", "dur": 0.7, "block": False}, wait(0.4)),
    say("canada", "Sorry! Coming through! Sorry!", "happy", "usa", cam="keep"),
    tog({"unfaint": "usa", "dur": 0.3}, {"move": "usa", "to": [14.0, 0.4], "style": "run", "dur": 1.2, "block": False}, wait(1.0)),
]
s += aerial(0.97, 0.9)
# ============ S8 THE BOAT
P = {**row(["brazil", "germany", "italy", "japan", "mexico"], -4.2, -1.0, 0.7), **row(["usa", "france", "canada", "uk", "india", "australia", "spain"], -4.6, 0.2, -0.9),
     "norway": [2.6, 0.1]}
s += [
    {"scene": "island", "opts": {"spot": "port", "wave": 0.95, "storm": 0.85, "waveAt": 0.0}, "place": P,
     "cam": C([-10, 1.2, 8], [0, 0.8, -1], [-6, 1.0, 5.5], [0, 0.6, -1], fov=44, hold=2.2)},
    {"amb": "island_day", "vol": 1.4}, {"music": "tension", "vol": 0.9}, hud(5, 45, 1.0), wait(1.0),
    tog(look(RUN, "norway"), say("norway", "Tickets, please.", "serious", "brazil", cam="cu")),
    say("norway", "Brazil, Germany, Italy, Japan, Mexico. Five.", "serious", "brazil", cam="two"),
    tog(mv("usa", [0.6, 0.2], "run", 0.5), mv("france", [1.0, -0.8], "run", 0.5), wait(0.5)),
    say("usa", "We have two halves! That's one ticket!", "happy", "norway", cam="cu"),
    say("norway", "Half a ticket is not a ticket.", "serious", "usa", cam="cu"),
    tog({"prop": {"id": "coupon2", "kind": "note", "on": "uk", "off": [0.8, 0.3], "size": 0.5, "text": "FREE|ICE CREAM"}, "dur": 4.0},
        say("uk", "Does a free ice cream coupon count?", "happy", "norway", cam="cu")),
    say("norway", "No.", "serious", "uk", cam="cu"),
    tog(emo(**{n: "sad" for n in ["usa", "france", "canada", "uk", "india", "australia", "spain"]}),
        say("india", "And the rest of us? We have nothing!", "sad", "norway", cam="cu")),
    tog({"sfx": "rumble", "vol": 1.0}, {"shake": 0.06, "dur": 2.5},
        cam(**C([0.0, 1.0, 5.0], [0.0, 4.0, -60], [0.0, 1.0, 3.0], [0.0, 6.0, -60], fov=46, hold=2.0)), wait(1.0)),
    say("australia", "Mate... the wave is right there.", "scared", "norway", delivery="whisper", cam="cu"),
    tog({"music": "off"}, say("canada", "Sorry, captain... how many seats are on your boat?", "worried", "norway", cam="cu")),
    wait(0.5),
    tog({"music": "quirk", "vol": 0.9}, say("norway", "...Twelve. Plus me.", "smug", "canada", cam="cu")),
    tog(emo(**{n: "shock" for n in RUN}), say("france", "TWELVE?!", "shock", "norway", delivery="shout", cam="cu"), {"hop": "france", "dur": 0.5, "h": 0.5}),
    say("norway", "I said six tickets. I never said six seats.", "smug", "france", cam="two"),
    say("germany", "This is... very confusing.", "worried", "norway", cam="cu"),
    tog({"music": "heart", "vol": 0.9}, say("norway", "I wanted to see who shares. Canada did.", "happy", "canada", cam="cu")),
    tog(say("norway", "Everybody in! NOW!", "angry", "usa", delivery="shout", cam="low"), {"music": "tension", "vol": 1.0}),
    tog(*[mv(n, [3.6 + (i % 4) * 0.9, -2.6 - (i // 4) * 0.9], "run", 1.2) for i, n in enumerate(RUN)], {"sfx": "horn", "vol": 0.8}, wait(0.4)),
    say("brazil", "Go, go, GO!", "happy", "usa", delivery="shout", cam="keep"),
    tog(cam(**C([-8, 12, 16], [3, 0, -6], [-4, 16, 22], [3, 0, -12], fov=50, hold=3.0)), {"sfx": "horn", "vol": 0.6}, wait(3.0)),
]
# ---- at sea: the deck; the wave passes under the boat as a small bump, then hits the empty island
DECK = lineup(-3.6, 3.2, 0.6, -0.95, ["usa", "canada", "mexico", "italy", "france", "japan"], ["uk", "germany", "brazil", "india", "australia", "spain"])
DECK["norway"] = [3.6, -0.6]
s += [
    {"scene": "island", "opts": {"spot": "deck", "wave": 1.0, "storm": 0.8}, "place": DECK,
     "cam": C([-3, 9, 16], [0, 0, -2], [-2, 5, 10], [0, 0.3, -2], fov=46, hold=2.4)},
    {"amb": "sea"}, hud(-1, 0, 0), wait(1.6),
    tog(cam(**C([-14, 2.0, 2.0], [-40, 3.0, -70], [-12, 2.4, 1.0], [-40, 5.0, -70], fov=42, to_fov=26, hold=3.4)), {"sfx": "rumble", "vol": 0.9}, {"music": "dread", "vol": 0.9}, wait(3.4)),
    tog(emo(**{n: "scared" for n in RUN}), say("usa", "I'm too young to be a fish!", "scared", "japan", delivery="shout", cam="cu")),
    tog({"scene_opt": {"bumpAt": 1.2}}, {"music": "wonder", "vol": 1.0},
        cam(**C([6, 1.2, 5], [0, 0.5, -1], [5, 1.6, 4], [0, 0.5, -1], fov=46, hold=3.6)), {"sfx": "splash", "vol": 0.5, "at": 1.6}, wait(1.2)),
    tog({"prop": {"id": "gad3", "kind": "gadget", "on": "japan", "off": [0.85, 0.35], "size": 0.62, "text": "DEEP SEA:|LOW + FAST|NEAR LAND:|TALL WAVE"}, "dur": 5.0},
        say("japan", "Far from shore, the big wave gets small!", "happy", "italy", cam="cu")),
    tog(emo(**{n: "surprised" for n in RUN}), say("italy", "It's... just a little bump?", "surprised", "japan", cam="cu")),
    say("japan", "Deep water makes it gentle. True fact.", "happy", "italy", cam="cu"),
    # the empty island behind them: the wave rises near the shore and covers it (nobody is there)
    tog({"scene_opt": {"hitAt": 0.4}}, {"sfx": "wave", "vol": 1.0, "at": 0.4}, {"music": "dread", "vol": 0.9},
        cam(**C([1, 1.6, -3], [0, 3, -60], [1, 2.4, -5], [0, 4, -60], fov=44, hold=5.6)), wait(5.6)),
    tog(emo(**{n: "sad" for n in RUN}), look(RUN, "norway"), say("france", "Our island... it's all wet.", "sad", "uk", cam="cu")),
    say("uk", "Better the island than us.", "happy", "france", cam="cu"),
]
# ============ S9 ENDING: sunset at sea
s += [
    {"scene_opt": {"sunsetAt": 0.0}}, {"music": "heart", "vol": 1.0},
    say("usa", "Canada... you gave away your ticket.", "sad", "canada", cam="cu"),
    say("usa", "And you saved all of us.", "happy", "canada", cam="cu"),
    say("canada", "Sorry... is that okay?", "worried", "usa", cam="cu"),
    say("usa", "It's more than okay, buddy.", "happy", "canada", cam="two"),
    tog(say("mexico", "Group hug!", "happy", "usa", delivery="shout", cam="cu"), {"music": "joy", "vol": 1.0}),
    tog(*[mv(n, [0.0 + 0.9 * math.cos(i / 12 * 6.283), -0.4 + 0.7 * math.sin(i / 12 * 6.283)], "hop", 0.7) for i, n in enumerate(RUN)], {"sfx": "boing", "vol": 0.4, "at": 0.6}, wait(2.2)),
    say("norway", "No hugging on my boat.", "angry", "usa", cam="cu"),
    wait(0.6),
    # cliffhanger
    tog({"music": "dread", "vol": 0.7}, {"prop": {"id": "bottle", "kind": "bottle", "at": [1.8, 0.05, 1.8], "to": [0.9, 0.05, 0.6], "move_dur": 3.0, "size": 0.5}, "dur": 14.0},
        cam(**C([2.4, 0.9, 3.4], [1.2, 0.1, 0.8], fov=42, hold=2.0)), wait(0.6)),
    tog(look(RUN, "india"), say("india", "Look! A bottle with a message!", "surprised", "japan", cam="keep")),
    tog({"prop": {"id": "note", "kind": "note", "on": "japan", "off": [0.85, 0.35], "size": 0.62, "text": "HELP!|- THE PENGUINS"}, "dur": 5.0},
        say("japan", "It says... \"Help! Signed, the penguins.\"", "surprised", "usa", cam={"shot": "custom", "pos": [3.9, 0.75, 2.9], "look": [3.0, 0.75, 0.6], "to_pos": [3.8, 0.75, 2.5], "fov": 42})),
    tog(emo(**{n: "shock" for n in RUN}), say("usa", "...Penguins?!", "shock", "japan", delivery="shout", cam="cu")),
    cam(**C([0, 2.5, 6], [0, 1.0, -30], [0, 9.0, 20], [0, 2.0, -40], fov=46, hold=6.0)), wait(6.0),
    {"card": "TO BE CONTINUED...", "dur": 3.0},
]
N_TEST = 16
