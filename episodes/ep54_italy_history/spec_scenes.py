# EP54 scenes. exec()'d by build_spec.py (helpers: say, tog, emo, look, wait, cam, C, mv, hop, year, lift, others, ALL, s).
# Worlds (remotion3d/src/v4/Italy.tsx): rome, venice (boat/rockAt/splashAt), pisa (dropAt/leanAt/backAt), tuscany (crashAt), pizzeria.
# Every layout keeps the balls side by side facing +z (camera side) so faces always read (lesson from the 5 tests).

ROW = lambda z, xs: dict(zip(["france", "usa", "uk", "greece", "spain", "italy"], [[x, z] for x in xs]))

# ============ S1 COLD OPEN: the bet (Rome plaza)
P = ROW(2.0, [-4.6, -2.9, -1.3, 0.3, 1.9, 4.2])
s += [
    {"scene": "rome", "opts": {}, "place": P,
     "cam": C([-6.0, 2.2, 12.0], [0.0, 3.4, -8.0], [-2.0, 1.3, 8.0], [0.4, 1.4, -2.0], fov=50, hold=3.4)},
    {"music": "quirk", "vol": 0.8}, {"amb": "island_day", "vol": 0.4},
    emo(france="smug", usa="smug", uk="normal", greece="normal", spain="happy", italy="happy"),
    look(others("italy"), "italy"), look(["italy"], "france"), wait(4.0),
    say("france", "Italy, you only invented one thing. Pizza.", "smug", "italy", cam="cu"),
    tog(say("italy", "ONE thing?! I invented EVERYTHING!", "angry", "france", delivery="shout", cam="cu"), hop("italy", 0.5, 0.45)),
    say("usa", "Prove it, spaghetti boy.", "smug", "italy", cam="cu"),
    tog({"music": "comedy", "vol": 0.8}, say("italy", "A bet! I show you 3000 years of history.", "determined", "usa", cam="two"), mv("italy", [3.4, 2.4], "hop")),
    say("uk", "And if you lose?", "smug", "italy", cam="cu"),
    say("italy", "I cook pizza for you. Forever.", "determined", "uk", cam="cu"),
    tog(say("usa", "Deal! I'm hungry already.", "happy", "italy", cam="cu"), hop("usa", 0.4, 0.4)),
    say("spain", "And if he wins?", "surprised", "italy", cam="cu"),
    say("italy", "You all say: \"Italy is the best.\" Loudly.", "smug", "spain", cam="low"),
    tog(emo(france="angry", usa="surprised"), say("greece", "This will be... interesting.", "smug", "italy", cam="cu")),
    wait(0.4),
]
N_TEST = len(s)

