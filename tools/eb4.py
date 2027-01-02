"""EARTHBALL engine v4 director: episode.json -> remotion3d/public/v4/timeline.json + mix.wav.

Python decides everything (timing, positions, acting, lip-sync, camera, sound); the Remotion/three.js side only draws.
python tools/eb4.py episodes/<id>/episode.json [--start S --end E] [--lite]
Voices must exist (tools/make_ep.py runs tools/voices.py + tools/align.py first).
"""
import argparse, hashlib, json, math, os, random, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
SR = 48000
EMOS = ["normal", "happy", "angry", "sad", "scared", "surprised", "shock", "smug", "sleepy", "crying", "closed", "love",
        "worried", "determined", "yawn"]
VIS = ["rest", "A", "O", "E", "M", "F", "U", "L", "S", "TH"]   # 6.. only used by the 2D renderer (phoneme lip-sync)


def H(s):
    return int(hashlib.md5(str(s).encode()).hexdigest()[:8], 16)


def ease(x, kind="inout"):
    x = min(1.0, max(0.0, x))
    if kind == "linear": return x
    if kind == "out": return 1 - (1 - x) ** 3
    if kind == "in": return x ** 3
    if kind == "back": c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
    return 3 * x * x - 2 * x * x * x


def noise1(t, seed):
    """smooth 1D value noise in [-1, 1]"""
    i = math.floor(t); f = t - i; u = f * f * (3 - 2 * f)
    a = (H((seed, i)) % 10000) / 5000 - 1; b = (H((seed, i + 1)) % 10000) / 5000 - 1
    return a + (b - a) * u


class Track:
    """step track: value set at times"""
    def __init__(self, v): self.k = [(-1e9, v)]
    def set(self, t, v): self.k.append((t, v)); self.k.sort(key=lambda e: e[0])
    def at(self, t):
        v = self.k[0][1]
        for (tt, vv) in self.k:
            if tt <= t: v = vv
            else: break
        return v
    def last_change(self, t):
        lc = -1e9
        for (tt, _) in self.k:
            if tt <= t: lc = tt
        return lc


