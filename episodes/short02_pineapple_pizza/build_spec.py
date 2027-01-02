"""Short 02 "USA orders PINEAPPLE pizza in Italy" (anecdote, standalone, owner request 2027-01-02).
True fact: pineapple ('Hawaiian') pizza was first made in Canada, in Chatham, Ontario, in 1962 (Sam Panopoulos)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _shorts_common import *
P = {"usa": [-1.15, 2.2], "italy": [0.1, 2.2], "uk": [1.3, 2.2]}
PZ = {"prop": {"id": "pz", "kind": "pizza", "on": "italy", "off": [0.75, 0.3], "size": 0.7}, "dur": 60.0}
s = [
    {"scene": "pizzeria", "opts": {}, "place": P, "cam": C([0.1, 1.9, 10.5], [0.1, 0.9, 0.0], [0.1, 1.5, 8.8], [0.1, 0.8, 0.0], fov=50, hold=2.0)},
    {"music": "quirk", "vol": 0.8}, {"amb": "island_day", "vol": 0.3},
    emo(usa="happy", italy="happy", uk="normal"), look(["usa", "uk"], "italy"), look(["italy"], "usa"), wait(1.6),
    tog(say("usa", "One pizza, please!", "happy", "italy", delivery="shout", cam="cu"), hop("usa", 0.35, 0.4)),
    tog(PZ, {"sfx": "chime", "vol": 0.5}, say("italy", "Of course, my friend!", "happy", "usa", cam="two")),
    say("usa", "With pineapple.", "happy", "italy", cam="cu"),
    tog({"music": "off"}, emo(italy="shock", uk="shock"), {"sfx": "hit", "vol": 0.6}, cam(**C([0.1, 1.0, 5.4], [0.1, 0.75, 2.2], fov=44, hold=1.4)), wait(1.4)),
    say("italy", "Say that again.", "shock", "usa", cam="cu"),
    tog(say("usa", "PINEAPPLE!", "happy", "italy", delivery="shout", cam="cu"), hop("usa", 0.4, 0.4)),
    tog({"music": "comedy", "vol": 0.85}, say("italy", "Mamma mia!", "shock", None, delivery="shout", cam=C([0.1, 1.1, 6.2], [0.1, 0.7, 2.2], fov=46)), hop("italy", 0.5, 0.45)),
    tog({"faint": "italy", "dur": 0.45}, {"sfx": "hit", "vol": 0.8, "at": 0.35}, {"shake": 0.15, "dur": 0.3, "at": 0.35}, wait(0.9)),
    tog(emo(uk="worried", usa="worried"), look(["usa", "uk"], "italy"), say("uk", "He's not moving.", "worried", "usa", cam="cu")),
    say("uk", "Quick! Say something Italian!", "worried", "usa", delivery="shout", cam="cu"),
    say("usa", "Uh... spaghetti? Extra cheese?", "worried", "italy", cam="cu"),
    tog({"unfaint": "italy", "dur": 0.4}, hop("italy", 0.55, 0.45), emo(italy="happy"), {"sfx": "boing", "vol": 0.5},
        say("italy", "Extra cheese? I'm alive!", "happy", "usa", delivery="shout", cam="two")),
    tog(emo(uk="smug"), say("uk", "Fun fact: pineapple pizza was invented in Canada.", "smug", "italy", cam="cu")),
    tog(emo(italy="shock"), say("italy", "CANADA?!", "shock", "uk", delivery="shout", cam="cu"), hop("italy", 0.45, 0.4)),
    tog(emo(usa="happy"), say("usa", "And ketchup on top, please.", "happy", "italy", cam=C([-0.95, 0.9, 5.3], [-1.15, 0.6, 2.2], fov=44))),
    tog({"faint": "italy", "dur": 0.45}, {"sfx": "hit", "vol": 0.8, "at": 0.35}, {"shake": 0.15, "dur": 0.3, "at": 0.35}, wait(0.9)),
    tog(emo(uk="smug"), say("uk", "And he's gone again.", "smug", "usa", cam="two")),
    wait(0.6),
]
write(HERE, "short02_pineapple_pizza", "USA Orders PINEAPPLE Pizza in Italy", 6201, ["usa", "italy", "uk"], s)