# ============ S2 ROME 753 BC: the beginning (vast Colosseum reveal)
s += [
    tog(cam(**C([9.0, 3.5, 16.0], [0.0, 6.0, -22.0], [3.0, 2.5, 11.0], [0.0, 5.0, -20.0], fov=54, hold=4.2)),
        {"music": "wonder", "vol": 0.9}, year("753 BC", "ROME"), emo(**{n: "surprised" for n in others("italy")}, italy="happy"), wait(6.2)),
    tog(say("italy", "Chapter one. Rome! The city of me!", "happy", "spain", delivery="shout", cam="low"), hop("italy", 0.45, 0.45)),
    say("italy", "The story says two baby brothers started it.", "normal", "usa", cam="cu"),
    say("italy", "And a wolf raised them!", "surprised", "usa", cam="two"),
    tog(say("usa", "A WOLF babysitter?! Cool!", "happy", "italy", delivery="shout", cam="cu"), hop("usa", 0.5, 0.45)),
    say("uk", "That explains a lot about Italy.", "smug", "greece", cam="cu"),
    tog(emo(italy="angry"), say("italy", "It's a legend. A beautiful legend!", "angry", "uk", cam="cu")),
    wait(0.3),
]
# ============ S2b ROME 80 AD: the Colosseum
P = ROW(1.2, [-4.2, -2.6, -1.0, 0.6, 2.2, 4.0])
s += [
    {"scene": "rome", "opts": {}, "place": P,
     "cam": C([3.0, 0.8, 7.5], [-1.0, 6.0, -20.0], [0.0, 1.2, 9.0], [0.0, 3.0, -10.0], fov=56, hold=3.6)},
    year("80 AD", "THE COLOSSEUM"), emo(**{n: "normal" for n in ALL}), look(others("italy"), "italy"), wait(5.2),
    tog(say("italy", "Look at this! The Colosseum! I built it!", "happy", "greece", delivery="shout", cam="cu"), hop("italy", 0.5, 0.45)),
    say("greece", "With my ideas, Italy.", "smug", "italy", cam="cu"),
    say("italy", "Small ideas! I made them BIG!", "angry", "greece", delivery="shout", cam="cu"),
    say("spain", "How many people fit inside?", "surprised", "italy", cam="cu"),
    tog(say("italy", "Fifty thousand! Like a giant stadium!", "happy", "spain", cam="keep"),
        cam(**C([-2.0, 9.0, 10.0], [0.0, 6.0, -22.0], [2.0, 12.0, 12.0], [0.0, 6.0, -22.0], fov=50))),
    say("usa", "Pfff. My stadiums are bigger.", "smug", "italy", cam="cu"),
    say("italy", "Yours are 50 years old. Mine is almost 2000!", "smug", "usa", cam="two"),
    tog(emo(usa="sad"), say("usa", "...Okay, that's a good point.", "sad", "italy", cam="cu")),
    say("italy", "And it had a roof made of cloth!", "happy", "france", cam="cu"),
    say("france", "A cloth roof? For the sun?", "surprised", "italy", cam="cu"),
    say("italy", "Exactly! Shade for fifty thousand people!", "happy", "france", cam="low"),
    say("uk", "So Italy invented... the umbrella.", "smug", "italy", cam="cu"),
    tog(say("italy", "YES! Write that down!", "happy", "uk", delivery="shout", cam="cu"), hop("italy", 0.5, 0.4)),
    tog(emo(italy="shock"), say("greece", "He did not.", "smug", "uk", cam="cu")),
    wait(0.3),
]
# ============ S2c ROME 312 BC: the roads (aerial)
s += [
    tog(cam(**C([-4.0, 9.0, 18.0], [0.0, 3.0, -20.0], [4.0, 11.0, 16.0], [0.0, 3.0, -20.0], fov=56, hold=4.4)), year("312 BC", "ROMAN ROADS"), wait(3.4)),
    say("italy", "And roads! I built so many roads!", "happy", "spain", cam="keep"),
    say("italy", "Eighty thousand kilometers of stone roads!", "determined", "spain", cam="cu"),
    tog(say("spain", "That's twice around the whole Earth!", "shock", "italy", delivery="shout", cam="cu"), hop("spain", 0.4, 0.4)),
    say("italy", "That's why they say...", "smug", "spain", cam="two"),
    tog(say("italy", "\"All roads lead to Rome!\"", "happy", "france", delivery="shout", cam="low"), hop("italy", 0.5, 0.45)),
    say("france", "Then where is the road to Venice?", "smug", "italy", cam="cu"),
    tog(emo(italy="worried"), say("italy", "Funny you ask...", "worried", "france", cam="cu")),
    wait(0.4),
]