# ------------------------------------------------------------------ the episode model
class Episode:
    def __init__(self, spec, base):
        self.spec = spec; self.base = base; self.fps = int(spec.get("fps", 60))
        self.seed = int(spec.get("seed", 1))
        # owner 2026-12-27: "animation 2x faster": motion_speed scales walk/run/hop speed, step cycles, hops, lifts and
        # idle bobbing. New (paint-style) episodes default to 2.0; older specs keep 1.0 so they re-render unchanged.
        self.ms = float(spec.get("motion_speed", 2.0 if spec.get("style") in ("paint", "flat") else 1.0))
        self.land = spec.get("format", "landscape") == "landscape"
        self.chars = {}
        for name, c in spec["cast"].items():
            self.chars[name] = {"cfg": c, "r": float(c.get("r", 0.5)), "moves": [], "pos0": None,
                                "present": Track(False), "emo": Track(c.get("emo", "sleepy" if c.get("zombie") else "normal")),
                                "look": Track(None), "zombie": [(-1e9, 1.0 if c.get("zombie") else 0.0, 0.0)],
                                "talks": [], "hops": [], "impulses": [], "lift": [(-1e9, 0.0, 0.0)], "faint": [(-1e9, 0.0, 0.0)], "grow": [(-1e9, 1.0, 0.0)], "spins": [],
                                "lookup": Track(None)}
        self.scenes = []; self.audio = []; self.music = []; self.amb = []; self.cams = []; self.shots = []
        self.lines = []; self.shakes = []; self.flashes = []; self.t = 0.0
        self.props = {}; self.blacks = []; self.cards = []; self.huds = []
        self.voice_dir = os.path.join(base, "voices")
        self.words = json.load(open(os.path.join(self.voice_dir, "words.json"))) if os.path.exists(os.path.join(self.voice_dir, "words.json")) else {}
        # phoneme lip-sync (tools/phoneme_align.py: wav2vec2 forced alignment + misaki phonemes), 2D renderer only
        pp = os.path.join(self.voice_dir, "phonemes.json")
        self.phon = json.load(open(pp)) if os.path.exists(pp) and spec.get("renderer") == "cartoon2d" else {}
        self.compile(spec["script"])
        self.duration = self.t + float(spec.get("tail", 1.5))

    # -------------- helpers
    def line_id(self, name, text):
        return f"{name}_{H(name + '|' + text) % 10 ** 8:08d}"

    def wav(self, lid):
        import soundfile as sf
        p = os.path.join(self.voice_dir, lid + ".wav")
        if not os.path.exists(p):
            if os.environ.get("EB_DRY"):                 # dry run: estimate the line length (2.4 words/s) to plan timing
                return np.zeros(int(SR * (len(self._dry_text.get(lid, "a b").split()) / 2.4 + 0.35)), np.float32)
            raise SystemExit(f"missing voice {p} (run tools/make_ep.py, it makes the voices first)")
        w, sr = sf.read(p, dtype="float32")
        if w.ndim > 1: w = w.mean(axis=1)
        assert sr == SR, p
        return w

    def pos(self, name, t):
        """final position: planned path + separation (balls on the same floor never sit inside each other)."""
        if not getattr(self, "sep_on", False): return self.raw_pos(name, t)
        key = round(t, 4)
        if getattr(self, "_sep_t", None) != key: self._sep = self.separate(t); self._sep_t = key
        return self._sep.get(name) or self.raw_pos(name, t)

    def separate(self, t):
        names = [n for n, c in self.chars.items() if c["pos0"] is not None and c["present"].at(t)]
        P = {n: list(self.raw_pos(n, t)) for n in names}
        G = {n: self.ground(P[n][0], P[n][1], t) for n in names}
        for _ in range(6):
            moved = False
            for i, a in enumerate(names):
                for b in names[i + 1:]:
                    if abs(G[a] - G[b]) > 0.3: continue
                    if self.stacked(a, t) or self.stacked(b, t): continue
                    dx = P[b][0] - P[a][0]; dz = P[b][1] - P[a][1]; d = math.hypot(dx, dz)
                    need = self.chars[a]["r"] + self.chars[b]["r"] + 0.04
                    if d >= need: continue
                    if d < 1e-4: dx, dz, d = 1.0, 0.0, 1.0
                    push = (need - d) / 2; ux, uz = dx / d, dz / d
                    P[a][0] -= ux * push; P[a][1] -= uz * push; P[b][0] += ux * push; P[b][1] += uz * push; moved = True
            if not moved: break
        return {n: (P[n][0], P[n][1]) for n in names}

    def stacked(self, name, t):
        for (t0, t1, names) in getattr(self, "stacks", []):
            if t0 <= t < t1 and name in names: return True
        return False

    def raw_pos(self, name, t):
        c = self.chars[name]; p = c["pos0"]
        for (t0, t1, a, b, style) in c["moves"]:
            if t >= t1 or (style == "cut" and t >= t0): p = b      # a cut is instant (a move starting on the cut must start from the new spot)
            elif t >= t0:
                k = (t - t0) / max(1e-6, t1 - t0)
                k = ease(k, "linear" if style in ("run", "shuffle") else "inout")
                p = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            else: break
        return p

    def ground(self, x, z, t):
        """floor height at (x, z): scene option raised = [[cx, cz, rx, rz, h], ...] ovals (carousel, stage);
        a soft 0.25 m edge so a ball sliding on rises smoothly instead of popping."""
        sc = None
        for s in self.scenes:
            if s["t"] <= t: sc = s
        if not sc: return 0.0
        g = 0.0
        for e in sc["opts"].get("raised", []):
            cx, cz, rx, rz, h = e[:5]
            if len(e) >= 7:                              # moving deck (baggage train): cx += v * (t - start), start is scene-relative
                st0 = sc["opts"].get(e[6], e[6]) if isinstance(e[6], str) else e[6]
                cx = cx + e[5] * max(0.0, t - sc["t"] - float(st0))
            d = math.sqrt(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2)
            edge = 0.25 / min(rx, rz)
            k = min(1.0, max(0.0, (1 + edge - d) / (2 * edge))); k = k * k * (3 - 2 * k)
            g = max(g, h * k)
        return g

    def moving(self, name, t):
        for (t0, t1, a, b, style) in self.chars[name]["moves"]:
            if t0 <= t < t1: return style, (t - t0), (t1 - t0), (b[0] - a[0])
        return None

    def ramp_at(self, name, key, t):
        v = 0.0
        for (t0, val, dur) in self.chars[name][key]:
            if t >= t0:
                prev = v; v = val if dur <= 0 or t >= t0 + dur else prev + (val - prev) * ease((t - t0) / dur)
        return v

    def zombie_at(self, name, t):
        z = self.chars[name]["zombie"]; v = 0.0
        for (t0, val, dur) in z:
            if t >= t0:
                prev = v; v = val if dur <= 0 or t >= t0 + dur else prev + (val - prev) * ease((t - t0) / dur)
        return v

    # -------------- compiler (returns the time each step blocks)
    def compile(self, steps):
        for st in steps:
            self.t += self.step(st, self.t)

    def step(self, st, t):
        if "together" in st:
            return max([0.0] + [self.step(s, t) for s in st["together"]])
        if "at" in st and any(k in st for k in ("move", "move_by", "lift", "spin", "shake", "scene_opt", "gear", "gear_off", "flash")):   # EP54: delayed step
            at = float(st["at"]); return at + self.step({k: v for k, v in st.items() if k != "at"}, t + at)
        if "scene" in st:
            self.scenes.append({"t": t, "world": st["scene"], "opts": dict(st.get("opts", {}))})
            keep = set(st.get("keep", [])) | set(st.get("place", {}))
            for name, c in self.chars.items():                 # a new scene shows only who is placed (or kept)
                if name not in keep and c["present"].at(t): c["present"].set(t, False)
            for name, p in st.get("place", {}).items():
                c = self.chars[name]
                if c["pos0"] is None: c["pos0"] = (p[0], p[1])
                c["moves"].append((t, t + 1e-3, self.pos(name, t) or (p[0], p[1]), (p[0], p[1]), "cut"))
                c["present"].set(t, True)
            for name in st.get("remove", []): self.chars[name]["present"].set(t, False)
            if st.get("cam"): self.cams.append({"t": t, **({"shot": st["cam"]} if isinstance(st["cam"], str) else st["cam"])})
            return float(st.get("block", 0.0))
        if "say" in st:
            name = st["say"]; text = st["text"]; lid = self.line_id(name, text)
            self._dry_text = getattr(self, "_dry_text", {}); self._dry_text[lid] = text
            w = self.wav(lid); dur = len(w) / SR
            lead = float(st.get("lead", 0.0))
            c = self.chars[name]
            if st.get("emo"): self.set_emo(name, max(0.0, t - 0.1), st["emo"])     # face is ready on the cut (cut = line - 0.05 s)
            if st.get("to"): c["look"].set(t, st["to"]);
            if st.get("to") and st["to"] in self.chars and not st.get("no_listen"):
                self.chars[st["to"]]["look"].set(t, name)
            pan = st.get("pan")
            self.audio.append({"t": t + lead, "w": w, "gain": float(st.get("gain", 1.0)), "who": name, "pan": pan, "kind": "voice"})
            ph = self.phon.get(lid)
            words = (ph or {}).get("words") or self.words.get(lid) or self.fake_words(text, dur)
            c["talks"].append((t + lead, dur, w, words, (ph or {}).get("vis")))
            self.lines.append({"t0": t + lead, "t1": t + lead + dur, "who": name, "to": st.get("to"), "emo": st.get("emo"),
                               "delivery": st.get("delivery"), "words": [[x, a + t + lead, b + t + lead] for (x, a, b) in words],
                               "cam": st.get("cam"), "loud": st.get("delivery") == "shout" or str(st.get("emo")) in ("shock", "angry")})
            if st.get("then"): self.set_emo(name, t + lead + dur, st["then"])
            if st.get("delivery") == "shout" or st.get("emo") in ("shock", "surprised"):
                c["impulses"].append((t + lead, 0.14))
            return lead + dur + float(st.get("gap", self.spec.get("line_gap", 0.22)))
        if "scene_opt" in st:     # change a set option at this moment, e.g. {"xrayAt": 0.8} (seconds from now)
            sc = self.scenes[-1]
            for k, v in st["scene_opt"].items(): sc["opts"][k] = round(t - sc["t"] + float(v), 3)
            return float(st.get("block", 0.0))
        if "move_by" in st:
            name = st["move_by"]; a = self.pos(name, t)
            return self.step({"move": name, "to": [a[0] + float(st.get("dx", 0)), a[1] + float(st.get("dz", 0))], "style": st.get("style", "walk"),
                              "dur": st.get("dur"), "speed": st.get("speed", 1.0), "block": st.get("block", False)}, t)
        if "move" in st:
            name = st["move"]; c = self.chars[name]
            a = self.pos(name, t); b = tuple(st["to"]); style = st.get("style", "walk")
            dist = math.hypot(b[0] - a[0], b[1] - a[1])
            speed = {"walk": 1.6, "run": 5.5, "hop": 2.4, "shuffle": 0.9, "slide": 3.0}.get(style, 1.6) * float(st.get("speed", 1.0)) * self.ms
            dur = float(st["dur"]) / self.ms if st.get("dur") else max(0.25, dist / speed)
            c["moves"].append((t, t + dur, a, b, style)); c["moves"].sort(key=lambda m: m[0])
            if not c["present"].at(t): c["present"].set(t, True)
            if style in ("walk", "run", "hop") and not st.get("silent"):
                step = {"walk": 0.36, "run": 0.17, "hop": 0.42}[style] / self.ms
                k = 0
                while k * step < dur:
                    self.sfx(t + k * step, "step_run" if style == "run" else "step", 0.35 if style != "run" else 0.5, name); k += 1
            return dur if st.get("block", True) else 0.0
        if "enter" in st:
            name = st["enter"]; c = self.chars[name]; b = tuple(st["at"]); a = tuple(st.get("from", (b[0] - 6, b[1])))
            if c["pos0"] is None: c["pos0"] = a
            c["moves"].append((t, t + 1e-3, a, a, "cut")); c["present"].set(t, True)
            return self.step({"move": name, "to": list(b), "style": st.get("style", "walk"), "dur": st.get("dur"), "block": st.get("block", True)}, t + 1e-3)
        if "exit" in st:
            name = st["exit"]; a = self.pos(name, t); b = tuple(st.get("to", (a[0] + 9, a[1])))
            d = self.step({"move": name, "to": list(b), "style": st.get("style", "walk"), "dur": st.get("dur"), "block": st.get("block", True)}, t)
            mv = self.chars[name]["moves"][-1]; self.chars[name]["present"].set(mv[1], False)
            return d
        if "emo" in st:
            for name, e in st["emo"].items(): self.set_emo(name, t, e)
            return float(st.get("block", 0.0))
        if "look" in st:
            for name, tgt in st["look"].items(): self.chars[name]["look"].set(t, tgt)
            return float(st.get("block", 0.0))
        if "zombify" in st:
            names = st["zombify"] if isinstance(st["zombify"], list) else [st["zombify"]]
            for name in names:
                self.chars[name]["zombie"].append((t, 1.0, float(st.get("dur", 1.2))))
                self.set_emo(name, t + 0.2, "sleepy")
            self.sfx(t, "zombify", 0.7)
            return float(st.get("block", 0.0))
        if "wake" in st:
            names = st["wake"] if isinstance(st["wake"], list) else [st["wake"]]
            t = t + float(st.get("at", 0.0))
            for name in names:
                self.chars[name]["zombie"].append((t, 0.0, float(st.get("dur", 0.6))))
                self.set_emo(name, t, st.get("emo_to", "surprised"))
            return 0.0
        if "ride" in st:                                   # jump onto a moving deck (train) when its front reaches you, then ride with it
            name = st["ride"]; sc = self.scenes[-1]
            ts = sc["t"] + float(sc["opts"][st["start_opt"]]); v = float(st["v"]); xm, zm = self.pos(name, t)
            t_arr = ts + (xm - float(st["x0"]) - float(st.get("front", -4.0))) / v
            t_arr = max(t, t_arr - 0.1)
            self.chars[name]["hops"].append((t_arr, 0.6, float(st.get("hop", 0.9))))
            dur = float(st.get("dur", 6.0))
            self.step({"move": name, "to": [xm + v * dur, zm], "style": "slide", "dur": dur, "block": False}, t_arr + 0.6)
            self.ride_end = getattr(self, "ride_end", {}); self.ride_end[name] = (t_arr + 0.6 + dur, v)
            return t_arr + 0.6 - t
        if "ride_off" in st:                               # hop off the deck sideways (after the ride ends)
            name = st["ride_off"]; te, v = self.ride_end[name]; t_off = max(t, te)
            x, z = self.pos(name, t_off)
            self.chars[name]["hops"].append((t_off, 0.6, float(st.get("hop", 0.6))))
            self.step({"move": name, "to": [x + v * 0.3, z + float(st.get("dz", 2.4))], "style": "slide", "dur": 0.6, "block": False}, t_off)
            return t_off + 0.6 - t
        if "grow" in st:          # Shorts 2026-12: size change, {"grow": name, "to": factor, "dur": s} (1.0 = normal)
            self.chars[st["grow"]]["grow"].append((t, float(st["to"]), float(st.get("dur", 0.8)))); return float(st.get("block", 0.0))
        if "spin" in st:          # roll over n turns, {"spin": name, "turns": n, "dur": s}
            self.chars[st["spin"]]["spins"].append((t, float(st.get("dur", 1.0)), float(st.get("turns", 1.0)))); return float(st.get("block", 0.0))
        if "hud" in st:           # EP53: ticket counter + countdown clock overlay ({"tickets": n (-1 hides), "clock": s, "rate": clock s per s})
            h = st["hud"]; self.huds.append((t, int(h.get("tickets", 0)), float(h.get("clock", 0)), float(h.get("rate", 1.0)))); return 0.0
        if "stack" in st:         # EP53: balls climb on each other ({"stack": [bottom, middle, top]}, all at the bottom's spot)
            names = st["stack"]; dur = float(st.get("dur", 0.5)); h = 0.0
            self.stacks = getattr(self, "stacks", []); self.stacks.append([t, 1e9, names])
            for i, n in enumerate(names):
                if i: self.chars[n]["lift"].append((t + 0.15 * i, h, dur))
                h += 2 * self.chars[n]["r"] * 0.96
            return float(st.get("block", 0.0))
        if "unstack" in st:
            names = st["unstack"]; x, z = self.pos(names[0], t)
            for sk in getattr(self, "stacks", []):
                if sk[2] == names and sk[1] > t: sk[1] = t + 0.5
            for i, n in enumerate(names):
                if i: self.chars[n]["lift"].append((t, 0.0, 0.45)); self.chars[n]["hops"].append((t, 0.45, 0.3))
                self.step({"move": n, "to": [x + (i - 1) * 1.1, z + 0.6], "style": "slide", "dur": 0.45, "block": False}, t)
            return float(st.get("block", 0.0))
        if "lift" in st:          # EP52: rise into the air (Canada), {"lift": name, "h": metres, "dur": s}
            self.chars[st["lift"]]["lift"].append((t, float(st["h"]), float(st.get("dur", 1.5)) / self.ms))
            return float(st.get("block", 0.0))
        if "faint" in st or "unfaint" in st:     # fall over on the side (France) and get back up
            name = st.get("faint") or st.get("unfaint"); t = t + float(st.get("at", 0.0))
            self.chars[name]["faint"].append((t, 1.0 if "faint" in st else 0.0, float(st.get("dur", 0.45))))
            return float(st.get("block", 0.0))
        if "lookup" in st:        # eyes up to the sky until the next lookup reset ({"lookup": name, "off": true})
            self.chars[st["lookup"]]["lookup"].set(t, None if st.get("off") else -0.6)
            return 0.0
        if "hide" in st or "show" in st:
            name = st.get("hide") or st.get("show")
            self.chars[name]["present"].set(t + float(st.get("at", 0.0)), "show" in st)
            return 0.0
        if "year" in st:          # EP54: history-map year badge (top-left), {"year": "753 BC", "sub": "ROME", "dur": s}
            self.years = getattr(self, "years", []); self.years.append((t, t + float(st.get("dur", 4.5)), st["year"], st.get("sub", ""))); return 0.0
        if "gear" in st:          # EP54: 3D gear riding on a ball (Leonardo glider), {"gear": name, "kind": "glider", "dur": s}
            self.gears = getattr(self, "gears", []); self.gears.append((t, t + float(st.get("dur", 1e9)), st["gear"], st.get("kind", "glider"))); return 0.0
        if "gear_off" in st:
            for i, g in enumerate(getattr(self, "gears", [])):
                if g[2] == st["gear_off"] and g[0] <= t < g[1]: self.gears[i] = (g[0], t, g[2], g[3])
            return 0.0
        if "card" in st:          # end title over black
            d = float(st.get("dur", 3.0)); self.cards.append((t, t + d, st["card"])); self.blacks.append((t, t + d))
            return d
        if "hop" in st:
            for name in (st["hop"] if isinstance(st["hop"], list) else [st["hop"]]):
                self.chars[name]["hops"].append((t + float(st.get("at", 0.0)), float(st.get("dur", 0.45)) / self.ms, float(st.get("h", 0.35))))
            return float(st.get("block", 0.0))
        if "wait" in st:
            return float(st["wait"])
        if "sfx" in st:
            self.sfx(t + float(st.get("at", 0.0)), st["sfx"], float(st.get("vol", 0.7)), st.get("who"))
            return float(st.get("block", 0.0))
        if "music" in st:
            self.music.append((t, st["music"], float(st.get("vol", 1.0))))
            return 0.0
        if "amb" in st:
            self.amb.append((t, st["amb"], float(st.get("vol", 1.0))))
            return 0.0
        if "cam" in st:
            c = st["cam"] if isinstance(st["cam"], dict) else {"shot": st["cam"]}
            self.cams.append({"t": t, **c})
            return float(st.get("block", 0.0))
        if "prop" in st:          # {"prop": {"id","kind","on": ball | "at": [x,y,z], "off":[dx,dy], "size", "text"}, "dur"}
            p = dict(st["prop"]); p.setdefault("id", p["kind"]); p["t0"] = t; p["t1"] = t + float(st.get("dur", 1e9))
            self.props.setdefault(p["id"], []).append(p)
            return float(st.get("block", 0.0))
        if "prop_off" in st:
            for p in self.props.get(st["prop_off"], []):
                if p["t0"] <= t < p["t1"]: p["t1"] = t
            return 0.0
        if "black" in st:
            self.blacks.append((t, t + float(st["black"])))
            return float(st["black"])
        if "shake" in st:
            self.shakes.append((t, t + float(st.get("dur", 0.6)), float(st["shake"])))
            return 0.0
        if "flash" in st:
            self.flashes.append((t, t + float(st["flash"])))
            return 0.0
        raise SystemExit(f"unknown step: {st}")

    def set_emo(self, name, t, e):
        c = self.chars[name]
        if e not in EMOS: raise SystemExit(f"unknown emotion {e} for {name}")
        if c["emo"].at(t) != e and e in ("shock", "surprised", "scared"): c["impulses"].append((t, 0.12))
        c["emo"].set(t, e)

    def sfx(self, t, name, vol, who=None):
        """one sound per sound-name per 70 ms: a group of 10 balls running or hopping together used to stack 10 copies
        of the same step (+10 dB peaks, EP51). Extra copies only thicken the first one a little (max +3 dB)."""
        self._sfx_slot = getattr(self, "_sfx_slot", {})
        key = (name, int(round(t / 0.07)))
        if key in self._sfx_slot:
            ev = self._sfx_slot[key]; ev["gain"] = min(ev["base"] * 1.41, ev["gain"] * 1.12); return
        ev = {"t": t, "sfx": name, "gain": vol, "base": vol, "who": who, "kind": "sfx"}
        self._sfx_slot[key] = ev; self.audio.append(ev)

    @staticmethod
    def fake_words(text, dur):
        ws = [w for w in text.replace("—", " ").split() if w.strip("*")]
        tot = sum(len(w) + 2 for w in ws); out = []; a = 0.05
        for w in ws:
            d = (dur - 0.1) * (len(w) + 2) / tot; out.append((w, a, a + d * 0.92)); a += d
        return out


