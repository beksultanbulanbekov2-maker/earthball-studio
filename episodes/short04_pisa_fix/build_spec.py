"""Short 04 "USA tries to FIX the Leaning Tower" (anecdote, standalone, owner request 2027-01-02).
True facts: the Tower of Pisa leans because the ground under it is soft; engineers (1990-2001) made it lean a little less."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _shorts_common import *
P = {"usa": [-0.6, -13.6], "italy": [1.1, -13.4], "uk": [2.8, -13.4]}
s = [
    {"scene": "pisa", "opts": {}, "place": P, "cam": C([4.0, 1.0, -2.0], [-2.0, 11.0, -20.0], [2.0, 1.0, -7.0], [0.6, 2.2, -16.0], fov=58, hold=2.2)},
    {"music": "quirk", "vol": 0.8}, {"amb": "island_day", "vol": 0.35},
    emo(usa="worried", italy="happy", uk="normal"), look(["usa", "uk"], "italy"), look(["italy"], "usa"), wait(1.8),
    tog(say("usa", "Italy! Your tower is broken!", "worried", "italy", delivery="shout", cam="cu"), hop("usa", 0.35, 0.4)),
    tog(emo(italy="smug"), say("italy", "It's not broken. It's leaning.", "smug", "usa", cam="cu")),
    tog(emo(usa="determined"), say("usa", "Don't worry. I'll fix it for free!", "determined", "italy", cam="cu")),
    tog(emo(italy="shock"), say("italy", "NO! Don't touch my tower!", "shock", "usa", delivery="shout", cam="cu"), hop("italy", 0.45, 0.4)),
    tog(mv("usa", [-2.0, -16.6], "run", dur=0.8), cam(**C([1.5, 1.4, -9.5], [-2.2, 3.2, -18.0], fov=56, hold=1.0)), wait(0.9)),
    tog({"sfx": "rumble", "vol": 0.6}, {"shake": 0.12, "dur": 1.0}, emo(usa="angry"), say("usa", "Push... push... almost!", "angry", None, delivery="shout", cam=C([-0.6, 1.1, -12.8], [-2.0, 1.0, -16.8], fov=46))),
    tog(emo(uk="surprised"), look(["uk", "italy"], "usa"), say("uk", "Is it moving?", "surprised", "italy", cam="cu")),
    tog({"move_by": "usa", "dx": 1.4, "style": "slide", "dur": 1.2, "block": False}, emo(italy="smug"),
        say("italy", "Yes. USA is moving.", "smug", "uk", cam=C([1.4, 1.5, -9.6], [-0.6, 0.9, -15.6], fov=52))),
    tog(emo(usa="sad"), say("usa", "Okay... new plan.", "sad", "italy", cam="cu")),
    tog(mv("usa", [-0.3, -13.6], "walk", dur=1.0), look(["italy", "uk"], "usa"), cam(**C([1.1, 1.6, -7.6], [0.9, 1.6, -16.0], fov=56, hold=1.0)), wait(1.0)),
    tog(emo(italy="happy"), say("italy", "We fixed it already. Now it leans a little less.", "happy", "usa", cam="cu")),
    tog(emo(usa="surprised"), say("usa", "So it's still crooked... on purpose?", "surprised", "italy", cam="cu")),
    tog(say("italy", "Crooked is famous! Everybody takes photos!", "happy", "usa", delivery="shout", cam="two"), hop("italy", 0.45, 0.4)),
    tog(emo(usa="happy"), say("usa", "Then take my photo! I'm leaning too!", "happy", "uk", delivery="shout", cam="cu")),
    tog({"faint": "usa", "dur": 0.5}, {"sfx": "hit", "vol": 0.7, "at": 0.4}, cam(**C([1.0, 1.4, -6.2], [1.0, 0.8, -13.6], fov=56, hold=0.8)), wait(0.8)),
    tog(emo(uk="smug"), say("uk", "That's not leaning. That's lying down.", "smug", "usa", cam=C([1.0, 1.4, -6.2], [1.0, 0.8, -13.6], to_pos=[1.0, 1.3, -6.8], fov=56))),
    wait(0.6),
]
write(HERE, "short04_pisa_fix", "USA Tries to FIX the Leaning Tower", 6401, ["usa", "italy", "uk"], s)