# ============ S3 VENICE: the funny fail (France falls in the canal)
P = {"italy": [5.0, 2.4], "france": [6.4, 2.4], "spain": [7.7, 2.4], "usa": [9.0, 2.4], "uk": [10.2, 2.0], "greece": [8.3, 0.6]}
s += [
    {"scene": "venice", "opts": {"boat": 1, "sz": 0.4}, "place": P,
     "cam": C([0.5, 6.0, 16.0], [0.0, 3.0, -30.0], [3.5, 1.8, 10.5], [5.5, 1.2, -2.0], fov=50, hold=4.0)},
    {"music": "joy", "vol": 0.85}, {"amb": "sea", "vol": 0.55}, year("421 AD", "VENICE"),
    emo(**{n: "surprised" for n in others("italy")}, italy="happy"), look(others("italy"), "italy"), look(["italy"], "france"), wait(6.0),
    say("italy", "Venice! No roads. Only water!", "happy", "france", delivery="shout", cam="cu"),
    tog(say("france", "Then how do I get home?!", "shock", "italy", delivery="shout", cam="cu"), hop("france", 0.4, 0.4)),
    say("italy", "By gondola! Very romantic.", "love", "france", cam="two"),
    say("spain", "How do houses stand on water?", "surprised", "italy", cam="cu"),
    tog(say("italy", "Venice sits on 118 tiny islands.", "normal", "spain", cam="keep"),
        cam(**C([-1.5, 14.0, 6.0], [-1.0, 0.0, -24.0], [-1.5, 16.0, 2.0], [-1.0, 0.0, -34.0], fov=50))),
    say("italy", "And millions of wooden posts under the houses!", "happy", "spain", cam="cu"),
    say("uk", "A whole city on sticks. Brave.", "smug", "italy", cam="cu"),
    tog(emo(france="smug"), say("france", "I will take the gondola. Watch me.", "smug", "italy", cam="cu")),
    tog(mv("france", [2.6, 0.4], "hop", dur=0.9), cam(**C([5.5, 1.6, 6.5], [2.4, 0.2, 0.0], fov=44)), wait(1.0)),
    tog(lift("france", -0.2, 0.3), {"scene_opt": {"rockAt": 0.4}}, {"sfx": "splash", "vol": 0.3, "at": 0.3}, wait(0.5)),
    say("france", "Elegant... balanced... beautiful...", "smug", "italy", cam="keep"),
    tog(emo(france="shock"), say("france", "NON NON NON!", "shock", "italy", delivery="shout", cam="keep"), mv("france", [1.0, 0.4], "slide", dur=0.8, at=0.5)),
    tog(lift("france", -0.85, 0.35), {"scene_opt": {"splashAt": 0.05}}, {"sfx": "splash", "vol": 0.9}, {"shake": 0.25, "dur": 0.4}, wait(0.6)),
    tog(emo(usa="happy", uk="smug", spain="worried", greece="surprised", italy="shock"), look(others("france"), "france"),
        say("usa", "Ha-ha! France is swimming!", "happy", "france", delivery="shout", cam="cu"), hop("usa", 0.4, 0.4)),
    tog(mv("spain", [4.4, 0.7], "run"), say("spain", "Grab my hand, France!", "worried", "france", cam="two")),
    tog(mv("france", [4.9, 1.2], "slide", dur=0.8), lift("france", 0.0, 0.6), hop("france", 0.6, 0.7), wait(0.9)),
    tog(emo(france="crying"), say("france", "My beautiful face! It's wet!", "crying", "spain", cam="cu")),
    say("italy", "Okay, okay. Venice gets one point.", "smug", "uk", cam="cu"),
    say("uk", "For what? Drowning France?", "smug", "italy", cam="cu"),
    tog(say("italy", "For being beautiful! Next!", "happy", "uk", delivery="shout", cam="cu"), hop("italy", 0.45, 0.4)),
    wait(0.3),
]