# ------------------------------------------------------------------ acting per frame
LETTER_VIS = {**{c: "A" for c in "a"}, **{c: "E" for c in "eiy"}, **{c: "O" for c in "ouw"}, **{c: "F" for c in "fv"},
              **{c: "M" for c in "mbp"}}


def viseme(word, k):
    """viseme at fraction k of a word: walk its letters (consonant clusters fall back to the nearest vowel shape)"""
    w = "".join(ch for ch in word.lower() if ch.isalpha()) or "a"
    i = min(len(w) - 1, int(k * len(w)))
    ch = w[i]
    if ch in LETTER_VIS: return LETTER_VIS[ch]
    for d in range(1, len(w)):
        for j in (i + d, i - d):
            if 0 <= j < len(w) and w[j] in "aeiouy": return LETTER_VIS[w[j]]
    return "E"


def char_frame(ep, name, t, prev):
    c = ep.chars[name]
    if not c["present"].at(t) or c["pos0"] is None: return None
    x, z = ep.pos(name, t); r = c["r"] * ep.ramp_at(name, "grow", t)
    sd = H(name) % 997
    ms = ep.ms
    y = 0.0; tilt = 0.0; sq = 1.0 + 0.018 * math.sin(t * 2.4 * ms + sd)
    mv = ep.moving(name, t)
    zom = ep.zombie_at(name, t)
    if mv:
        style, el, du, dx = mv
        if style == "walk": ph = el / 0.36 * ms * math.pi; y = abs(math.sin(ph)) * 0.09 * r * 2; sq *= 1 - 0.05 * abs(math.cos(ph)); tilt = -0.08 * np.sign(dx)
        elif style == "run": ph = el / 0.17 * ms * math.pi; y = abs(math.sin(ph)) * 0.16 * r * 2; sq *= 1 - 0.09 * abs(math.cos(ph)); tilt = -0.2 * np.sign(dx)
        elif style == "hop": ph = el / 0.42 * ms * math.pi; y = abs(math.sin(ph)) * 0.35 * r * 2; sq *= 1 + 0.08 * math.sin(ph * 2)
        elif style == "shuffle": tilt = 0.16 * math.sin(el * 2.6 * ms + sd)
    if zom > 0.5 and not mv: tilt += 0.09 * math.sin(t * 1.3 + sd) * zom
    lift = ep.ramp_at(name, "lift", t); fnt = ep.ramp_at(name, "faint", t)
    y += ep.ground(x, z, t) + float(c["cfg"].get("fly", 0.0)) + lift - 0.22 * r * fnt
    if lift > 0.05 and not ep.stacked(name, t): y += 0.05 * math.sin(t * 1.7 * ms + sd)
    tilt += 1.25 * fnt
    for (t0, du, n) in c["spins"]:
        if t0 <= t < t0 + du: tilt += 2 * math.pi * n * (t - t0) / du
    if c["cfg"].get("fly"): y += 0.06 * r * math.sin(t * 1.1 * ms + sd)          # flying/hologram: slow float
    for (t0, du, h) in c["hops"]:
        if t0 <= t < t0 + du: k = (t - t0) / du; y += 4 * k * (1 - k) * h; sq *= 1 + 0.1 * math.sin(k * math.pi * 2)
    for (t0, a) in c["impulses"]:
        if 0 <= t - t0 < 0.6: e = t - t0; sq *= 1 + a * math.exp(-e * 7) * math.cos(e * 26)
    # talking: amplitude, viseme
    vis = "rest"; amp = 0.0
    for (t0, dur, w, words, pvis) in c["talks"]:
        if t0 <= t < t0 + dur:
            i = int((t - t0) * SR); seg = w[max(0, i - 600): i + 600]
            amp = float(np.sqrt(np.mean(seg ** 2)) / 0.18) if len(seg) else 0.0
            if pvis:                                  # phoneme-accurate mouth shapes; the mouth leads the sound by ~40 ms
                tt = t - t0 + 0.04
                vis = next((v for (v, a, b) in pvis if a <= tt < b), "rest")
                if amp < 0.035 and vis not in ("M", "F"): vis = "rest"
                continue
            for (wd, a, b) in words:
                if a <= t - t0 < b:
                    vis = viseme(wd, (t - t0 - a) / max(1e-3, b - a)) if amp > 0.12 else "M"
                    break
            else:
                vis = "rest" if amp < 0.15 else "E"
            if amp < 0.06: vis = "rest"
    sq *= 1 + 0.035 * min(1.5, amp)
    tilt += 0.03 * noise1(t * 2.2, sd) * min(1.0, amp * 2)
    # look + turn toward the target (countryballs keep their face mostly to camera)
    tgt = c["look"].at(t); lx = 0.0; ly = 0.0; turn = 0.0
    if mv and abs(mv[3]) > 0.05: tgt_dx = mv[3]
    elif tgt and tgt in ep.chars and ep.chars[tgt]["present"].at(t) and ep.chars[tgt]["pos0"] is not None:
        tgt_dx = ep.pos(tgt, t)[0] - x
    else: tgt_dx = 0.0
    if tgt_dx: lx = max(-0.85, min(0.85, tgt_dx * 0.6)); turn = max(-0.4, min(0.4, tgt_dx * 0.3))
    if zom > 0.5: ly = 0.6; lx *= 0.4
    if c["lookup"].at(t) is not None: ly = c["lookup"].at(t); lx *= 0.3
    if prev is not None:                       # springy smoothing (no snapping heads)
        turn = prev[3] + (turn - prev[3]) * 0.16; lx = prev[10] + (lx - prev[10]) * 0.25
    # blinks: seeded every 2.2-5 s, 0.16 s long; zombies blink slowly
    blink = 0.0; rr = random.Random(sd); tb = rr.uniform(0.3, 2.0)
    while tb < t + 1:
        bl = 0.16 if zom < 0.5 else 0.45
        if tb <= t < tb + bl: k = (t - tb) / bl; blink = 1 - abs(2 * k - 1)
        tb += rr.uniform(2.2, 5.0)
    emo = c["emo"].at(t)
    if zom > 0.5 and emo == "normal": emo = "sleepy"
    return [round(x, 4), round(y, 4), round(z, 4), round(turn, 4), round(tilt, 4), round(sq, 4), r,
            EMOS.index(emo), round(blink, 2), VIS.index(vis), round(lx, 3), round(ly, 3), round(zom, 3)]


