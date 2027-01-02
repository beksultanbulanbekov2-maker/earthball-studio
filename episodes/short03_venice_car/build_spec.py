"""Short 03 "USA brings his CAR to Venice" (anecdote, standalone, owner request 2027-01-02).
True facts: Venice is built on 118 small islands; there are no cars in the old city, people use boats and walk."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from _shorts_common import *
P = {"italy": [5.0, 2.4], "usa": [6.6, 2.4], "france": [8.1, 2.4]}
s = [
    {"scene": "venice", "opts": {"boat": 1, "sz": 0.4}, "place": P, "cam": C([6.6, 1.7, 8.2], [6.5, 0.9, 0.0], [6.6, 1.3, 6.6], [6.5, 0.8, 0.0], fov=50, hold=2.0)},
    {"music": "joy", "vol": 0.8}, {"amb": "sea", "vol": 0.5},
    emo(italy="happy", usa="happy", france="normal"), look(["usa", "france"], "italy"), look(["italy"], "usa"), wait(1.6),
    tog(say("usa", "Italy! Where do I park my car?", "happy", "italy", delivery="shout", cam="cu"), hop("usa", 0.35, 0.4)),
    tog(emo(italy="smug"), say("italy", "In Venice? There are no cars.", "smug", "usa", cam="cu")),
    tog(emo(usa="shock"), say("usa", "No cars?! Then where are the roads?", "shock", "italy", delivery="shout", cam="cu"), hop("usa", 0.4, 0.4)),
    tog(emo(italy="happy"), say("italy", "We have water roads! Canals!", "happy", "usa", cam="two")),
    say("usa", "Okay. Where is the water taxi?", "normal", "italy", cam="cu"),
    say("italy", "You take a gondola. Very romantic.", "love", "usa", cam="cu"),
    tog(emo(usa="determined"), say("usa", "Too slow. I'll just jump across!", "determined", "italy", cam="cu")),
    tog(emo(france="worried"), look(["france"], "usa"), say("france", "Don't do it. Trust me.", "worried", "usa", cam="cu")),
    tog(emo(usa="smug"), say("usa", "Relax! I'm a great jumper!", "smug", "france", cam="cu")),
    tog(mv("usa", [3.0, 0.5], "hop", dur=0.9), emo(italy="shock", france="shock"), look(["italy", "france"], "usa"),
        cam(**C([5.5, 1.8, 7.0], [3.0, 0.3, 0.0], fov=46, hold=1.6)), wait(1.0)),
    tog(lift("usa", -0.85, 0.35), {"scene_opt": {"splashAt": 0.05}}, {"sfx": "splash", "vol": 0.9}, {"shake": 0.25, "dur": 0.4}, {"music": "off"}, emo(usa="shock"), wait(0.9)),
    tog({"music": "comedy", "vol": 0.85}, emo(usa="crying"), say("usa", "Why is your road so WET?!", "crying", "italy", delivery="shout", cam=C([3.0, 0.9, 4.4], [3.0, -0.1, 0.5], fov=46))),
    tog(emo(france="smug"), say("france", "Welcome to the club.", "smug", "usa", cam="cu")),
    tog(emo(italy="happy"), say("italy", "Venice: 118 islands, zero cars...", "happy", "france", cam="two")),
    tog(say("italy", "...and one wet American.", "smug", "france", cam="cu"), hop("italy", 0.4, 0.4)),
    wait(0.6),
]
write(HERE, "short03_venice_car", "USA Brings His CAR to Venice", 6301, ["italy", "usa", "france"], s)