# ============ S4 PISA 1173: the leaning tower (ground)
P = {"france": [-1.6, -0.6], "usa": [0.2, -0.6], "italy": [1.9, -0.8], "uk": [3.6, -0.8], "greece": [5.2, -0.6], "spain": [6.8, -0.6]}
s += [
    {"scene": "pisa", "opts": {}, "place": P,
     "cam": C([9.0, 1.2, 9.0], [-3.0, 10.0, -20.0], [7.0, 1.0, 5.5], [2.0, 2.4, -6.0], fov=52, hold=3.6)},
    {"music": "quirk", "vol": 0.8}, {"amb": "island_day", "vol": 0.35}, year("1173", "PISA"),
    emo(**{n: "worried" for n in others("italy")}, italy="happy"), look(others("italy"), "italy"), wait(5.6),
    tog(say("uk", "Your tower is falling over!", "worried", "italy", delivery="shout", cam="cu"), hop("uk", 0.35, 0.4)),
    say("italy", "It's not falling. It's leaning!", "smug", "uk", cam="cu"),
    tog(say("italy", "For more than 800 years!", "happy", "uk", cam="keep"),
        cam(**C([1.0, 0.6, -6.0], [-3.0, 14.0, -20.0], [2.0, 0.6, -4.0], [-2.0, 16.0, -20.0], fov=58))),
    say("greece", "Why did you build it crooked?", "surprised", "italy", cam="cu"),
    say("italy", "I didn't! The ground was too soft!", "angry", "greece", delivery="shout", cam="cu"),
    say("italy", "It started leaning while we were building.", "worried", "greece", cam="two"),
    say("usa", "So you just... kept building?", "surprised", "italy", cam="cu"),
    tog(say("italy", "Of course! Now everybody comes to see it!", "happy", "usa", cam="low"), hop("italy", 0.45, 0.4)),
    wait(0.3),
]
# ============ S4b PISA 1590: Galileo's drop (USA + Italy on top of the tower), then the scary lean
TOP = {"usa": [-0.6, -17.8], "italy": [-2.4, -17.8]}
GROUND = {"spain": [1.6, -9.5], "greece": [3.0, -9.5], "france": [4.4, -9.5], "uk": [5.8, -9.5]}
TOPCAM = C([-1.5, 21.6, -12.0], [-1.5, 20.4, -17.8], fov=42)
s += [
    {"scene": "pisa", "opts": {}, "place": {**TOP, **GROUND},
     "cam": C([10.0, 1.0, -2.0], [-1.5, 12.0, -19.0], [8.0, 1.0, -4.0], [-1.5, 19.0, -19.0], fov=58, hold=3.4)},
    lift("usa", 20.2, 0.01), lift("italy", 20.2, 0.01), year("1590", "GALILEO"), {"music": "mystery", "vol": 0.8},
    look(["usa"], "italy"), look(["italy"], "usa"), look(list(GROUND), "usa"), emo(**{n: "surprised" for n in GROUND}, usa="worried", italy="happy"), wait(5.4),
    say("italy", "A famous man from Pisa had a question.", "normal", "usa", cam="keep"),
    tog(cam(**TOPCAM), say("italy", "Galileo! What falls faster? Heavy or light?", "happy", "usa", cam="keep")),
    tog(say("usa", "Heavy! Obviously! Big things win!", "smug", "italy", delivery="shout", cam="keep"), cam(**C([0.6, 21.2, -14.6], [-0.6, 20.5, -17.8], fov=38))),
    tog(say("italy", "Let's test it. USA, you are heavy.", "smug", "usa", cam="keep"), cam(**C([-3.6, 21.2, -14.6], [-2.4, 20.5, -17.8], fov=38))),
    tog(emo(usa="angry"), say("usa", "Hey! It's muscle!", "angry", "italy", delivery="shout", cam="keep"), cam(**C([0.6, 21.2, -14.6], [-0.6, 20.5, -17.8], fov=38))),
    tog(say("italy", "Drop the big ball and the small ball!", "determined", "usa", delivery="shout", cam="keep"), cam(**TOPCAM)),
    tog(cam(**C([13.0, 5.0, 1.0], [-1.5, 10.0, -17.0], fov=64, hold=3.2)), {"scene_opt": {"dropAt": 0.5}}, {"music": "off"},
        {"sfx": "flutter", "vol": 0.4, "at": 0.5}, {"sfx": "hit", "vol": 0.9, "at": 2.48}, {"shake": 0.15, "dur": 0.3, "at": 2.48}, wait(3.0)),
    tog({"music": "wonder", "vol": 0.8}, emo(spain="shock"), say("spain", "They landed... at the same time!", "shock", "greece", cam="cu"), hop("spain", 0.4, 0.4)),
    tog(cam(**TOPCAM), say("italy", "Heavy and light fall the same!", "happy", "usa", delivery="shout", cam="keep")),
    say("greece", "Without air in the way, yes. True.", "smug", "spain", cam="cu"),
    # the scary lean: USA is too heavy
    tog({"scene_opt": {"leanAt": 0.0}}, {"music": "tension", "vol": 0.95}, {"sfx": "rumble", "vol": 0.8}, {"shake": 0.2, "dur": 1.2},
        {"move_by": "usa", "dx": 0.75, "style": "slide", "dur": 1.4, "block": False}, {"move_by": "italy", "dx": 1.3, "style": "slide", "dur": 1.4, "block": False},
        emo(usa="scared", italy="shock"), cam(**C([-1.5, 21.0, -11.5], [-1.0, 20.2, -17.8], fov=44)),
        say("usa", "Wait. Why is the tower moving?", "scared", "italy", cam="keep")),
    tog(say("usa", "I'm too heavy! It's leaning MORE!", "scared", "italy", delivery="shout", cam="keep"),
        cam(**C([4.0, 23.5, -9.5], [-1.2, 16.5, -19.0], fov=52)), {"sfx": "crack", "vol": 0.6}),
    tog(emo(**{n: "shock" for n in GROUND}), say("france", "USA, don't move! Not one centimeter!", "shock", "usa", delivery="shout", cam="cu")),
    say("spain", "Roll to the other side! Slowly!", "worried", "usa", delivery="shout", cam="cu"),
    tog(cam(**C([0.9, 21.0, -14.2], [-0.4, 20.4, -17.8], fov=40)), say("usa", "Slowly... slowly...", "scared", "italy", delivery="whisper", cam="keep"),
        {"move_by": "usa", "dx": -1.4, "style": "slide", "dur": 2.2, "block": False}, {"move_by": "italy", "dx": -0.6, "style": "slide", "dur": 2.0, "block": False},
        {"scene_opt": {"backAt": 0.4}}),
    wait(0.6),
    tog({"music": "joy", "vol": 0.85}, emo(usa="happy", italy="happy", **{n: "happy" for n in GROUND}), cam(**TOPCAM),
        say("usa", "...I'm alive! And the tower too!", "happy", "italy", delivery="shout", cam="keep"), hop("usa", 0.3, 0.4)),
    say("uk", "That's the most exercise USA has done in years.", "smug", "greece", cam="cu"),
    tog(cam(**C([-3.4, 21.0, -14.6], [-2.0, 20.5, -17.8], fov=40)), say("italy", "See? Even my tower is strong!", "smug", "usa", cam="keep")),
    wait(0.3),
]