# ------------------------------------------------------------------ camera director
SHOTS = ["two", "cu", "ots", "wide", "cu", "low", "react", "two", "cu", "ots"]


def cam_pose(ep, shot, t, subj, other, k, rnd, turn_of=lambda n: 0.0):
    """returns (pos, target, fov). Countryball scale: r ~0.5 m, eyes at ~0.55 m. Camera stays in front (+z)."""
    def P(n): x, z = ep.pos(n, t); return np.array([x, ep.chars[n]["r"] * 1.05 + ep.ground(x, z, t), z])
    present = [n for n in ep.chars if ep.chars[n]["present"].at(t) and ep.chars[n]["pos0"] is not None and not ep.chars[n]["cfg"].get("extra")]
    if not present: return np.array([0, 1.6, 7.0]), np.array([0, 0.8, 0]), 40
    if shot == "custom":
        return None
    onstage = lambda n: n in ep.chars and ep.chars[n]["pos0"] is not None and ep.chars[n]["present"].at(t)
    if subj is not None and subj not in present and onstage(subj) and shot != "wide":   # a speaking extra (gate agent) gets its close-up
        present = present + [subj]
    if other is not None and other not in present and onstage(other): present = present + [other]
    if subj is not None and subj not in present:          # off-screen voice (radio, speaker): show the listener, else wide
        if other in present: return cam_pose(ep, "cu" if shot != "wide" else "wide", t, other, None, k, rnd, turn_of)
        subj = None
    if shot == "wide" or subj is None:
        pts = np.array([P(n) for n in present]); c = pts.mean(axis=0)
        span = max(2.5, pts[:, 0].max() - pts[:, 0].min() + 2.2)
        d = span / (2 * math.tan(math.radians(40 / 2))) / (16 / 9 if ep.land else 9 / 16 * 1.25) * 1.15 * (1.06 - 0.08 * k)   # vertical: narrow frame (render2d widens fov x1.22)
        az = math.radians(rnd[0] * 14 + 6 * (k - 0.5))
        return c + np.array([math.sin(az) * d, 1.2 + 0.25 * d * 0.15, math.cos(az) * d]), c + np.array([0, 0.15, 0]), 40
    s = P(subj); r = ep.chars[subj]["r"]
    o = P(other) if other and other in present else None
    side = 1.0 if (o is None or o[0] < s[0]) else -1.0          # camera sits on the listener's side of the line
    if shot == "cu":
        d = r * (5.2 - 0.9 * k); az = turn_of(subj) + math.radians(side * (5 + rnd[1] * 4))
        return s + np.array([math.sin(az) * d, 0.08 + 0.1 * rnd[2], math.cos(az) * d]), s + np.array([0, 0.05, 0]), 32
    if shot == "mid":      # medium shot: subject plus what it stands on (a moving cart, a deck)
        d = r * (10.5 - 1.2 * k); az = turn_of(subj) + math.radians(side * (10 + rnd[1] * 5))
        return s + np.array([math.sin(az) * d, 0.55 + 0.1 * rnd[2], math.cos(az) * d]), s + np.array([0, -0.35 * r, 0]), 36
    if shot == "react":
        return cam_pose(ep, "cu", t, other or subj, subj, k, rnd, turn_of)
    if shot == "low":
        d = r * (6.0 - 1.0 * k); az = turn_of(subj) + math.radians(side * (7 + rnd[1] * 5))
        return s + np.array([math.sin(az) * d, -0.32 * r, math.cos(az) * d]), s + np.array([0, 0.25 * r, 0]), 38
    if shot == "ots" and o is not None:
        # behind-and-beside the listener, looking at the speaker; listener blurred in the foreground
        dirv = s - o; L = max(1e-3, np.linalg.norm(dirv[[0, 2]])); u = dirv / L
        back = o - u * (r * 2.4) + np.array([0, 0.35, 0]) + np.array([0, 0, 1.4 + 0.4 * (1 - k)])
        return back, s + np.array([0, 0.05, 0]), 34
    if shot in ("two", "ots"):
        if o is None: return cam_pose(ep, "cu", t, subj, None, k, rnd, turn_of)
        c = (s + o) / 2; span = abs(s[0] - o[0]) + 2.4 * r * 2
        d = span / (2 * math.tan(math.radians(36 / 2))) / (16 / 9 if ep.land else 9 / 16 * 1.25) * 1.25 * (1.04 - 0.06 * k)
        az = math.radians(side * (8 + 10 * rnd[1]))
        return c + np.array([math.sin(az) * d, 0.55 + 0.1 * d * 0.1, math.cos(az) * d]), c + np.array([0, 0.05, 0]), 36
    return cam_pose(ep, "wide", t, None, None, k, rnd, turn_of)


def occluded(ep, t, cam, subj, fov=34.0):
    """True if another ball sits between the camera and the subject (would cover the face)."""
    x, z = ep.pos(subj, t); s = np.array([x, ep.chars[subj]["r"], z]); d = s - cam; L = np.linalg.norm(d)
    for n, c in ep.chars.items():
        if n == subj or c["pos0"] is None or not c["present"].at(t): continue
        ox, oz = ep.pos(n, t); o = np.array([ox, c["r"], oz])
        k = np.dot(o - cam, d) / (L * L)
        perp = np.linalg.norm(cam + d * k - o)
        if 0.02 < k < 0.97 and perp < c["r"] * 1.15 + ep.chars[subj]["r"] * 0.55 * k: return True
        # a big foreground ball hogging the frame (closer than 75% of the subject distance, inside the frame, huge)
        hh = max(0.05, L * k * math.tan(math.radians(fov / 2)))
        if 0.02 < k < 0.75 and perp < hh * 1.78 + c["r"] and c["r"] / hh > 0.42: return True
    return False


# planned angle first; then come closer / rise a little (face stays frontal); sideways swings only as the last resort
# (a profile face is worse than a ball at the frame edge, so no big sideways swings: fallback = come in close)
# high over-the-heads angles (looking down past the front balls) come before sideways swings
SWINGS = ((0, 0, 1), (0, 0.15, 0.78), (0.18, 0.1, 0.8), (-0.18, 0.1, 0.8), (0, 0.45, 0.7), (0, 1.0, 0.9), (0, 1.6, 1.05),
          (0.25, 0.2, 0.75), (-0.25, 0.2, 0.75), (0.25, 1.4, 1.0), (-0.25, 1.4, 1.0))