# ============ S5 TUSCANY 1490: Leonardo + the flying machine
P = ROW(6.0, [-3.8, 2.2, 3.6, -2.4, -0.9, 0.7])
s += [
    {"scene": "tuscany", "opts": {}, "place": P,
     "cam": C([0.0, 7.0, 24.0], [0.0, 4.0, -60.0], [1.6, 1.6, 11.0], [0.0, 1.0, 0.0], fov=50, hold=4.2)},
    lift("italy", 0.0, 0.01), lift("usa", 0.0, 0.01),
    {"music": "wonder", "vol": 0.9}, {"amb": "jungle", "vol": 0.3}, year("1490", "TUSCANY"),
    emo(**{n: "happy" for n in ALL}), look(others("italy"), "italy"), look(["italy"], "france"), wait(6.2),
    tog(say("italy", "Chapter four. Tuscany! The land of artists!", "happy", "france", delivery="shout", cam="low"), hop("italy", 0.45, 0.45)),
    say("italy", "Here lived Leonardo da Vinci!", "love", "france", cam="cu"),
    say("france", "The Mona Lisa is in Paris. Just saying.", "smug", "italy", cam="cu"),
    tog(emo(italy="angry"), say("italy", "Because Leonardo took it with him! Rude!", "angry", "france", delivery="shout", cam="cu")),
    tog(emo(italy="happy"), say("italy", "Leonardo drew flying machines! 500 years ago!", "happy", "usa", cam="two")),
    say("usa", "Before airplanes? No way!", "surprised", "italy", cam="cu"),
    tog({"gear": "italy", "kind": "glider"}, {"sfx": "pop", "vol": 0.6}, hop("italy", 0.4, 0.4),
        say("italy", "I built one from his drawing. Watch!", "determined", "usa", cam="two")),
    tog(emo(spain="worried"), say("spain", "Italy... are you sure about this?", "worried", "italy", cam="cu")),
    say("italy", "Leonardo was a genius. I am Italy.", "smug", "spain", cam="cu"),
    tog(mv("italy", [0.7, 9.0], "walk", dur=0.8), wait(0.9)),
    say("italy", "What can go wrong?!", "determined", "spain", delivery="shout", cam="low"),
    # take-off: run down the road, lift into the air
    tog({"music": "action", "vol": 1.0}, mv("italy", [0.4, 1.0], "run", dur=1.4), lift("italy", 3.8, 1.8), {"sfx": "flutter", "vol": 0.8, "at": 0.6},
        cam(**C([-7.0, 2.0, 10.0], [0.5, 2.5, 2.0], [-6.0, 4.0, 4.0], [1.0, 4.0, -3.0], fov=54, hold=2.4)), look(others("italy"), "italy"),
        emo(**{n: "shock" for n in others("italy")}), wait(4.1)),
    tog(emo(italy="happy"), mv("italy", [2.0, -4.5], "slide", dur=3.0), lift("italy", 5.2, 2.0),
        cam(**C([-4.0, 6.0, 4.0], [1.0, 5.0, -4.0], [-2.0, 7.0, -1.0], [2.0, 5.5, -6.0], fov=50, hold=3.0)),
        say("italy", "I'M FLYING! I'M REALLY FLYING!", "happy", "greece", delivery="shout", cam="keep")),
    tog(look(others("italy"), "italy"), emo(greece="surprised"), say("greece", "He's flying! I'm... impressed.", "surprised", "italy", cam="cu")),
    tog(mv("italy", [4.6, -11.0], "slide", dur=3.0), lift("italy", 4.2, 2.0), emo(italy="worried"),
        cam(**C([10.0, 6.0, -2.0], [4.0, 4.5, -10.0], fov=50)), say("italy", "Uh... how do I stop?", "worried", "uk", cam="keep")),
    say("uk", "Leonardo never drew that part.", "smug", "spain", cam="cu"),
    tog(emo(italy="shock"), mv("italy", [6.8, -17.2], "slide", dur=1.3), lift("italy", 0.9, 1.3),
        cam(**C([12.0, 4.5, -25.0], [6.5, 1.0, -17.0], fov=50)), say("italy", "HAY BALE! HAY BALE!", "shock", "uk", delivery="shout", cam="keep")),
    tog({"scene_opt": {"crashAt": 0.05}}, {"gear_off": "italy"}, {"sfx": "hit", "vol": 1.0}, {"sfx": "boing", "vol": 0.5, "at": 0.15}, {"shake": 0.35, "dur": 0.5},
        {"music": "off"}, mv("italy", [6.0, -16.0], "slide", dur=0.5, at=0.1), lift("italy", 0.0, 0.5), {"spin": "italy", "turns": 1.0, "dur": 0.6}, wait(1.2)),
    tog({"music": "comedy", "vol": 0.85}, mv("spain", [4.8, -14.8], "run"), mv("greece", [3.4, -14.6], "run", at=0.2), mv("usa", [7.4, -14.4], "run", at=0.1),
        mv("uk", [8.8, -14.8], "run", at=0.3), mv("france", [2.0, -15.0], "run", at=0.25), wait(4.2)),
    tog(look(others("italy"), "italy"), emo(spain="worried"), say("spain", "Italy! Are you okay?!", "worried", "italy", delivery="shout", cam="cu")),
    tog(emo(italy="smug"), say("italy", "Perfect landing. I planned it.", "smug", "spain", cam="cu")),
    tog(emo(usa="happy"), say("usa", "Okay... that was actually awesome.", "happy", "italy", cam="cu"), hop("usa", 0.35, 0.4)),
    wait(0.3),
]