FALLBACK = (0, 1.8, 1.15)


def swing(base, sw):
    """rotate the camera around the subject by sw = (angle, rise, distance factor)"""
    da, dy, dd = sw
    if not da and not dy and dd == 1: return base
    s = base[1]; v = base[0] - s; a = math.atan2(v[0], v[2]) + da; R = math.hypot(v[0], v[2]) * dd
    return s + np.array([math.sin(a) * R, v[1] + dy, math.cos(a) * R]), base[1], base[2]


def too_close(ep, t, cam, margin=0.35):
    """camera inside or grazing a ball"""
    for n, c in ep.chars.items():
        if c["pos0"] is None or not c["present"].at(t): continue
        x, z = ep.pos(n, t); o = np.array([x, c["r"] + ep.ground(x, z, t), z])
        if np.linalg.norm(o - cam) < c["r"] + margin: return True
    return False


def clear_swing(ep, shot, ts, subj, other, k, rnd, turn_of):
    """close shots: the first swing (planned angle first) whose view of the face is clear for the WHOLE shot
    (checked at start, middle and end, because balls walk into the line of sight)."""
    if shot not in ("cu", "low", "react") or subj is None: return SWINGS[0]
    vis = lambda n, t: n in ep.chars and ep.chars[n]["pos0"] is not None and ep.chars[n]["present"].at(t)
    if not all(vis(subj, t) for t in ts) or (shot == "react" and other and not all(vis(other, t) for t in ts)): return SWINGS[0]
    who = other if shot == "react" and other else subj
    best, best_bad = FALLBACK, 99
    for sw in SWINGS:
        bad = 0
        for t in ts:
            p = swing(cam_pose(ep, shot, t, subj, other, k, rnd, turn_of), sw)
            bad += occluded(ep, t, p[0], who, p[2]) + 2 * too_close(ep, t, p[0])
        if bad == 0: return sw
        if bad < best_bad: best, best_bad = sw, bad
    return best if best_bad < 2 else FALLBACK


def build_shots(ep):
    """one shot per line (merged when lines are very short), explicit cams override; scene starts are wide."""
    cuts = []
    for sc in ep.scenes: cuts.append({"t": sc["t"], "shot": "wide", "subj": None, "other": None, "forced": True})
    for c in ep.cams: cuts.append({**c, "shot": c.get("shot", "wide"), "subj": c.get("on"), "other": c.get("with"), "forced": True, "fov": c.get("fov")})
    k = 0
    for ln in ep.lines:
        if ln.get("cam") == "keep": continue
        if isinstance(ln.get("cam"), dict):       # a line with its own custom camera (EP52: hologram shots)
            cuts.append({"t": ln["t0"] - 0.05, **ln["cam"], "shot": ln["cam"].get("shot", "custom"), "subj": ln["who"], "other": ln["to"],
                         "forced": True, "fov": ln["cam"].get("fov")}); continue
        if any(c.get("forced") and c.get("hold") and c["t"] - 0.05 <= ln["t0"] < c["t"] + c["hold"] for c in cuts): continue
        shot = ln["cam"] if isinstance(ln.get("cam"), str) else SHOTS[(k + H(ep.seed)) % len(SHOTS)]
        if ln["loud"] and shot not in ("cu",): shot = "cu"
        cuts.append({"t": ln["t0"] - 0.05, "shot": shot, "subj": ln["who"], "other": ln["to"], "forced": False, "loud": ln["loud"]})
        k += 1
    cuts.sort(key=lambda c: c["t"])
    out = []
    for c in cuts:                       # min shot 1.2 s unless forced
        if out and c["t"] - out[-1]["t"] < 1.2 and not c["forced"]: continue
        if out and abs(c["t"] - out[-1]["t"]) < 1e-3: out[-1] = c; continue
        # never the same shot on the same subject twice in a row
        if out and c["shot"] == out[-1]["shot"] and c["subj"] == out[-1]["subj"] and not c["forced"]: c["shot"] = "two" if c["shot"] != "two" else "cu"
        out.append(c)
    return out


def camera_track(ep, n, t0, st=None):
    shots = build_shots(ep); cam = []
    for f in range(n):
        t = t0 + f / ep.fps
        i = max(0, sum(1 for s in shots if s["t"] <= t) - 1); s = shots[i]
        te = shots[i + 1]["t"] if i + 1 < len(shots) else ep.duration
        k = ease((t - s["t"]) / max(0.5, te - s["t"]), "inout")
        rnd = [((H((ep.seed, i, j)) % 1000) / 500 - 1) for j in range(3)]
        if s["shot"] == "custom":                 # explicit move: pos/look -> to_pos/to_look
            p0 = np.array(s["pos"], float); l0 = np.array(s["look"], float)
            p1 = np.array(s.get("to_pos", s["pos"]), float); l1 = np.array(s.get("to_look", s["look"]), float)
            f0 = float(s.get("fov") or 40); f1 = float(s.get("to_fov", f0))      # EP53: zoom (to_fov) for telephoto reveals
            pos, tgt, fov = p0 + (p1 - p0) * k, l0 + (l1 - l0) * k, f0 + (f1 - f0) * k
        else:
            def turn_of(nm, f=f):
                v = (st or {}).get(nm, [None] * n)[f]
                return v[3] if v else 0.0
            if "fix" not in s:              # decide the clear angle once per shot (at its middle) so it never jumps
                dur = max(0.5, te - s["t"])
                ts = [s["t"] + 0.1, s["t"] + 0.5 * dur, s["t"] + dur - 0.1]
                s["fix"] = list(clear_swing(ep, s["shot"], ts, s["subj"], s["other"], 0.5, rnd, turn_of))
            pos, tgt, fov = swing(cam_pose(ep, s["shot"], t, s["subj"], s["other"], k, rnd, turn_of), s["fix"])
        if s["shot"] != "custom":         # hard safety: never inside / grazing a ball -> rise over it
            for _ in range(6):
                if not too_close(ep, t, pos, margin=0.8): break
                pos = pos + np.array([0, 0.5, 0])
        if s.get("fov"): fov = s["fov"]
        if s.get("loud") and t - s["t"] < 0.35: fov *= 1 + 0.25 * (1 - ease((t - s["t"]) / 0.35, "out"))   # crash-in on a loud line
        hh = 0.012                                                                               # handheld float
        pos = pos + np.array([noise1(t * 0.7, 11) * hh * 3, noise1(t * 0.6, 12) * hh * 2, 0])
        tgt = tgt + np.array([noise1(t * 0.5, 13) * hh, noise1(t * 0.55, 14) * hh, 0])
        focus = 2.6 if s["shot"] in ("cu", "react", "ots", "low") else 1.2
        cam.append([round(float(v), 4) for v in (*pos, *tgt)] + [round(fov, 3), focus])
    return cam, shots


# ------------------------------------------------------------------ sound
def build_mix(ep, t0, t1, out):
    import soundfile as sf, sfx as SFX, orchestra
    n = int((t1 - t0) * SR) + 1
    mix = np.zeros((2, n), np.float32); voice_env = np.zeros(n, np.float32)
    def put(w, t, gain, pan):
        i = int((t - t0) * SR)
        if i >= n or i + len(w) <= 0: return
        a = max(0, -i); b = min(len(w), n - i)
        l = math.cos((pan + 1) * math.pi / 4); r = math.sin((pan + 1) * math.pi / 4)
        mix[0, i + a: i + b] += w[a:b] * gain * l * 1.41; mix[1, i + a: i + b] += w[a:b] * gain * r * 1.41
    for ev in ep.audio:
        who = ev.get("who"); pan = ev.get("pan")
        if pan is None and who in ep.chars and ep.chars[who]["pos0"] is not None:
            pan = max(-0.45, min(0.45, ep.pos(who, ev["t"])[0] / 8))
        pan = pan or 0.0
        if ev["kind"] == "voice":
            put(ev["w"], ev["t"], ev["gain"], pan)
            i = int((ev["t"] - t0) * SR); a = max(0, i); b = min(n, i + len(ev["w"]))
            if b > a: voice_env[a:b] = 1.0
        else:
            w = SFX.get(ev["sfx"], H((ev["t"], ev["sfx"])) % 9973)
            put(w, ev["t"], ev["gain"], pan)
    # ducking envelope (attack 60 ms, release 400 ms)
    k = int(0.4 * SR); duck = np.convolve(voice_env, np.ones(k) / k, mode="same").clip(0, 1)
    # music: each cue until the next one, its own seeded take, 0.8 s crossfades
    cues = sorted(ep.music) + [(ep.duration + 2, None, 0)]
    cache = os.path.join(ep.base, "music"); os.makedirs(cache, exist_ok=True)
    for (ta, mood, vol), (tb, _, _) in zip(cues, cues[1:]):
        if not mood or mood == "off" or tb <= t0 or ta >= t1: continue
        dur = tb - ta + 1.0
        p = os.path.join(cache, f"{mood}_{int(ta * 100)}_{int(dur * 10)}.wav")
        if not os.path.exists(p): orchestra.render_cue(mood, dur, p, seed=ep.seed * 100 + int(ta), bed=True)
        m, sr = sf.read(p, dtype="float32")
        if m.ndim == 1: m = np.stack([m, m], 1)
        m = m[: int(dur * SR)].T.copy()
        f = int(0.8 * SR); m[:, :f] *= np.linspace(0, 1, f); m[:, -f:] *= np.linspace(1, 0, f)
        m *= 10 ** (float(ep.spec.get("music_db", -14)) / 20) / max(1e-4, np.sqrt(np.mean(m ** 2)) / 0.25) * vol
        i = int((ta - t0) * SR); a = max(0, -i); b = min(m.shape[1], n - i)
        if b > a: mix[:, i + a: i + b] += m[:, a:b] * (1 - 0.5 * duck[i + a: i + b])
    # ambience beds
    ambs = sorted(ep.amb) + [(ep.duration + 2, None, 0)]
    for (ta, name, vol), (tb, _, _) in zip(ambs, ambs[1:]):
        if not name or name == "off" or tb <= t0 or ta >= t1: continue
        bed = SFX.ambience(name, tb - ta + 1.0, ep.seed) * vol
        f = int(1.0 * SR); bed[:, :f] *= np.linspace(0, 1, f); bed[:, -f:] *= np.linspace(1, 0, f)
        i = int((ta - t0) * SR); a = max(0, -i); b = min(bed.shape[1], n - i)
        if b > a: mix[:, i + a: i + b] += bed[:, a:b] * (1 - 0.3 * duck[i + a: i + b])
    sf.write(out, mix.T, SR, subtype="FLOAT")
    return out