# ============ S6 NAPLES PIZZERIA 1889: the heart win
P = {"france": [-4.2, 2.2], "italy": [-2.4, 2.2], "usa": [-0.6, 2.2], "spain": [1.2, 2.2], "greece": [3.0, 2.2], "uk": [4.6, 2.2]}
s += [
    {"scene": "pizzeria", "opts": {}, "place": P,
     "cam": C([4.0, 4.0, 14.0], [-2.0, 3.0, -14.0], [1.5, 1.4, 8.0], [-1.0, 1.0, 0.0], fov=50, hold=3.8)},
    {"music": "joy", "vol": 0.85}, {"amb": "island_day", "vol": 0.3}, year("1889", "NAPLES"),
    emo(**{n: "happy" for n in ALL}), look(others("italy"), "italy"), look(["italy"], "usa"), wait(5.8),
    tog({"prop": {"id": "pz", "kind": "pizza", "on": "italy", "off": [0.8, 0.25], "size": 0.75}, "dur": 60.0}, {"sfx": "chime", "vol": 0.5},
        say("italy", "Last chapter. Pizza! Born in Naples!", "happy", "usa", delivery="shout", cam="low"), hop("italy", 0.4, 0.4)),
    say("italy", "The story says: 1889, a pizza for a queen.", "love", "usa", cam="cu"),
    say("italy", "Red, white, green. Like my flag!", "happy", "spain", cam="two"),
    say("usa", "Cool. I made it bigger!", "smug", "italy", cam="cu"),
    tog(emo(italy="angry"), say("italy", "So? I win! I invented everything!", "smug", "spain", delivery="shout", cam="cu"), hop("italy", 0.45, 0.4)),
    tog({"music": "heart", "vol": 0.85}, say("spain", "Italy... where did tomatoes come from?", "normal", "italy", cam="cu")),
    tog(emo(italy="worried"), say("italy", "Tomatoes? From... uh...", "worried", "spain", cam="cu")),
    say("spain", "From the Americas. Ships brought them to Europe.", "happy", "italy", cam="two"),
    say("greece", "And the first flat bread? Many old lands made it.", "normal", "italy", cam="cu"),
    tog(emo(italy="sad"), say("italy", "So my pizza... needed the whole world?", "sad", "greece", cam="cu")),
    say("greece", "Everybody learns from everybody, my friend.", "love", "italy", cam="two"),
    say("italy", "Then... I lost the bet.", "sad", "greece", cam="cu"),
    tog(emo(italy="love"), say("italy", "Thank you, Greece. For your ideas.", "love", "greece", cam="cu")),
    tog(emo(greece="shock", usa="shock", france="shock", uk="surprised"), say("greece", "Did Italy just say thank you?!", "shock", "uk", delivery="shout", cam="cu"), hop("greece", 0.4, 0.4)),
    tog({"music": "triumph", "vol": 0.9}, emo(italy="happy", **{n: "happy" for n in others("italy")}),
        say("italy", "Pizza for everybody! Forever! I'm a man of my word.", "happy", "usa", delivery="shout", cam="low"),
        *[hop(n, 0.4, 0.45, at=0.25 * i) for i, n in enumerate(others("italy"))]),
    tog(emo(usa="smug"), say("usa", "Okay... Italy is the best.", "smug", "italy", cam="cu")),
    say("uk", "Quietly, though.", "smug", "usa", delivery="whisper", cam="cu"),
    say("france", "...The best at pizza. Only pizza.", "smug", "italy", cam="cu"),
    wait(0.4),
]
# ============ S7 CLIFFHANGER
s += [
    tog({"music": "mystery", "vol": 0.85}, year("TODAY", "WHO IS NEXT?", 4.0), mv("greece", [-1.0, 3.4], "walk"), emo(greece="smug"), look(others("greece"), "greece"), wait(1.0)),
    say("greece", "Nice story, Italy. Now... my turn.", "smug", "italy", cam="cu"),
    tog(emo(**{n: "surprised" for n in others("greece")}), say("greece", "I am older than all of you.", "smug", "italy", cam="low")),
    say("italy", "How much older?", "worried", "greece", cam="cu"),
    say("greece", "Get some pizza. It's a long story.", "smug", "italy", cam="cu"),
    tog(cam(**C([0.0, 2.0, 9.0], [0.0, 1.0, 0.0], [0.0, 6.0, 16.0], [0.0, 2.0, -6.0], fov=50, hold=3.0)), wait(5.0)),
    {"card": "WHO SHOULD TELL THEIR HISTORY NEXT?", "dur": 3.2},
]