# ------------------------------------------------------------------ export
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=None); ap.add_argument("--out", default=os.path.join(ROOT, "remotion3d", "public", "v4"))
    a = ap.parse_args()
    spec = json.load(open(a.spec, encoding="utf-8"))
    ep = Episode(spec, os.path.dirname(os.path.abspath(a.spec)))
    ep.sep_on = True                                     # separation applies to the rendered frames, not to planning moves
    t0 = a.start; t1 = min(a.end or ep.duration, ep.duration)
    n = int(round((t1 - t0) * ep.fps))
    os.makedirs(a.out, exist_ok=True)
    st = {}
    for name in ep.chars:
        arr = []; prev = None
        for f in range(n):
            v = char_frame(ep, name, t0 + f / ep.fps, prev); arr.append(v); prev = v
        if any(v is not None for v in arr): st[name] = arr
    cam, shots = camera_track(ep, n, t0, st)
    scenes = []
    for i, s in enumerate(ep.scenes):
        te = ep.scenes[i + 1]["t"] if i + 1 < len(ep.scenes) else ep.duration
        if te <= t0 or s["t"] >= t1: continue
        scenes.append({"f0": max(0, int(round((s["t"] - t0) * ep.fps))), "f1": int(round((te - t0) * ep.fps)), "world": s["world"],
                       "opts": {**s["opts"], "_t0": round(s["t"] - t0, 3)}})
    caps = []
    for ln in ep.lines:
        if ln["t1"] <= t0 or ln["t0"] >= t1: continue
        words = [[w, int(round((x - t0) * ep.fps)), int(round((y - t0) * ep.fps))] for (w, x, y) in ln["words"]]
        # long lines are split into caption chunks of max 6 words
        for k in range(0, len(words), 6):
            ch = words[k:k + 6]
            caps.append({"f0": ch[0][1] - 2, "f1": (words[k + 6][1] - 2) if k + 6 < len(words) else int(round((ln["t1"] - t0) * ep.fps)) + 8,
                         "who": ln["who"], "words": ch})
    props = []
    for pid, lst in ep.props.items():
        tr = []
        for f in range(n):
            t = t0 + f / ep.fps; v = None
            for p in lst:
                if p["t0"] <= t < p["t1"]:
                    sz = float(p.get("size", 0.6)) * ease(min(1, (t - p["t0"]) / 0.25), "back")
                    if p.get("on") and p["on"] in st and st[p["on"]][f]:
                        b = st[p["on"]][f]; off = p.get("off", [0.75, 0.2])
                        v = [round(b[0] + off[0] * b[6] * 2, 3), round(b[1] + b[6] * b[5] + off[1], 3), round(b[2] + 0.35, 3), round(sz, 3)]
                    elif p.get("at"):
                        pa = p["at"]
                        if p.get("to"):            # drift from at to to (a falling leaf sways side to side)
                            k = min(1.0, (t - p["t0"]) / float(p.get("move_dur", 2.0))); e = ease(k)
                            sway = 0.25 * math.sin(k * math.pi * 3) * (1 - k)
                            pa = [pa[i] + (p["to"][i] - pa[i]) * e for i in range(3)]; pa[0] += sway
                        v = [round(pa[0], 3), round(pa[1], 3), round(pa[2], 3), round(sz, 3)]
            tr.append(v)
        if any(tr): props.append({"id": pid, "kind": lst[0]["kind"], "text": lst[0].get("text"), "tr": tr})
    W, Hh = (1920, 1080) if ep.land else (1080, 1920)
    tl = {"fps": ep.fps, "w": W, "h": Hh, "n": n, "chars": {k: {"flag": ep.chars[k]["cfg"]["flag"], "kind": ep.chars[k]["cfg"].get("kind", "")} for k in st},
          "style": spec.get("style", ""), "emos": EMOS, "vis": VIS, "scenes": scenes, "cam": cam, "st": st, "caps": caps if spec.get("captions", True) else [],
          "shakes": [[int((s0 - t0) * ep.fps), int((s1 - t0) * ep.fps), amp] for (s0, s1, amp) in ep.shakes if s1 > t0 and s0 < t1],
          "flashes": [[int((s0 - t0) * ep.fps), int((s1 - t0) * ep.fps)] for (s0, s1) in ep.flashes if s1 > t0 and s0 < t1],
          "cards": [[int((s0 - t0) * ep.fps), int((s1 - t0) * ep.fps), txt] for (s0, s1, txt) in ep.cards if s1 > t0 and s0 < t1],
          "years": [[int((s0 - t0) * ep.fps), int((s1 - t0) * ep.fps), y, sub] for (s0, s1, y, sub) in getattr(ep, "years", []) if s1 > t0 and s0 < t1],
          "gears": [[int((s0 - t0) * ep.fps), int((s1 - t0) * ep.fps), nm, k] for (s0, s1, nm, k) in getattr(ep, "gears", []) if s1 > t0 and s0 < t1],
          "props": props, "hud": [[int(round((h0 - t0) * ep.fps)), k, c - max(0.0, t0 - h0) * r, r] for (h0, k, c, r) in ep.huds if h0 < t1],
          "black": [[int((s0 - t0) * ep.fps), int((s1 - t0) * ep.fps)] for (s0, s1) in ep.blacks if s1 > t0 and s0 < t1]}
    json.dump(tl, open(os.path.join(a.out, "timeline.json"), "w"), separators=(",", ":"))
    if not os.environ.get("EB_NOMIX"): build_mix(ep, t0, t1, os.path.join(a.out, "mix.wav"))
    json.dump({"duration": ep.duration, "shots": [{k: v for k, v in s.items()} for s in shots],
               "lines": [{k: v for k, v in ln.items() if k != "words"} for ln in ep.lines]},
              open(os.path.join(a.out, "director.json"), "w"), indent=1, default=float)
    print(f"timeline: {n} frames ({t1 - t0:.2f}s of {ep.duration:.2f}s), {len(st)} balls, {len(shots)} shots, {len(caps)} captions")


if __name__ == "__main__":
    main()
